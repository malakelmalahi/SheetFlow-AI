# Security Specification — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [architecture.md](./architecture.md), [database.md](./database.md), and [ai-engine.md](./ai-engine.md)  
> **Rule Compliance:** Distinguishes confirmed architectural security rules from engineering recommendations and notes that no application code is implemented yet.

---

## 1. Security Overview

- **Implementation State:** **Not yet implemented** (documentation phase only).
- **Confirmed Security & Privacy Rules:**
  - **0% Data Rows to LLM:** Only task instructions, column names, and inferred types are sent to the Language Model.
  - **No Arbitrary Code Execution:** Server executes only the 6 predefined deterministic operations; never executes AI-generated code.
  - **Ephemeral File Data:** CSV rows and previews stay in temporary session memory and are removed when the session ends; saved templates in PostgreSQL contain no file/customer data.
  - **Immutable Original:** Original uploaded file is never modified.

---

## 2. Authentication

- **Confirmed MVP Scope:** Single-user workspace without shared accounts (`mvp.md`).
- **Open Question (`OQ-05`):** Confirm whether single-user sessions require login or operate anonymously per browser session.

---

## 3. Authorization

- **Confirmed MVP Scope:** Single-user workspace; no multi-user role hierarchy in MVP.
- **Recommendation:** If authentication is added (`OQ-05`), scope template access to the authenticated session/user.

---

## 4. File Upload Security

- **Confirmed Requirements:** Single CSV file per session (`F01`), unreadable/empty/duplicate-header files rejected.
- **Recommendations:**
  - Enforce a maximum file size limit (`ARCH-OQ-02`) to prevent memory exhaustion in temporary session memory.
  - Parse CSV streams safely without writing to executable paths or trusting client filenames.

---

## 5. File Validation

- **Confirmed Rules (`F01`):** Reject unreadable files, empty files, and duplicate column headers; preserve ID values as text.
- **Recommendations:**
  - Validate MIME/content structure as valid CSV.
  - Neutralize spreadsheet formula-injection prefixes (`=`, `+`, `-`, `@`) on CSV export if untrusted cell values could be opened in Excel/Google Sheets.

---

## 6. Data Privacy

- **Confirmed Rule:** **0%** of CSV data rows are transmitted to the Language Model; only instructions, column names, and inferred types are sent.
- **Confirmed Rule:** Saved templates (`templates` table) store only operation definitions and required column names—never customer or file data.

---

## 7. Sensitive Data Handling

- **Confirmed:** CSV rows exist only in temporary session memory and are cleared when the session ends.
- **Recommendations:** Never log raw CSV cell values, API keys, or PostgreSQL credentials; load all secrets from environment variables.

---

## 8. API Security

- **Confirmed Architecture:** NestJS REST API serving Next.js frontend. *(Detailed endpoint contracts pending `api.md`.)*
- **Recommendations:** Validate all DTOs/payloads strictly, apply rate limiting on LLM-backed endpoints, and return non-leaking error messages.

---

## 9. AI Input Security

- **Confirmed Controls (Design):**
  - 0% data rows sent to LLM.
  - Post-AI plan validation (`F03`) enforces the 6-operation allowlist and verified column names.
  - No code execution (`eval`/scripts) from LLM output.
- **Recommendation:** Isolate system prompt instructions from user task descriptions and column names to mitigate prompt injection.

---

## 10. Data Isolation

- **Confirmed:** Single-user workspace; session data is isolated in temporary session memory and removed on session end.
- **Recommendation:** Ensure concurrent sessions in NestJS cannot access each other's in-memory CSV datasets.

---

## 11. Temporary File Management

- **Confirmed:** File rows and preview results remain in **temporary session memory** during the session and are removed when the session ends.

---

## 12. Logging and Monitoring

- **Recommendations:** Log validation errors, LLM outages, and plan rejections (identifying step/reason) without logging raw CSV row contents or secrets.

---

## 13. Threat Scenarios

| ID | Threat | Impact | Mitigation (Confirmed Design / Recommended) |
| :--- | :--- | :--- | :--- |
| `THREAT-01` | **AI Arbitrary Code Execution** | Server compromise | **Confirmed Design:** AI outputs JSON only; NestJS runs 6 deterministic operations only. |
| `THREAT-02` | **Data Leakage to LLM** | Exposure of customer/sales rows | **Confirmed Design:** 0% data rows sent to LLM (schema + instruction only). |
| `THREAT-03` | **Prompt Injection via Column Names/Instructions** | Unauthorized operation | **Confirmed + Recommended:** Strict 6-op allowlist + column existence check (`F03`). |
| `THREAT-04` | **Oversized CSV Memory Exhaustion** | Backend DoS | **Recommended:** Enforce max file size/row cap (`ARCH-OQ-02`). |
| `THREAT-05` | **Formula Injection in Exported CSV** | Client Excel execution | **Recommended:** Sanitize leading `=`, `+`, `-`, `@` on export if needed. |

---

## 14. Security Recommendations

1. Enforce max CSV file size and row caps before loading into session memory (`ARCH-OQ-02`).
2. Add rate limiting on the NestJS AI-interpretation endpoint.
3. Isolate session memory per session ID and ensure automatic TTL cleanup on disconnect/timeout.
4. Keep LLM API keys and PostgreSQL credentials strictly in server-side environment variables.

---

## 15. Open Questions

| ID | Category | Question | Status |
| :--- | :--- | :--- | :--- |
| `SEC-OQ-01` | Session / Auth | Does the single-user MVP require authentication, or is it per-browser-session? | Open |
| `SEC-OQ-02` | User Trust | How should the UI communicate the 0%-row-exposure guarantee to reassure users uploading sensitive data (`OQ-03`)? | Open |
