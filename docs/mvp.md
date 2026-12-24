# MVP Definition — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Source:** [requirements.md](./requirements.md)  
> **Rule Compliance:** Strictly scoped to the smallest useful product defined in the original project analysis. Post-MVP features are separated under [Future Improvements](#10-future-improvements).

---

## 1. MVP Overview

- **Project Name:** SheetFlow AI
- **MVP Objective:** Enable a single user to upload one CSV file per session, describe data-cleaning steps in Arabic or English, preview and adjust the ordered steps safely, export a clean independent CSV copy, and save/re-run the steps as a template without re-calling the AI model.
- **Workspace Scope:** Single-user workspace with no shared accounts and no external data source integrations.

---

## 2. MVP Goals

1. Eliminate repetitive manual spreadsheet cleaning for recurring CSV files.
2. Prevent data loss and step-ordering mistakes through step-by-step preview and conflict detection.
3. Deliver repeatable, deterministic execution via saved templates without requiring AI calls on subsequent compatible files.

---

## 3. Target Users

1. **Operations Employee / Reporting Officer:** Cleans recurring, similarly structured CSV reports and verifies row counts/samples before sharing.
2. **Small Business / E-commerce Store Owner:** Prepares sales, order, and customer CSV exports from different platforms without deep technical expertise.

---

## 4. Core Features

Mapped directly to [requirements.md](./requirements.md#6-functional-requirements):

- `F01` CSV File Import & Validation (headers, row count, sample, reject empty/duplicate headers).
- `F02` Natural Language Instruction Interpretation (Arabic & English) with ambiguity clarification.
- `F03` Execution Plan Validation & Conflict Detection.
- `F04` Interactive Step Editing, Disabling & Reordering with Live Recalculation.
- `F05` Before/After Comparison & Per-Step Impact Preview.
- `F06` Independent CSV Export (original untouched).
- `F07` Template Saving & Compatibility-Checked Reuse (no LLM call on compatible files).
- **6 Supported Operations:** Trim Whitespace, Filter (Keep/Exclude), Deduplicate (First/Last), Sort (Text/Numeric, Asc/Desc), Rename Column, Delete Column.

---

## 5. User Journey

1. **Upload CSV:** User uploads a single CSV file. Unreadable, empty, or duplicate-header files show an error and return to upload.
2. **Enter Instructions:** User writes cleaning instructions in Arabic or English. If ambiguous (e.g., "delete duplicates" without column/keep rule), the system asks a targeted clarifying question.
3. **Preview & Adjust:** System shows before/after comparison and row counts per step. User can edit, disable, or reorder steps; preview recalculates from the original data.
4. **Export & Save Template:** User downloads an independent CSV copy (with confirmation prompt if 0 rows remain) and optionally saves the active steps as a named template.
5. **Re-run Template:** On a future CSV file, user selects a saved template; compatibility is checked by column names (with session-only column remapping if needed) and executed without calling the LLM.

---

## 6. Features Included in MVP

| Feature ID | Requirement Ref | Feature Name | Why It Belongs in MVP |
| :--- | :--- | :--- | :--- |
| `MVP-01` | `F01` | Single CSV Import & Sample Preview | Required entry point to inspect data and catch malformed/duplicate-header files early. |
| `MVP-02` | `F02` | Arabic/English NLU & Ambiguity Clarification | Core value proposition: replaces manual formulas with natural language while preventing silent guesses. |
| `MVP-03` | `F03` | Plan Validation & Conflict Detection | Prevents invalid column references and unsupported operations before execution. |
| `MVP-04` | `F04`, `F05` | Step Editor & Before/After Preview | Essential for user trust and catching step-ordering bugs (e.g., deduplicate vs. filter). |
| `MVP-05` | `F06` | Independent CSV Export | Delivers the final clean artifact while keeping the original file 100% untouched. |
| `MVP-06` | `F07` | Saved Templates (PostgreSQL) | Delivers recurring time savings without re-invoking the AI model. |

---

## 7. Features Excluded from MVP

- Multi-file support (Excel, JSON, merge/compare, batch processing).
- External integrations (Google Drive, Google Sheets).
- PDF reports, code export, version history, or operation history logs.
- Undo/Redo and fuzzy duplicate matching.
- Date/currency/phone normalization, custom missing-value rules, column split/merge, and computed columns.

---

## 8. Priority Levels

| Priority | Label | Definition | Scope Mapping |
| :--- | :--- | :--- | :--- |
| **P0** | Must Have | Required for the smallest useful product; MVP cannot launch without it. | `F01`–`F06`, 6 core operations, privacy/safety constraints |
| **P1** | Should Have | Core to recurring-workflow value in MVP. | `F07` (Saved Templates & column-remapping prompt) |
| **P2** | Could Have | Desirable enhancement; deferred if schedule/risk requires. | None confirmed inside MVP |
| **W** | Won't Have (MVP) | Explicitly excluded from MVP and deferred to later releases. | All items in Section 7 & Section 10 |

---

## 9. Acceptance Criteria

MVP release readiness requires all 6 core acceptance scenarios from the project analysis to pass:
1. **Orders Scenario:** Input 5-row orders table + exclude cancelled → deduplicate `order_id` (first) → sort `amount` desc produces orders `103` (200), `101` (120), `102` (90).
2. **Order Sensitivity:** Reordering deduplicate before filter leaves 2 orders and clearly shows the step that excluded the completed record.
3. **Invalid Column Reference:** Deleting a column used in a later step stops the plan at the invalid reference and blocks exporting a stale result.
4. **Out-of-Scope Operation:** Requesting an unsupported operation displays a clear explanation without silent partial execution.
5. **Template Reuse:** Running a compatible saved template on a new file executes **without** calling the LLM and displays the new preview.
6. **LLM Outage Resilience:** If the text-interpretation service fails, the uploaded file remains in session and the user can retry or run a saved template.

---

## 10. Future Improvements

Explicitly deferred out of MVP scope:
- Excel (`.xlsx`) and JSON file support.
- Merging or comparing multiple files, and batch processing.
- Google Drive and Google Sheets integrations.
- PDF change reports, exporting steps as code, versioned templates, and operation history.
- Undo/Redo and fuzzy duplicate detection (handling typos).
- Format normalization (dates, currencies, phone numbers), custom missing-value rules, splitting/merging columns, and computed columns.

---

## 11. Open Questions

- Refer to `OQ-01`–`OQ-05` in [requirements.md](./requirements.md#12-open-questions).
- **MVP-Specific:** Confirm whether `F07` (Saved Templates) requires any user authentication or operates within a single-workspace/browser-session boundary (`ARCH-OQ-01` / `SEC-OQ-01`).
