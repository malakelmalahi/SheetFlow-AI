# دليل السبرنت الثاني — قاعدة بيانات القوالب (Neon PostgreSQL) ومحرك الذكاء الاصطناعي (`Sprint 2`)

> **النطاق:** طبقة الذكاء الاصطناعي (**Gemini Free Tier**) وقاعدة بيانات القوالب (**Neon PostgreSQL**) في [`backend/`](../backend/)  
> **الحالة:** مُنفّذ ومختبَر (`38` اختباراً ناجحاً عبر `5` حزم اختبار + تحقق حي مع Neon وGemini)

---

## 1. ما هو السبرنت الثاني؟ (الهدف والحدود)

يبني **السبرنت الثاني** فوق نواة الباك-إند الحتمية من [دليل السبرنت الأول](./sprint-1-guide.md) لإضافة الذكاء الاصطناعي وحفظ القوالب مع الالتزام الصارم بقواعد الخصوصية والأمان:

- **ما تم بناؤه في السبرنت 2:**
  1. **وحدة قاعدة البيانات (`DatabaseModule`):** الاتصال بـ **Neon PostgreSQL** وإنشاء جدول `templates` تلقائياً لحفظ القوالب فقط (**0% من بيانات الملفات أو العملاء**).
  2. **وحدة القوالب (`TemplatesModule`):** استعراض القوالب وحفظها وتطبيقها على ملفات جديدة **بدون أي استدعاء للذكاء الاصطناعي (0 LLM calls)**، مع مطابقة الأعمدة المعاد ترتيبها تلقائياً ودعم `columnMapping` المؤقت للجلسة.
  3. **محرك الذكاء الاصطناعي (`AiModule`):** تفسير التعليمات العربية والإنجليزية عبر **Google Gemini** (`gemini-3.5-flash-lite`) بإرسال **التعليمات وأسماء الأعمدة وأنواعها المستنتجة فقط (0% من صفوف البيانات — `SEC-01`)**، وكشف الغموض والعمليات غير المدعومة، والصمود عند انقطاع الخدمة (`503 LLM_UNAVAILABLE`).
  4. **الاختبارات الآلية (`templates.spec.ts` و`ai-interpret.spec.ts`):** تغطية `TEST-02` و`AT-05` و`AT-06` و`SEC-01`.
- **ما تم تأجيله للمرحلة التالية:**
  - **السبرنت 3:** واجهة المستخدم الأمامية (**Next.js + Tailwind CSS**).

---

## 2. مسار التنفيذ خطوة بخطوة

```mermaid
flowchart LR
    U["Client / Swagger"] -->|"POST /api/sessions/:id/interpret"| AI_C["AiController"]
    AI_C -->|"instruction + columns ONLY (0% rows)"| AI_S["AiService (Gemini)"]
    AI_S -->|"JSON plan / clarification / unsupported"| U
    U -->|"POST /api/templates"| TPL_C["TemplatesController"]
    TPL_C -->|"save metadata only"| PG[("Neon PostgreSQL: templates")]
    U -->|"POST /api/templates/:id/apply (0 LLM calls)"| TPL_C
    TPL_C -->|"column check + session-only mapping"| VAL["PlanValidatorService"]
    VAL -->|"PreviewResult"| U
```

---

## 3. بنية الملفات ووظيفة كل جزء

### أ. تهيئة البيئة والوحدات المشتركة
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/.env.example`](../backend/.env.example) | نموذج متغيرات البيئة المطلوبة (`PORT`, `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`). |
| [`backend/.gitignore`](../backend/.gitignore) | منع رفع ملفات `.env` والأسرار إلى Git. |
| [`backend/src/core/core.module.ts`](../backend/src/core/core.module.ts) | وحدة عالمية (`@Global()`) تتيح `SessionService` و`CsvService` و`OperationRegistry` و`PlanValidatorService` لجميع الوحدات. |
| [`backend/src/app.module.ts`](../backend/src/app.module.ts) | تجميع `ConfigModule`, `CoreModule`, `DatabaseModule`, `TemplatesModule`, و`AiModule`. |
| [`backend/src/common/sheetflow.exception.ts`](../backend/src/common/sheetflow.exception.ts) | توسيع صيغة الأخطاء الموحدة لدعم `missingColumns` و`availableColumns`. |

### ب. قاعدة البيانات — Neon PostgreSQL
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/database/database.module.ts`](../backend/src/database/database.module.ts) | توفير `DatabaseService` عالمياً في التطبيق. |
| [`backend/src/database/database.service.ts`](../backend/src/database/database.service.ts) | تهيئة `pg.Pool` مع SSL لـ Neon، وإنشاء جدول `templates` (`id UUID`, `name UNIQUE`, `operations_json JSONB`, `required_columns_json JSONB`, `created_at TIMESTAMPTZ`) وفهرس `idx_templates_created_at` تلقائياً عند التشغيل. |

### ج. وحدة القوالب المحفوظة (`F07`)
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/templates/templates.module.ts`](../backend/src/templates/templates.module.ts) | تعريف وحدة القوالب وربط المتحكم بالخدمة. |
| [`backend/src/templates/templates.controller.ts`](../backend/src/templates/templates.controller.ts) | نقاط النهاية الثلاث الموثقة في Swagger: `GET /api/templates`, `POST /api/templates`, `POST /api/templates/:templateId/apply`. |
| [`backend/src/templates/templates.service.ts`](../backend/src/templates/templates.service.ts) | التحقق من العمليات عبر `OperationRegistry`، استنتاج `requiredColumns`، منع تكرار الأسماء (`409 TEMPLATE_NAME_EXISTS`)، وتطبيق القالب على الجلسة بدون LLM مع دعم مطابقة الأعمدة المعاد ترتيبها وإرجاع `409 COLUMN_MAPPING_REQUIRED` عند الحاجة. |

### د. محرك الذكاء الاصطناعي (`F02`, `AI-01`–`AI-03`)
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/ai/ai.module.ts`](../backend/src/ai/ai.module.ts) | ربط `AiController` و`AiService` وبوابة `GeminiLlmGateway` عبر الرمز `LLM_GATEWAY`. |
| [`backend/src/ai/ai.controller.ts`](../backend/src/ai/ai.controller.ts) | نقطة النهاية `POST /api/sessions/:sessionId/interpret` التي تمرّر فقط `instruction` و`session.columns` (بدون `originalRows`). |
| [`backend/src/ai/ai.service.ts`](../backend/src/ai/ai.service.ts) | بناء موجه النظام المقيد بالعمليات الست، استدعاء `@google/genai` بصيغة JSON، التحقق من مخرجات النموذج عبر `OperationRegistry`، ومعالجة حالات `needs_clarification` و`unsupported` و`503 LLM_UNAVAILABLE`. |

---

## 4. نقاط النهاية المضافة في السبرنت الثاني

1. `POST /api/sessions/:sessionId/interpret` — ترجمة تعليمة عربية/إنجليزية إلى خطة `operations` JSON أو سؤال توضيحي (`needs_clarification`) أو إشعار بعدم الدعم (`unsupported`).
2. `GET /api/templates` — استرجاع قائمة القوالب المحفوظة من Neon PostgreSQL.
3. `POST /api/templates` — حفظ خطوات التنظيف كقالب قابل لإعادة الاستخدام (بدون أي بيانات صفوف).
4. `POST /api/templates/:templateId/apply` — تطبيق قالب محفوظ على جلسة نشطة بدون استدعاء Gemini (`0 LLM calls`)، مع دعم `columnMapping` المؤقت للجلسة.

### مثال على جسم طلب تطبيق قالب مع ربط عمود (`POST /api/templates/:templateId/apply`)
```json
{
  "sessionId": "sess_abc123",
  "columnMapping": {
    "المبلغ": "الإجمالي"
  }
}
```

---

## 5. الاختبارات والتشغيل

### أوامر التشغيل والتحقق
من داخل مجلد `backend/`:
```powershell
npm run build       # بناء المشروع والتحقق من الأنواع
npm test            # تشغيل جميع الاختبارات (38 اختباراً عبر 5 حزم)
npm run start:dev   # تشغيل الخادم محلياً على المنفذ 3001
```

### تغطية اختبارات السبرنت الثاني
- [`backend/test/templates.spec.ts`](../backend/test/templates.spec.ts):
  - إنشاء واستعراض القوالب في PostgreSQL، رفض تكرار الاسم (`409 TEMPLATE_NAME_EXISTS`)، ورفض العمليات غير المدعومة (`422`).
  - `AT-05`: تطبيق القالب على CSV بأعمدة معاد ترتيبها وعمود إضافي مع التحقق من عدم استدعاء `AiService`.
  - إرجاع `409 COLUMN_MAPPING_REQUIRED` عند تغير اسم عمود، ثم النجاح مع `columnMapping` للجلسة فقط دون تعديل القالب المحفوظ.
  - كشف عدم توافق نوع البيانات (`422 INCOMPATIBLE_VALUE_TYPE`).
- [`backend/test/ai-interpret.spec.ts`](../backend/test/ai-interpret.spec.ts):
  - `SEC-01`: إثبات أن النص المرسل إلى LLM يحتوي على أسماء الأعمدة وأنواعها فقط (**0% من صفوف البيانات**).
  - معالجة التعليمات الغامضة (`needs_clarification`) والعمليات خارج النطاق أو المهلوسة (`unsupported`).
  - `AT-06`: محاكاة انقطاع خدمة LLM (`503 LLM_UNAVAILABLE`) مع إثبات بقاء ملف الـ CSV سليماً في ذاكرة الجلسة.
