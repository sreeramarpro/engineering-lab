# Book 2.1 — Final Approved Curriculum Blueprint
## SQL Querying & Relational Foundations (`sql-foundations`)

**Book ID:** `sql-foundations` | **Pack:** `sql-database-engineering` (Pack 02, Book 1 of 5)  
**Chapters:** **10** (4 Modules) | **Estimated Workload:** **22.0 hours (`1,320 minutes`)**  
**Target Runtime:** Browser PGlite (PostgreSQL 16+ WASM) | **Readiness Status:** **READY FOR BATCHED CHAPTER AUTHORING**

---

## 1. Consolidated Curriculum Architecture

| Module | Ch | Chapter ID | Title | Est. Time | Primary Outcomes |
|---|---:|---|---|---:|---|
| **M1: Relational Foundations & Single-Table Querying** | 1 | `sqlf-01-relational-model-and-bag-semantics` | The Relational Model, Set vs. Bag Semantics & Declarative Querying | `105m` (`1.75h`) | `sqlf-outcome-1` |
| **M1** | 2 | `sqlf-02-select-where-order-limit` | Projection, Filtering, Sorting & Logical Execution Order | `120m` (`2.00h`) | `sqlf-outcome-1` |
| **M1** | 3 | `sqlf-03-null-three-valued-logic` | Three-Valued Logic, NULL Semantics & Defensive Expressions | `135m` (`2.25h`) | `sqlf-outcome-2` |
| **M1** | 4 | `sqlf-04-safe-dml-and-returning` | Safe Data Manipulation: `INSERT`, `UPDATE`, `DELETE` & `RETURNING` | `105m` (`1.75h`) | `sqlf-outcome-3` |
| **M2: Aggregation & Conditional Logic** | 5 | `sqlf-05-aggregation-groupby-having` | Aggregation, `GROUP BY` & `HAVING` | `135m` (`2.25h`) | `sqlf-outcome-4` |
| **M2** | 6 | `sqlf-06-case-and-conditional-aggregation` | Conditional Logic, Safe Arithmetic & Conditional Aggregation | `105m` (`1.75h`) | `sqlf-outcome-4` |
| **M3: Multi-Table Reasoning, Sets & Time** | 7 | `sqlf-07-joins-and-cardinality` | Multi-Table Joins, Cardinality & Fan-Out Reasoning | `180m` (`3.00h`) | `sqlf-outcome-5` |
| **M3** | 8 | `sqlf-08-set-ops-duplicates-and-subqueries` | Set Operations, Duplicate Detection & Foundational Subqueries | `150m` (`2.50h`) | `sqlf-outcome-6` |
| **M3** | 9 | `sqlf-09-date-time-and-timezones` | Date, Time, Timezones & Temporal Aggregations | `135m` (`2.25h`) | `sqlf-outcome-7` |
| **M4: Verification & Integrated SQL Engineering** | 10 | `sqlf-10-query-correctness-and-integration` | Query Correctness, Integrity Constraints & Integrated Problem-Solving | `150m` (`2.50h`) | `sqlf-outcome-8` |
| **Total** | **10** | — | — | **1,320m (`22.0h`)** | `sqlf-outcome-1..8` |

---

## 2. Key Architectural Decisions & Scope Locks

1. **PostgreSQL 16+ (PGlite) with Explicit Standard Portability Notes:** All runnable queries target PostgreSQL 16+ semantics (`INTEGER` division truncation, `NULLS LAST` default for `ASC`, `TIMESTAMPTZ` UTC normalization, `DISTINCT ON`, `FILTER (WHERE ...)`, `RETURNING`), always contrasted with ISO/IEC 9075 SQL standard rules.
2. **3VL Safety Before DML, Grouping & Joins:** `sqlf-03` precedes `sqlf-04` (DML), `sqlf-05` (`GROUP BY`), and `sqlf-07` (Joins) so learners never internalize unsafe `<>` or `NOT IN` habits.
3. **Clean 5-Book Boundaries:**
   - Book 2.1 owns single-query relational querying, 3VL, safe DML, `GROUP BY`/`HAVING`, `CASE`/`FILTER`, joins & fan-out, set ops, duplicate detection, simple existence-check `EXISTS`/`NOT EXISTS` + derived tables (`FROM (...)`), `TIMESTAMPTZ` & half-open ranges, and constraint-aware debugging.
   - Book 2.2 owns correlated scalar subqueries, `WITH` CTEs, `WITH RECURSIVE`, window functions (`ROW_NUMBER`, `RANK`, `LAG`, `LEAD`, `ROWS`/`RANGE`), `GROUPING SETS`, and cohort/funnel synthesis.
   - Books 2.3–2.5 own `1NF`–`3NF` normalization, `CREATE TABLE` schema design, `JSONB`, migrations, `pg_dump`, `EXPLAIN (ANALYZE, BUFFERS)`, indexes, MVCC/locks, and dimensional warehousing.
4. **Dataset & Grader Alignment (Stage 1.8 Verified):** Uses `commerce-orders-v1` + lightweight inline `seedSql` overrides (for Ch 3 `NULL` exclusions, Ch 7 `order_notes`/unsold SKU/`employees`, Ch 8 duplicate webhook events/`legacy_customers`, and Ch 9 late-March/April `TIMESTAMPTZ` boundary rows). `sql-challenge` uses `readOnly: true` (`expectedSql` or `expectedColumns`/`expectedRows`) and `readOnly: false` (`assertionSql` + static `expectedRows`), with `RETURNING` practiced in `SqlLab` (`idb://`) and assessed via `predict-output`/`mcq`.

---

## 3. Readiness Decision

All 12 blueprint acceptance criteria are satisfied and all 11 independent review findings (`0` P0, `3` P1, `6` P2, `2` P3) are resolved. **Book 2.1 (`sql-foundations`) is approved for controlled, batched chapter authoring** (recommended: Batch 1 Chapters 1–4, Batch 2 Chapters 5–7, Batch 3 Chapters 8–10).
