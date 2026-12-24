# AI Engine Specification — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), and [architecture.md](./architecture.md)  
> **Rule Compliance:** Reflects the confirmed separation between AI interpretation and NestJS deterministic execution, 0% data-row exposure, and the 6 supported operations.

---

## 1. AI Engine Overview

The AI Engine (Language Model adapter) converts a user's natural-language description (Arabic or English) into a **structured JSON operation plan** or a **targeted clarifying question**. It never accesses raw data rows and never generates or executes arbitrary code.

---

## 2. AI Responsibilities

- Interpret Arabic or English cleaning instructions (`F02`).
- Map instructions strictly to the **6 confirmed operations**.
- Detect missing/ambiguous parameters (e.g., missing column name or `first`/`last` rule) and return a specific clarifying question.
- Detect out-of-scope requests so the backend can explain that the operation is unsupported.

---

## 3. Natural Language Understanding

- **Confirmed Languages:** **Arabic** and **English**.
- **Context Sent to Model:** Task description + column names + inferred column types **only** (**0% of data rows**).
- **Open Research Question (`OQ-02`):** Accuracy across different Arabic dialects and ambiguous phrasings.

---

## 4. Instruction Interpretation

- Produces an ordered sequence of operations matching the user's intent (preserving step order, such as filtering before deduplicating).
- Returns a specific clarifying question when a field or condition is ambiguous rather than guessing.

---

## 5. Structured Operation Representation

Confirmed JSON execution plan example from the project analysis:

```json
{
  "operations": [
    { "type": "exclude", "column": "status", "value": "cancelled" },
    { "type": "deduplicate", "column": "order_id", "keep": "first" },
    { "type": "sort_numeric", "column": "amount", "order": "desc" }
  ]
}
```

*(Note: Literal matching values use the exact text present in the original CSV file, e.g., Arabic `"ملغى"` or English `"cancelled"`.)*

---

## 6. Supported Operations

The AI Engine and NestJS validator allow **only** these 6 confirmed operations:

1. **Trim Whitespace (`trim`):** Remove leading/trailing spaces in a specified column while keeping internal spaces.
2. **Filter (`keep` / `exclude`):** Keep or exclude rows via text equality or numeric comparison.
3. **Deduplicate (`deduplicate`):** Compare non-empty values in a specified column and keep `first` or `last` occurrence.
4. **Sort (`sort_text` / `sort_numeric`):** Ascending or descending, preserving relative order of equal values.
5. **Rename Column (`rename_column`):** Reject empty or duplicate names; subsequent steps use the new name.
6. **Delete Column (`delete_column`):** Remove specified column; prevent deleting the last remaining column.

---

## 7. Input Validation

1. **Pre-AI Validation:** NestJS parses CSV headers and inferred types before calling the Language Model.
2. **Post-AI Plan Validation (`F03`):** NestJS validates the returned JSON plan against:
   - The 6-operation allowlist (rejects any unsupported operation).
   - Available columns at each step (tracks renames and deletions so later references to a deleted column are caught and stopped).

---

## 8. Operation Planning

- Operations are ordered sequentially; step order is preserved because reordering (e.g., `deduplicate` before `exclude`) changes outcomes.
- Users can subsequently edit, disable, or reorder steps in the UI (`F04`) without re-calling the AI model.

---

## 9. Processing Engine Integration

```mermaid
flowchart LR
    BE["NestJS Backend"] -->|"Instruction + Column Names & Types (0% Rows)"| LLM["Language Model"]
    LLM -->|"JSON Plan / Clarification"| BE
    BE -->|"Validate Allowlist + Column References"| VAL{"Valid?"}
    VAL -->|"Yes"| ENG["NestJS Deterministic Operations Engine"]
    VAL -->|"No"| ERR["Stop at Invalid Step / Explain Unsupported Op"]
```

- **Template Bypass:** When running a compatible saved template (`F07`), the Language Model is **not** called.

---

## 10. Error Handling

- **Ambiguous Input:** Return specific clarifying question (e.g., which column and which duplicate to keep).
- **Out-of-Scope Operation:** Return clear explanation of the unsupported operation; no silent partial execution.
- **LLM Outage:** Keep the uploaded CSV in session memory and allow the user to retry or run a saved template.

---

## 11. AI Response Format

- Structured JSON `operations` array (as shown in Section 5), or a structured clarification/unsupported response object handled by NestJS.

---

## 12. Hallucination Prevention

- **Zero Data Rows Exposed:** Model sees only column names and inferred types.
- **Strict Allowlist & Schema Validation:** Any hallucinated operation type or non-existent column name is rejected by NestJS (`F03`) before execution.
- **Human-in-the-Loop Preview:** User inspects before/after results (`F05`) before exporting (`F06`).

---

## 13. Security Boundaries

- **0% Data Rows Sent to LLM:** Protects customer/order rows from leaving the server to the model.
- **No Arbitrary Code Execution:** NestJS never executes model-generated code; only the 6 predefined deterministic operations run.
- **Untrusted Inputs:** Instructions and column names are validated strictly before execution.

---

## 14. Open Questions

| ID | Category | Question | Status |
| :--- | :--- | :--- | :--- |
| `AI-OQ-01` | Provider | Which specific Language Model provider/model is selected for production? | Open |
| `AI-OQ-02` | Arabic Dialects | How accurate is the selected model across different Arabic dialects and ambiguous instructions (`OQ-02`)? | Open |
