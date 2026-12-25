# Development Tasks & Execution Plan — SheetFlow AI

> **Document Status:** MVP Complete (All MVP Tasks Verified & Deployed)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), [architecture.md](./architecture.md), [database.md](./database.md), [api.md](./api.md), and [sprint-1-guide.md](./sprint-1-guide.md)–[sprint-4-guide.md](./sprint-4-guide.md)  
> **Rule Compliance:** All checkboxes reflect completed, verified MVP work.

---

## 1. Development Phases

| Phase | Name | Goal / Outcome | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | API Contract & Remaining Decisions | `docs/api.md` approved; Gemini, `5 MB` CSV limit, `UUID` + `UNIQUE`, and Neon/Render/Vercel confirmed. | **Done** |
| **Phase 1** | Backend Core & Operations Engine (NestJS) | CSV parser, session memory store, plan validator, and 6 independent deterministic operations. | **Done** |
| **Phase 2** | Database & Template Persistence (PostgreSQL) | `templates` table on Neon, CRUD, compatibility checker, and session-only column mapping. | **Done** |
| **Phase 3** | AI Engine Integration (Language Model) | Schema-only (0% rows) Gemini adapter for Arabic/English + clarification & outage handling. | **Done** |
| **Phase 4** | Frontend Workspace (Next.js + Tailwind) | Bilingual RTL/LTR UI: upload, prompt/template, step editor, comparison preview, export. | **Done** |
| **Phase 5** | Security, Testing & MVP Release | 38 passing backend tests, frontend lint/build clean, live deployment on Render + Vercel + Neon. | **Done** |

---

## 2. Frontend Tasks (Next.js + Tailwind CSS)

- [x] **FE-01:** Initialize Next.js + Tailwind CSS app with Arabic (RTL) and English (LTR) support (`HeaderBar`, `i18n.ts`).
- [x] **FE-02:** Build CSV upload & sample preview view (`CsvUploadPanel`, `F01`).
- [x] **FE-03:** Build natural-language instruction input & clarification UI (`InstructionPanel`, `F02`).
- [x] **FE-04:** Build interactive step editor (`StepEditor`, `F04`).
- [x] **FE-05:** Build before/after comparison & per-step impact view (`ComparisonPreview`, `F05`).
- [x] **FE-06:** Build CSV export & zero-rows confirmation dialog (`ExportConfirmDialog`, `F06`).
- [x] **FE-07:** Build saved templates UI & session-only column remapping prompt (`TemplatesPanel`, `F07`).

---

## 3. Backend Tasks (NestJS)

- [x] **BE-01:** Initialize NestJS service & temporary session memory manager (`SessionService`).
- [x] **BE-02:** Implement CSV import & inspection service (`CsvService`, `F01`).
- [x] **BE-03:** Implement plan validator & conflict detector (`PlanValidatorService`, `F03`).
- [x] **BE-04:** Implement CSV export generator (`CsvService.stringifyCsv`, `F06`).

---

## 4. Database Tasks (PostgreSQL)

- [x] **DB-01:** Set up Neon PostgreSQL connection & `templates` table migration (`DatabaseService`).
- [x] **DB-02:** Implement template repository & compatibility checker (`TemplatesService`, `F07`).

---

## 5. AI Engine Tasks (Language Model)

- [x] **AI-01:** Implement Google Gemini adapter (`AiService` / `GeminiLlmGateway`, 0% data rows).
- [x] **AI-02:** Implement Arabic/English structured JSON plan parsing & ambiguity detection (`F02`).
- [x] **AI-03:** Implement LLM outage fallback handling (`503 LLM_UNAVAILABLE` retaining session CSV).

---

## 6. File Processing Tasks (6 Core Operations)

- [x] **FP-01:** Implement `trim` operation (`trim.operation.ts`).
- [x] **FP-02:** Implement `filter` (`keep` / `exclude`) operation (`filter.operation.ts`).
- [x] **FP-03:** Implement `deduplicate` operation (`deduplicate.operation.ts`).
- [x] **FP-04:** Implement `sort` (`sort_text` / `sort_numeric`) operation (`sort.operation.ts`).
- [x] **FP-05:** Implement `rename_column` operation (`rename-column.operation.ts`).
- [x] **FP-06:** Implement `delete_column` operation (`delete-column.operation.ts`).
- [x] **FP-07:** Implement extensible operation registry (`OperationRegistry`).

---

## 7. API Integration Tasks

- [x] **API-01:** Create and approve `api.md` specification.
- [x] **API-02:** Wire Next.js frontend to NestJS REST endpoints (`api-client.ts`).

---

## 8. Security Tasks

- [x] **SEC-01:** Enforce 0% data rows sent to Language Model.
- [x] **SEC-02:** Enforce no arbitrary code execution (6 predefined operations only).
- [x] **SEC-03:** Enforce session memory isolation & cleanup.
- [x] **SEC-04:** Configure secret management (`.env` gitignored) & upload limits (`5 MB`).

---

## 9. Testing Tasks

- [x] **TEST-01:** Write 18 unit test cases (`test/operations.spec.ts`).
- [x] **TEST-02:** Write plan validation & AI boundary tests (`test/ai-interpret.spec.ts`, `test/templates.spec.ts`).
- [x] **TEST-03:** Execute core acceptance test cases (`test/acceptance.spec.ts` + live verification).
- [x] **TEST-04:** Run performance benchmark (`5,000 × 10 ≤ 3s` in `test/acceptance.spec.ts`).

---

## 10. Deployment Tasks

- [x] **DEP-01:** Confirm hosting environment (Render + Vercel + Neon).
- [x] **DEP-02:** Configure production env vars (`CORS_ORIGIN`, `DATABASE_URL`, `GEMINI_API_KEY`, `NEXT_PUBLIC_API_URL`) and deploy MVP (`https://sheetflow-ai-pi.vercel.app/`).

---

## 11. Dependencies

All Phase 0 – Phase 5 dependencies have been resolved and completed.

---

## 12. Acceptance Criteria

1. `backend/` `npm run build` and `npm test` pass (**5/5 suites, 38/38 tests**).
2. `frontend/` `npm run lint` and `npm run build` pass cleanly.
3. Live production deployment on Vercel (`https://sheetflow-ai-pi.vercel.app/`) and Render (`https://sheetflow-ai-backend.onrender.com`) verified.

---

## 13. Development Checklist

- [x] **CHK-01:** `api.md` created and approved (`API-01`).
- [x] **CHK-02:** Technical decisions (`UUID` + `UNIQUE`, Gemini, `5 MB`, Render/Vercel/Neon) confirmed.
- [x] **CHK-03:** Phases 1–4 implemented with zero out-of-scope features.
- [x] **CHK-04:** All unit, acceptance, security, and performance tests verified.
- [x] **CHK-05:** MVP deployed and verified in production (`DEP-02`).
