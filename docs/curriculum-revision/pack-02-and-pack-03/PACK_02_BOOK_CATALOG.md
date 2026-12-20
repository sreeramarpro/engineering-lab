# Pack 02 — Book Catalog & Specifications

**Pack:** `sql-database-engineering` (*Pack 02 — SQL & Database Engineering*)  
**Scope:** Detailed 15-point academic specification for all 5 Books in Pack 02.

---

## Book 2.1 — SQL Querying & Relational Foundations

1. **Book Title:** SQL Querying & Relational Foundations *(shortTitle: `SQL Foundations`)*
2. **Book Slug:** `sql-foundations` (Book ID: `sql-foundations`)
3. **Book Description:** Master relational querying from first principles—filtering, aggregation, multi-table joins, three-valued NULL logic, duplicate detection, and date/time manipulation on real engineering datasets.
4. **Purpose:** Builds accurate set-based and relational-algebra mental models before learners encounter window functions, ORMs, or query planners. Eliminates common SQL bugs caused by misunderstanding join cardinality, `NULL` propagation, and `WHERE` vs. `HAVING` evaluation order.
5. **Target Learner:** Learners who have completed Pack 01 (or equivalent Python, Linux CLI, and basic data-file familiarity) and can navigate JSON/CSV datasets, with zero prior SQL requirement.
6. **Prerequisites:**
   - `comp-py-data-io-testing` (tabular data literacy, files, assertions)
   - `comp-linux-userspace-fs` (running CLI tools and inspecting files in WSL2/terminal)
7. **Learning Outcomes:**
   - **Understand** SQL's logical query execution order (`FROM` → `JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`) and three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`).
   - **Apply** `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, and DML (`INSERT`, `UPDATE`, `DELETE`) safely with explicit predicates and transaction awareness.
   - **Apply** `GROUP BY`, aggregate functions, `HAVING`, and conditional `CASE` expressions to summarize transactional records.
   - **Analyze** multi-table schemas using `INNER`, `LEFT`, `RIGHT`, and `FULL OUTER JOIN` while predicting row multiplication and unmatched-row preservation.
   - **Evaluate** data quality defects—`NULL` edge cases (`IS NULL`, `COALESCE`, `NULLIF`), duplicate rows, and timezone-aware date/time calculations.
8. **Topic Coverage:**
   - Relational tables, rows, columns, and declarative vs. imperative execution.
   - `SELECT`, `WHERE`, boolean operators, `ORDER BY`, `LIMIT` / `OFFSET`.
   - `INSERT`, `UPDATE`, `DELETE` (including `WHERE`-less safety hazards and `RETURNING`).
   - Aggregate functions (`COUNT(*)`, `COUNT(col)`, `SUM`, `AVG`, `MIN`, `MAX`), `GROUP BY`, `HAVING`.
   - `CASE` expressions (simple and searched) for conditional bucketing and pivoting.
   - `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, `FULL JOIN`, self-joins, and join cardinality traps.
   - Three-valued `NULL` handling (`IS [NOT] NULL`, `COALESCE`, `NULLIF`, `NULL` in aggregates and `NOT IN`).
   - Duplicate detection (`GROUP BY ... HAVING COUNT(*) > 1`, `DISTINCT`, `DISTINCT ON` in PostgreSQL).
   - Date and time operations (`DATE`, `TIMESTAMP`, `TIMESTAMPTZ`, `INTERVAL`, `DATE_TRUNC`, `EXTRACT`, date arithmetic).
9. **Proposed Chapter Structure (8 Chapters):**
   - `sqlf-01-relational-model-and-select`: Tables as unordered sets/multisets, `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, and logical vs. lexical clause order. (~1.5h)
   - `sqlf-02-dml-insert-update-delete`: Inserting single/multi-row batches, targeted `UPDATE` and `DELETE`, `RETURNING`, and preventing accidental full-table mutations. (~1.5h)
   - `sqlf-03-null-logic-and-data-cleaning`: Three-valued logic (`UNKNOWN`), `IS NULL`, `COALESCE`, `NULLIF`, string/type normalization, and `NOT IN` vs. `NOT EXISTS` `NULL` traps. (~2.0h)
   - `sqlf-04-aggregation-groupby-having`: How `GROUP BY` collapses rows, `COUNT(*)` vs. `COUNT(col)`, `WHERE` pre-filtering vs. `HAVING` post-group filtering. (~2.0h)
   - `sqlf-05-case-expressions-and-conditional-logic`: Conditional classification, safe division guards, and conditional aggregation (`SUM(CASE WHEN ... END)` / `FILTER`). (~1.5h)
   - `sqlf-06-joins-and-cardinality`: `INNER`, `LEFT`, `RIGHT`, `FULL` joins, join keys vs. filter placement (`ON` vs. `WHERE` on outer joins), and 1:N fan-out debugging. (~3.0h)
   - `sqlf-07-duplicate-detection-and-set-ops`: Identifying duplicate keys/records, `DISTINCT` pitfalls, and set operations (`UNION`, `UNION ALL`, `INTERSECT`, `EXCEPT`). (~2.0h)
   - `sqlf-08-date-time-operations`: `TIMESTAMPTZ` vs. `TIMESTAMP`, UTC storage discipline, `INTERVAL`, `DATE_TRUNC`, and time-bucketed aggregations. (~2.5h)
10. **Practical Learning:**
    - Predict-then-execute query drills on realistic multi-table e-commerce/telemetry datasets (10k–100k rows) in local PostgreSQL and browser SQLite.
    - Join-fan-out debugging lab: diagnose why a revenue `SUM` doubled after adding a `LEFT JOIN` to order notes.
    - Dirty-CSV import cleaning lab: detect duplicate events, normalize `NULL`s, and bucket UTC timestamps into local reporting days.
11. **Assessment Approach:**
    - Query-output prediction and three-valued-logic trace questions.
    - Executable SQL coding challenges verified against deterministic row/column assertions (including edge cases: empty tables, `NULL` join keys, ties).
    - Mastery challenge per chapter requiring writing unassisted queries for business/engineering questions.
12. **Competencies Supported:**
    - `comp-sql-core-querying`: Write accurate single- and multi-table SQL queries with correct `NULL`, grouping, join, and date/time semantics.
13. **Project Relationship:**
    - Enables the learner to write the initial data-cleaning, deduplication, and summary queries for the *Relational Data Platform* project (Milestone 1–2).
14. **Estimated Learning Hours:** **16 hours** (8 chapters averaging ~2 hours each including labs and mastery challenges).
15. **Difficulty Progression:** Single-table filtering → safe DML & `NULL` edge cases → grouped summaries → multi-table outer-join cardinality reasoning → temporal & duplicate-detection synthesis.

---

## Book 2.2 — Analytical SQL & Query Composition

1. **Book Title:** Analytical SQL & Query Composition *(shortTitle: `Analytical SQL`)*
2. **Book Slug:** `analytical-sql` (Book ID: `analytical-sql`)
3. **Book Description:** Compose readable, multi-stage analytical SQL using subqueries, CTEs, window functions (`ROW_NUMBER`, `RANK`, `LAG`, `LEAD`), rolling frames, and cohort/funnel patterns on real datasets.
4. **Purpose:** Bridges basic SQL querying and production analytics engineering. Teaches learners how to express row-level rankings, period-over-period comparisons, and multi-step transformations without falling back to slow Python row-by-row loops.
5. **Target Learner:** Learners fluent in `JOIN`s, `GROUP BY`, `HAVING`, `NULL` logic, and date/time basics who need to solve complex analytical and data-engineering transformation problems in SQL.
6. **Prerequisites:**
   - `comp-sql-core-querying` (joins, `GROUP BY`, `HAVING`, `NULL` semantics, date/time operations)
7. **Learning Outcomes:**
   - **Analyze** when to use scalar, `IN`/`EXISTS`, and correlated subqueries versus joins, including `NULL` and performance implications.
   - **Create** modular, maintainable multi-step queries using Common Table Expressions (CTEs) and recursive CTEs for hierarchical/series data.
   - **Apply** window functions (`OVER`, `PARTITION BY`, `ORDER BY`, `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`) without collapsing detail rows.
   - **Apply** window frame specifications (`ROWS BETWEEN ...` vs. `RANGE BETWEEN ...`) to compute accurate running totals and rolling averages.
   - **Create** complex analytical queries combining CTEs, deduplication, sessionization/gap-and-island logic, and cohort retention metrics on real datasets.
8. **Topic Coverage:**
   - Subqueries (scalar, row/table, `FROM` derived tables, `EXISTS` vs. `IN`).
   - Correlated subqueries (per-row evaluation mental model and anti-pattern awareness).
   - Common Table Expressions (`WITH` clauses), chained CTEs, and `WITH RECURSIVE` (trees, date spines).
   - Window function execution model (post-`WHERE`/`GROUP BY`, pre-`ORDER BY`/`LIMIT`).
   - Ranking functions (`ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE`) and top-N-per-group / deterministic deduplication.
   - Value functions (`LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`) for event deltas and state transitions.
   - Window frames (`ROWS`, `RANGE`, `GROUPS`, `UNBOUNDED PRECEDING`, `CURRENT ROW`) for running totals and rolling N-day/N-row calculations.
   - Complex analytical queries: retention cohorts, funnel conversion, gaps-and-islands, and validating query grain at every CTE step.
9. **Proposed Chapter Structure (7 Chapters):**
   - `asql-01-subqueries-and-correlated-logic`: Derived tables, `EXISTS` vs. `IN`, correlated subqueries, and rewriting correlated lookups as joins. (~2.5h)
   - `asql-02-ctes-and-query-decomposition`: Chained `WITH` clauses, grain preservation, readability vs. materialization boundaries, and `WITH RECURSIVE` date spines. (~2.5h)
   - `asql-03-window-functions-mental-model`: `OVER (PARTITION BY ... ORDER BY ...)`, comparing `GROUP BY` collapse vs. window preservation, and evaluation order. (~2.5h)
   - `asql-04-ranking-and-deduplication`: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, tie-breaking determinism, and top-N-per-group / latest-record deduplication. (~2.5h)
   - `asql-05-lag-lead-and-state-transitions`: `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE` frame gotchas, computing time-between-events and status changes. (~2.5h)
   - `asql-06-running-totals-and-rolling-frames`: `ROWS` vs. `RANGE` frame semantics, cumulative sums, 7-day rolling averages with missing dates (date-spine join + window). (~3.0h)
   - `asql-07-complex-analytical-queries`: End-to-end synthesis—cohort retention, funnel attribution, and multi-CTE auditability on real open datasets. (~2.5h)
10. **Practical Learning:**
    - Window-frame bug hunt: diagnose why `LAST_VALUE` returned the current row instead of the partition's last row (default `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` trap).
    - Rolling 7-day metric lab: compare naive `ROWS 6 PRECEDING` on sparse event data vs. a `generate_series` / recursive-CTE date spine.
    - Real-dataset analytical challenge: deduplicate raw webhook logs, compute user session durations with `LAG`, and produce a monthly cohort table.
11. **Assessment Approach:**
    - Step-by-step CTE grain verification checks and window-frame output predictions.
    - Independent SQL synthesis challenges on messy real datasets (ties, sparse dates, duplicate timestamps).
12. **Competencies Supported:**
    - `comp-sql-analytical-composition`: Decompose and implement complex multi-stage analytical queries using CTEs, subqueries, and window functions.
13. **Project Relationship:**
    - Directly powers the analytical query layer and KPI/rolling-metric endpoints of the *Relational Data Platform* project.
14. **Estimated Learning Hours:** **18 hours** (7 chapters, ~2.5–3h each with substantial dataset labs).
15. **Difficulty Progression:** Nested subqueries → linear CTE pipelines → single-partition ranking → cross-row `LAG`/`LEAD` → frame-exact rolling calculations → multi-stage analytical synthesis.

---

## Book 2.3 — Relational Database Design & PostgreSQL Foundations

1. **Book Title:** Relational Database Design & PostgreSQL Foundations *(shortTitle: `DB Design & PG`)*
2. **Book Slug:** `relational-database-design` (Book ID: `relational-database-design`)
3. **Book Description:** Design structurally sound PostgreSQL databases—keys, referential integrity, 1NF–3NF normalization, PostgreSQL data types and `JSONB`, versioned schema migrations, and reliable backup/restore workflows.
4. **Purpose:** Prevents "spreadsheet-in-a-database" schemas and ad-hoc manual `ALTER TABLE` changes. Teaches how to encode domain invariants directly in PostgreSQL constraints, handle semi-structured `JSONB` responsibly, evolve schemas via migrations, and protect data with verified backups.
5. **Target Learner:** Learners who can write core SQL queries (`SELECT`, `JOIN`, `GROUP BY`) and use Python/Linux CLI, now ready to design and maintain real PostgreSQL schemas.
6. **Prerequisites:**
   - `comp-sql-core-querying`
   - `comp-py-data-io-testing` (Python + CLI workflow)
   - `comp-linux-userspace-fs` (file permissions, local service basics)
7. **Learning Outcomes:**
   - **Understand** relational database concepts (relations, tuples, attributes, schemas, catalogs) and PostgreSQL cluster/database/schema hierarchy.
   - **Create** normalized (`1NF`, `2NF`, `3NF`) table designs with primary keys, surrogate vs. natural keys, foreign keys, `ON DELETE`/`ON UPDATE` actions, `UNIQUE`, `CHECK`, and `NOT NULL` constraints.
   - **Apply** PostgreSQL-native data types (`NUMERIC` vs. `FLOAT`, `TIMESTAMPTZ`, `UUID`, `TEXT`, arrays) and `JSONB` (including containment `@>` and when *not* to use `JSONB`).
   - **Apply** forward/rollback database migrations safely using versioned SQL / Alembic workflows.
   - **Apply** logical backup (`pg_dump`) and restoration (`pg_restore` / `psql`) workflows and verify restore integrity.
8. **Topic Coverage:**
   - Relational database concepts, PostgreSQL architecture (cluster, databases, schemas, `psql` meta-commands).
   - Tables, primary keys (natural vs. surrogate, `GENERATED ALWAYS AS IDENTITY`, `UUID`), foreign keys.
   - Constraints and referential integrity (`NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`, `CASCADE` vs. `RESTRICT`).
   - Normalization (`1NF`, `2NF`, `3NF`, update/insert/delete anomalies, deliberate denormalization boundaries).
   - PostgreSQL data types (`NUMERIC` precision for money, `TIMESTAMPTZ`, `TEXT` vs. `VARCHAR`, enums vs. lookup tables).
   - `JSONB` vs. `JSON`, querying/indexing `JSONB` basics, hybrid relational + `JSONB` raw-landing patterns.
   - Database migrations (schema versioning, idempotent/ordered migrations, safe expand-and-contract column changes).
   - Backup and restoration (`pg_dump` custom/plain formats, `pg_restore`, testing backups on disposable databases).
9. **Proposed Chapter Structure (8 Chapters):**
   - `rdb-01-relational-concepts-and-postgresql-setup`: Clusters, databases, schemas, `psql` inspection, connecting from Python (`psycopg` v3), and relational vocabulary. (~2.0h)
   - `rdb-02-tables-keys-and-referential-integrity`: Primary keys, foreign keys, `ON DELETE RESTRICT/CASCADE/SET NULL`, and composite keys. (~2.0h)
   - `rdb-03-constraints-and-domain-invariants`: `NOT NULL`, `CHECK`, `UNIQUE` (including `NULLS NOT DISTINCT`), and pushing invariants into the DB. (~2.0h)
   - `rdb-04-normalization-1nf-2nf-3nf`: Functional dependencies, eliminating repeating groups and transitive dependencies, and diagnosing update anomalies. (~3.0h)
   - `rdb-05-postgresql-types-and-jsonb`: `NUMERIC` vs. IEEE-754 `DOUBLE PRECISION`, `TIMESTAMPTZ`, `UUID`, and storing/querying raw API payloads in `JSONB`. (~2.5h)
   - `rdb-06-schema-migrations`: Why manual `ALTER TABLE` breaks teams; versioned migrations (SQL + Alembic), up/down scripts, and zero-downtime migration habits. (~2.5h)
   - `rdb-07-backup-and-restoration`: Logical backups (`pg_dump`, `pg_restore`), schema-only vs. data-only dumps, and automated restore verification. (~2.0h)
   - `rdb-08-python-postgresql-application-patterns`: Parameterized queries (SQL injection prevention), `psycopg` transactions/context managers, and clean raw-to-curated persistence. (~2.0h)
10. **Practical Learning:**
    - Anomaly-exploitation lab: take an unnormalized CSV-style table, trigger an update anomaly, and refactor it into 3NF with foreign keys.
    - `JSONB` raw-landing lab: store raw JSON API responses in a `raw_events` `JSONB` column and project typed columns into normalized relational tables.
    - Migration & restore drill: apply a 3-step Alembic migration, dump the database with `pg_dump -Fc`, drop/recreate a test DB, and verify `pg_restore` row counts.
11. **Assessment Approach:**
    - Schema-critique exercises (identifying normalization violations, float-for-currency bugs, missing `FK` constraints).
    - Live PostgreSQL DDL + migration + `pg_restore` verification labs.
12. **Competencies Supported:**
    - `comp-db-relational-design`: Design normalized PostgreSQL schemas with constraints, `JSONB`, versioned migrations, and verified backups.
13. **Project Relationship:**
    - Supplies the raw `JSONB` landing table, normalized 3NF core schema, migration scripts, and backup routine for the *Relational Data Platform* project.
14. **Estimated Learning Hours:** **18 hours** (8 chapters).
15. **Difficulty Progression:** DB setup & keys → constraints & normalization theory → PostgreSQL type/JSONB engineering → operational migrations & backup/restore → Python `psycopg` integration.

---

## Book 2.4 — PostgreSQL Internals, Transactions & Performance

1. **Book Title:** PostgreSQL Internals, Transactions & Performance *(shortTitle: `PG Internals & Perf`)*
2. **Book Slug:** `postgresql-internals-performance` (Book ID: `postgresql-internals-performance`)
3. **Book Description:** Understand how PostgreSQL stores rows, executes queries, and isolates concurrent transactions—using `EXPLAIN (ANALYZE, BUFFERS)`, index trade-offs, MVCC locking, and connection pooling to diagnose real bottlenecks.
4. **Purpose:** Moves learners from "the query works on 100 rows" to "the query scales safely under concurrency and millions of rows." Demystifies why indexes can hurt writes, why `READ COMMITTED` vs. `SERIALIZABLE` behaves differently, and why web/pipeline workers exhaust DB connections without pooling.
5. **Target Learner:** Learners who can design normalized PostgreSQL schemas and write analytical SQL, ready to investigate query plans, concurrency bugs, and production database behavior.
6. **Prerequisites:**
   - `comp-db-relational-design`
   - `comp-sql-analytical-composition` (or at least `comp-sql-core-querying` plus subquery/CTE familiarity)
   - `comp-linux-services-diagnostics` (processes, memory, sockets)
7. **Learning Outcomes:**
   - **Understand** PostgreSQL heap pages, tuple visibility (MVCC), `VACUUM` / dead tuples, and buffer cache concepts.
   - **Analyze** query execution plans using `EXPLAIN (ANALYZE, BUFFERS)` to distinguish sequential scans, index scans, index-only scans, and join strategies (Nested Loop, Hash Join, Merge Join).
   - **Evaluate** B-tree, composite, partial, and GIN (`JSONB`) indexes, balancing read speedup against write amplification and storage overhead.
   - **Analyze** ACID properties, transaction boundaries, isolation levels (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`), row/table locks, and deadlocks.
   - **Apply** connection pooling patterns (`psycopg_pool` / `PgBouncer` concepts) to prevent connection exhaustion and diagnose slow/blocked sessions via `pg_stat_activity`.
8. **Topic Coverage:**
   - Storage & MVCC mental model (8 KiB heap pages, `xmin`/`xmax` tuple versions, dead tuples, `VACUUM` / `ANALYZE` statistics).
   - Indexes and trade-offs (B-tree internals, composite column order, covering `INCLUDE`, partial indexes, GIN for `JSONB`, write/update overhead, unused index cost).
   - Query execution plans (`EXPLAIN`, `EXPLAIN ANALYZE`, `BUFFERS`, estimated vs. actual rows, cost units, `Seq Scan`, `Index Scan`, `Bitmap Heap Scan`, `Hash/Merge/Nested Loop` joins).
   - Transactions & ACID properties (`BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT`, atomicity vs. durability).
   - Isolation levels and locking (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`, dirty/non-repeatable/phantom reads, `SELECT ... FOR UPDATE`, lock waits, deadlock detection).
   - Connection pooling (process-per-connection cost in PostgreSQL, client-side `psycopg_pool` vs. proxy `PgBouncer` transaction/session pooling).
9. **Proposed Chapter Structure (7 Chapters):**
   - `pgi-01-pages-mvcc-and-vacuum`: Heap pages, MVCC snapshots, why `UPDATE` writes a new tuple, `AUTOVACUUM`, and planner statistics (`ANALYZE`). (~2.5h)
   - `pgi-02-indexes-and-write-tradeoffs`: B-tree lookup mechanics, composite key leftmost-prefix rules, partial/expression/GIN indexes, and write amplification. (~3.0h)
   - `pgi-03-reading-explain-analyze`: Interpreting `EXPLAIN (ANALYZE, BUFFERS)` trees bottom-up, spotting bad row estimates, sorts spilling to disk, and join algorithms. (~3.0h)
   - `pgi-04-query-optimization-case-studies`: Fixing non-sargable predicates (`WHERE EXTRACT(YEAR FROM ts) = ...`), N+1 Python loops, and missing composite indexes. (~2.5h)
   - `pgi-05-transactions-acid-and-isolation`: ACID guarantees, `READ COMMITTED` vs. `REPEATABLE READ` vs. `SERIALIZABLE`, serialization failures and retry loops. (~3.0h)
   - `pgi-06-locking-deadlocks-and-concurrency`: Row-level vs. table-level locks, `SELECT FOR UPDATE`, `pg_locks`/`pg_stat_activity`, and reproducing/resolving a deadlock. (~2.0h)
   - `pgi-07-connection-pooling-and-diagnostics`: PostgreSQL backend process overhead, sizing pools (`psycopg_pool`, `PgBouncer` modes), and troubleshooting connection starvation. (~2.0h)
10. **Practical Learning:**
    - `EXPLAIN (ANALYZE, BUFFERS)` benchmark lab: seed 500k rows, measure a slow non-sargable query, rewrite and index it, and compare buffer hits and execution time.
    - Two-terminal concurrency lab: run two `psql` / Python sessions to observe `READ COMMITTED` vs. `REPEATABLE READ` snapshots and trigger a reproducible deadlock.
    - Connection-pool stress test: compare 50 unpooled worker connections vs. a bounded `psycopg_pool` against local PostgreSQL.
11. **Assessment Approach:**
    - Annotated `EXPLAIN ANALYZE` diagnosis questions (identifying the bottleneck node and proposing an evidence-backed fix).
    - Concurrency trace predictions (determining which transaction blocks, rolls back, or sees stale/fresh rows).
    - Performance-tuning mastery challenge with before/after query-plan verification.
12. **Competencies Supported:**
    - `comp-pg-performance-concurrency`: Diagnose and optimize PostgreSQL query plans, index designs, transaction isolation, locking, and connection pooling.
13. **Project Relationship:**
    - Directly fulfills the "troubleshoot slow queries" and reliable concurrent loading/pooling requirements of the *Relational Data Platform* project.
14. **Estimated Learning Hours:** **18 hours** (7 chapters).
15. **Difficulty Progression:** Storage/MVCC model → index mechanics → reading planner trees → systematic query tuning → multi-session isolation & deadlocks → pool architecture.

---

## Book 2.5 — Data Modelling & Analytical Warehousing

1. **Book Title:** Data Modelling & Analytical Warehousing *(shortTitle: `Data Modelling`)*
2. **Book Slug:** `data-modelling-warehousing` (Book ID: `data-modelling-warehousing`)
3. **Book Description:** Bridge transactional databases and analytical platforms—contrasting OLTP vs. OLAP, designing star and snowflake schemas, implementing SCD Types 1 and 2, comparing data warehouses and data lakes, and building batch vs. incremental loads.
4. **Purpose:** Normalization (`3NF`) optimizes transactional writes, not analytical reads or historical attribute tracking. This Book equips learners with dimensional modeling and warehouse architecture patterns essential for Data Engineers and sets up Pack 03's ingestion pipelines.
5. **Target Learner:** Learners who can write analytical SQL (CTEs, window functions) and design 3NF PostgreSQL schemas, ready to model analytical warehouses.
6. **Prerequisites:**
   - `comp-sql-analytical-composition`
   - `comp-db-relational-design`
7. **Learning Outcomes:**
   - **Analyze** architectural differences between OLTP and OLAP workloads (row vs. columnar orientation, query patterns, normalization vs. dimensional modeling).
   - **Create** star and snowflake schemas by identifying business process grain, fact tables (transactional, periodic snapshot, accumulating), and conformed dimension tables.
   - **Apply** Slowly Changing Dimensions (SCD Type 1 overwrites and SCD Type 2 effective-dated history rows) in SQL and Python.
   - **Evaluate** data warehouses, data lakes, and lakehouse architectures, selecting appropriate storage layers for raw vs. curated data.
   - **Design** batch versus incremental loading strategies (watermarks, `MERGE` / upserts, idempotent partitions) for analytical tables.
8. **Topic Coverage:**
   - OLTP vs. OLAP and transactional vs. analytical database engines.
   - Fact tables (grain, additive/semi-additive/non-additive measures) and dimension tables (surrogate keys, attributes).
   - Star schemas vs. snowflake schemas (join depth, usability, maintenance trade-offs).
   - Slowly Changing Dimensions: SCD Type 0, Type 1, and Type 2 (`valid_from`, `valid_to`, `is_current`, surrogate vs. natural business keys).
   - Data warehouses (structured, schema-on-write, SQL analytics) vs. data lakes (object storage, schema-on-read, raw/unstructured retention) and modern convergence.
   - Batch vs. incremental loading (full refresh vs. watermark/timestamp/CDC-style incremental `MERGE`, late-arriving data considerations).
9. **Proposed Chapter Structure (7 Chapters):**
   - `dmw-01-oltp-vs-olap-workloads`: Why 3NF transactional DBs struggle with wide analytical scans; row vs. columnar storage and workload isolation. (~2.0h)
   - `dmw-02-fact-and-dimension-tables`: Defining grain first, degenerate dimensions, fact types, and surrogate vs. natural keys. (~2.5h)
   - `dmw-03-star-and-snowflake-schemas`: Designing a star schema from an OLTP source; when snowflaking helps vs. hurts query simplicity. (~2.5h)
   - `dmw-04-slowly-changing-dimensions`: Implementing SCD Type 1 and SCD Type 2 in PostgreSQL (`MERGE` / effective-date ranges) and querying point-in-time history. (~3.0h)
   - `dmw-05-data-warehouses-and-data-lakes`: Warehouse vs. data lake trade-offs, medallion/layered storage (`raw` → `staging` → `mart`), and schema-on-write vs. schema-on-read. (~2.0h)
   - `dmw-06-batch-vs-incremental-loading`: Full reload vs. incremental watermark loading, idempotent upserts (`INSERT ... ON CONFLICT` / `MERGE`), and handling late-arriving facts. (~2.5h)
   - `dmw-07-dimensional-model-case-study`: Translating an operational PostgreSQL schema into a verified analytical star mart with automated grain/referential tests. (~1.5h)
10. **Practical Learning:**
    - Schema transformation lab: convert a 3NF order/inventory schema into a star schema (`fact_orders`, `dim_customer`, `dim_product`, `dim_date`).
    - SCD Type 2 lab: process 3 daily customer-attribute snapshots into `dim_customer` with `valid_from`/`valid_to`/`is_current` and verify historical revenue attribution.
    - Incremental loader lab: implement an idempotent watermark-based Python + SQL loader that produces identical results when re-run twice.
11. **Assessment Approach:**
    - Grain-definition and schema-critique exercises (catching fan-out traps from mixed-grain facts).
    - SQL + Python implementation challenges for SCD Type 2 updates and idempotent incremental loads.
12. **Competencies Supported:**
    - `comp-data-modelling-warehousing`: Model dimensional star/snowflake schemas, implement SCD Type 1/2, and design batch/incremental warehouse loads.
13. **Project Relationship:**
    - Defines the analytical star-schema target tables and incremental transformation layer of the *Relational Data Platform* project.
14. **Estimated Learning Hours:** **16 hours** (7 chapters).
15. **Difficulty Progression:** OLTP/OLAP contrast → grain & fact/dim fundamentals → star/snowflake design → temporal SCD Type 2 state → lake/warehouse architecture & incremental loading.
