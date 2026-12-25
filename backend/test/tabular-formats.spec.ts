import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as ExcelJS from 'exceljs';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';

describe('Tabular Formats Module (V2-BE-01, V2-BE-02)', () => {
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

  async function buildMultiSheetXlsx(): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    const sheet1 = wb.addWorksheet('Orders');
    sheet1.addRow(['order_id', 'customer', 'amount']);
    sheet1.addRow(['00123', 'Ali', 150]);
    sheet1.addRow(['00124', 'Sara', 250]);

    const sheet2 = wb.addWorksheet('Customers');
    sheet2.addRow(['customer_id', 'full_name', 'city']);
    sheet2.addRow(['C01', 'Ali Hassan', 'Riyadh']);
    sheet2.addRow(['C02', 'Sara Ahmad', 'Jeddah']);

    const raw = await wb.xlsx.writeBuffer();
    return Buffer.from(raw);
  }

  it('imports .xlsx workbook, lists availableSheets, and supports sheetName selection', async () => {
    const xlsxBuffer = await buildMultiSheetXlsx();

    const firstRes = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', xlsxBuffer, 'report.xlsx');

    expect(firstRes.status).toBe(201);
    expect(firstRes.body.availableSheets).toEqual(['Orders', 'Customers']);
    expect(firstRes.body.selectedSheet).toBe('Orders');
    expect(firstRes.body.rowCount).toBe(2);
    expect(firstRes.body.sampleRows[0].order_id).toBe('00123');
    expect(firstRes.body.columns[0].inferredType).toBe('text');
    expect(firstRes.body.columns[2].inferredType).toBe('number');

    const secondRes = await request(app.getHttpServer())
      .post('/api/sessions/upload?sheetName=Customers')
      .attach('file', xlsxBuffer, 'report.xlsx');

    expect(secondRes.status).toBe(201);
    expect(secondRes.body.selectedSheet).toBe('Customers');
    expect(secondRes.body.sampleRows[0].full_name).toBe('Ali Hassan');
  });

  it('exports approved preview as .xlsx and .json alongside .csv', async () => {
    const jsonRows = [
      { id: '001', name: '  Alice  ', total: '100' },
      { id: '002', name: 'Bob', total: '200' },
    ];

    const uploadRes = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach(
        'file',
        Buffer.from(JSON.stringify(jsonRows), 'utf-8'),
        'data.json',
      );

    expect(uploadRes.status).toBe(201);
    const sessionId = uploadRes.body.sessionId;
    expect(uploadRes.body.rowCount).toBe(2);

    const previewRes = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({ operations: [{ type: 'trim', column: 'name' }] });
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.afterSample[0].name).toBe('Alice');

    // Export JSON
    const jsonExport = await request(app.getHttpServer()).get(
      `/api/sessions/${sessionId}/export?format=json`,
    );
    expect(jsonExport.status).toBe(200);
    expect(jsonExport.headers['content-type']).toContain('application/json');
    const exportedJson = JSON.parse(jsonExport.text);
    expect(exportedJson).toEqual([
      { id: '001', name: 'Alice', total: '100' },
      { id: '002', name: 'Bob', total: '200' },
    ]);

    // Export XLSX
    const xlsxExport = await request(app.getHttpServer())
      .get(`/api/sessions/${sessionId}/export?format=xlsx`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(xlsxExport.status).toBe(200);
    expect(xlsxExport.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    const exportedWb = new ExcelJS.Workbook();
    await exportedWb.xlsx.load(xlsxExport.body);
    const ws = exportedWb.worksheets[0];
    expect(ws.getRow(1).values).toEqual([undefined, 'id', 'name', 'total']);
    expect(ws.getRow(2).values).toEqual([undefined, '001', 'Alice', '100']);
  });

  it('rejects unsupported file formats with 400 UNSUPPORTED_FILE_FORMAT', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from('hello world', 'utf-8'), 'notes.txt');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UNSUPPORTED_FILE_FORMAT');
  });

  it('handles .xlsx sheets with a merged title banner row above the table headers', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Models');
    ws.addRow(['الموديلات المرشّحة وأسعارها']);
    ws.mergeCells('A1:C1');
    ws.addRow(['model', 'ram', 'price']);
    ws.addRow(['Laptop A', '16GB', 1200]);

    const raw = await wb.xlsx.writeBuffer();
    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(raw), 'models.xlsx');

    expect(res.status).toBe(201);
    expect(res.body.columns.map((c: { name: string }) => c.name)).toEqual([
      'model',
      'ram',
      'price',
    ]);
    expect(res.body.sampleRows[0]).toEqual({
      model: 'Laptop A',
      ram: '16GB',
      price: '1200',
    });
  });
});
