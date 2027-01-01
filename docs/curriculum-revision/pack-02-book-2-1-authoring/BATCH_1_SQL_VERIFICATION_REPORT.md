# Book 2.1 — Batch 1 SQL Verification Report

**Book:** `sql-foundations` (SQL Querying & Relational Foundations)
**Scope:** Chapters `sqlf-01` through `sqlf-04` (`14` executable `sql-challenge` items across Practice and Mastery)
**Execution Engine:** Real PGlite (`@electric-sql/pglite`) via `evaluateSqlSubmission` (`src/lib/sql/sqlGrader.ts`) and `commerce-orders-v1` (`src/lib/sql/datasets.ts`)
**Verification Script:** `verify_batch1_sql.ts` (executed in scratch directory)

---

## 1. Summary

All **14/14** Batch 1 `sql-challenge` items were executed against the real PGlite grader with three test cases per item:
1. **`correctSql`:** Must pass (`PASS`).
2. **`wrongSql`:** A realistic learner mistake (missing filter, wrong operator, integer division, `= NULL`, missing `COALESCE`, missing `WHERE` on `UPDATE`/`DELETE`, etc.) — must fail.
3. **`edgeSql`:** A subtle edge-case failure (wrong tie-breaker, wrong column alias, wrong sort direction, missing `RETURNING`, `NULL` comparison trap, etc.) — must fail.

**Result:** `14/14` items passed all three assertions (`correct=PASS`, `wrong=FAIL`, `edge=FAIL`), exiting with code `0` (`Duration: 2m30s`).

---

## 2. Finding Caught & Fixed During Verification

- **`sqlf02-mastery` (`02-sqlf-02-select-where-order-limit.json`):** Initially filtered `WHERE category <> 'books' ORDER BY unit_price DESC, sku ASC LIMIT 2`. Because the top 2 most expensive products in `commerce-orders-v1` (`KB-01` at `120.00` hardware and `HUB-04` at `89.00` accessories) are already non-books, omitting the `WHERE` clause (`wrongSql`) unexpectedly produced the exact same 2 rows and passed.
  - **Fix:** Updated `sqlf02-mastery` to `WHERE category <> 'hardware' ORDER BY unit_price DESC, sku ASC LIMIT 2` so `WHERE` genuinely excludes `KB-01` (`120.00`) and `MS-02` (`65.50`), returning `HUB-04` (`44.50`) and `BK-03` (`24.00`). Re-running confirmed `wrongSql` now fails with `ROW_VALUE_MISMATCH`.

---

## 3. Item-by-Item PGlite Results

| Chapter | Item ID | Mode | Correct Result | Wrong Result | Edge Result |
|---|---|---|---|---|---|
| `sqlf-01` | `sqlf01-p3` | `readOnly: true` | `PASS` | `ROW_COUNT_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-01` | `sqlf01-p4` | `readOnly: true` | `PASS` | `COLUMN_MISMATCH` | `ROW_COUNT_MISMATCH` |
| `sqlf-01` | `sqlf01-mastery` | `readOnly: true` | `PASS` | `ROW_COUNT_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-02` | `sqlf02-p2` | `readOnly: true` | `PASS` | `ROW_COUNT_MISMATCH` | `ROW_COUNT_MISMATCH` |
| `sqlf-02` | `sqlf02-p3` | `readOnly: true` | `PASS` | `ROW_VALUE_MISMATCH` | `COLUMN_MISMATCH` |
| `sqlf-02` | `sqlf02-mastery` | `readOnly: true` | `PASS` | `ROW_VALUE_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-03` | `sqlf03-p2` | `readOnly: true` | `PASS` | `ROW_VALUE_MISMATCH` | `COLUMN_MISMATCH` |
| `sqlf-03` | `sqlf03-p3` | `readOnly: true` | `PASS` | `ROW_COUNT_MISMATCH` | `ROW_COUNT_MISMATCH` |
| `sqlf-03` | `sqlf03-p4` | `readOnly: true` | `PASS` | `ROW_VALUE_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-03` | `sqlf03-mastery` | `readOnly: true` | `PASS` | `ROW_COUNT_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-04` | `sqlf04-p1` | `readOnly: false` + `assertionSql` | `PASS` | `ROW_VALUE_MISMATCH` | `SQL_EXECUTION_ERROR` |
| `sqlf-04` | `sqlf04-p2` | `readOnly: false` + `assertionSql` | `PASS` | `ROW_VALUE_MISMATCH` | `ROW_VALUE_MISMATCH` |
| `sqlf-04` | `sqlf04-p3` | `readOnly: false` + `assertionSql` | `PASS` | `ROW_VALUE_MISMATCH` | `ROW_COUNT_MISMATCH` |
| `sqlf-04` | `sqlf04-mastery` | `readOnly: false` + `assertionSql` | `PASS` | `ROW_VALUE_MISMATCH` | `ROW_VALUE_MISMATCH` |

Note: Non-executable items (`predict-output`, `mcq`, `debugging`) in Chapters 1–4 (`sqlf01-p1`, `sqlf01-p2`, `sqlf02-p1`, `sqlf02-p4`, `sqlf03-p1`, `sqlf04-p4`, plus 12 assessment questions) were verified structurally via schema/curriculum validation and pedagogically reviewed.
