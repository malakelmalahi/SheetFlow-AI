# دليل السبرنت الأول — نواة الباك-إند ومحرك العمليات الحتمي (`Sprint 1`)

> **النطاق:** نواة الخادم الخلفي (**NestJS**) في [`backend/`](../backend/)  
> **الحالة:** مُنفّذ ومختبَر (`29` اختباراً ناجحاً عبر `3` حزم اختبار)

---

## 1. ما هو السبرنت الأول؟ (الهدف والحدود)

يركّز **السبرنت الأول** على بناء **المحرك الخلفي الأساسي** لتطبيق **SheetFlow AI** قبل إضافة الذكاء الاصطناعي أو قاعدة البيانات أو الواجهة الأمامية:

- **ما تم بناؤه في السبرنت 1:**
  1. استقبال ملفات CSV وفحصها وحفظها في **ذاكرة الجلسة المؤقتة** مع بقاء الأصل غير قابل للتعديل.
  2. محرك العمليات الست الحتمي (**Deterministic Operations Engine**) بشكل مستقل وقابل للتوسع.
  3. **مدقق الخطط وكاشف التعارضات** (`PlanValidatorService`) للتحقق من قائمة العمليات المسموحة وتتبع الأعمدة خطوة بخطوة.
  4. نقاط نهاية REST (`Upload`, `Preview`, `Export`, `Delete Session`) وتوثيق Swagger على `/api/docs`.
- **ما تم تأجيله للمراحل التالية:**
  - **السبرنت 2:** ربط نموذج اللغة (LLM) لتحويل التعليمات إلى JSON، وقاعدة بيانات PostgreSQL لحفظ القوالب (`templates`).
  - **السبرنت 3:** واجهة المستخدم الأمامية (**Next.js + Tailwind CSS**).

---

## 2. مسار التنفيذ خطوة بخطوة

```mermaid
flowchart LR
    U["Client / Swagger"] -->|"POST /api/sessions/upload"| CTRL["SessionsController"]
    CTRL -->|"parseCsv"| CSV["CsvService"]
    CSV -->|"columns + string rows"| SESS["SessionService (Memory)"]
    U -->|"POST /api/sessions/:id/preview"| CTRL
    CTRL -->|"validateAndExecute"| VAL["PlanValidatorService"]
    SESS -->|"cloneOriginalData"| VAL
    VAL -->|"lookup"| REG["OperationRegistry"]
    REG -->|"6 Operations"| VAL
    VAL -->|"PreviewResult"| U
    U -->|"GET /api/sessions/:id/export"| CTRL
    CTRL -->|"stringifyCsv"| CSV
```

---

## 3. بنية الملفات ووظيفة كل جزء

### أ. نقطة الدخول وإدارة الأخطاء
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/main.ts`](../backend/src/main.ts) | تشغيل خادم NestJS مع البادئة `/api`، تفعيل CORS، وواجهة Swagger على `/api/docs`. |
| [`backend/src/app.module.ts`](../backend/src/app.module.ts) | تجميع الوحدات والخدمات وحقن العمليات الست في السجل. |
| [`backend/src/common/sheetflow.exception.ts`](../backend/src/common/sheetflow.exception.ts) | توحيد صيغة الأخطاء (`code`, `message`, `stepIndex`, `column`) دون تسريب تفاصيل داخلية. |
| [`backend/src/common/api-exception.filter.ts`](../backend/src/common/api-exception.filter.ts) | معالجة أخطاء الرفع (مثل تجاوز حد `5 MB` بـ `FILE_TOO_LARGE`) وتحويلها للصيغة الموحدة. |

### ب. إدارة الجلسة المؤقتة وملفات CSV
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/sessions/session.types.ts`](../backend/src/sessions/session.types.ts) | تعريف هياكل الجلسة (`SessionState`, `ColumnSchema`, `PreviewSnapshot`). |
| [`backend/src/sessions/session.service.ts`](../backend/src/sessions/session.service.ts) | تخزين الجلسات في الذاكرة المؤقتة (`Map`)، حماية `originalRows` من التعديل، نسخ البيانات عند كل معاينة (`cloneOriginalData`)، وتنظيف الجلسات المنتهية تلقائياً. |
| [`backend/src/csv/csv.service.ts`](../backend/src/csv/csv.service.ts) | قراءة CSV (`parseCsv`) مع رفض الملفات الفارغة (`EMPTY_FILE`) والعناوين المكررة (`DUPLICATE_HEADERS`) والملفات التالفة (`UNREADABLE_CSV`)، الحفاظ على الأصفار البادئة (مثل `"00123"`) كنص، استنتاج نوع العمود، وتصدير UTF-8 CSV (`stringifyCsv`) مع حماية خلايا إكسل. |
| [`backend/src/sessions/sessions.controller.ts`](../backend/src/sessions/sessions.controller.ts) | نقاط النهاية الأربع: الرفع، المعاينة، التصدير (مع حارس `?confirmEmpty=true` و`PLAN_HAS_ERRORS`)، وحذف الجلسة. |

### ج. العمليات الست المستقلة وسجل العمليات
| الملف | العملية | الوظيفة |
| :--- | :--- | :--- |
| [`backend/src/operations/operation.interface.ts`](../backend/src/operations/operation.interface.ts) | الواجهة الموحدة | تعريف `OperationHandler` و`OperationStep` و`ValidationIssue`. |
| [`backend/src/operations/operation.registry.ts`](../backend/src/operations/operation.registry.ts) | سجل العمليات | ربط اسم العملية بالمنفّذ الخاص بها، مما يسمح بإضافة عمليات جديدة دون تعديل العمليات الست. |
| [`backend/src/operations/trim.operation.ts`](../backend/src/operations/trim.operation.ts) | `trim` | إزالة المسافات من بداية ونهاية النص مع الإبقاء على المسافات الداخلية. |
| [`backend/src/operations/filter.operation.ts`](../backend/src/operations/filter.operation.ts) | `keep` / `exclude` | تصفية الصفوف بمقارنة نصية أو رقمية (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`) وكشف القيم غير الرقمية (`INCOMPATIBLE_VALUE_TYPE`). |
| [`backend/src/operations/deduplicate.operation.ts`](../backend/src/operations/deduplicate.operation.ts) | `deduplicate` | إزالة التكرار مع إبقاء الظهور الأول (`first`) أو الأخير (`last`) وتجاهل الخلايا الفارغة. |
| [`backend/src/operations/sort.operation.ts`](../backend/src/operations/sort.operation.ts) | `sort_text` / `sort_numeric` | ترتيب نصي أو رقمي (`asc` / `desc`) مع الحفاظ على الترتيب النسبي للقيم المتساوية. |
| [`backend/src/operations/rename-column.operation.ts`](../backend/src/operations/rename-column.operation.ts) | `rename_column` | إعادة تسمية عمود ليُستخدم بالاسم الجديد في الخطوات التالية مع رفض الأسماء الفارغة أو المكررة (`INVALID_RENAME`). |
| [`backend/src/operations/delete-column.operation.ts`](../backend/src/operations/delete-column.operation.ts) | `delete_column` | حذف عمود محدد مع منع حذف آخر عمود متبقٍ (`DELETE_LAST_COLUMN_FORBIDDEN`). |

### د. مدقق الخطط وكاشف التعارضات
| الملف | الوظيفة |
| :--- | :--- |
| [`backend/src/planner/plan-validator.service.ts`](../backend/src/planner/plan-validator.service.ts) | يمر على خطوات الخطة بالترتيب، يرفض أي عملية غير مسجلة (`UNSUPPORTED_OPERATION`)، يحدّث قائمة الأعمدة الحية بعد كل `rename_column` أو `delete_column`، يوقف الخطة عند أول مرجع لعمود محذوف أو مفقود (`INVALID_COLUMN_REFERENCE`)، ويحجب التصدير حتى تصحيح الخطة. |

---

## 4. نقاط النهاية المتاحة في السبرنت الأول

1. `POST /api/sessions/upload` — رفع ملف CSV (`multipart/form-data`، حقل `file`) وإرجاع `sessionId` والأعمدة وعينة من الصفوف.
2. `POST /api/sessions/:sessionId/preview` — إرسال مصفوفة `operations` والحصول على نتيجة المعاينة وتأثير كل خطوة (`remainingRows`, `excludedRows`, `modifiedValues`).
3. `GET /api/sessions/:sessionId/export` — تنزيل ملف CSV مستقل يطابق آخر معاينة معتمدة (يتطلب `?confirmEmpty=true` إذا كانت النتيجة 0 صفوف).
4. `DELETE /api/sessions/:sessionId` — مسح الجلسة وبياناتها من الذاكرة المؤقتة.

### مثال سريع على جسم طلب المعاينة (`POST /api/sessions/:sessionId/preview`)
```json
{
  "operations": [
    { "type": "exclude", "column": "status", "value": "ملغى" },
    { "type": "deduplicate", "column": "order_id", "keep": "first" },
    { "type": "sort_numeric", "column": "amount", "order": "desc" }
  ]
}
```

---

## 5. الاختبارات والتشغيل

### أوامر التشغيل
من داخل مجلد `backend/`:
```powershell
npm run build       # بناء المشروع
npm test            # تشغيل جميع الاختبارات (29 اختباراً)
npm run start:dev   # تشغيل الخادم محلياً على المنفذ 3001
```

### تغطية الاختبارات المنفذة
- [`backend/test/operations.spec.ts`](../backend/test/operations.spec.ts): 18 اختبار وحدة للعمليات الست (`UT-TRIM-1..3`، `UT-FILT-1..3`، `UT-DEDUP-1..3`، `UT-SORT-1..3`، `UT-REN-1..3`، `UT-DEL-1..3`).
- [`backend/test/csv-session.spec.ts`](../backend/test/csv-session.spec.ts): اختبارات الاستيراد، الحفاظ على الأصفار البادئة، عدم تعديل البيانات الأصلية، وحارس التصدير الصفري.
- [`backend/test/acceptance.spec.ts`](../backend/test/acceptance.spec.ts): سيناريوهات القبول `AT-01`–`AT-04` واختبار الأداء `TEST-04` (3 خطوات على `5,000 × 10` خلال ≤ `3,000 ms`).
