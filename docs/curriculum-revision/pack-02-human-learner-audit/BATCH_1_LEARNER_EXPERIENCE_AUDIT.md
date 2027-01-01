# Batch 1 — Learner Experience Audit (`sqlf-01` to `sqlf-04`)

**Scope:** First 4 authored chapters of Book 2.1 (`sql-foundations`, `draft` / `pending_human_review`)  
**Evidence Basis:** Full JSON inspection of `sqlf-01`–`sqlf-04`, UI component inspection (`LessonView.tsx`, `VisualizationHost.tsx`, `visualizationRegistry.tsx`, `SqlLab.tsx`), and live browser QA on `http://localhost:3000`.  
**Important Epistemic Note:** This audit represents a **simulated learner walkthrough + code/UI inspection**, NOT actual human learner study by the user.

---

## 1. Overall Learner Experience Assessment

Batch 1 establishes a **strong conceptual foundation** for PostgreSQL 16+ querying:
- **First-principles orientation:** Every chapter starts from *why* (data independence over loops in Ch 1, logical vs. lexical order in Ch 2, missingness vs. zero in Ch 3, statement atomicity and preview-first DML in Ch 4).
- **SQL teaching quality:** Queries use consistent uppercase keywords, realistic `commerce-orders-v1` scenarios, explicit expected outputs, and clear PostgreSQL-specific callouts (`INT / INT` truncation, `ILIKE`, `NULLS FIRST/LAST`, `RETURNING`).
- **Practical progression:** Each chapter pairs guided `predict-output` / `mcq` checks with hands-on PGlite `sql-challenge` tasks and an unassisted `masteryChallenge` (verified 14/14 in PGlite).

---

## 2. Usability & Rendered UI Findings

| Area | Observation | Impact |
|---|---|---|
| **Catalog & Non-Publishability Guardrails** | `/catalog`, `/catalog/books`, `/catalog/packs/sql-database-engineering`, and `/catalog/books/sql-foundations` all render HTTP `200 OK` with `sql-foundations` strictly gated as `Re-releasing via Pack` / `Pending pack release` (no install/ZIP download). | **PASS** — Draft isolation works as designed. |
| **SQL Lab (`/sql-lab`)** | CodeMirror editor, `Load Commerce Orders Dataset`, `Schema Explorer (4)`, `Run SQL (Ctrl+Enter)`, `Reset DB`, and `Exercise (memory://)` vs `Persistent Sandbox (idb://)` toggle load and execute cleanly (`1.1ms` query execution, 0 console errors). | **PASS** — Interactive PGlite workspace is responsive and readable. |
| **Visualization Host (`VisualizationHost.tsx`)** | Chapters `sqlf-01`–`sqlf-04` declare `visualization.id: "declarative-model"`, which is **not** in `REGISTERED_VISUALIZATIONS` (`visualizationRegistry.tsx`). As a result, `VisualizationHost` renders a generic fallback box (`Declarative Visual Spec` + `Registered ID: declarative-model` + repeated `whatYouAreSeeing` text + `Mark Visual Model Reviewed` button). | **P1/P2 UI Gap** — Mitigated in content by ensuring Section `D` (`contentBlocks`) has genuine SVG diagrams (`sqlf-01`, `sqlf-02`) and comparison tables (`sqlf-01`, `sqlf-03`, `sqlf-04`). A dedicated interactive SQL visualizer component can be added later without changing chapter IDs. |
| **Lesson Routes (`/lessons/sqlf-*`)** | Because `sql-foundations` is `draft` and non-installable, `/lessons/sqlf-*` intentionally displays `BookNotInstalledGate` (`LessonReader.tsx`). Full end-to-end rendered lesson walkthrough will occur when the user studies the Book or opens a local preview build. | **Expected Lifecycle Gate** |

---

## 3. Clarity, Practical Learning & Cognitive Load

- **Clarity:** High overall, though pre-audit inspection caught two platform-jargon leaks (`seedSql` in `sqlf02-p4`, and `sqlGrader.ts` / `exec()` / `assertionSql` in `sqlf04` `internals.deepDiveNote`) plus `idb://` / `memory://` URIs in `sqlf04-obj-3`. All three were rewritten into clean learner-facing language.
- **Visual Learning:** `sqlf-01` previously lacked a schema diagram or table for `commerce-orders-v1` despite referencing its tables and FKs in exercises. Added `assets/sqlf-commerce-schema.svg` + a 4-table summary table in Section `D`. `sqlf-04` also gained a Section `D` persistence comparison table.
- **Cognitive Load & Time Estimates:** `105m` / `120m` / `135m` / `105m` (`7.75h` total) are realistic when learners actively run the `SqlLab` experiments and `suggestedTweaks`, though Section `B` prose is concise (~3 paragraphs per chapter) and relies on the learner using the interactive sandbox rather than passive reading.
