# Pack 02 — Gap Analysis Across Books 2.1–2.5

This gap analysis evaluates the current Pack 02 design (`content/packs/sql-database-engineering/pack.json`, `content/proposed/books.json`, and `BOOK_2_1_FIVE_BOOK_SCOPE_MATRIX.md`) against the formal Pack 02 educational mission and Section 4–5 checklists.

---

## 1. Summary of Findings

The five-Book architecture (`2.1` through `2.5`) is **structurally sound** and already covers ~85% of the mission. However, **seven concrete technical/engineering gaps** and **one placement-assessment gap** were identified where topics are either missing from `proposed/books.json` or treated too narrowly for professional/placement readiness.

---

## 2. Missing Competencies (Must Be Added to Existing Books)

| # | Missing Area | Why It Matters for Placements & Engineering | Recommended Owner | Proposed Addition |
|---|---|---|---|---|
| **G-1** | **Views, Materialized Views (`REFRESH CONCURRENTLY`), Triggers & `PL/pgSQL` Boundaries** | Frequently tested in SQL/DB interviews ("view vs materialized view", "when to use triggers vs app logic"); essential in PostgreSQL engineering. | **Book 2.3** (`rdb-03` or new section in `rdb-05`/`rdb-08`) | Teach updatable vs. standard views, materialized views + `REFRESH CONCURRENTLY`, basic trigger mechanics (`updated_at` / audit), and why core business rules belong in constraints or app code rather than hidden trigger chains. |
| **G-2** | **Bulk Loading & Data Import/Export (`COPY`, `\copy`, `psycopg` `copy()`)** | Row-by-row `INSERT`s fail on 100k+ row datasets; `COPY` is the #1 PostgreSQL ingestion primitive for Data Engineers. | **Book 2.3** (`rdb-08`) & **Book 2.5** (`dmw-06`) | Teach server `COPY` vs. client `\copy`, CSV header/delimiter/encoding/NULL handling, and `psycopg` `cursor.copy()` performance vs. batched `executemany`. |
| **G-3** | **Database Roles & Least-Privilege Security (`ROLE`, `GRANT`, `REVOKE`, RLS awareness)** | Connecting apps as `postgres` superuser is a classic production anti-pattern; RBAC is expected database engineering hygiene. | **Book 2.3** (`rdb-01` & `rdb-07`) | Teach `CREATE ROLE`, read-only vs. read-write app roles, schema/table `GRANT`/`REVOKE`, and conceptual Row-Level Security (RLS). |
| **G-4** | **`pg_stat_statements` & Declarative Table Partitioning Awareness** | `pg_stat_statements` is the primary tool for spotting slow aggregate workloads in production; range partitioning is standard for large time-series/fact tables. | **Book 2.4** (`pgi-07`) & **Book 2.5** (`dmw-06`) | Add `pg_stat_statements` query triage to `pgi-07` and declarative range partitioning + partition pruning to `pgi-02`/`dmw-06`. |

---

## 3. Underdeveloped Topics (Need Explicit Expansion in Stage 2 Blueprints)

| # | Underdeveloped Area | Current State | Required Expansion | Owner |
|---|---|---|---|---|
| **G-5** | **`GROUPING SETS`, `ROLLUP`, `CUBE` & `CROSS JOIN LATERAL`** | `GROUPING SETS` is mentioned in the 2.1 scope matrix as owned by 2.2, but absent from `proposed/books.json` for `analytical-sql`. `LATERAL` is absent. | Explicitly add `GROUPING SETS`/`ROLLUP`/`CUBE` and `CROSS JOIN LATERAL` (top-N per group alternative & correlated table expressions) to Book 2.2. | **Book 2.2** |
| **G-6** | **BCNF (Boyce-Codd Normal Form) & Exclusion Constraints** | `rdb-04` stops at `3NF`. Overlapping candidate keys (where a table is in `3NF` but not `BCNF`) are a classic interview & design edge case. | Include `BCNF` alongside `1NF`–`3NF` in `rdb-04`, plus PostgreSQL `EXCLUDE USING` awareness for non-overlapping date/range invariants. | **Book 2.3** |
| **G-7** | **Prepared Statements, `CREATE INDEX CONCURRENTLY`, `SKIP LOCKED`, Optimistic Locking & PITR/WAL Concepts** | `rdb-07` covers only `pg_dump`; `rdb-08` covers parameterized SQL without prepared-statement mechanics; `pgi-06` omits `SKIP LOCKED` and optimistic locking. | Add prepared-statement parse/bind/execute lifecycle (`rdb-08`), WAL/PITR conceptual contrast with `pg_dump` (`rdb-07`), `CREATE INDEX CONCURRENTLY` (`pgi-02`), and `SKIP LOCKED` + version-column optimistic locking (`pgi-06`). | **Books 2.3 & 2.4** |
| **G-8** | **Unassisted Placement-Readiness Assessment** | `relational-data-platform` tests *building* a project, not solving unfamiliar timed/unassisted SQL + schema + `EXPLAIN` problems and explaining trade-offs. | Add a Pack-level **Placement Readiness Gate** (see `PACK_02_PLACEMENT_READINESS_FRAMEWORK.md`) combining unfamiliar SQL synthesis, bug diagnosis, schema critique, and `EXPLAIN` interpretation. | **Pack 02 Capstone / Book 2.5** |

---

## 4. Overlapping Content Check

- **Book 2.1 vs. Book 2.2:** Clean boundary. Book 2.1 owns `EXISTS`/`NOT EXISTS` (to avoid `NOT IN (NULL)`) and simple derived tables (`FROM (...)`); Book 2.2 owns scalar/correlated subqueries, `WITH` CTEs, `WITH RECURSIVE`, `LATERAL`, and all window functions.
- **Book 2.1 vs. Book 2.3:** Clean boundary. Book 2.1 introduces `PK`/`FK`/`CHECK`/`UNIQUE` only so learners can *read* and *respect* constraints during `SELECT` and DML (`sqlf-01`, `sqlf-04`); Book 2.3 owns DDL design, normalization, and migrations.
- **Book 2.4 vs. Book 2.5:** Minor potential overlap on `MERGE`/upserts and partitioning — resolved cleanly by assigning **transactional concurrency/MVCC & index tuning** to Book 2.4 and **analytical grain/SCD2/incremental watermark loading** to Book 2.5.

---

## 5. Intentionally Excluded Areas (Outside Pack 02 Scope)

- **Distributed Big Data & Streaming:** Apache Spark, Kafka, Debezium CDC, Airflow/Dagster orchestration (belongs to Pack 03+ Data Ingestion/Platform tracks).
- **Specialized DBA Cluster Operations:** Patroni/repmgr HA failover, streaming replication tuning, pg_hba TLS mTLS PKI internals, custom C extensions.
- **Vendor-Specific Cloud Warehouse Billing/Admin:** Snowflake credit tuning, BigQuery slot reservations (conceptual OLAP/warehouse principles in Book 2.5 transfer directly without vendor lock-in).
