import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';

describe('Smart v2 Operations (V2-OP-01..V2-OP-05)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  }, 30000);

  async function uploadCsv(csv: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(csv, 'utf-8'), 'v2.csv');
    expect(res.status).toBe(201);
    return res.body.sessionId;
  }

  it('V2-OP-01: normalizes dates, phone numbers, and currencies', async () => {
    const csv = [
      'joined_at,phone,price',
      '2025/03/14,050-123-4567,"$1,250.50"',
      '15-04-2025,(050) 999 8888,SAR 300',
    ].join('\n');
    const sessionId = await uploadCsv(csv);

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'normalize_date', column: 'joined_at', targetFormat: 'YYYY-MM-DD' },
          { type: 'normalize_phone', column: 'phone', countryCode: '+966' },
          { type: 'normalize_currency', column: 'price' },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.afterSample[0]).toEqual({
      joined_at: '2025-03-14',
      phone: '+966501234567',
      price: '1250.5',
    });
    expect(res.body.afterSample[1]).toEqual({
      joined_at: '2025-04-15',
      phone: '+966509998888',
      price: '300',
    });
  });

  it('V2-OP-02: fill_missing supports value replacement and drop_row', async () => {
    const csv = [
      'id,city,note',
      '1,Riyadh,',
      '2,,VIP',
      '3,Jeddah,Urgent',
    ].join('\n');
    const sessionId = await uploadCsv(csv);

    const fillRes = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          { type: 'fill_missing', column: 'note', strategy: 'value', value: 'N/A' },
          { type: 'fill_missing', column: 'city', strategy: 'drop_row' },
        ],
      });

    expect(fillRes.status).toBe(200);
    expect(fillRes.body.finalRowCount).toBe(2);
    expect(fillRes.body.afterSample[0].note).toBe('N/A');
    expect(fillRes.body.afterSample[1].id).toBe('3');
  });

  it('V2-OP-03 & V2-OP-04: split_column, merge_columns, and computed_column update activeColumns for downstream steps', async () => {
    const csv = [
      'full_name,qty,unit_price',
      'Ali Hassan,2,50',
      'Sara Ahmad,3,40',
    ].join('\n');
    const sessionId = await uploadCsv(csv);

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          {
            type: 'split_column',
            column: 'full_name',
            delimiter: ' ',
            newColumns: ['first_name', 'last_name'],
          },
          {
            type: 'merge_columns',
            columns: ['last_name', 'first_name'],
            delimiter: ', ',
            newColumn: 'display_name',
          },
          {
            type: 'computed_column',
            newColumn: 'line_total',
            leftColumn: 'qty',
            operator: '*',
            rightColumn: 'unit_price',
          },
          {
            type: 'sort_numeric',
            column: 'line_total',
            order: 'desc',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.columns).toEqual([
      'full_name',
      'qty',
      'unit_price',
      'first_name',
      'last_name',
      'display_name',
      'line_total',
    ]);
    expect(res.body.afterSample[0]).toMatchObject({
      first_name: 'Sara',
      last_name: 'Ahmad',
      display_name: 'Ahmad, Sara',
      line_total: '120',
    });
  });

  it('V2-OP-04: rejects division by zero in computed_column without eval()', async () => {
    const csv = ['a,b', '10,0', '20,2'].join('\n');
    const sessionId = await uploadCsv(csv);

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          {
            type: 'computed_column',
            newColumn: 'ratio',
            leftColumn: 'a',
            operator: '/',
            rightColumn: 'b',
          },
        ],
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DIVISION_BY_ZERO');
  });

  it('V2-OP-05: fuzzy_deduplicate removes near-matching text values', async () => {
    const csv = [
      'company',
      'Acme Corporation',
      'Acme Corporaton',
      'Beta Logistics',
    ].join('\n');
    const sessionId = await uploadCsv(csv);

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [
          {
            type: 'fuzzy_deduplicate',
            column: 'company',
            threshold: 0.85,
            keep: 'first',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.finalRowCount).toBe(2);
    expect(res.body.afterSample.map((r: Record<string, string>) => r.company)).toEqual([
      'Acme Corporation',
      'Beta Logistics',
    ]);
  });
});
