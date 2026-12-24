# Requirements Specification — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Source:** SheetFlow AI Original Project Analysis (provided by user)  
> **Rule Compliance:** All requirements below are strictly derived from the confirmed project analysis. Unconfirmed or research-level items are tracked under [Open Questions](#12-open-questions).

---

## 1. Project Overview

- **Project Name:** SheetFlow AI
- **Description:** An intelligent web application that converts natural language descriptions (Arabic or English) into automated, ordered data processing steps. Users upload a data file, review and edit the impact of each step, download an independent processed copy, and save the steps as a reusable template for future files without calling the AI model again.
- **MVP Boundary:** Single CSV file per session, 6 specific processing operations, reviewable preview, saved templates, single-user workspace (no shared accounts or external data source integrations).

---

## 2. Problem Statement

Employees and business owners spend excessive time and effort cleaning recurring spreadsheets and repeating the same manual steps (such as deleting cancelled orders, removing duplicates, and sorting) in Excel or Google Sheets. Human errors, accidental changes to step order, and difficulty tracking edits lead to data loss or inaccurate results.

---

## 3. Proposed Solution

SheetFlow AI provides a single-user web workspace where users:
1. Upload a CSV file.
2. Describe the desired transformations in Arabic or English natural language.
3. Review a step-by-step preview showing row counts and before/after changes (with the original file untouched).
4. Edit, disable, or reorder steps and see recalculated results.
5. Export an independent CSV copy and optionally save the active steps as a reusable template that runs on future compatible files without invoking the AI model.

---

## 4. Target Users

| Persona | Profile | Pain Points | Goals |
| :--- | :--- | :--- | :--- |
| **Operations Employee / Reporting Officer** | Works with recurring tables of similar structure; manually re-applies rules to a file copy and checks row counts and sample values before sharing. | Repetitive manual work, risk of human error, hard-to-track edits. | Produce organized files faster with fewer errors. |
| **Small Business / E-commerce Store Owner** | Manages sales, orders, and customer data from multiple platforms without deep technical expertise. | Irregular data and inconsistent formats across exports. | Prepare clean data quickly and accurately without complex tools. |

---

## 5. User Needs

- Express data-cleaning steps in natural Arabic or English instead of complex spreadsheet formulas.
- Preview the exact impact of each step (and step ordering) before exporting.
- Keep the original file 100% unmodified.
- Reuse confirmed cleaning workflows on recurring files without repeating manual work or re-invoking AI.

---

## 6. Functional Requirements

| ID | Requirement | Testable Outcome |
| :--- | :--- | :--- |
| `F01` | **Import File** | Displays column headers, row count, and a data sample; rejects empty files or duplicate column headers. |
| `F02` | **Understand Instructions** | Converts natural-language description (Arabic or English) into an ordered list of steps; asks for clarification when a field or condition is ambiguous. |
| `F03` | **Validate Plan** | Rejects any unsupported operation or reference to an unavailable column, and detects potential conflicts (e.g., deleting a column used in a later step). |
| `F04` | **Edit Steps** | Allows editing step settings, disabling steps, or reordering steps, and recalculates the preview from the original data. |
| `F05` | **Compare Result** | Displays the table before and after processing, including excluded row counts and modified values per step. |
| `F06` | **Export** | Downloads an independent CSV copy matching the last approved preview without modifying the original file. |
| `F07` | **Save & Run Template** | Saves active steps under a user-defined name and validates compatibility against the next uploaded file before execution (without calling the LLM). |

### Supported Operations (MVP — 6 Operations)

1. **Trim Whitespace:** Remove leading and trailing spaces from text in a specified column while preserving internal spaces.
2. **Filter (Keep / Exclude):** Keep or exclude rows based on text equality or numeric comparison.
3. **Deduplicate:** Compare non-empty values in a specified column and keep either the first or last occurrence.
4. **Sort:** Sort text or numeric values ascending or descending while preserving the relative order of equal values.
5. **Rename Column:** Rename a column (rejecting empty or duplicate names) and use the new name in subsequent steps.
6. **Delete Column:** Remove a specified column while preventing deletion of the last remaining column.

---

## 7. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Performance** | Process and preview 3 steps on 5,000 rows and 10 columns within **3 seconds maximum** (excluding LLM response time). |
| **Privacy & Security** | **0%** of data rows are sent to the language model (only instructions, column names, and inferred types are sent); uploaded files are not stored in templates. |
| **Data Integrity** | ID values remain text to preserve leading zeros; original file is 100% unchanged; temporary session data is retained during the session on recoverable errors. |
| **Usability & Compatibility** | Arabic (RTL) and English UI; compatible with the latest 2 versions of Chrome, Edge, and Firefox; task completion within 5 main steps maximum; text error messages identify the column and step without relying on color alone. |
| **Repeatability & Maintainability** | Same file + same steps always yield identical results and order; architecture allows adding a new operation without modifying the logic of the 6 core operations; each operation is programmatically independent with 3 test cases each (18 total). |

---

## 8. User Stories

- **US-01:** As an Operations Employee, I want to upload a CSV file and see its headers, row count, and sample rows, so that I can verify the input before processing (`F01`).
- **US-02:** As a Small Business Owner, I want to describe cleaning steps in Arabic or English, so that I don't have to write complex formulas (`F02`).
- **US-03:** As an Operations Employee, I want to preview row counts and before/after changes for each step and reorder or disable steps, so that I can catch ordering mistakes before exporting (`F04`, `F05`).
- **US-04:** As a User, I want to download an independent CSV copy matching my approved preview, so that my original file remains untouched (`F06`).
- **US-05:** As an Operations Employee, I want to save my active steps as a named template and run it on future CSV files without calling the AI model, so that recurring work is fast and consistent (`F07`).

---

## 9. Business Rules

1. **Original Data Immutability:** Every preview starts from the original uploaded data and applies active steps in order; the original file is never mutated.
2. **All-Rows-Filtered Warning:** If filtering removes all rows, the system must warn the user and require confirmation before exporting a headers-only CSV.
3. **Template Compatibility:**
   - Column matching relies on **column names** (reordered columns continue working).
   - If a required column is renamed/missing in a new file, execution pauses until the user confirms a replacement column (mapping applies to the **current session only**).
   - Extra columns in a new file remain in the output unless a delete-column step exists.
   - Values incompatible with an operation type are highlighted so the user can fix the file or step.
4. **No Silent Partial Execution:** Unsupported operations or invalid column references must stop/reject clearly without silent partial execution.
5. **Last Column Protection:** Deleting the last remaining column is prohibited.

---

## 10. System Limitations

*Confirmed MVP boundaries (deferred items are tracked in [mvp.md](./mvp.md#10-future-improvements)):*

- Supports **one CSV file per session** only (no Excel, JSON, multi-file merge/compare, or batch processing).
- Single-user workspace only (no shared accounts or external integrations like Google Drive / Google Sheets).
- Limited to the **6 confirmed operations** only.
- No Undo/Redo, no PDF reports, no code export, no version history, no fuzzy deduplication, and no computed columns or date/currency normalization.

---

## 11. Assumptions

- Users spend significant time on repetitive data cleaning and prefer natural language over complex formulas.
- The AI model has sufficient capability to interpret instructions within the 6 supported operations, and previewing + conflict detection increases user trust.
- Recurring files share similar enough structure to allow template reuse.

---

## 12. Open Questions

| ID | Category | Question | Status |
| :--- | :--- | :--- | :--- |
| `OQ-01` | Usage Research | Which operations do users repeat most daily/weekly, and how much time is actually saved? | Open |
| `OQ-02` | AI Accuracy | How accurate is the AI model across different Arabic dialects and ambiguous instructions? | Open |
| `OQ-03` | Scale & Trust | What is the maximum file size before impacting performance, and how do we reassure users regarding sensitive data? | Open |
| `OQ-04` | Trust & Formats | What information does the user need to trust and approve the result, and will formats other than CSV be needed in the future? | Open |
| `OQ-05` | Deployment & Hosting | What hosting environment, LLM provider, and authentication/session mechanism (if any) are confirmed for MVP? | Open |
