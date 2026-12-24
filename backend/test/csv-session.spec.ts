import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';
import { CsvService } from '../src/csv/csv.service';
import { SessionService } from '../src/sessions/session.service';

describe('CSV Import, Session Immutability & Export Guards (F01, F06)', () => {
  let app: INestApplication;
  let csvService: CsvService;
  let sessionService: SessionService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();

    csvService = moduleRef.get(CsvService);
    sessionService = moduleRef.get(SessionService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('FU-01: preserves leading-zero IDs as text and infers column types', () => {
    const csv = Buffer.from('user_id,amount\n00123,150\n00456,200\n', 'utf-8');
    const parsed = csvService.parseCsv(csv);

    expect(parsed.columns).toEqual([
      { name: 'user_id', inferredType: 'text' },
      { name: 'amount', inferredType: 'number' },
    ]);
    expect(parsed.rows[0].user_id).toBe('00123');
    expect(parsed.rows[1].user_id).toBe('00456');
  });

  it('FU-02: rejects empty CSV files or header-only files', async () => {
    const emptyRes = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from('', 'utf-8'), 'empty.csv');
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('EMPTY_FILE');

    const headerOnlyRes = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from('a,b\n', 'utf-8'), 'header-only.csv');
    expect(headerOnlyRes.status).toBe(400);
    expect(headerOnlyRes.body.error.code).toBe('EMPTY_FILE');
  });

  it('FU-03: rejects CSV with duplicate column headers', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from('id,name,id\n1,Ali,2\n', 'utf-8'), 'dup.csv');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('DUPLICATE_HEADERS');
    expect(res.body.error.column).toBe('id');
  });

  it('FU-04: rejects malformed/unreadable CSV', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from('a,b\n"unclosed quote,2\n', 'utf-8'), 'bad.csv');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UNREADABLE_CSV');
  });

  it('keeps original session data 100% immutable across previews and step edits', async () => {
    const csv = 'id,name\n1,  Ali  \n2,  Sara  \n';
    const upload = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(csv, 'utf-8'), 'imm.csv');

    const { sessionId } = upload.body;

    // Preview with trim + exclude
    const p1 = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'trim', column: 'name' },
          { type: 'exclude', column: 'id', value: '1' },
        ],
      });
    expect(p1.status).toBe(200);
    expect(p1.body.finalRowCount).toBe(1);

    // Original rows inside SessionService must remain untouched
    const original = sessionService.getSession(sessionId).originalRows;
    expect(original).toEqual([
      { id: '1', name: '  Ali  ' },
      { id: '2', name: '  Sara  ' },
    ]);

    // Second preview with trim disabled starts from original rows
    const p2 = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [{ type: 'trim', column: 'name', enabled: false }],
      });
    expect(p2.status).toBe(200);
    expect(p2.body.afterSample[0].name).toBe('  Ali  ');
  });

  it('guards zero-row export with 409 unless confirmEmpty=true is passed', async () => {
    const csv = 'status\nملغى\n';
    const upload = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(csv, 'utf-8'), 'zero.csv');
    const { sessionId } = upload.body;

    const preview = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [{ type: 'exclude', column: 'status', value: 'ملغى' }],
      });
    expect(preview.status).toBe(200);
    expect(preview.body.allRowsFilteredWarning).toBe(true);

    const blockedExport = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export`,
    );
    expect(blockedExport.status).toBe(409);
    expect(blockedExport.body.error.code).toBe('EMPTY_EXPORT_CONFIRMATION_REQUIRED');

    const confirmedExport = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export?confirmEmpty=true`,
    );
    expect(confirmedExport.status).toBe(200);
    expect(confirmedExport.text.trim()).toBe('status');

    // Cleanup session
    const delRes = await request(app.getHttpServer()).delete(
      `/api/sessions/${sessionId}`,
    );
    expect(delRes.status).toBe(200);
    expect(delRes.body).toEqual({ cleared: true });
  });
});
