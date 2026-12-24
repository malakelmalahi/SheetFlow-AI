import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';

const ORDERS_CSV = [
  'order_id,status,amount',
  '101,ملغى,120',
  '102,مكتمل,90',
  '101,مكتمل,120',
  '102,مكتمل,90',
  '103,مكتمل,200',
].join('\n');

describe('Acceptance Scenarios (AT-01..AT-04) & Performance Benchmark (TEST-04)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  async function uploadOrdersCsv(): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(ORDERS_CSV, 'utf-8'), 'orders.csv');
    expect(res.status).toBe(201);
    return res.body.sessionId;
  }

  it('AT-01: Orders Scenario (exclude cancelled -> deduplicate first -> sort amount desc)', async () => {
    const sessionId = await uploadOrdersCsv();

    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'exclude', column: 'status', value: 'ملغى' },
          { type: 'deduplicate', column: 'order_id', keep: 'first' },
          { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ],
      });

    expect(preview.status).toBe(200);
    expect(preview.body.valid).toBe(true);
    expect(preview.body.originalRowCount).toBe(5);
    expect(preview.body.finalRowCount).toBe(3);
    expect(preview.body.afterSample).toEqual([
      { order_id: '103', status: 'مكتمل', amount: '200' },
      { order_id: '101', status: 'مكتمل', amount: '120' },
      { order_id: '102', status: 'مكتمل', amount: '90' },
    ]);

    const exportRes = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export`,
    );
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.text).toContain('103,مكتمل,200');
  });

  it('AT-02: Order Sensitivity (deduplicate before exclude cancelled)', async () => {
    const sessionId = await uploadOrdersCsv();

    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'deduplicate', column: 'order_id', keep: 'first' },
          { type: 'exclude', column: 'status', value: 'ملغى' },
          { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ],
      });

    expect(preview.status).toBe(200);
    expect(preview.body.finalRowCount).toBe(2);
    expect(preview.body.steps[0].excludedRows).toBe(2); // dedup removed 101 completed & 102 dup
    expect(preview.body.steps[1].excludedRows).toBe(1); // exclude removed 101 cancelled
    expect(preview.body.afterSample.map((r: { order_id: string }) => r.order_id)).toEqual([
      '103',
      '102',
    ]);
  });

  it('AT-03: Delete Column Used Later stops at invalid reference and blocks export', async () => {
    const sessionId = await uploadOrdersCsv();

    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'delete_column', column: 'amount' },
          { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ],
      });

    expect(preview.status).toBe(422);
    expect(preview.body.error.code).toBe('INVALID_COLUMN_REFERENCE');
    expect(preview.body.error.stepIndex).toBe(1);
    expect(preview.body.error.column).toBe('amount');

    const exportRes = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export`,
    );
    expect(exportRes.status).toBe(422);
    expect(exportRes.body.error.code).toBe('PLAN_HAS_ERRORS');
  });

  it('AT-04: Out-of-Scope Operation is rejected without silent partial execution', async () => {
    const sessionId = await uploadOrdersCsv();

    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'trim', column: 'status' },
          { type: 'pivot_table', column: 'status' },
        ],
      });

    expect(preview.status).toBe(422);
    expect(preview.body.error.code).toBe('UNSUPPORTED_OPERATION');
    expect(preview.body.error.stepIndex).toBe(1);

    const exportRes = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export`,
    );
    expect(exportRes.status).toBe(422);
    expect(exportRes.body.error.code).toBe('PLAN_HAS_ERRORS');
  });

  it('TEST-04: processes 3 steps on 5,000 rows x 10 columns in <= 3,000 ms', async () => {
    const headers = Array.from({ length: 10 }, (_, i) => `col_${i}`).join(',');
    const lines = [headers];
    for (let r = 0; r < 5000; r++) {
      const status = r % 5 === 0 ? 'cancelled' : 'completed';
      const amount = String((r * 17) % 1000);
      const id = String(r % 4000);
      lines.push(`${id},  ${status}  ,${amount},v3,v4,v5,v6,v7,v8,v9`);
    }
    const largeCsv = Buffer.from(lines.join('\n'), 'utf-8');

    const upload = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', largeCsv, 'bench.csv');
    expect(upload.status).toBe(201);
    const { sessionId } = upload.body;

    const start = Date.now();
    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'trim', column: 'col_1' },
          { type: 'exclude', column: 'col_1', value: 'cancelled' },
          { type: 'sort_numeric', column: 'col_2', order: 'desc' },
        ],
      });
    const elapsedMs = Date.now() - start;

    expect(preview.status).toBe(200);
    expect(preview.body.valid).toBe(true);
    expect(elapsedMs).toBeLessThanOrEqual(3000);
  });
});
