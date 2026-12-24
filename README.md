# SheetFlow AI

> **Project Status:** Specification Baseline Complete — Implementation Not Started (`Phase 0: api.md & Final Config`)

---

## 1. Project Name

**SheetFlow AI**

---

## 2. Project Description

SheetFlow AI is an intelligent web application that converts natural-language descriptions (Arabic or English) into automated, ordered data-processing steps. Users upload a CSV file, preview and adjust the impact of each step, download an independent clean CSV copy, and save steps as reusable templates for future files without calling the AI model again.

---

## 3. Main Features (MVP)

- **Single CSV Import (`F01`):** Displays headers, row count, and sample rows; preserves IDs as text; rejects empty or duplicate-header files.
- **Bilingual Natural Language Understanding (`F02`):** Converts Arabic or English instructions into ordered steps; asks clarifying questions when ambiguous.
- **Plan Validation & Conflict Detection (`F03`):** Enforces the 6-operation allowlist and catches invalid column references before execution.
- **Interactive Step Editor & Before/After Preview (`F04`, `F05`):** Edit, disable, or reorder steps with live recalculation from original data.
- **Independent CSV Export (`F06`):** Downloads a new CSV matching the approved preview without modifying the original file.
- **Saved Templates (`F07`):** Save active steps in PostgreSQL and re-run them on compatible CSVs without calling the AI model.
- **6 Supported Operations:** Trim Whitespace, Filter (Keep/Exclude), Deduplicate (First/Last), Sort (Text/Numeric, Asc/Desc), Rename Column, Delete Column.

---

## 4. Technology Stack

| Layer | Confirmed Technology |
| :--- | :--- |
| **Frontend** | Next.js + Tailwind CSS (Arabic RTL & English) |
| **Backend** | NestJS |
| **AI Processing** | Language Model *(0% data rows sent; provider TBD)* |
| **Database** | PostgreSQL (`templates` table only) |
| **Session Data** | Temporary Session Memory (cleared on session end) |

---

## 5. Project Structure

```text
SheetFlow AI/
├── README.md
└── docs/
    ├── requirements.md
    ├── mvp.md
    ├── architecture.md
    ├── database.md
    ├── user-flow.md
    ├── ui-ux.md
    ├── ai-engine.md
    ├── security.md
    ├── tasks.md
    ├── testing.md
    ├── progress.md
    └── documentation-audit.md
```

---

## 6. Prerequisites

*Pending implementation.* (Expected: Node.js, package manager, PostgreSQL instance, and configured Language Model API credentials once implementation begins.)

---

## 7. Installation Instructions

*Pending implementation.* No application source code or package manifests exist in the repository yet.

---

## 8. Environment Variables

*Pending implementation.* Required variables (such as PostgreSQL connection string and Language Model API key) will be documented once the codebase is initialized. Never commit real API keys or secrets.

---

## 9. Development Setup

*Pending implementation.*

---

## 10. Running the Application

*Pending implementation.*

---

## 11. Documentation Links

- [Requirements Specification](./docs/requirements.md) — Functional (`F01`–`F07`), 6 operations, and NFRs
- [MVP Definition](./docs/mvp.md) — MVP scope, priorities, acceptance criteria, and out-of-scope list
- [System Architecture](./docs/architecture.md) — Next.js, NestJS, LLM, PostgreSQL, and session memory design
- [Database Design](./docs/database.md) — PostgreSQL `templates` table schema
- [User Flows](./docs/user-flow.md) — Main journey, template reuse, and error flows
- [UI/UX Specification](./docs/ui-ux.md) — RTL/LTR workspace, step editor, and comparison UI
- [AI Engine Specification](./docs/ai-engine.md) — 0%-row boundary, JSON plan format, and 6-operation allowlist
- [Security Specification](./docs/security.md) — Data privacy, no-code-execution boundary, and threat model
- [Development Tasks](./docs/tasks.md) — Phased implementation and testing checklist
- [Testing Strategy](./docs/testing.md) — 18 unit tests and 6 core acceptance scenarios
- [Project Progress](./docs/progress.md) — Current status, blockers, and next steps
- [Documentation Audit](./docs/documentation-audit.md) — Cross-document consistency audit

---

## 12. Current Project Status

| Area | Status | Notes |
| :--- | :--- | :--- |
| Documentation | Populated from Analysis | All 12 `docs/` files + `README.md` updated; `docs/api.md` pending (`API-01`) |
| Application Source Code | Not Started | Documentation-only phase |
| Tests & Deployment | Not Started | 0 / 18 unit tests and 0 / 6 acceptance tests executed |
