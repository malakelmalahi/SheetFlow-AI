# Database Design — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), and [architecture.md](./architecture.md)  
> **Rule Compliance:** Uses **PostgreSQL** as confirmed in the project analysis, and models **only** what the MVP persists (`templates` table). Uploaded CSV rows and previews are explicitly kept in temporary session memory, not in PostgreSQL.

---

## 1. Database Overview

- **Confirmed Persistence Scope:** SheetFlow AI persists **saved templates only** in PostgreSQL.
- **Ephemeral Data (Not Persisted in DB):** Uploaded CSV file rows and preview results remain in temporary session memory during the active session and are removed when the session ends.

---

## 2. Database Technology

- **Confirmed Database Engine:** **PostgreSQL**

---

## 3. Main Entities

- **`Template` (`templates`):** Represents a reusable, named sequence of ordered data-processing operations and their required column names. It stores **zero** customer or CSV file data.

---

## 4. Tables

- `templates` (confirmed single MVP table)

---

## 5. Columns

### Table: `templates`

| Column | Description | Nullable |
| :--- | :--- | :--- |
| `id` | Unique identifier for the saved template | No |
| `name` | User-defined name for the template | No |
| `operations_json` | Ordered JSON list of operations and their settings | No |
| `required_columns_json` | JSON list/map of required column names (and expected types) for compatibility checking | No |
| `created_at` | Timestamp when the template was created | No |

---

## 6. Data Types

*Confirmed column names from the project analysis; exact PostgreSQL column types below reflect standard mapping (pending final migration review `DB-OQ-01`):*

| Column | Proposed PostgreSQL Type | Confirmed? |
| :--- | :--- | :--- |
| `id` | `UUID` or `BIGSERIAL` | Name confirmed; exact type pending (`DB-OQ-01`) |
| `name` | `VARCHAR(255)` / `TEXT` | Name confirmed |
| `operations_json` | `JSONB` | Name confirmed |
| `required_columns_json` | `JSONB` | Name confirmed |
| `created_at` | `TIMESTAMPTZ` (default `NOW()`) | Name confirmed |

---

## 7. Primary Keys

- `templates.id` — Primary Key (`PK`).

---

## 8. Foreign Keys

- **None in MVP:** The MVP operates in a single-user workspace without shared accounts or multi-table relations (`mvp.md`).

---

## 9. Relationships

- **Single-Entity MVP:** `templates` is a standalone table in the MVP. No user/account or file-history tables exist in the MVP scope.

---

## 10. Constraints

- `PRIMARY KEY (id)` on `templates`.
- `NOT NULL` on `id`, `name`, `operations_json`, `required_columns_json`, and `created_at`.
- **Proposed Constraint (`DB-OQ-02`):** Consider `UNIQUE (name)` or case-insensitive unique template names if duplicate template names should be prevented.

---

## 11. Indexing Strategy

- Primary key index on `templates(id)` (automatic).
- **Proposed Index:** Index on `templates(created_at DESC)` if templates are listed newest-first; `UNIQUE` index on `name` if uniqueness is confirmed (`DB-OQ-02`).

---

## 12. Data Retention

- **Templates (`PostgreSQL`):** Persist until explicitly deleted by the user (or per future retention policy).
- **CSV File Rows & Previews (`Session Memory`):** Ephemeral only; removed automatically when the session ends. Templates never store file rows.

---

## 13. Database Security

- Store database connection credentials in environment variables (never in code or docs).
- Use least-privilege PostgreSQL role permissions for the NestJS backend.
- Enable TLS for database connections in non-local environments.

---

## 14. ERD Diagram

```mermaid
erDiagram
    TEMPLATES {
        uuid id PK
        text name
        jsonb operations_json
        jsonb required_columns_json
        timestamptz created_at
    }
```

---

## 15. Open Questions

| ID | Category | Question | Status |
| :--- | :--- | :--- | :--- |
| `DB-OQ-01` | Primary Key Type | Should `templates.id` use `UUID` or auto-incrementing `BIGSERIAL`? | Open |
| `DB-OQ-02` | Uniqueness | Should template `name` be strictly unique, or are duplicate names allowed? | Open |
| `DB-OQ-03` | Lifecycle | Is template deletion/renaming required in MVP, or create + list + run only? | Open |
