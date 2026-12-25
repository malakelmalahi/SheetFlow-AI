# ملخص تنفيذ Sprint v2.2 — دعم Excel/JSON والعمليات الذكية v2

**التاريخ:** 2026-12-25  
**المرجع:** [v2-roadmap.md](file:///e:/SheetFlow%20AI/docs/v2-roadmap.md)  
**الالتزام (Commit):** `3e966f5` على الفرع `main`

---

## 1. نظرة عامة على الأهداف المنفّذة

تم توسيع **SheetFlow AI** من محرك لمعالجة ملفات CSV و6 عمليات أساسية في الإصدار الأول (`v1`) إلى محرك متعدد الصيغ والعمليات الذكية (`v2.2`) مع الحفاظ الكامل على التوافقية مع `v1` ومبدأ الخصوصية الصفرية (`0% data rows sent to LLM`):

1. **استيراد وتصدير `.xlsx` و `.json` إلى جانب `.csv`** (`V2-BE-01`, `V2-BE-02`, `V2-FE-01`).
2. **8 عمليات تنظيف ذكية مستقلة** (`V2-OP-01`–`V2-OP-05`) دون تعديل العمليات الست الأساسية لـ `v1`.
3. **تحديث محرك الذكاء الاصطناعي v2** (`V2-AI-01`, `V2-AI-02`) لدعم العمليات الجديدة مع إرسال هيكل الأعمدة فقط (`name`, `inferredType`).
4. **تحسينات واجهة المستخدم** في صفحة الرفع واستوديو المعالجة ومحرّر الخطوات.

---

## 2. الباك-إند: دعم Excel (`.xlsx`) و JSON

- **الاعتمادية:** أُضيفت مكتبة `exceljs` إلى [backend/package.json](file:///e:/SheetFlow%20AI/backend/package.json).
- **خدمة الملفات الجدولية:** أُنشئت [tabular-file.service.ts](file:///e:/SheetFlow%20AI/backend/src/csv/tabular-file.service.ts) وتستدعي [csv.service.ts](file:///e:/SheetFlow%20AI/backend/src/csv/csv.service.ts) لملفات `.csv` وتوفّر:
  - `parseFile(buffer, originalName, sheetName?)`:
    - **`.csv`**: تفويض مباشر إلى `CsvService.parseCsv(buffer)`.
    - **`.xlsx`**: قراءة المصنف عبر `ExcelJS`، استخراج قائمة الأوراق `availableSheets` واختيار `selectedSheet` (أول ورقة افتراضياً أو الورقة المطلوبة)، تجاهل الخلايا التابعة للدمج (`cell.isMerged && cell.master && cell.address !== cell.master.address`)، تخطي صفوف العناوين المدمجة في أعلى الورقة تلقائياً حتى صف رؤوس الأعمدة الفعلي، إزالة الأعمدة الفارغة في نهاية صف الرأس، والحفاظ على جميع القيم كنصوص (بما فيها الأصفار البادئة).
    - **`.json`**: تحليل مصفوفة JSON من الكائنات المسطحة، استخراج اتحاد المفاتيح كأعمدة، وتحويل القيم إلى نصوص.
  - `stringifyFile(headers, rows, format)`: التصدير بصيغ `csv` أو `xlsx` أو `json` مطابقة لآخر معاينة معتمدة.
- **نقاط النهاية (Endpoints):** حُدّث [sessions.controller.ts](file:///e:/SheetFlow%20AI/backend/src/sessions/sessions.controller.ts):
  - `POST /api/sessions/upload`: يقبل `.csv` و `.xlsx` و `.json` مع معامل `sheetName` اختياري في الاستعلام أو الجسم، ويعيد `availableSheets` و `selectedSheet` عند رفع ملفات `.xlsx`.
  - `GET /api/sessions/:sessionId/export`: يقبل `?format=csv|xlsx|json` (الافتراضي `csv`) مع ترويسة `Content-Type` و `Content-Disposition` المناسبة.

---

## 3. الباك-إند: العمليات الذكية الثماني (`OperationHandler`)

سُجّلت جميع العمليات الجديدة في [operation.registry.ts](file:///e:/SheetFlow%20AI/backend/src/operations/operation.registry.ts) و [core.module.ts](file:///e:/SheetFlow%20AI/backend/src/core/core.module.ts) مع تحديث الواجهات في [operation.interface.ts](file:///e:/SheetFlow%20AI/backend/src/operations/operation.interface.ts):

| الملف | نوع العملية (`type`) | الوظيفة والتحقق |
| :--- | :--- | :--- |
| [normalize-date.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/normalize-date.operation.ts) | `normalize_date` | توحيد صيغ التاريخ (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY/MM/DD`) مع رفض القيم غير الصالحة برمز `INVALID_DATE_VALUE`. |
| [normalize-contact.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/normalize-contact.operation.ts) | `normalize_phone`, `normalize_currency` | تنظيف أرقام الهاتف وإضافة رمز الدولة الاختياري، وتنظيف رموز العملات والفواصل والأقواس السالبة إلى أرقام صافية. |
| [fill-missing.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/fill-missing.operation.ts) | `fill_missing` | معالجة الخلايا الفارغة عبر استراتيجية `value` (استبدال بقيمة) أو `drop_row` (حذف الصف الفارغ). |
| [split-merge.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/split-merge.operation.ts) | `split_column`, `merge_columns` | تقسيم عمود بفاصل إلى `newColumns` أو دمج `columns` في `newColumn` مع منع الأسماء الفارغة أو المكررة (`INVALID_COLUMN_NAME`). |
| [computed-column.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/computed-column.operation.ts) | `computed_column` | حساب عمود جديد عبر معاملات مهيكلة (`+`, `-`, `*`, `/`) بدون `eval()`، مع فحص القيم غير الرقمية (`NON_NUMERIC_VALUE`) والقسمة على صفر (`DIVISION_BY_ZERO`). |
| [fuzzy-deduplicate.operation.ts](file:///e:/SheetFlow%20AI/backend/src/operations/fuzzy-deduplicate.operation.ts) | `fuzzy_deduplicate` | إزالة التكرار النصي المتقارب باستخدام تشابه Levenshtein المعياري (`threshold` افتراضي `0.85` و `keep: 'first' \| 'last'`). |

كما يحدّث [plan-validator.service.ts](file:///e:/SheetFlow%20AI/backend/src/planner/plan-validator.service.ts) قائمة الأعمدة النشطة بعد تنفيذ كل خطوة بحيث تتمكن الخطوات اللاحقة من الإشارة إلى الأعمدة الجديدة الناتجة عن `split_column` و `merge_columns` و `computed_column`.

---

## 4. محرك الذكاء الاصطناعي v2 (`AiService`)

- حُدّث [ai.service.ts](file:///e:/SheetFlow%20AI/backend/src/ai/ai.service.ts) لتضمين جميع العمليات الـ 16 المدعومة ومعاملاتها الدقيقة في `buildSystemPrompt(columns)`.
- بقي توقيع الدالة `interpretInstruction(instruction: string, columns: ColumnSchema[])` كما هو دون تمرير أي صفوف بيانات (`SEC-01`).

---

## 5. الواجهة الأمامية (Frontend)

- **الأنواع وعميل API وإدارة الحالة:** حُدّثت [types.ts](file:///e:/SheetFlow%20AI/frontend/src/lib/types.ts)، [api-client.ts](file:///e:/SheetFlow%20AI/frontend/src/lib/api-client.ts)، و [SheetFlowContext.tsx](file:///e:/SheetFlow%20AI/frontend/src/context/SheetFlowContext.tsx) لدعم `sheetName`، `exportFormat`، وحفظ الملف المرفوع للتبديل بين أوراق Excel.
- **الرفع والتصدير:**
  - دعم `.csv,.xlsx,.json` مع شارات الصيغ في [page.tsx](file:///e:/SheetFlow%20AI/frontend/src/app/page.tsx) و [CsvUploadPanel.tsx](file:///e:/SheetFlow%20AI/frontend/src/components/CsvUploadPanel.tsx).
  - إضافة منتقي أوراق العمل (Sheet) لملفات Excel وأزرار اختيار صيغة التصدير (`CSV | XLSX | JSON`) في [workspace/page.tsx](file:///e:/SheetFlow%20AI/frontend/src/app/workspace/page.tsx).
- **محرّر الخطوات والأوامر السريعة والترجمة:**
  - دعم عرض وتعديل معاملات العمليات الثماني الجديدة في [StepEditor.tsx](file:///e:/SheetFlow%20AI/frontend/src/components/StepEditor.tsx).
  - إضافة ترجمات العربية والإنجليزية لجميع العمليات والحقول ورسائل الأخطاء الجديدة في [i18n.ts](file:///e:/SheetFlow%20AI/frontend/src/lib/i18n.ts).
  - إضافة شريحة أمر سريع لعمليات `v2` في [InstructionPanel.tsx](file:///e:/SheetFlow%20AI/frontend/src/components/InstructionPanel.tsx).

---

## 6. التحقق والاختبارات

- **الباك-إند:**
  - `npm run build` (`nest build`): نجح بدون أخطاء.
  - `npx jest --runInBand --testTimeout=30000`: **7/7 ملفات اختبار (47/47 اختباراً)** ناجحة، وتشمل:
    - [tabular-formats.spec.ts](file:///e:/SheetFlow%20AI/backend/test/tabular-formats.spec.ts) (بما فيها حالة صف العنوان المدمج في Excel).
    - [v2-operations.spec.ts](file:///e:/SheetFlow%20AI/backend/test/v2-operations.spec.ts).
    - [ai-interpret.spec.ts](file:///e:/SheetFlow%20AI/backend/test/ai-interpret.spec.ts).
- **الفرونت-إند:**
  - `npm run lint` (`next lint`): نجح بدون أي أخطاء أو تحذيرات.
  - `npm run build` (`next build`): نجح بناء الإنتاج لجميع المسارات (`/`, `/workspace`, `/templates`).
