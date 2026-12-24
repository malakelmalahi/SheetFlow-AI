# UI/UX Design Specification — SheetFlow AI

> **Document Status:** Updated from Original Project Analysis (Confirmed Baseline)  
> **Primary Sources:** [requirements.md](./requirements.md), [mvp.md](./mvp.md), and [user-flow.md](./user-flow.md)  
> **Rule Compliance:** Reflects the confirmed **Next.js + Tailwind CSS** interface, Arabic (RTL) & English support, and 5-step maximum workflow.

---

## 1. Design Goals

1. Enable non-technical users (Operations Employees and Small Business Owners) to clean CSV files in **5 main steps maximum**.
2. Make step ordering and data impact transparent before exporting.
3. Build user trust by keeping original data untouched and surfacing clear, actionable, non-color-only error messages.

---

## 2. Design Principles

1. **Clarity & Simplicity:** Avoid complex spreadsheet formulas or multi-account clutter.
2. **Bilingual First (RTL / LTR):** Full support for Arabic (RTL) and English UI.
3. **Inspectable Transformations:** Always show row counts and before/after diffs per step.
4. **Accessible Feedback:** Identify the exact column and step in text error messages—never rely on color alone.

---

## 3. User Experience Guidelines

- Linear, guided workflow: Upload → Instruct (or Load Template) → Preview & Edit Steps → Export / Save Template.
- Retain uploaded file in session during recoverable errors (including LLM outages) so users never lose progress.
- Browser compatibility: Latest 2 versions of **Chrome**, **Edge**, and **Firefox**.

---

## 4. Main Screens

| View / Section | Status | Classification | Purpose |
| :--- | :--- | :--- | :--- |
| **Main Single-User Workspace** | Confirmed | Required (MVP) | Houses upload, instruction/template input, step editor, comparison preview, and export. |
| **Clarification / Column Mapping Prompt** | Confirmed | Required (MVP) | Inline prompt for ambiguous instructions or session-only column remapping on templates. |
| **Saved Templates Selector / Modal** | Confirmed | Required (MVP) | List, select, and save named templates (`F07`). |
| **Multi-User Auth / History Dashboard** | Excluded | Out of Scope (Post-MVP) | Excluded from MVP single-user workspace. |

---

## 5. Dashboard Structure

- **Single-User Workspace:** Opens directly into the active CSV cleaning workflow without multi-user account dashboards or shared team spaces.
- Includes quick access to **Saved Templates** for recurring CSV files.

---

## 6. File Upload Interface

- Accepts a single CSV file per session (`F01`).
- Displays uploaded **column headers**, **total row count**, and a **sample of rows** immediately upon valid upload.
- Shows clear text errors for unreadable, empty, or duplicate-header files and allows re-uploading.

---

## 7. Instruction Input Interface

- Text input supporting **Arabic and English** natural-language descriptions (`F02`).
- Displays targeted clarifying questions inline when an instruction is ambiguous (e.g., asking which column to deduplicate on and whether to keep first or last).
- Provides an option to run a **Saved Template** instead of entering a new prompt.

---

## 8. Processing Status

- Clear loading indicator during AI interpretation and deterministic preview calculation (≤ 3 seconds target for 5,000 rows × 10 columns).
- On AI service outage, retains the file in session and offers **Retry** or **Run Saved Template**.

---

## 9. Results Preview

- **Before / After Comparison Table (`F05`):** Side-by-side or toggleable comparison showing modified values.
- **Step Editor (`F04`):** Ordered list of steps showing remaining/excluded row counts after each step, with controls to:
  - Edit step settings
  - Enable / disable a step
  - Reorder steps (triggering immediate recalculation from original data)

---

## 10. Approval Interface

- Users review the final preview before exporting.
- **Zero-Rows Confirmation:** Explicit confirmation dialog when filtering removes all rows before exporting a headers-only CSV.
- **Export Disabled on Invalid Plan:** Export is blocked if a step has an unresolved error (e.g., references a deleted column).

---

## 11. Export Interface

- **Download CSV (`F06`):** Downloads an independent CSV file matching the last approved preview.
- **Save Template (`F07`):** Optional action to save active steps under a user-defined name.

---

## 12. Error States

- Text-based error messages that explicitly name the **column** and **step** (never color-only).
- Covers: unreadable/empty/duplicate-header CSV, ambiguous instructions, unsupported operations, deleted-column references, incompatible value types, and LLM outages.

---

## 13. Responsive Design

- Built with **Tailwind CSS** for clean desktop usability across the latest 2 versions of Chrome, Edge, and Firefox, with RTL/LTR layout mirroring for Arabic and English.

---

## 14. Accessibility

- Error states and diffs must **not rely on color alone** (always pair with text labels identifying column and step).
- Semantic HTML and keyboard-accessible controls for step reordering, toggling, and export.
