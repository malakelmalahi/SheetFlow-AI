# User Flows — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md) and [mvp.md](./mvp.md)  
> **Rule Compliance:** All flows reflect the confirmed MVP user journeys and rules from the original project analysis.

---

## 1. User Personas

1. **Operations Employee / Reporting Officer:** Cleans recurring CSV reports of similar structure, verifies row counts and sample values before sharing.
2. **Small Business / E-commerce Store Owner:** Prepares sales, order, and customer CSV exports from multiple platforms without deep technical expertise.

---

## 2. Main User Journey

```mermaid
flowchart LR
    A["1. Upload CSV"] --> B["2. Enter Natural Language Instructions (AR/EN)\nOR Select Saved Template"]
    B --> C["3. Review Step-by-Step Preview\n& Before/After Comparison"]
    C --> D["4. Edit / Disable / Reorder Steps\n(Recalculates from Original)"]
    D --> C
    C --> E["5. Export Independent CSV\n(+ Optional Save Template)"]
```

---

## 3. Registration Flow

- **Confirmed Status:** **Not in MVP.** SheetFlow AI MVP operates in a **single-user workspace** without shared accounts or registration (`mvp.md`).

---

## 4. File Upload Flow

1. User uploads a single CSV file (`F01`).
2. System checks readability, non-emptiness, and unique column headers (IDs preserved as text to keep leading zeros).
3. If valid, system displays column headers, total row count, and a data sample.
4. If unreadable, empty, or contains duplicate headers, system explains the error and returns the user to upload.

```mermaid
flowchart TD
    U["Upload CSV"] --> V{"Readable, Non-Empty,\nUnique Headers?"}
    V -->|"Yes"| S["Display Headers, Row Count & Sample"]
    V -->|"No"| E["Show Specific Error & Return to Upload"]
```

---

## 5. Instruction Input Flow

- User enters a natural-language task description in **Arabic or English** (`F02`).
- Alternative path: User selects an existing saved template (`F07`) to bypass instruction input and AI interpretation.

---

## 6. AI Interpretation Flow

1. Backend sends **only** the instruction, column names, and inferred column types (**0% data rows**) to the Language Model.
2. If the instruction is clear and within the 6 supported operations, the model returns an ordered JSON plan.
3. If the instruction is ambiguous (e.g., "delete duplicates" without specifying the comparison column or keep rule), the system identifies the ambiguity and asks the user a targeted clarifying question.
4. If the instruction requests an out-of-scope operation, the system explains that the operation is unsupported without silent partial execution.

```mermaid
flowchart TD
    I["Instruction + Schema (0% Rows)"] --> LLM["Language Model"]
    LLM --> C{"Clear & Supported?"}
    C -->|"Yes"| P["Return Ordered JSON Plan"]
    C -->|"Ambiguous"| Q["Ask Clarifying Question (Column / Rule)"]
    C -->|"Unsupported"| R["Show Unsupported Operation Message"]
```

---

## 7. Processing Flow

1. Backend validates the plan (`F03`): verifies all operations are in the 6-operation allowlist, checks column existence, and detects conflicts (e.g., deleting a column used in a later step).
2. Deterministic engine executes active steps sequentially starting from the **original session data** (never mutating the original copy).
3. Target performance: 3 steps on 5,000 rows × 10 columns in ≤ 3 seconds (excluding LLM time).

---

## 8. Preview Flow

- Displays **before and after** comparison tables (`F05`).
- Shows **excluded row count** and **modified values** after each step.
- When the user edits settings, disables a step, or changes step order (`F04`), the preview recalculates from the original data so ordering impacts (e.g., deduplicate vs. filter) are immediately visible.

---

## 9. Approval Flow

- User reviews the preview and either:
  - Adjusts/reorders/disables steps and re-previews (`F04`), or
  - Approves the result for export (`F06`).
- **All Rows Filtered Warning:** If filtering removes all rows, the system displays a warning requiring explicit user confirmation before exporting a headers-only CSV.
- **Invalid Plan Guard:** If a step references a deleted or missing column, execution stops at the invalid step and prevents exporting a stale result.

---

## 10. Export Flow

- User downloads an **independent CSV file** matching the last approved preview (`F06`).
- Original uploaded file remains 100% unmodified.

---

## 11. Workflow Saving Flow (Template Save & Reuse)

1. **Save Template (`F07`):** User saves active steps under a custom name in PostgreSQL (`operations_json` + `required_columns_json`, no file data).
2. **Run Template on New File:**
   - System checks column compatibility **without calling the LLM**:
     - **Reordered columns:** Matched by column name; execution proceeds normally.
     - **Renamed/missing column** (e.g., "المبلغ" → "الإجمالي"): Execution pauses until user confirms the replacement column (applies to **current session only**).
     - **Extra columns:** Preserved in output unless a delete-column step removes them.
     - **Incompatible value types:** Offending values are highlighted so the user can fix the file or step.

```mermaid
flowchart TD
    T["Select Saved Template + New CSV"] --> CHK{"All Required Columns Present?"}
    CHK -->|"Yes (Even if Reordered)"| RUN["Execute Deterministically (No LLM Call)"]
    CHK -->|"Renamed / Missing"| MAP["Pause & Ask User for Session-Only Column Mapping"]
    MAP --> RUN
    RUN --> TYPE{"Values Match Operation Type?"}
    TYPE -->|"Yes"| PREV["Show Preview"]
    TYPE -->|"No"| FIX["Highlight Offending Values to Fix File or Step"]
```

---

## 12. Error Scenarios

- **Unreadable / Empty / Duplicate-Header CSV:** Show clear error and return to upload.
- **Ambiguous Prompt:** Ask targeted clarification (column + rule) before building plan.
- **Unsupported Operation:** Explain what is unsupported; no silent partial execution.
- **Invalid Column Reference (e.g., deleted earlier):** Stop at invalid step; block stale export.
- **LLM Service Outage:** Keep uploaded file in temporary session memory; allow user to retry or run a saved template.
- **Zero Rows Remaining:** Require explicit confirmation before exporting headers-only CSV.
