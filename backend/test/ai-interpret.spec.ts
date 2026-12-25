import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import {
  LLM_GATEWAY,
  LlmGateway,
  LlmGenerateParams,
} from '../src/ai/ai.service';
import { AppModule } from '../src/app.module';
import { ApiExceptionFilter } from '../src/common/api-exception.filter';

describe('AI Engine Module (AI-01..AI-03, F02, SEC-01, AT-06)', () => {
  let app: INestApplication;
  let capturedParams: LlmGenerateParams | null = null;
  let mockHandler: (params: LlmGenerateParams) => Promise<string>;

  const fakeGateway: LlmGateway = {
    generateJson: async (params: LlmGenerateParams) => {
      capturedParams = params;
      return mockHandler(params);
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(LLM_GATEWAY)
      .useValue(fakeGateway)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    capturedParams = null;
  });

  async function uploadSensitiveCsv(): Promise<string> {
    const csv = [
      'order_id,customer_name,status,amount',
      '001,secret_customer_alice_999,ملغى,120',
      '002,secret_customer_bob_888,مكتمل,250',
      '003,secret_customer_charlie_777,مكتمل,90',
    ].join('\n');

    const res = await request(app.getHttpServer())
      .post('/api/sessions/upload')
      .attach('file', Buffer.from(csv, 'utf-8'), 'sensitive.csv');
    expect(res.status).toBe(201);
    return res.body.sessionId;
  }

  it('SEC-01: sends ONLY instruction + column names & inferred types (0% data rows) to LLM', async () => {
    const sessionId = await uploadSensitiveCsv();

    mockHandler = async () =>
      JSON.stringify({
        status: 'success',
        operations: [
          { type: 'exclude', column: 'status', value: 'ملغى' },
          { type: 'sort_numeric', column: 'amount', order: 'desc' },
        ],
      });

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/interpret`)
      .send({
        instruction:
          'استبعد الطلبات الملغاة ورتّب المبلغ من الأكبر إلى الأصغر',
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.operations).toHaveLength(2);

    // Assert 0% of CSV data rows appear anywhere in outbound LLM payload
    expect(capturedParams).not.toBeNull();
    const combinedOutbound = `${capturedParams!.systemInstruction}\n${capturedParams!.userPrompt}`;
    expect(combinedOutbound).toContain('order_id');
    expect(combinedOutbound).toContain('customer_name');
    expect(combinedOutbound).toContain('amount');
    expect(combinedOutbound).not.toContain('secret_customer_alice_999');
    expect(combinedOutbound).not.toContain('secret_customer_bob_888');
    expect(combinedOutbound).not.toContain('secret_customer_charlie_777');
    expect(combinedOutbound).not.toContain('250');
  });

  it('returns needs_clarification for ambiguous instructions (e.g. "احذف المكرر")', async () => {
    const sessionId = await uploadSensitiveCsv();

    mockHandler = async () =>
      JSON.stringify({
        status: 'needs_clarification',
        question: 'أي عمود تريد فحص التكرار فيه، وهل نبقي أول أم آخر ظهور؟',
        missingFields: ['column', 'keep'],
      });

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/interpret`)
      .send({ instruction: 'احذف المكرر' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('needs_clarification');
    expect(res.body.missingFields).toEqual(['column', 'keep']);
    expect(typeof res.body.question).toBe('string');
  });

  it('returns unsupported for out-of-scope instructions or hallucinated operations', async () => {
    const sessionId = await uploadSensitiveCsv();

    mockHandler = async () =>
      JSON.stringify({
        status: 'success',
        operations: [{ type: 'pivot_table', column: 'amount' }],
      });

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/interpret`)
      .send({ instruction: 'أنشئ جدول محوري للمبالغ' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('unsupported');
  });

  it('AT-06: returns 503 LLM_UNAVAILABLE on outage while preserving uploaded CSV in session memory', async () => {
    const sessionId = await uploadSensitiveCsv();

    mockHandler = async () => {
      throw new Error('ECONNREFUSED Gemini upstream timeout');
    };

    const interpretRes = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/interpret`)
      .send({ instruction: 'رتب المبلغ تصاعديا' });

    expect(interpretRes.status).toBe(503);
    expect(interpretRes.body.error.code).toBe('LLM_UNAVAILABLE');

    // Session CSV must remain intact so user can run preview or template directly
    const previewRes = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/preview`)
      .send({
        operations: [{ type: 'sort_numeric', column: 'amount', order: 'asc' }],
      });

    expect(previewRes.status).toBe(200);
    expect(previewRes.body.originalRowCount).toBe(3);
    expect(previewRes.body.afterSample[0].amount).toBe('90');
  });

  it('V2-AI-01: includes v2 operations in system prompt and accepts v2 plans while keeping 0% data rows', async () => {
    const sessionId = await uploadSensitiveCsv();

    mockHandler = async () =>
      JSON.stringify({
        status: 'success',
        operations: [
          { type: 'normalize_currency', column: 'amount' },
          {
            type: 'computed_column',
            newColumn: 'with_tax',
            leftColumn: 'amount',
            operator: '*',
            rightValue: 1.15,
          },
        ],
      });

    const res = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionId}/interpret`)
      .send({ instruction: 'نظف عمود المبلغ ثم احسب المبلغ مع الضريبة 15%' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.operations).toHaveLength(2);
    expect(capturedParams).not.toBeNull();
    expect(capturedParams!.systemInstruction).toContain('normalize_date');
    expect(capturedParams!.systemInstruction).toContain('computed_column');
    expect(capturedParams!.systemInstruction).toContain('fuzzy_deduplicate');
    expect(capturedParams!.systemInstruction).not.toContain('secret_customer_alice_999');
  });
});
