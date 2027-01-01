# Book 2.1 — Batch 3 Completion Report (`sqlf-08` to `sqlf-10`)

**Book:** `sql-foundations` (`SQL Querying & Relational Foundations`)  
**Batch Scope:** Final 3 chapters (`435m` / `7.25h`) — completing all **10/10 chapters (`1,320m` / `22.0h`)**  
**Lifecycle Status:** `draft` (`pedagogicalVerification: "pending_human_review"`)

---

## 1. Chapters Authored & Topics Covered

| Ch | ID | Title | Duration | Learning Outcomes | Practice / Assess / Mastery |
|---|---|---|---:|---|---|
| 8 | `sqlf-08-set-ops-duplicates-and-subqueries` | Set Operations, Duplicate Detection & Foundational Subqueries | `150m` | `sqlf-outcome-6` (`sqlf08-obj-1..3`) | `5` practice (`4` SQL), `3` assess, `1` mastery SQL |
| 9 | `sqlf-09-date-time-and-timezones` | Date, Time, Timezones & Temporal Aggregations | `135m` | `sqlf-outcome-7` (`sqlf09-obj-1..3`) | `4` practice (`3` SQL), `3` assess, `1` mastery SQL |
| 10 | `sqlf-10-query-correctness-and-integration` | Query Correctness, Integrity Constraints & Integrated Problem-Solving | `150m` | `sqlf-outcome-8` (`sqlf10-obj-1..3`) | `4` practice (`2` SQL, `1` MCQ, `1` short-answer), `3` assess, `1` mastery SQL |
| **Total** | — | — | **`435m` (`7.25h`)** | `sqlf-outcome-6..8` | **`13` practice, `9` assess, `3` mastery (`12` PGlite `sql-challenge` items)** |

---

## 2. Dataset & SQL Harness Verification

- **Datasets Used:** `commerce-orders-v1` (`customers`, `products`, `orders`, `order_items`), supplemented by lightweight inline `seedSql` (`raw_webhook_events`, `order_notes`, `promo_exclusions`, March 31 / April `orders` & `order_items`, and pending-order edge rows in `sqlf10-p3`).
- **PGlite Harness Verification (`verify_batch3_sql.ts`):** **12/12** Batch 3 `sql-challenge` items passed (`correctSql=PASS`, `wrongSql=FAIL`, `edgeSql=FAIL`; exit code `0`). Cumulative across Batches 1–3: **39/39 PASS**.

---

## 3. Validation, Build, Test & Browser QA Results

| Check | Result |
|---|---|
| `npm run validate:curriculum` | **PASS** — `7/7` books, `0` error(s), `0` warning(s), `sql-foundations` (`10` chapters, `DRAFT`, reproducible ZIP passed, strict publish gate held) |
| `npm run typecheck` | **PASS** — `0` TypeScript errors |
| `npm run lint` | **PASS** — `0` ESLint errors |
| `npm test` | **PASS** — `110/110` tests passed (`0` failures, `0` skipped) |
| `npm run build` | **PASS** — `prebuild` held `sql-foundations` in `draft`; `next build` generated all 93 static/SSG routes |
| Browser QA (`http://localhost:3000`) | **PASS** — `/catalog/books` (4 published books; `sql-foundations` excluded), `/catalog/books/sql-foundations` (all 10 chapters shown, `RE-RELEASING VIA PACK`, non-installable), `/lessons/sqlf-10-query-correctness-and-integration` (`BookNotInstalledGate`), `/sql-lab` (invalid query displayed `column "missing_col" does not exist` cleanly; valid `DATE_TRUNC` query recovered and returned `1 row(s)` in `3.3ms`: `2026-03-01T00:00:00.000Z`, `3`), `0` console errors, `0` failed requests |

---

## 4. Files Created & Modified

- **Created:**
  - `content/books/sql-foundations/chapters/08-sqlf-08-set-ops-duplicates-and-subqueries.json`
  - `content/books/sql-foundations/chapters/09-sqlf-09-date-time-and-timezones.json`
  - `content/books/sql-foundations/chapters/10-sqlf-10-query-correctness-and-integration.json`
  - `content/books/sql-foundations/assets/sqlf-sets-vs-joins.svg`
  - `content/books/sql-foundations/assets/sqlf-temporal-ranges.svg`
  - `content/books/sql-foundations/assets/sqlf-verification-checklist.svg`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-3/BATCH_3_COMPLETION_REPORT.md`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-3/BATCH_3_PEDAGOGICAL_REVIEW.md`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-3/BOOK_2_1_CUMULATIVE_STATUS.md`
  - `docs/curriculum-revision/pack-02-book-2-1-batch-3/BOOK_2_1_READINESS_DECISION.md`
- **Modified:**
  - `content/books/sql-foundations/book.json`
  - `content/books/sql-foundations/curriculum-map.json`
  - `content/books/sql-foundations/glossary.json`
  - `content/books/sql-foundations/references.json`
  - `content/books/sql-foundations/quality-report.json`
  - `content/books/sql-foundations/chapters/07-sqlf-07-joins-and-cardinality.json` (restored `sqlf-08` in `relatedChapters`)
