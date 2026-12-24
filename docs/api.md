# API Specification — SheetFlow AI

> **Document Status:** Confirmed MVP Baseline (`API-01`)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), [architecture.md](./architecture.md), [database.md](./database.md), [user-flow.md](./user-flow.md), [ai-engine.md](./ai-engine.md), and [security.md](./security.md)  
> **Backend Framework:** NestJS (REST / JSON + Multipart CSV Upload)

---

## 1. API Overview & Conventions

- **Base Path:** `/api`
- **Session Model:** Temporary session memory keyed by `sessionId` (single CSV file per session; original copy never mutated; cleared on session end or `DELETE /api/sessions/:sessionId`).
- **Privacy Guarantee:** Endpoints calling the Language Model transmit **0% of CSV data rows** (only instruction text, column names, and inferred column types).
- **Error Format:** Consistent JSON error payload identifying `code`, `message` (Arabic/English-friendly), and when applicable `stepIndex` and `column` (without relying on color alone and without leaking stack traces).

```json
{
  "error": {
    "code": "INVALID_COLUMN_REFERENCE",
    "message": "Column 'amount' was deleted in step 1 and cannot be used in step 2.",
    "stepIndex": 1,
    "column": "amount"
  }
}
```

---

## 2. Session & CSV Import Endpoints

### `POST /api/sessions/upload` (`F01`)
Uploads a single CSV file, validates readability, non-emptiness, and unique headers, preserves IDs as text, infers column types, and stores the original dataset in temporary session memory.

- **Request:** `multipart/form-data` with field `file` (`.csv`)
- **Response (`201 Created`):**
```json
{
  "sessionId": "sess_abc123",
  "fileName": "orders.csv",
  "rowCount": 5,
  "columns": [
    { "name": "order_id", "inferredType": "text" },
    { "name": "status", "inferredType": "text" },
    { "name": "amount", "inferredType": "number" }
  ],
  "sampleRows": [
    { "order_id": "101", "status": "ملغى", "amount": "120" }
  ]
}
```
- **Error Cases (`400 Bad Request`):**
  - `EMPTY_FILE` — File has no headers or no data rows.
  - `DUPLICATE_HEADERS` — Two or more columns share the same header name.
  - `UNREADABLE_CSV` — Malformed or unreadable CSV content.
  - `FILE_TOO_LARGE` — Exceeds configured MVP file size limit (`ARCH-OQ-02`).

---

### `DELETE /api/sessions/:sessionId`
Explicitly ends the session and removes the uploaded CSV and preview data from temporary session memory.

- **Response (`200 OK`):** `{ "cleared": true }`

---

## 3. AI Instruction Interpretation Endpoint

### `POST /api/sessions/:sessionId/interpret` (`F02`)
Sends the user's Arabic or English instruction **along with column names and inferred types only (0% data rows)** to the Language Model.

- **Request:**
```json
{
  "instruction": "استبعد الطلبات الملغاة، ثم احذف التكرار حسب رقم الطلب مع إبقاء أول ظهور، ورتّب المبلغ من الأكبر إلى الأصغر."
}
```
- **Response — Valid Plan (`200 OK`):**
```json
{
  "status": "success",
  "operations": [
    { "type": "exclude", "column": "status", "value": "ملغى" },
    { "type": "deduplicate", "column": "order_id", "keep": "first" },
    { "type": "sort_numeric", "column": "amount", "order": "desc" }
  ]
}
```
- **Response — Ambiguous Instruction (`200 OK`):**
```json
{
  "status": "needs_clarification",
  "question": "Which column should be used to detect duplicates, and should the first or last occurrence be kept?",
  "missingFields": ["column", "keep"]
}
```
- **Response — Unsupported Operation (`200 OK`):**
```json
{
  "status": "unsupported",
  "message": "The requested operation is outside the 6 supported MVP operations."
}
```
- **Error — LLM Service Outage (`503 Service Unavailable`):**
  - Code: `LLM_UNAVAILABLE` — Uploaded CSV remains intact in `sessionId` so the user can retry or run a saved template.

---

## 4. Plan Validation & Preview Endpoint

### `POST /api/sessions/:sessionId/preview` (`F03`, `F04`, `F05`)
Validates the ordered `operations` list against the 6-operation allowlist and column lifecycle, then executes active steps sequentially starting from the **original session data**.

- **Request:**
```json
{
  "operations": [
    { "type": "exclude", "column": "status", "value": "ملغى", "enabled": true },
    { "type": "deduplicate", "column": "order_id", "keep": "first", "enabled": true },
    { "type": "sort_numeric", "column": "amount", "order": "desc", "enabled": true }
  ]
}
```
- **Response (`200 OK`):**
```json
{
  "valid": true,
  "originalRowCount": 5,
  "finalRowCount": 3,
  "allRowsFilteredWarning": false,
  "steps": [
    { "stepIndex": 0, "type": "exclude", "remainingRows": 4, "excludedRows": 1, "modifiedValues": 0 },
    { "stepIndex": 1, "type": "deduplicate", "remainingRows": 3, "excludedRows": 1, "modifiedValues": 0 },
    { "stepIndex": 2, "type": "sort_numeric", "remainingRows": 3, "excludedRows": 0, "modifiedValues": 0 }
  ],
  "beforeSample": [],
  "afterSample": []
}
```
- **Validation Errors (`422 Unprocessable Entity`):**
  - `UNSUPPORTED_OPERATION` — Operation not in the 6 core operations.
  - `INVALID_COLUMN_REFERENCE` — Column does not exist or was deleted in an earlier step (stops plan & blocks export).
  - `DELETE_LAST_COLUMN_FORBIDDEN` — Attempted to delete the last remaining column.
  - `INVALID_RENAME` — Empty or duplicate target column name.
  - `INCOMPATIBLE_VALUE_TYPE` — Identifies offending row/column values for non-numeric data in numeric operations.

---

## 5. Independent CSV Export Endpoint

### `GET /api/sessions/:sessionId/export` (`F06`)
Downloads an independent CSV file matching the last approved preview without modifying the original session data.

- **Query Parameters:** `confirmEmpty=true` (required only if `finalRowCount === 0` after filtering).
- **Response (`200 OK`):** `text/csv; charset=utf-8` with `Content-Disposition: attachment; filename="sheetflow-export.csv"`.
- **Guards:**
  - `409 Conflict` (`EMPTY_EXPORT_CONFIRMATION_REQUIRED`) if `finalRowCount === 0` and `confirmEmpty` is not `true`.
  - `422 Unprocessable Entity` (`PLAN_HAS_ERRORS`) if the current plan has an unresolved validation error.

---

## 6. Saved Templates Endpoints (`F07` — PostgreSQL)

### `GET /api/templates`
Lists saved templates from PostgreSQL (`id`, `name`, `operations_json`, `required_columns_json`, `created_at`).

### `POST /api/templates`
Saves active steps as a reusable template in PostgreSQL (**0% file/customer data stored**).

- **Request:**
```json
{
  "name": "تنظيف طلبات المتجر الأسبوعي",
  "operations": [
    { "type": "exclude", "column": "status", "value": "ملغى" }
  ],
  "requiredColumns": ["status"]
}
```

### `POST /api/templates/:templateId/apply`
Applies a saved template to an active `sessionId` **without calling the Language Model**.

- **Request:**
```json
{
  "sessionId": "sess_abc123",
  "columnMapping": {
    "المبلغ": "الإجمالي"
  }
}
```
- **Behavior:**
  - Reordered columns match automatically by name.
  - Missing/renamed columns pause execution and return `409 Conflict` (`COLUMN_MAPPING_REQUIRED`) listing missing columns so the user can supply a **session-only** `columnMapping`.
  - Extra columns remain in output unless deleted by a step.
  - On compatibility success, returns the same preview payload structure as `POST /api/sessions/:sessionId/preview`.
