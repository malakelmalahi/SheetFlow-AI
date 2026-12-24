# Development Tasks & Execution Plan — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), [architecture.md](./architecture.md), [database.md](./database.md), [user-flow.md](./user-flow.md), [ui-ux.md](./ui-ux.md), [ai-engine.md](./ai-engine.md), [security.md](./security.md), and [README.md](../README.md)  
> **Rule Compliance:** Small, outcome-driven tasks using Markdown checkboxes, prioritized for MVP (`P0` before `P1`) with no out-of-scope features.

---

## 1. Development Phases

| Phase | Name | Goal / Outcome | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | API Contract & Remaining Decisions | Create `api.md` and confirm LLM provider, hosting, and max file size (`ARCH-OQ-01`–`03`). | Ready to Start |
| **Phase 1** | Backend Core & Operations Engine (NestJS) | CSV parser, session memory store, plan validator, and 6 independent deterministic operations. | Pending |
| **Phase 2** | Database & Template Persistence (PostgreSQL) | `templates` table, CRUD, compatibility checker, and session-only column mapping. | Pending |
| **Phase 3** | AI Engine Integration (Language Model) | Schema-only (0% rows) NLU adapter for Arabic/English + clarification & outage handling. | Pending |
| **Phase 4** | Frontend Workspace (Next.js + Tailwind) | Bilingual RTL/LTR UI: upload, prompt/template, step editor, comparison preview, export. | Pending |
| **Phase 5** | Security, Testing & MVP Release | 18 operation unit tests, 6 acceptance scenarios, performance check (≤ 3s), and deployment. | Pending |

---

## 2. Frontend Tasks (Next.js + Tailwind CSS)

- [ ] **FE-01:** Initialize Next.js + Tailwind CSS app with Arabic (RTL) and English (LTR) support — *Outcome:* Bilingual layout working on Chrome, Edge, and Firefox.
- [ ] **FE-02:** Build CSV upload & sample preview view (`F01`) — *Outcome:* Displays headers, row count, sample rows, and clear errors for unreadable/empty/duplicate-header files.
- [ ] **FE-03:** Build natural-language instruction input & clarification UI (`F02`) — *Outcome:* Accepts Arabic/English text and displays targeted clarifying questions when ambiguous.
- [ ] **FE-04:** Build interactive step editor (`F04`) — *Outcome:* Users can edit step settings, enable/disable, and reorder steps with immediate preview recalculation.
- [ ] **FE-05:** Build before/after comparison & per-step impact view (`F05`) — *Outcome:* Shows original vs. processed table, excluded row counts, and modified values per step.
- [ ] **FE-06:** Build CSV export & zero-rows confirmation dialog (`F06`) — *Outcome:* Downloads independent CSV matching last approved preview; blocks export on invalid plan.
- [ ] **FE-07:** Build saved templates UI & session-only column remapping prompt (`F07`) — *Outcome:* Save named template, list/run templates, and map renamed columns for current session.

---

## 3. Backend Tasks (NestJS)

- [ ] **BE-01:** Initialize NestJS service & temporary session memory manager — *Outcome:* Session-scoped storage holds original CSV rows and previews; clears on session end.
- [ ] **BE-02:** Implement CSV import & inspection service (`F01`) — *Outcome:* Preserves IDs as text (leading zeros), rejects empty/duplicate-header files, infers column types.
- [ ] **BE-03:** Implement plan validator & conflict detector (`F03`) — *Outcome:* Enforces 6-operation allowlist, tracks renames/deletions, stops at invalid column references.
- [ ] **BE-04:** Implement CSV export generator (`F06`) — *Outcome:* Generates independent CSV matching last approved preview without altering original session copy.

---

## 4. Database Tasks (PostgreSQL)

- [ ] **DB-01:** Set up PostgreSQL connection & `templates` table migration — *Outcome:* Table with `id`, `name`, `operations_json`, `required_columns_json`, `created_at` ([database.md](./database.md)).
- [ ] **DB-02:** Implement template repository & compatibility checker (`F07`) — *Outcome:* Saves/loads templates with 0% file data and detects reordered/renamed/extra columns.

---

## 5. AI Engine Tasks (Language Model)

- [ ] **AI-01:** Implement Language Model adapter (`ARCH-OQ-03`) — *Outcome:* Sends **only** instruction, column names, and inferred types (**0% data rows**).
- [ ] **AI-02:** Implement Arabic/English structured JSON plan parsing & ambiguity detection (`F02`) — *Outcome:* Returns `operations` JSON or targeted clarifying question.
- [ ] **AI-03:** Implement LLM outage fallback handling — *Outcome:* Retains CSV in session memory on failure and allows retry or running a saved template.

---

## 6. File Processing Tasks (6 Core Operations)

- [ ] **FP-01:** Implement `trim` operation — *Outcome:* Trims leading/trailing spaces in target column while keeping internal spaces.
- [ ] **FP-02:** Implement `filter` (`keep` / `exclude`) operation — *Outcome:* Text equality and numeric comparison filtering.
- [ ] **FP-03:** Implement `deduplicate` operation — *Outcome:* Compares non-empty values in target column, keeping `first` or `last`.
- [ ] **FP-04:** Implement `sort` (`sort_text` / `sort_numeric`) operation — *Outcome:* Stable ascending/descending sort preserving order of equal values.
- [ ] **FP-05:** Implement `rename_column` operation — *Outcome:* Rejects empty/duplicate names; updates column name for subsequent steps.
- [ ] **FP-06:** Implement `delete_column` operation — *Outcome:* Removes column while preventing deletion of the last remaining column.
- [ ] **FP-07:** Implement extensible operation registry — *Outcome:* Each of the 6 operations is independent; new operations can be added without modifying core 6 logic.

---

## 7. API Integration Tasks

- [ ] **API-01:** Create and approve `api.md` specification — *Outcome:* Confirmed NestJS REST endpoints for upload, interpret, preview, export, and templates.
- [ ] **API-02:** Wire Next.js frontend to NestJS REST endpoints — *Outcome:* End-to-end integration matching `api.md` and `user-flow.md`.

---

## 8. Security Tasks

- [ ] **SEC-01:** Enforce 0% data rows sent to Language Model — *Outcome:* Verified payload inspection shows only instruction + column names/types.
- [ ] **SEC-02:** Enforce no arbitrary code execution — *Outcome:* Server runs only the 6 predefined operations (`FP-01`–`FP-06`).
- [ ] **SEC-03:** Enforce session memory isolation & cleanup — *Outcome:* Session data removed on session end; templates store zero file rows.
- [ ] **SEC-04:** Configure secret management & upload limits (`ARCH-OQ-02`) — *Outcome:* API keys/DB credentials in env vars; oversized CSVs rejected safely.

---

## 9. Testing Tasks

- [ ] **TEST-01:** Write 18 unit test cases (3 per core operation across `FP-01`–`FP-06`) — *Outcome:* All 18 operation tests pass deterministically.
- [ ] **TEST-02:** Write plan validation & AI boundary tests (`F03`, `SEC-01`) — *Outcome:* Unsupported ops, deleted-column refs, and ambiguous prompts handled properly.
- [ ] **TEST-03:** Execute all 6 core acceptance test cases ([mvp.md](./mvp.md#9-acceptance-criteria)) — *Outcome:* Orders scenario, order-sensitivity, invalid ref, out-of-scope, template reuse (no LLM), and LLM outage all pass.
- [ ] **TEST-04:** Run performance benchmark — *Outcome:* 3 steps on 5,000 rows × 10 columns previewed in ≤ 3 seconds (excluding LLM time).

---

## 10. Deployment Tasks

- [ ] **DEP-01:** Confirm hosting environment (`ARCH-OQ-01`) — *Outcome:* Approved target for Next.js, NestJS, and PostgreSQL.
- [ ] **DEP-02:** Configure production env vars (DB URL, LLM key) and deploy MVP — *Outcome:* Smoke tests pass in target environment.

---

## 11. Dependencies

```mermaid
flowchart TD
    P0["Phase 0: api.md & Open Config (ARCH-OQ-01..03)"] --> BE01["BE-01/02: NestJS & CSV Parser"]
    P0 --> DB01["DB-01: PostgreSQL templates Table"]
    P0 --> FE01["FE-01: Next.js + Tailwind RTL/LTR"]

    BE01 --> FP["FP-01..FP-07: 6 Core Operations"]
    FP --> BE03["BE-03: Plan Validator & Conflict Check"]
    BE03 --> BE04["BE-04: CSV Export"]
    DB01 --> DB02["DB-02: Template Compatibility"]

    P0 --> AI01["AI-01..AI-03: LLM Adapter (0% Rows)"]
    AI01 --> BE03

    BE04 --> API02["API-02: Frontend-Backend Wiring"]
    DB02 --> API02
    FE01 --> FE02["FE-02..FE-07: Workspace UI"] --> API02

    API02 --> TEST["TEST-01..TEST-04 (18 Unit + 6 Acceptance + 3s Perf)"]
    SEC["SEC-01..SEC-04"] --> TEST
    TEST --> DEP["DEP-01..DEP-02: MVP Release"]
```

---

## 12. Acceptance Criteria

1. All 18 operation unit tests (`TEST-01`) and 6 core acceptance scenarios (`TEST-03`) pass.
2. Performance meets ≤ 3 seconds for 3 steps on 5,000 rows × 10 columns (`TEST-04`).
3. 0% data rows sent to LLM, 0 code execution from LLM, and original CSV 100% unmodified.

---

## 13. Development Checklist

- [ ] **CHK-01:** `api.md` created and approved (`API-01`).
- [ ] **CHK-02:** Remaining technical decisions (`ARCH-OQ-01`–`03`, `DB-OQ-01`–`03`, `SEC-OQ-01`) confirmed.
- [ ] **CHK-03:** Phases 1–4 implemented with zero out-of-scope features.
- [ ] **CHK-04:** All unit, acceptance, security, and performance tests pass (`TEST-01`–`TEST-04`).
- [ ] **CHK-05:** MVP deployed and verified (`DEP-02`).
