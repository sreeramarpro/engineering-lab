# Book 2.1 — Batch 2 Completion Report (`sqlf-05` to `sqlf-07`)

**Book:** `sql-foundations` (`SQL Querying & Relational Foundations`)  
**Batch Scope:** Chapters 5–7 (`420m` / `7.00h`) — bringing cumulative authored total to `7/10` chapters (`885m` / `14.75h` of `22.0h`)  
**Lifecycle Status:** `draft` (`pedagogicalVerification: "pending_human_review"`)

---

## 1. Chapters Authored & Topics Covered

| Ch | ID | Title | Duration | Learning Outcomes | Practice / Assess / Mastery |
|---|---|---|---:|---|---|
| 5 | `sqlf-05-aggregation-groupby-having` | Aggregation, `GROUP BY` & `HAVING` | `135m` | `sqlf-outcome-4` (`sqlf05-obj-1..3`) | `4` practice (`2` SQL), `3` assess, `1` mastery SQL |
| 6 | `sqlf-06-case-and-conditional-aggregation` | Conditional Logic, Safe Arithmetic & Conditional Aggregation | `105m` | `sqlf-outcome-4` (`sqlf06-obj-1..3`) | `4` practice (`3` SQL), `3` assess, `1` mastery SQL |
| 7 | `sqlf-07-joins-and-cardinality` | Multi-Table Joins, Cardinality & Fan-Out Reasoning | `180m` | `sqlf-outcome-5` (`sqlf07-obj-1..3`) | `6` practice (`5` SQL), `3` assess, `1` mastery SQL |
| **Total** | — | — | **`420m` (`7.00h`)** | `sqlf-outcome-4..5` | **`14` practice, `9` assess, `3` mastery (`13` PGlite `sql-challenge` items)** |

---

## 2. Dataset & SQL Harness Verification

- **Datasets Used:** `commerce-orders-v1` (`customers`, `products`, `orders`, `order_items`), supplemented by lightweight inline `seedSql` in `sqlf07-p4` (`employees`), `sqlf07-p5` (`order_notes`), `sqlf07-p6` (`crm_users`, `billing_users`), and `sqlf07-mastery` (unsold SKU `'CASE-05'`).
- **PGlite Harness Verification (`verify_batch2_sql.ts`):** **13/13** Batch 2 `sql-challenge` items passed all three checks (`correctSql=PASS`, `wrongSql=FAIL`, `edgeSql=FAIL`; exit code `0`).

---

## 3. Validation, Build, Test & Browser QA Results

| Check | Result |
|---|---|
| `npm run validate:curriculum` | **PASS** — `7/7` books, `0` error(s), `0` warning(s), reproducible ZIP passed for `sql-foundations`, strict publish gate held |
| `npm run typecheck` | **PASS** — `0` TypeScript errors |
| `npm run lint` | **PASS** — `0` ESLint errors (`2` pre-existing unused-var warnings in `AppShell.tsx` and `pack-architecture.test.ts`) |
| `npm test` | **PASS** — `110/110` tests passed (`0` failures, `0` skipped) |
| `npm run build` | **PASS** — `prebuild` held `sql-foundations` in `draft`; `next build` generated all 93 static/SSG routes |
| Browser QA (`http://localhost:3000`) | **PASS** — `/catalog/books` (4 published books; `sql-foundations` excluded), `/catalog/books/sql-foundations` (7 chapters shown, `RE-RELEASING VIA PACK`, non-installable), `/lessons/sqlf-05-aggregation-groupby-having` (`BookNotInstalledGate`), `/sql-lab` (executed `sqlf07-p3` 4-table `LEFT JOIN` query -> `4 row(s)` in `4.8ms`: `418.95`, `89.00`, `0.00`, `0.00`), `0` console errors, `0` failed requests |

---

## 4. Files Created & Modified

- **Created:**
  - `content/books/sql-foundations/chapters/05-sqlf-05-aggregation-groupby-having.json`
  - `content/books/sql-foundations/chapters/06-sqlf-06-case-and-conditional-aggregation.json`
  - `content/books/sql-foundations/chapters/07-sqlf-07-joins-and-cardinality.json`
  - `content/books/sql-foundations/assets/sqlf-groupby-pipeline.svg`
  - `content/books/sql-foundations/assets/sqlf-join-fanout.svg`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-2/BATCH_2_COMPLETION_REPORT.md`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-2/BATCH_2_PEDAGOGICAL_REVIEW.md`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-2/BOOK_2_1_CUMULATIVE_STATUS.md`
- **Modified:**
  - `content/books/sql-foundations/book.json`
  - `content/books/sql-foundations/curriculum-map.json`
  - `content/books/sql-foundations/glossary.json`
  - `content/books/sql-foundations/references.json`
  - `content/books/sql-foundations/quality-report.json`
