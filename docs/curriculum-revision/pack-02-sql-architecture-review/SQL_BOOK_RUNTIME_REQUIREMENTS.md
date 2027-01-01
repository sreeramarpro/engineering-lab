# Book-by-Book SQL Runtime Requirements (Reviewed)

Challenging the assumption that Books 2.3 or 2.5 should become wholly WSL2-dependent just because operational/project exercises need real PostgreSQL.

**Classification Key:**
1. **Browser PGlite only**
2. **Browser PGlite preferred, with optional real PostgreSQL**
3. **Real PostgreSQL required (WSL2)**
4. **Runtime-dependent or not yet validated**

---

## Book 2.1 — SQL Querying & Relational Foundations (16h)
- `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, `GROUP BY`, `HAVING`, `CASE`, joins, 3VL `NULL`, `TIMESTAMPTZ`/`DATE_TRUNC`, `DISTINCT ON`, `FILTER`: **1. Browser PGlite only** (*Verified through executable evidence*).
- Safe DML (`INSERT`/`UPDATE`/`DELETE`/`RETURNING`): **1. Browser PGlite only** (*Verified through executable evidence*).
- **Book Verdict:** **100% unblocked by PGlite alone.**

## Book 2.2 — Analytical SQL & Query Composition (18h)
- Subqueries, `EXISTS`/`IN`, `WITH` & `WITH RECURSIVE`, `ROW_NUMBER`/`RANK`/`LAG`/`LEAD`, `ROWS`/`RANGE` frames, cohort/funnel analytics on 10k–50k rows: **2. Browser PGlite preferred, with optional real PostgreSQL** (*Verified through executable evidence* for syntax; 50k-row browser memory/speed is an *Unverified assumption* pending Stage 2 dataset benchmark).
- **Book Verdict:** **Unblocked by PGlite alone** (keep browser datasets <=50k rows).

## Book 2.3 — Relational Database Design & PostgreSQL Foundations (18h)
- `CREATE TABLE`, `PK`/`FK`/`CHECK`/`UNIQUE NULLS NOT DISTINCT`, 1NF–3NF normalization refactoring, `NUMERIC`, `TIMESTAMPTZ`, `UUID`, `JSONB` `@>` queries: **1. Browser PGlite only** (*Verified through executable evidence*).
- `pg_dump` / `pg_restore`, Alembic CLI migrations, Python `psycopg` v3 local app patterns: **3. Real PostgreSQL required (WSL2)** (*Known limitation*: CLI tools & TCP sockets do not run in browser WASM).
- **Book Verdict:** **Do NOT gate the entire Book on WSL2.** Chapters `rdb-01`–`rdb-05` run in Browser PGlite; `rdb-06`–`rdb-08` use WSL2 `local-cli` + Project ZIPs.

## Book 2.4 — PostgreSQL Internals, Transactions & Performance (18h)
- Single-query `EXPLAIN (ANALYZE, BUFFERS)` reading & `B-tree`/`GIN` index basics on <=50k rows: **2. Browser PGlite preferred** (*Verified through executable evidence*, noting PG 19.0 vs PG 16+ minor plan differences).
- Multi-session MVCC snapshots (`READ COMMITTED` vs `REPEATABLE READ` vs `SERIALIZABLE`), `SELECT FOR UPDATE`, `pg_locks`/`pg_stat_activity`, deadlocks, `psycopg_pool`, 500k-row disk buffer benchmarks: **3. Real PostgreSQL required (WSL2)** (*Verified through executable evidence*: `pg_stat_activity` = `1` in PGlite).
- **Book Verdict:** **Requires WSL2 PostgreSQL 16+** for core concurrency, locking, and large-scale performance chapters (`pgi-04`–`pgi-07`).

## Book 2.5 — Data Modelling & Analytical Warehousing (16h)
- Star/snowflake DDL, `fact_*`/`dim_*` grain queries, SCD Type 1 & Type 2 (`MERGE` / effective-date queries) on <=50k rows: **2. Browser PGlite preferred** (`MERGE` in PGlite PG 19.0 is *Supported by authoritative documentation*, **Untested assumption** in prototype).
- Incremental Python + `psycopg` watermark loader & *Relational Data Platform* integration: **3. Real PostgreSQL required (WSL2)** (via `ProjectZipWorkflow`).
- **Book Verdict:** Conceptual & SQL modeling chapters run in PGlite; ingestion/project milestones run in WSL2 PostgreSQL.
