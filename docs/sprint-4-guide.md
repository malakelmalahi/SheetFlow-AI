# دليل السبرنت الرابع — تأمين الإنتاج، الاختبار الشامل، والإطلاق (`Sprint 4`)

> **النطاق:** تهيئة الإنتاج (`CORS` / `PORT`)، الاختبارات الآلية والحية، والنشر المجاني على **Neon + Render + Vercel**  
> **الحالة:** مُكتمل ومُنشر على الإنتاج (`SheetFlow AI MVP`)

---

## 1. ملخص ما تم تنفيذه في السبرنت الرابع

يُنهي **السبرنت الرابع** مرحلة **SheetFlow AI MVP** عبر نقل التطبيق من البيئة المحلية إلى الإنتاج الكامل بدون تكلفة تشغيلية، مع التحقق من جميع سيناريوهات القبول والأمان:

1. **تأمين إعدادات الإنتاج (`backend/`):**
   - تحديث [`backend/src/main.ts`](../backend/src/main.ts) لقراءة متغير `CORS_ORIGIN` (قائمة نطاقات مفصولة بفواصل تدعم التطوير المحلي `http://localhost:3000` ونطاق الإنتاج على Vercel، مع قيمة افتراضية آمنة `http://localhost:3000`) وتثبيت المنفذ عبر `process.env.PORT || 3001`.
   - تحديث [`backend/.env.example`](../backend/.env.example) لتوثيق `CORS_ORIGIN=http://localhost:3000` إلى جانب `PORT` و`DATABASE_URL` و`GEMINI_API_KEY` و`GEMINI_MODEL`.
   - رفع التعديلات إلى GitHub على الفرع `main` (`25cda0e`).

2. **التحقق الآلي (`TEST-01`–`TEST-04`):**
   - **الباك-إند (`backend/`):** نجاح `npm run build` واجتياز جميع الاختبارات (**5/5 مجموعات**، **38/38 اختباراً**):
     - `test/operations.spec.ts`
     - `test/templates.spec.ts`
     - `test/ai-interpret.spec.ts`
     - `test/csv-session.spec.ts`
     - `test/acceptance.spec.ts`
   - **الواجهة الأمامية (`frontend/`):** نجاح `npm run lint` بدون أخطاء أو تحذيرات، ونجاح بناء الإنتاج `npm run build`.

3. **التحقق الحي وسيناريوهات القبول (`AT-01`–`AT-06`):**
   - التحقق في المتصفح من تبديل اللغة والاتجاه بين **العربية (`dir="rtl"`)** و**الإنجليزية (`dir="ltr"`)**.
   - التحقق الحي عبر نقاط نهاية الـ API مع Gemini وNeon PostgreSQL من:
     - **AT-01:** تفسير التعليمات العربية إلى عمليات (`exclude -> deduplicate -> sort_numeric`).
     - **AT-03:** اكتشاف حذف عمود مستخدم لاحقاً (`INVALID_COLUMN_REFERENCE`) ومنع التصدير (`PLAN_HAS_ERRORS`).
     - **AT-04:** رفض العمليات خارج النطاق (`status: unsupported`) برسالة واضحة بدون تنفيذ جزئي.
     - **AT-05:** حفظ القوالب في Neon PostgreSQL وتطبيقها على [`orders-renamed-sample.csv`](../samples/orders-renamed-sample.csv) مع طلب ربط الأعمدة للجلسة (`409 COLUMN_MAPPING_REQUIRED`) بدون استدعاء LLM.
     - **حارس الصفوف الصفرية:** منع التصدير الفارغ (`409 EMPTY_EXPORT_CONFIRMATION_REQUIRED`) حتى تمرير `?confirmEmpty=true`.

4. **النشر المجاني واختبار الدخان الحي (`DEP-01`, `DEP-02`):**
   - نشر الباك-إند على **Render**، والواجهة الأمامية على **Vercel**، مع ربط قاعدة بيانات **Neon PostgreSQL**.
   - التحقق الحي من الإنتاج: استجابة Vercel بحالة `200 OK`، وترويسة `access-control-allow-origin: https://sheetflow-ai-pi.vercel.app` من Render، ونجاح رفع وحذف جلسة CSV وقراءة القوالب من Neon.

---

## 2. بنية النشر وروابط الإنتاج

```mermaid
flowchart LR
    U["المستخدم (المتصفح)"] -->|"HTTPS"| FE["Vercel — Next.js\nsheetflow-ai-pi.vercel.app"]
    FE -->|"NEXT_PUBLIC_API_URL\nHTTPS + CORS"| BE["Render — NestJS\nsheetflow-ai-backend.onrender.com"]
    BE -->|"0% صفوف (Schema فقط)"| LLM["Google Gemini API"]
    BE -->|"القوالب فقط (SSL)"| DB[("Neon PostgreSQL")]
```

| المكون | المنصة | الرابط / المرجع |
| :--- | :--- | :--- |
| **الواجهة الأمامية** | Vercel | `https://sheetflow-ai-pi.vercel.app/` |
| **الباك-إند (API)** | Render (`Free`) | `https://sheetflow-ai-backend.onrender.com` |
| **قاعدة البيانات** | Neon PostgreSQL | عبر `DATABASE_URL` (`?sslmode=require`) |
| **المستودع** | GitHub (`main`) | `https://github.com/malakelmalahi/SheetFlow-AI.git` |

---

## 3. إعدادات النشر المعتمدة

### أ. خدمة الباك-إند على Render (`sheetflow-ai-backend`)
- **Root Directory:** `backend`
- **Runtime:** `Node`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm run start:prod`
- **Environment Variables:**
  - `DATABASE_URL` = رابط اتصال Neon PostgreSQL (`?sslmode=require`)
  - `GEMINI_API_KEY` = مفتاح Google Gemini API
  - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
  - `CORS_ORIGIN` = `http://localhost:3000,https://sheetflow-ai-pi.vercel.app`

> **ملاحظة تشغيلية:** الخطة المجانية على Render تدخل في وضع السكون بعد 15 دقيقة من عدم النشاط، لذا قد يستغرق أول طلب بعد الخمول ~30–50 ثانية لإيقاظ الخدمة، وبعدها تستجيب الطلبات بشكل فوري.

### ب. مشروع الواجهة الأمامية على Vercel (`sheetflow-ai`)
- **Root Directory:** `frontend`
- **Framework Preset:** `Next.js`
- **Environment Variable:**
  - `NEXT_PUBLIC_API_URL` = `https://sheetflow-ai-backend.onrender.com/api`

---

## 4. التحقق السريع بعد أي تحديث مستقبلي

1. دفع التعديلات إلى `main` على GitHub يفعّل إعادة النشر التلقائي على Render وVercel.
2. فحص استجابة الباك-إند وCORS:
   ```powershell
   curl.exe -s -D - -o NUL -X OPTIONS -H "Origin: https://sheetflow-ai-pi.vercel.app" -H "Access-Control-Request-Method: POST" "https://sheetflow-ai-backend.onrender.com/api/templates"
   ```
3. فتح `https://sheetflow-ai-pi.vercel.app/` وتجربة رفع [`samples/orders-sample.csv`](../samples/orders-sample.csv).
