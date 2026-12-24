import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import * as request from 'supertest';
import { AiService } from '../src/ai/ai.service';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';
import { DatabaseService } from '../src/database/database.service';
import { TemplateRecord } from '../src/templates/templates.service';

class InMemoryDatabaseService {
  private readonly rows: TemplateRecord[] = [];

  isConfigured(): boolean {
    return true;
  }

  async query(text: string, params: unknown[] = []) {
    const normalized = text.replace(/\s+/g, ' ').trim().toUpperCase();

    if (normalized.startsWith('INSERT INTO TEMPLATES')) {
      const [name, opsJson, reqColsJson] = params as [string, string, string];
      if (this.rows.some((r) => r.name === name)) {
        const err = new Error('duplicate key value violates unique constraint') as Error & {
          code: string;
        };
        err.code = '23505';
        throw err;
      }
      const record: TemplateRecord = {
        id: randomUUID(),
        name,
        operations_json: JSON.parse(opsJson),
        required_columns_json: JSON.parse(reqColsJson),
        created_at: new Date().toISOString(),
      };
      this.rows.unshift(record);
      return { rows: [record] };
    }

    if (normalized.includes('WHERE ID = $1')) {
      const [id] = params as [string];
      const found = this.rows.find((r) => r.id === id);
      return { rows: found ? [found] : [] };
    }

    if (normalized.startsWith('SELECT ID, NAME')) {
      return { rows: [...this.rows] };
    }

    return { rows: [] };
  }
}

describe('Templates Module (DB-01, DB-02, F07, AT-05)', () => {
  let app: INestApplication;
  let aiService: AiService;
  let mockDb: InMemoryDatabaseService;

  beforeAll(async () => {
    mockDb = new InMemoryDatabaseService();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DatabaseService)
      .useValue(mockDb)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();

    aiService = moduleRef.get(AiService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function uploadCsv(csv: string, fileName = 'data.csv'): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(csv, 'utf-8'), fileName);
    expect(res.status).toBe(201);
    return res.body.sessionId;
  }

  it('creates and lists templates in PostgreSQL without storing file data, and rejects duplicate names', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/templates')
      .send({
        name: 'تنظيف الطلبات الأسبوعي',
        operations: [
          { type: 'exclude', column: 'status', value: 'ملغى' },
          { type: 'deduplicate', column: 'order_id', keep: 'first' },
          { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ],
        requiredColumns: ['status', 'order_id', 'amount'],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBeDefined();
    expect(createRes.body.name).toBe('تنظيف الطلبات الأسبوعي');
    expect(createRes.body.required_columns_json).toEqual([
      'status',
      'order_id',
      'amount',
    ]);

    const dupRes = await request(app.getHttpServer())
      .post('/api/templates')
      .send({
        name: 'تنظيف الطلبات الأسبوعي',
        operations: [{ type: 'trim', column: 'status' }],
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('TEMPLATE_NAME_EXISTS');

    const listRes = await request(app.getHttpServer()).get('/api/templates');
    expect(listRes.status).toBe(200);
    expect(listRes.body.templates).toHaveLength(1);
  });

  it('rejects unsupported operations when creating a template', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/templates')
      .send({
        name: 'Invalid Op Template',
        operations: [{ type: 'pivot_table', column: 'amount' }],
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('UNSUPPORTED_OPERATION');
  });

  it('AT-05: applies compatible template on reordered CSV with extra columns and 0 LLM calls', async () => {
    const aiSpy = jest.spyOn(aiService, 'interpretInstruction');

    const listRes = await request(app.getHttpServer()).get('/api/templates');
    const templateId = listRes.body.templates[0].id;

    // Columns are reordered and include an extra column `notes`
    const reorderedCsv = [
      'amount,notes,order_id,status',
      '120,vip,101,ملغى',
      '90,regular,102,مكتمل',
      '200,priority,103,مكتمل',
      '90,dup,102,مكتمل',
    ].join('\n');

    const sessionId = await uploadCsv(reorderedCsv, 'reordered.csv');

    const applyRes = await request(app.getHttpServer())
      .post(`/api/templates/${templateId}/apply`)
      .send({ sessionId });

    expect(applyRes.status).toBe(200);
    expect(applyRes.body.valid).toBe(true);
    expect(applyRes.body.finalRowCount).toBe(2);
    expect(applyRes.body.columns).toContain('notes');
    expect(applyRes.body.afterSample).toEqual([
      { amount: '200', notes: 'priority', order_id: '103', status: 'مكتمل' },
      { amount: '90', notes: 'regular', order_id: '102', status: 'مكتمل' },
    ]);
    expect(aiSpy).not.toHaveBeenCalled();

    aiSpy.mockRestore();
  });

  it('returns 409 COLUMN_MAPPING_REQUIRED for renamed columns and succeeds with session-only mapping without mutating template', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/templates')
      .send({
        name: 'Sort By Amount',
        operations: [{ type: 'sort_numeric', column: 'المبلغ', order: 'desc' }],
        requiredColumns: ['المبلغ'],
      });
    const templateId = createRes.body.id;

    const renamedCsv = ['رقم_الطلب,الإجمالي', '001,50', '002,150'].join('\n');
    const sessionId = await uploadCsv(renamedCsv, 'renamed.csv');

    const conflictRes = await request(app.getHttpServer())
      .post(`/api/templates/${templateId}/apply`)
      .send({ sessionId });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('COLUMN_MAPPING_REQUIRED');
    expect(conflictRes.body.error.missingColumns).toEqual(['المبلغ']);
    expect(conflictRes.body.error.availableColumns).toEqual([
      'رقم_الطلب',
      'الإجمالي',
    ]);

    const mappedRes = await request(app.getHttpServer())
      .post(`/api/templates/${templateId}/apply`)
      .send({
        sessionId,
        columnMapping: { المبلغ: 'الإجمالي' },
      });

    expect(mappedRes.status).toBe(200);
    expect(mappedRes.body.afterSample).toEqual([
      { رقم_الطلب: '002', الإجمالي: '150' },
      { رقم_الطلب: '001', الإجمالي: '50' },
    ]);

    // Verify saved template in DB was NOT mutated
    const listRes = await request(app.getHttpServer()).get('/api/templates');
    const saved = listRes.body.templates.find(
      (t: TemplateRecord) => t.id === templateId,
    );
    expect(saved.required_columns_json).toEqual(['المبلغ']);
    expect(saved.operations_json[0].column).toBe('المبلغ');
  });

  it('returns 422 INCOMPATIBLE_VALUE_TYPE when template numeric operation hits text values', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/templates')
      .send({
        name: 'Numeric Sort Check',
        operations: [{ type: 'sort_numeric', column: 'amount', order: 'asc' }],
      });
    const templateId = createRes.body.id;

    const badCsv = ['order_id,amount', '1,100', '2,abc'].join('\n');
    const sessionId = await uploadCsv(badCsv, 'bad-amount.csv');

    const applyRes = await request(app.getHttpServer())
      .post(`/api/templates/${templateId}/apply`)
      .send({ sessionId });

    expect(applyRes.status).toBe(422);
    expect(applyRes.body.error.code).toBe('INCOMPATIBLE_VALUE_TYPE');
  });
});
