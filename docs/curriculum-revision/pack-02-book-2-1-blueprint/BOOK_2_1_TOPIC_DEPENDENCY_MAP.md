# Book 2.1 — Topic Dependency Map
## SQL Querying & Relational Foundations (`sql-foundations`)

---

## 1. Strict Chapter Dependency DAG

```text
[Ch 1: Relational Model, Set vs Bag, Algebra Intuition]
                        │
                        ▼
[Ch 2: Projection, Filtering, Sorting & Logical Execution Order]
                        │
                        ▼
[Ch 3: Three-Valued Logic, NULL Semantics & Defensive Expressions]
          │                                       │
          ▼                                       ▼
[Ch 4: Safe DML & RETURNING]          [Ch 5: Aggregation, GROUP BY & HAVING]
          │                                       │
          │                                       ▼
          │                           [Ch 6: CASE & Conditional Aggregation]
          │                                       │
          └───────────────────┬───────────────────┘
                              ▼
                  [Ch 7: Multi-Table Joins & Cardinality]
                              │
                              ▼
                  [Ch 8: Set Ops, Duplicates & Foundational Subqueries]
                              │
                              ▼
                  [Ch 9: Date, Time, Timezones & Temporal Aggregations]
                              │
                              ▼
                  [Ch 10: Query Correctness, Constraints & Integration]
```

*Zero backward or circular dependencies:* Every concept used in examples or exercises is taught in the same or an earlier chapter. Notice **Chapter 3 (3VL & `NULL`)** strictly precedes **Chapter 4 (DML)**, **Chapter 5 (`GROUP BY` / `COUNT(col)`)**, and **Chapter 7 (`LEFT JOIN` unmatched `NULL`s)**.

---

## 2. Concept-Level Dependency Table

| Concept | Taught In | Direct Prerequisites | Unlocks |
|---|---|---|---|
| Relations, tuples, attributes, PK/FK concepts, bag vs set | `sqlf-01` | Pack 01 tabular data literacy | `sqlf-02`, `sqlf-07`, `sqlf-08` |
| `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, logical execution order, casting | `sqlf-02` | `sqlf-01` | `sqlf-03`, `sqlf-04`, `sqlf-05` |
| 3VL (`UNKNOWN`), `IS NULL`, `IS DISTINCT FROM`, `COALESCE`, `NULLIF` | `sqlf-03` | `sqlf-02` | `sqlf-04`, `sqlf-05`, `sqlf-06`, `sqlf-07` |
| `INSERT`, `UPDATE`, `DELETE`, `RETURNING`, `WHERE` safety | `sqlf-04` | `sqlf-02`, `sqlf-03` | `sqlf-10` (and Book 2.3 DDL/DML) |
| `COUNT(*)` vs `COUNT(col)`, `GROUP BY`, `HAVING`, PK functional dep | `sqlf-05` | `sqlf-02`, `sqlf-03` | `sqlf-06`, `sqlf-07`, `sqlf-08`, `sqlf-09` |
| `CASE` expressions, `NULLIF` division guard, `FILTER (WHERE ...)` | `sqlf-06` | `sqlf-03`, `sqlf-05` | `sqlf-07`, `sqlf-09`, `sqlf-10` |
| `INNER`/`LEFT`/`RIGHT`/`FULL`/`CROSS`/self-join, `ON` vs `WHERE`, fan-out | `sqlf-07` | `sqlf-01`, `sqlf-03`, `sqlf-05` | `sqlf-08`, `sqlf-09`, `sqlf-10` |
| `UNION [ALL]`, `INTERSECT`, `EXCEPT`, `DISTINCT ON`, `IN`/`EXISTS`, derived tables | `sqlf-08` | `sqlf-05`, `sqlf-07` | `sqlf-09`, `sqlf-10` (and Book 2.2) |
| `DATE`, `TIMESTAMPTZ` vs `TIMESTAMP`, `INTERVAL`, `DATE_TRUNC`, half-open ranges | `sqlf-09` | `sqlf-02`, `sqlf-05`, `sqlf-07` | `sqlf-10` (and Book 2.2) |
| Constraint-aware reasoning & 5-step SQL debugging synthesis | `sqlf-10` | `sqlf-04`, `sqlf-06`, `sqlf-08`, `sqlf-09` | Books 2.2 & 2.3 (`comp-sql-core-querying`) |

---

## 3. Explicitly Deferred Topics & Prerequisite Handoff

| Deferred Topic | Owning Book | Required Foundation Built in Book 2.1 |
|---|---|---|
| Correlated scalar subqueries, nested correlation, `WITH` CTEs & `WITH RECURSIVE` | Book 2.2 (`analytical-sql`) | Simple existence-check `EXISTS`/`NOT EXISTS`, non-correlated `IN`, and derived tables (`sqlf-08`) |
| Window functions (`ROW_NUMBER`, `RANK`, `LAG`, `LEAD`, `ROWS`/`RANGE`) | Book 2.2 (`analytical-sql`) | `GROUP BY` row collapse (`sqlf-05`) & `ORDER BY` ties (`sqlf-02`, `sqlf-08`) |
| `GROUPING SETS`, `ROLLUP`, `CUBE` | Book 2.2 (`analytical-sql`) | Multi-column `GROUP BY` & `UNION ALL` (`sqlf-05`, `sqlf-08`) |
| `CREATE TABLE` DDL, `1NF`–`3NF` normalization, `JSONB`, migrations, `pg_dump` | Book 2.3 (`relational-database-design`) | Reading existing PK/FK/CHECK schemas (`sqlf-01`, `sqlf-10`) & DML (`sqlf-04`) |
| B-tree/GIN indexes, `EXPLAIN (ANALYZE, BUFFERS)`, MVCC, locks, pooling | Book 2.4 (`postgresql-internals-performance`) | Logical query execution order & join cardinality (`sqlf-02`, `sqlf-07`) |
| OLTP vs OLAP, Star/Snowflake schemas, SCD Type 1 & 2, incremental watermarks | Book 2.5 (`data-modelling-warehousing`) | Normalized multi-table joins & temporal bucketing (`sqlf-07`, `sqlf-09`) |
