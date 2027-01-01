# Batch 1 — Content Correction Report

This report logs the concrete learner-experience defects discovered during the Batch 1 human learner audit and the targeted fixes applied.

---

## Issues Found & Fixed

| ID | Severity | Chapter | Issue Found | Fix Applied |
|---|---|---|---|---|
| **HLE-1** | **P1** | `sqlf-01` | Section `D` promised a visual model of `commerce-orders-v1` relations and keys, but `assets: []` and no schema diagram or table existed before exercises referenced `customers`, `products`, `orders`, and `order_items`. | Created `content/books/sql-foundations/assets/sqlf-commerce-schema.svg` and added both the diagram and a 4-table PK/FK/row-count summary table to Section `D` of `01-sqlf-01-relational-model-and-bag-semantics.json`. |
| **HLE-2** | **P2** | `sqlf-02` | `sqlf02-p4` prompt leaked internal test-harness field name `seedSql` (`"With seedSql inserting 'KB_01'..."`). | Rewrote prompt to `"Suppose a table tags(code) contains two rows: 'KB_01' and 'KBX01'..."` in `02-sqlf-02-select-where-order-limit.json`. |
| **HLE-3** | **P2** | `sqlf-04` | `internals.deepDiveNote` and `internals.summary` leaked internal platform identifiers (`sqlGrader.ts`, `exec()`, `assertionSql`). | Rewrote in learner-facing prose explaining that DML exercises verify post-mutation table state directly, so `RETURNING` is not required to pass an exercise. |
| **HLE-4** | **P2** | `sqlf-04` | `sqlf04-obj-3` exposed internal storage URIs (`idb://` and `memory://`) inside a SQL learning objective; Section `D` also lacked a visual table. | Refined `sqlf04-obj-3` to `"persistent sandbox mutations (until Reset DB) from isolated per-submission exercise grading"` and added a Section `D` comparison table in `04-sqlf-04-safe-dml-and-returning.json`. |

---

## Remaining Non-Blocking Observations

1. **`VisualizationHost` Fallback (`P2` Platform Enhancement, Not Content Defect):** `visualization.id: "declarative-model"` is unregistered in `src/components/visualizations/visualizationRegistry.tsx`, so `VisualizationHost` shows a generic `Declarative Visual Spec` card. Mitigated by placing genuine SVG diagrams and tables in Section `D` (`contentBlocks`) of `sqlf-01`–`sqlf-04`.
2. **Conceptual Prose Density (`P3`):** Section `B` in each chapter is concise and relies on the learner running the PGlite `SqlLab` experiments. Observe during actual human study whether any topic needs extra worked examples.
