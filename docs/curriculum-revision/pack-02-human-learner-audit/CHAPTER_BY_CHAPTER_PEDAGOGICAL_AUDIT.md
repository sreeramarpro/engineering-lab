# Batch 1 — Chapter-by-Chapter Adversarial & Pedagogical Audit

Each chapter was audited from three independent perspectives (**Academic**, **Curriculum**, **Learner/Pedagogical**) plus adversarial misunderstanding checks.

---

## Chapter 1: `sqlf-01-relational-model-and-bag-semantics` (`105m`)
- **Academic:** Accurately contrasts Codd (1970) set semantics with ISO/IEC 9075 SQL bag (multiset) semantics, explains why SQL preserves duplicates (deduplication cost + aggregate correctness), and states zero implicit row-order guarantee.
- **Curriculum:** Cleanly establishes `commerce-orders-v1` vocabulary without leaking Book 2.2 CTEs/windows or Book 2.3 DDL design.
- **Learner/Pedagogical & Adversarial Check:**
  - *Defect Found (P1):* Section `D` promised `"Inspecting commerce-orders-v1 relations and keys"`, yet `assets: []` and no schema table existed before `sqlf01-p1`/`p2` referenced `orders(customer_id)` and `customers(customer_id)`. **Fixed** by adding `assets/sqlf-commerce-schema.svg` and a Section `D` summary table.
  - *Remaining Risk (Low):* Learners who skip the `SqlLab` experiment may wish for one more worked `WHERE` example in Section `C`.
- **Status:** Ready for human study.

## Chapter 2: `sqlf-02-select-where-order-limit` (`120m`)
- **Academic:** Accurate logical execution pipeline (`FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT/OFFSET`), boolean precedence (`NOT > AND > OR`), `LIKE`/`ILIKE ESCAPE`, `INT / INT` truncation toward zero in PostgreSQL, and `FETCH FIRST n ROWS WITH TIES`.
- **Curriculum:** Aligns with `sqlf-outcome-1` and prerequisites (`sqlf-01`).
- **Learner/Pedagogical & Adversarial Check:**
  - *Defect Found (P2):* `sqlf02-p4` prompt began with `"With seedSql inserting 'KB_01' and 'KBX01'..."`, exposing an internal harness field name to the student. **Fixed** to `"Suppose a table tags(code) contains two rows: 'KB_01' and 'KBX01'..."`.
  - *Previously Fixed in PGlite Pass:* `sqlf02-mastery` now filters `category <> 'hardware'` so omitting `WHERE` genuinely changes the top-2 result.
- **Status:** Ready for human study.

## Chapter 3: `sqlf-03-null-three-valued-logic` (`135m`)
- **Academic:** Thorough and accurate 3VL (`TRUE`, `FALSE`, `UNKNOWN`), `WHERE` dropping `UNKNOWN`, `NOT (UNKNOWN) = UNKNOWN`, `IS [NOT] DISTINCT FROM`, `COALESCE` common-type rules, `NULLIF` zero-division guard, PostgreSQL `NULLS LAST` (`ASC`) / `NULLS FIRST` (`DESC`) defaults, and `NOT IN (..., NULL)` expansion.
- **Curriculum:** Cleanly scopes `NOT EXISTS` introduction to Ch 8 while using `WHERE col IS NOT NULL` in `sqlf03-p3` to fix `NOT IN`.
- **Learner/Pedagogical & Adversarial Check:**
  - *Check:* `orders.discount_pct` in `commerce-orders-v1` has both `0.00` (order `1003`) and `NULL` (`1002`, `1004`), preventing the classic misconception that `NULL` means `0`.
  - *Remaining Risk (Low):* Section `B` packs 3VL truth tables, `IS DISTINCT FROM`, `COALESCE`/`NULLIF`, `NULLS FIRST/LAST`, and `NOT IN` into one dense chapter (`135m`), so pacing during human study should be observed.
- **Status:** Ready for human study.

## Chapter 4: `sqlf-04-safe-dml-and-returning` (`105m`)
- **Academic:** Accurately covers single-statement DML atomicity, `ON DELETE RESTRICT` vs. `ON DELETE CASCADE`, 3VL hazards in `UPDATE`/`DELETE` `WHERE` clauses, and PostgreSQL `RETURNING` vs. ISO SQL:2003 `NEW TABLE`.
- **Curriculum:** Teaches safe data mutation early without drifting into DDL/migrations (owned by Book 2.3) or multi-statement transactions/isolation (owned by Book 2.4).
- **Learner/Pedagogical & Adversarial Check:**
  - *Defects Found (P2):* `internals.deepDiveNote` and `internals.summary` referenced `sqlGrader.ts`, `exec()`, and `assertionSql`, and `sqlf04-obj-3` referenced `idb://` and `memory://` URI schemes. **Fixed** both to use clear learner-facing terminology while preserving the crucial behavioral distinction between the persistent interactive sandbox (`Reset DB`) and fresh per-submission exercise grading.
- **Status:** Ready for human study.
