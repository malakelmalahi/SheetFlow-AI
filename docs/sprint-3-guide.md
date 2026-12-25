# دليل السبرنت الثالث — واجهة المستخدم الأمامية (`Next.js + Tailwind CSS`) (`Sprint 3`)

> **النطاق:** واجهة المستخدم الثنائية اللغة (**العربية RTL** و**الإنجليزية LTR**) في [`frontend/`](../frontend/)  
> **الحالة:** مُنفّذ ومبني ومفحوص (`npm run lint` و`npm run build` بدون أخطاء أو تحذيرات)

---

## 1. ما هو السبرنت الثالث؟ (الهدف والحدود)

يبني **السبرنت الثالث** واجهة المستخدم التفاعلية لـ **SheetFlow AI** فوق الباك-إند المكتمل من [دليل السبرنت الأول](./sprint-1-guide.md) و[دليل السبرنت الثاني](./sprint-2-guide.md)، مع الالتزام الصارم بمسار الـ 5 خطوات وقواعد إتاحة الوصول في [ui-ux.md](./ui-ux.md) و[user-flow.md](./user-flow.md):

- **ما تم بناؤه في السبرنت 3:**
  1. **تهيئة Next.js (App Router) + TypeScript + Tailwind CSS:** مساحة عمل لمستخدم واحد فقط (بدون شاشات تسجيل أو لوحات متعددة المستخدمين).
  2. **دعم ثنائي اللغة (RTL / LTR):** تبديل فوري بين العربية (`dir="rtl"`) والإنجليزية (`dir="ltr"`) عبر [`i18n.ts`](../frontend/src/lib/i18n.ts) ومزامنة `document.documentElement`.
  3. **عميل API موحّد ومطبّق للأنواع (`API-02`):** ربط كامل مع جميع نقاط نهاية الباك-إند الثماني في [`api-client.ts`](../frontend/src/lib/api-client.ts) بما يشمل فك غلاف `{ templates }` في `GET /api/templates` ومعالجة الأخطاء المهيكلة.
  4. **مكونات المسار الخماسي (`FE-01`–`FE-07`):**
     - رفع CSV وعرض الأعمدة وأنواعها المستنتجة وعينة البيانات (`CsvUploadPanel`).
     - إدخال التعليمات بالذكاء الاصطناعي مع بطاقة التوضيح (`needs_clarification`)، تنبيه العمليات غير المدعومة (`unsupported`)، والصمود عند انقطاع الخدمة (`503 LLM_UNAVAILABLE`) مع الإبقاء على الملف في الجلسة (`InstructionPanel`).
     - محرر الخطوات لتفعيل/تعطيل، تعديل، حذف، وإعادة ترتيب الخطوات مع إعادة الحساب الفوري من البيانات الأصلية (`StepEditor`).
     - مقارنة قبل وبعد التنفيذ (`Side-by-Side` أو تبويب) وإبراز أخطاء الخطة نصياً برقم الخطوة واسم العمود (`ComparisonPreview`).
     - حفظ وتطبيق القوالب المحفوظة بدون استدعاء LLM (`0 LLM calls`) مع نافذة ربط الأعمدة للجلسة فقط عند `409 COLUMN_MAPPING_REQUIRED` (`TemplatesPanel`).
     - تصدير ملف CSV مستقل مع تعطيل التصدير عند وجود أخطاء، ونافذة تأكيد صريحة عند تصفية جميع الصفوف (`ExportConfirmDialog`).
  5. **ملفات تجريبية جاهزة:** [`samples/orders-sample.csv`](../samples/orders-sample.csv) و[`samples/orders-renamed-sample.csv`](../samples/orders-renamed-sample.csv).

---

## 2. مسار التدفق والمكونات

```mermaid
flowchart TD
    PAGE["page.tsx (Workspace State)"] --> HDR["HeaderBar (AR/EN Toggle + 5-Step Bar)"]
    PAGE --> UP["CsvUploadPanel (F01: Upload & Schema)"]
    PAGE --> INS["InstructionPanel (F02: AI + Clarification + 503 Fallback)"]
    PAGE --> TPL["TemplatesPanel (F07: Save / Apply + Session Mapping Modal)"]
    PAGE --> EDT["StepEditor (F04: Toggle / Edit / Reorder)"]
    PAGE --> PREV["ComparisonPreview (F05: Before/After + Text Errors)"]
    PAGE --> EXP["ExportConfirmDialog (F06: Independent CSV + Zero-Row Confirm)"]
```

---

## 3. بنية الملفات ووظيفة كل جزء

### أ. التهيئة والإعدادات الأساسية
| الملف | الوظيفة |
| :--- | :--- |
| [`frontend/package.json`](../frontend/package.json) | اعتماديات Next.js (`14.2.21`) وReact (`18.3.1`) وTailwind CSS (`3.4.17`) و`lucide-react`. |
| [`frontend/tsconfig.json`](../frontend/tsconfig.json) | إعدادات TypeScript الصارمة ومسار الاختصار `@/*`. |
| [`frontend/tailwind.config.ts`](../frontend/tailwind.config.ts) | إعدادات Tailwind وربط خطي `IBM Plex Sans Arabic` و`Inter`. |
| [`frontend/next.config.mjs`](../frontend/next.config.mjs) | إعدادات Next.js (`reactStrictMode: true`). |
| [`frontend/.eslintrc.json`](../frontend/.eslintrc.json) | إعدادات ESLint (`next/core-web-vitals`). |
| [`frontend/.env.example`](../frontend/.env.example) | نموذج متغير البيئة `NEXT_PUBLIC_API_URL=http://localhost:3001/api`. |
| [`frontend/src/app/layout.tsx`](../frontend/src/app/layout.tsx) | تهيئة الخطوط العربية والإنجليزية والاتجاه الافتراضي `dir="rtl"`. |
| [`frontend/src/app/globals.css`](../frontend/src/app/globals.css) | استيراد طبقات Tailwind وتنسيقات الخلفية الأساسية. |

### ب. الأنواع، الترجمة، وعميل الـ API
| الملف | الوظيفة |
| :--- | :--- |
| [`frontend/src/lib/types.ts`](../frontend/src/lib/types.ts) | تعريفات TypeScript المطابقة للباك-إند (`UploadSessionResponse`, `OperationStep`, `InterpretResponse`, `PreviewResult`, `TemplateRecord`, `SheetFlowApiErrorPayload`). |
| [`frontend/src/lib/api-client.ts`](../frontend/src/lib/api-client.ts) | عميل REST المطبّق لـ `NEXT_PUBLIC_API_URL` مع `ApiError` لتحليل أخطاء الباك-إند. |
| [`frontend/src/lib/i18n.ts`](../frontend/src/lib/i18n.ts) | قاموس الترجمة الكامل (`ar` / `en`) ودالة `formatApiError` لإظهار رقم الخطوة واسم العمود نصياً. |

### ج. مكونات الواجهة (`frontend/src/components/`) و[`page.tsx`](../frontend/src/app/page.tsx)
| الملف | الوظيفة |
| :--- | :--- |
| [`frontend/src/components/HeaderBar.tsx`](../frontend/src/components/HeaderBar.tsx) | العنوان، شارة الخصوصية (`0%` صفوف للذكاء الاصطناعي)، شريط الـ 5 خطوات، زر `AR/EN`، وزر `جلسة جديدة`. |
| [`frontend/src/components/CsvUploadPanel.tsx`](../frontend/src/components/CsvUploadPanel.tsx) | منطقة السحب والإفلات، عرض أسماء الأعمدة وأنواعها (`text` / `number`)، وعينة الصفوف الأولى. |
| [`frontend/src/components/InstructionPanel.tsx`](../frontend/src/components/InstructionPanel.tsx) | مربع التعليمات، بطاقة التوضيح، تنبيه العمليات غير المدعومة، وحالة الطوارئ عند انقطاع LLM (`503`). |
| [`frontend/src/components/StepEditor.tsx`](../frontend/src/components/StepEditor.tsx) | إدارة الخطوات (تفعيل/تعطيل، تحريك لأعلى/أسفل، تعديل المعاملات، حذف) مع عرض تأثير كل خطوة. |
| [`frontend/src/components/ComparisonPreview.tsx`](../frontend/src/components/ComparisonPreview.tsx) | جدول مقارنة `قبل` و`بعد`، عرض القيم المخالفة (`offendingValues`)، وتنبيه `0` صف متبقٍ. |
| [`frontend/src/components/TemplatesPanel.tsx`](../frontend/src/components/TemplatesPanel.tsx) | قائمة القوالب، نافذة حفظ القالب، ونافذة ربط الأعمدة المؤقتة للجلسة عند `409 COLUMN_MAPPING_REQUIRED`. |
| [`frontend/src/components/ExportConfirmDialog.tsx`](../frontend/src/components/ExportConfirmDialog.tsx) | زر التصدير المعطّل عند وجود أخطاء، ونافذة التأكيد لتصدير العناوين فقط (`confirmEmpty=true`). |
| [`frontend/src/app/page.tsx`](../frontend/src/app/page.tsx) | منسّق حالة الجلسة والخطوات وربط جميع المكونات بتدفق الـ 5 خطوات. |

---

## 4. ربط نقاط النهاية مع الباك-إند

| Endpoint | الدالة في [`api-client.ts`](../frontend/src/lib/api-client.ts) | الاستخدام في الواجهة |
| :--- | :--- | :--- |
| `POST /api/sessions/upload` | `uploadCsv(file)` | رفع ملف CSV وتهيئة الجلسة |
| `DELETE /api/sessions/:sessionId` | `deleteSession(sessionId)` | إنهاء الجلسة عند الضغط على `جلسة جديدة` أو استبدال الملف |
| `POST /api/sessions/:sessionId/interpret` | `interpretInstruction(sessionId, instruction)` | إرسال التعليمة وأسماء/أنواع الأعمدة فقط (`0%` صفوف) |
| `POST /api/sessions/:sessionId/preview` | `previewPlan(sessionId, operations)` | التحقق وإعادة الحساب الحتمي عند أي تعديل أو إعادة ترتيب |
| `GET /api/sessions/:sessionId/export` | `exportCsv(sessionId, confirmEmpty)` | تنزيل ملف CSV مستقل مع دعم `?confirmEmpty=true` |
| `GET /api/templates` | `listTemplates()` | جلب القوالب المحفوظة من PostgreSQL |
| `POST /api/templates` | `createTemplate(payload)` | حفظ الخطوات الفعّالة كقالب (بدون بيانات ملفات) |
| `POST /api/templates/:templateId/apply` | `applyTemplate(templateId, sessionId, columnMapping)` | تطبيق القالب بدون LLM مع دعم ربط الأعمدة للجلسة |

---

## 5. التحقق والتشغيل

### أوامر الفحص والبناء (من داخل `frontend/`)
```powershell
npm run lint    # نجح بدون أي أخطاء أو تحذيرات
npm run build   # نجح بناء الإنتاج وتدقيق الأنواع
```

### التشغيل المحلي الكامل
1. تشغيل الباك-إند من `backend/`:
   ```powershell
   npm run start:dev
   ```
2. تشغيل الواجهة الأمامية من `frontend/`:
   ```powershell
   npm run dev
   ```
3. فتح `http://localhost:3000` وتجربة الملفات الجاهزة في [`samples/`](../samples/).
