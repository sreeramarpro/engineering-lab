# Book 2.1 — Scope and Positioning
## SQL Querying & Relational Foundations (`sql-foundations`)

---

## 1. Book Identity

- **Book ID:** `sql-foundations`
- **Slug:** `sql-foundations`
- **Full Title:** SQL Querying & Relational Foundations
- **Short Title:** `SQL Foundations`
- **Subject Category:** `SQL & Relational Querying`
- **Accent Label:** `SQL / PG`
- **Difficulty Tier:** `foundational`
- **Pack Membership:** Pack 02 — SQL & Database Engineering (`sql-database-engineering`, Book 1 of 5, `order: 1`, `required: true`)
- **Standalone Installable:** Yes (zero dependencies on Books 2.2–2.5)
- **Target Runtime:** Browser PGlite (PostgreSQL 16+ WASM via `SqlRunner` & `SqlLab`)

---

## 2. Core Purpose & Academic Identity

**Book 2.1** is the foundational SQL and relational-thinking course in Engineering Lab. Its purpose is to transform a learner who writes imperative Python/Linux scripts into an engineer who **thinks relationally in sets and bags**, predicts query behavior before running code, and writes logically sound single- and multi-table SQL queries.

Book 2.1 is **not** a syntax dictionary. Every construct in the Book answers eight questions:
1. *What is it?*
2. *Why does it exist?*
3. *What problem does it solve?*
4. *How does it evaluate logically?*
5. *What assumptions does it make (grain, uniqueness, NULLs, types)?*
6. *What mistakes do engineers commonly make?*
7. *How is it used in real applications and data pipelines?*
8. *How can the learner verify correctness independently?*

---

## 3. Target Learner & Prerequisites

### 3.1 Target Learner Profile
- Completed **Pack 01** (or holds equivalent Python/CLI/tabular data literacy).
- Understands variables, data types, files/JSON/CSV, basic CLI workflows, and automated assertions.
- **Prior SQL required:** None (`0` prior SQL assumed).

### 3.2 Formal Competency Prerequisites
- `comp-py-data-io-testing` (tabular data literacy, encoding, assertions)
- `comp-linux-userspace-fs` (CLI familiarity and file/environment mental model)
- **Book-level `prerequisites`:** `[]` (Pack 02 Book 1 has no prior Book prerequisites inside Pack 02; Pack 01 prerequisites are expressed at Pack/competency level so standalone learners with basic data literacy can install Book 2.1 directly).

---

## 4. Explicit Scope Boundaries

### In Scope (Mastered in Book 2.1)
- Relational model fundamentals (relations, tuples, attributes, domains, keys/FKs conceptually) and relational algebra intuition ($\sigma, \pi, \bowtie, \cup, -$).
- Set vs. bag semantics and logical vs. lexical SQL evaluation order.
- `SELECT`, `FROM`, `WHERE`, `ORDER BY` (`NULLS FIRST/LAST`), `LIMIT`/`OFFSET`/`FETCH FIRST`.
- PostgreSQL scalar expressions, type casting (`::numeric`), string/numeric functions, and `INTEGER` division hazards.
- Three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`), `IS NULL`, `IS DISTINCT FROM`, `COALESCE`, `NULLIF`, and `NOT IN` `NULL` traps.
- Safe DML (`INSERT`, `UPDATE`, `DELETE`, `RETURNING`) and `WHERE`-clause safety.
- Aggregation (`COUNT(*)`, `COUNT(col)`, `SUM`, `AVG`, `MIN`, `MAX`), `GROUP BY` (including functional dependency on PK), `HAVING`, and empty-set behavior.
- `CASE` expressions (simple/searched) and conditional aggregation (`SUM(CASE ...)` and `FILTER (WHERE ...)`).
- Joins (`INNER`, `LEFT`, `RIGHT`, `FULL`, `CROSS`, self-joins), `ON` vs. `WHERE` outer-join traps, and 1:N fan-out cardinality debugging.
- Set operations (`UNION [ALL]`, `INTERSECT`, `EXCEPT`), duplicate detection (`GROUP BY ... HAVING COUNT(*) > 1`), `DISTINCT` / `DISTINCT ON`, simple existence-check `EXISTS`/`NOT EXISTS` (anti-join alternative to `NOT IN (..., NULL)`), non-correlated `IN` subqueries, and simple derived tables (`FROM (...) AS sub`).
- Temporal types (`DATE`, `TIMESTAMP`, `TIMESTAMPTZ`, `INTERVAL`), `DATE_TRUNC`, `EXTRACT`, and half-open interval filtering.
- Constraint-aware querying (`PK`/`FK`/`UNIQUE`/`CHECK` assumptions) and systematic query debugging.

### Out of Scope (Explicitly Deferred)
- **Book 2.2 (`analytical-sql`):** Correlated scalar subqueries, nested correlation, `WITH` CTEs, `WITH RECURSIVE`, window functions (`OVER`, `PARTITION BY`, `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`), `ROWS`/`RANGE` rolling frames, `GROUPING SETS`/`ROLLUP`/`CUBE`, cohort/funnel synthesis.
- **Book 2.3 (`relational-database-design`):** `CREATE TABLE` DDL authoring from requirements, `1NF`–`3NF` normalization theory & decomposition, `JSONB` schema design, `GENERATED ALWAYS AS IDENTITY` vs `UUID`, versioned SQL/Alembic migrations, `pg_dump`/`pg_restore`, `psycopg` v3 integration.
- **Book 2.4 (`postgresql-internals-performance`):** `EXPLAIN (ANALYZE, BUFFERS)`, B-tree/GIN/partial indexes, MVCC tuples/snapshots, `READ COMMITTED`/`REPEATABLE READ`/`SERIALIZABLE`, `SELECT FOR UPDATE`, deadlocks, `PgBouncer`/`psycopg_pool`.
- **Book 2.5 (`data-modelling-warehousing`):** OLTP vs OLAP, star/snowflake schemas, fact/dimension grain design, SCD Types 1 & 2, data lakes vs warehouses, incremental watermark loads.

---

## 5. Relationship with Books 2.2–2.5

Book 2.1 produces **`comp-sql-core-querying`**, which is the direct prerequisite for:
- **Book 2.2 (`analytical-sql`)** — builds multi-stage CTEs and window frames atop Book 2.1's `GROUP BY`, `JOIN`, and `TIMESTAMPTZ` mastery.
- **Book 2.3 (`relational-database-design`)** — teaches learners to *design* the schemas and constraints they *queried* in Book 2.1.
- **Book 2.4 & 2.5** — transitively depend on Book 2.1 via Books 2.2 and 2.3.

*(Pack Sync Note: `PACK_02_ACADEMIC_BLUEPRINT.md` reflects the earlier pre-Stage-1.8 `16h` / SQLite-or-WSL2 draft; Pack 02 pack-level manifests will be synced to Book 2.1's `22.0h` / PGlite-first design in a separate Pack-sync step.)*
