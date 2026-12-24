# Testing Strategy & Test Plan — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), [architecture.md](./architecture.md), [database.md](./database.md), [ai-engine.md](./ai-engine.md), [security.md](./security.md), and [tasks.md](./tasks.md)  
> **Rule Compliance:** No tests are claimed to have passed yet (code is not implemented). All test cases trace directly to `F01`–`F07`, the 6 core operations, non-functional targets, and the 6 core acceptance scenarios.

---

## 1. Testing Strategy

- **Current Execution Status:** **0 tests executed** (documentation phase).
- **Mandatory Coverage Targets:**
  - **18 Operation Unit Tests (`TEST-01`):** 3 independent test cases for each of the 6 core operations.
  - **6 Core Acceptance Scenarios (`TEST-03`):** Directly verifying the MVP scenarios from the project analysis.
  - **Performance Benchmark (`TEST-04`):** 3 steps on 5,000 rows × 10 columns in ≤ 3 seconds (excluding LLM response time).

---

## 2. Unit Testing (18 Operation Tests + Validation)

| Test Group | Operation / Module | Requirement Ref | Minimum Cases (3 per Op) | Status |
| :--- | :--- | :--- | :--- | :--- |
| `UT-TRIM-1..3` | Trim Whitespace | `FP-01` | Leading/trailing spaces removed; internal spaces kept; empty/non-string safe | Not Executed |
| `UT-FILT-1..3` | Filter (`keep`/`exclude`) | `FP-02` | Text equality; numeric comparison; all-rows-filtered detection | Not Executed |
| `UT-DEDUP-1..3` | Deduplicate | `FP-03` | Keep `first`; keep `last`; ignore empty values in comparison column | Not Executed |
| `UT-SORT-1..3` | Sort | `FP-04` | Text asc/desc; numeric asc/desc; stable order for equal values | Not Executed |
| `UT-REN-1..3` | Rename Column | `FP-05` | Valid rename used by next steps; reject empty name; reject duplicate name | Not Executed |
| `UT-DEL-1..3` | Delete Column | `FP-06` | Valid column deleted; prevent deleting last remaining column; conflict detection | Not Executed |

---

## 3. Integration Testing

- **NestJS ↔ PostgreSQL (`DB-02`):** Save template (`id`, `name`, `operations_json`, `required_columns_json`, `created_at`), verify 0% file rows stored, verify compatibility check on reordered/renamed/extra columns.
- **NestJS ↔ LLM Adapter (`AI-01`):** Verify payload contains **only** instruction, column names, and inferred types (0% data rows).

---

## 4. API Testing

- **Status:** Pending creation of `api.md` (`API-01`).
- Will cover upload (`F01`), interpret (`F02`), validate/preview (`F03`–`F05`), export (`F06`), and templates (`F07`).

---

## 5. File Upload Testing

| Test ID | Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| `FU-01` | Valid CSV with leading-zero IDs (e.g., `00123`) | Headers, row count, and sample shown; IDs preserved as text | Not Executed |
| `FU-02` | Empty CSV file | Rejected with clear error; returns to upload (`F01`) | Not Executed |
| `FU-03` | CSV with duplicate column headers | Rejected with clear error; returns to upload (`F01`) | Not Executed |
| `FU-04` | Unreadable / corrupted CSV | Clear error message; returns to upload | Not Executed |

---

## 6. Data Processing Testing

- Verify **immutability**: Original session data is 100% unchanged across repeated previews and step reordering (`F04`).
- Verify **determinism**: Identical CSV + identical steps always produce identical output and row order.
- Verify **performance**: 3 steps on 5,000 rows × 10 columns complete preview in ≤ 3 seconds (excluding LLM time).

---

## 7. AI Interpretation Testing

- **Bilingual NLU (`F02`):** Arabic and English instructions map accurately to the 6 operations.
- **Ambiguity Handling:** Prompt `"احذف المكرر"` (without column/keep rule) returns targeted clarifying question instead of guessing.
- **Unsupported Request:** Out-of-scope operation returns clear explanation without silent partial execution.

---

## 8. Output Validation

- Exported CSV matches the last approved preview (`F06`).
- Original file remains untouched.
- If filtering removes all rows, export requires explicit user confirmation before downloading a headers-only CSV.

---

## 9. Security Testing

- **0% Data Row Exposure (`SEC-01`):** Inspect outbound LLM requests to confirm zero CSV rows are transmitted.
- **No Code Execution (`SEC-02`):** Confirm malformed/adversarial LLM outputs cannot execute code on NestJS.
- **Session Isolation (`SEC-03`):** Session data is cleared on session end and never persisted in PostgreSQL `templates`.

---

## 10. Error Handling Testing

- **Error Message Clarity:** Text error identifies exact column and step without relying on color alone.
- **LLM Outage:** Uploaded file stays in session memory; user can retry or run a saved template.
- **Incompatible Value Types:** Offending values are highlighted when running a step/template.

---

## 11. Edge Cases

- Reordered columns in a new CSV with a saved template (must succeed by column name).
- Renamed column in a new CSV with a saved template (must pause for session-only mapping).
- Extra column in a new CSV (must remain in output unless deleted).
- Attempting to delete the last remaining column (must be blocked).

---

## 12. Acceptance Testing (6 Core Confirmed Scenarios)

| ID | Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| `AT-01` | **Orders Scenario** (5 rows: exclude cancelled → deduplicate `order_id` first → sort `amount` desc) | Orders remain: `103` (200), `101` (120), `102` (90) | Not Executed |
| `AT-02` | **Order Sensitivity** (deduplicate before exclude cancelled) | Only 2 orders remain; UI shows which step excluded completed record `101` | Not Executed |
| `AT-03` | **Delete Column Used Later** | Plan stops at invalid reference; stale export is blocked | Not Executed |
| `AT-04` | **Out-of-Scope Operation** | Message explains unsupported operation; no silent partial execution | Not Executed |
| `AT-05` | **Compatible Template + New File** | Executes **without** calling LLM and shows preview of new file | Not Executed |
| `AT-06` | **Text-Interpretation Service Outage** | File remains in session; retry or saved template execution available | Not Executed |

---

## 13. Test Data Requirements

- **5-Row Orders Fixture:** Exact dataset from Section 3 of the project analysis (`101 ملغى 120`, `102 مكتمل 90`, `101 مكتمل 120`, `102 مكتمل 90`, `103 مكتمل 200`).
- **5,000-Row × 10-Column Synthetic CSV:** For the ≤ 3-second performance benchmark.
- **Edge Fixtures:** Empty CSV, duplicate-header CSV, leading-zero ID CSV, renamed-column CSV, and incompatible-type CSV.
