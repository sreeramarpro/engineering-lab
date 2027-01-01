# Pack 02 — Placement Readiness Framework

Pack 02 must prepare the learner for technical interviews and entry-level Data Engineer / Backend Engineer database responsibilities without turning into a rote interview question bank. Interview readiness emerges from **deep mental models + extensive unassisted practice + clear technical communication**.

---

## 1. Placement Competency Progression Across Books 2.1–2.5

| Stage | Book | Placement Capabilities Unlocked | Representative Interview & Job Tasks |
|---|---|---|---|
| **1. Relational & Single/Multi-Table Fluency** | **2.1** (`sql-foundations`) | Logical execution order, 3VL `NULL` reasoning, safe DML, `GROUP BY`/`HAVING`, `CASE`/`FILTER`, join cardinality & fan-out prevention, set ops, `TIMESTAMPTZ` half-open ranges. | "Why did my `SUM(revenue)` double after a `LEFT JOIN`?", "Why did `NOT IN` return 0 rows?", "Aggregate monthly active revenue in UTC without missing boundary timestamps." |
| **2. Analytical & Complex Query Synthesis** | **2.2** (`analytical-sql`) | Multi-stage CTEs, `WITH RECURSIVE` date spines & trees, `ROW_NUMBER`/`RANK`/`DENSE_RANK` deduplication, `LAG`/`LEAD` deltas, `ROWS` vs. `RANGE` rolling frames, `GROUPING SETS`, `LATERAL`. | Top-N per group, deterministic deduplication, 7-day rolling average with sparse dates, cohort retention matrix, sessionization, gaps-and-islands streaks. |
| **3. Schema Design & App Integration** | **2.3** (`relational-database-design`) | `1NF`–`3NF` & `BCNF`, `PK`/`FK`/`UNIQUE`/`CHECK`, `NUMERIC` vs. `FLOAT`, `JSONB`, views/matviews, Alembic migrations, `pg_dump`/`pg_restore`, `COPY`, `psycopg v3` parameterized SQL & roles. | Design an e-commerce/ticketing/ledger schema from requirements; spot float-money or 3NF/BCNF bugs; prevent SQL injection; design a zero-downtime column migration. |
| **4. Performance & Concurrency Engineering** | **2.4** (`postgresql-internals-performance`) | MVCC (`xmin`/`xmax`), `VACUUM`, B-tree/composite/partial/GIN indexes, `CREATE INDEX CONCURRENTLY`, `EXPLAIN (ANALYZE, BUFFERS)`, sargability, `READ COMMITTED` vs. `REPEATABLE READ` vs. `SERIALIZABLE`, `FOR UPDATE`/`SKIP LOCKED`, deadlocks, pooling. | Diagnose a slow `EXPLAIN ANALYZE` plan; choose composite index column order; explain why an index wasn't used; fix a race condition or deadlock; size a connection pool. |
| **5. Analytical Modelling & Warehousing** | **2.5** (`data-modelling-warehousing`) | OLTP vs. OLAP, fact grain, star/snowflake schemas, SCD Type 1 & 2, idempotent watermark/`MERGE` incremental loads, data lake vs. warehouse. | Model a multi-channel order/subscription star schema; implement point-in-time SCD Type 2 joins; design an idempotent daily backfill. |

---

## 2. Final Placement-Readiness Assessment Standard

Upon completing Books 2.1–2.5 and the **Relational Data Platform** capstone (`M1`–`M6`), the learner should pass a **Pack 02 Final Placement-Readiness Assessment** (to be authored alongside Book 2.5 / Capstone completion) covering **five unassisted tasks**:

1. **Unfamiliar SQL Synthesis (2 problems, PGlite/PostgreSQL):** Write accurate, tie-broken analytical queries on an unseen schema (e.g., deduplication + `LAG` + sparse date-spine rolling metric) without starter hints.
2. **Broken Query & Bug Diagnosis (2 problems):** Given a buggy SQL query producing wrong counts/sums (join fan-out, 3VL `NULL`, `ROWS` vs. `RANGE`, or integer division), identify the exact root cause and fix it.
3. **Schema & Normalization Critique:** Given a flawed unnormalized/anti-pattern DDL (`FLOAT` money, missing `FK`, `3NF`/`BCNF` violation), identify the anomalies and produce a clean `3NF`/`BCNF` DDL.
4. **`EXPLAIN (ANALYZE, BUFFERS)` & Concurrency Triage:** Given an execution plan with a sequential scan / bad estimate / disk sort and a two-session concurrency trace, propose the exact index/query rewrite and explain the isolation/lock outcome.
5. **Written Reasoning Defense:** For each solution, explain *why* it works and what trade-offs it makes (read vs. write cost, storage vs. freshness, consistency vs. contention) in clear engineering prose.
