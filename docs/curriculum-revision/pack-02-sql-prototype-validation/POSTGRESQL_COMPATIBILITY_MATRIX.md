# Pack 02 — PostgreSQL Feature Compatibility Matrix

Every feature is classified by **Validation Status** and **Evidence Class** (`Experimentally verified`, `Verified from authoritative documentation`, `Known limitation`, `Untested assumption`).

| Capability / Feature | Required By Book(s) | Validation Status | Required Runtime | Evidence & Notes |
|---|---|---|---|---|
| **Basic `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `RETURNING`** | 2.1, 2.3 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`test-pg-compatibility.mjs` #2). |
| **Filtering, sorting, `GROUP BY`, `HAVING`, 3VL `NULL`** | 2.1, 2.2 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#3`: `COUNT(*)`, `COUNT(amount)`, `COALESCE`, `HAVING`). |
| **Joins (`INNER`/`LEFT`/`RIGHT`/`FULL`) & Subqueries** | 2.1, 2.2 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#4`: `EXISTS`, `LEFT JOIN` in assessment test). |
| **CTEs (`WITH`) & Recursive CTEs (`WITH RECURSIVE`)** | 2.2 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#5`). Infinite recursion requires JS `worker.terminate()` (`#17` finding). |
| **Window Functions (`ROW_NUMBER`, `LAG`, `ROWS`/`RANGE`)** | 2.2, 2.5 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#6`). |
| **Views & Materialized Views (`REFRESH`)** | 2.3, 2.5 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#7`). |
| **Constraints (`PK`, `FK`, `CHECK`, `UNIQUE NULLS NOT DISTINCT`)** | 2.3 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#8`). |
| **Indexes (`B-tree`, composite, partial, `GIN`)** | 2.3, 2.4 | **Supported and validated in PGlite** | PGlite + WSL2 PG | *Experimentally verified* (`#9`). Syntax/plans work in PGlite; 500k-row disk benchmarks require WSL2 PG. |
| **Transactions & `SAVEPOINT` (`BEGIN`/`COMMIT`/`ROLLBACK`)** | 2.1, 2.3, 2.4 | **Supported and validated in PGlite** | PGlite (single-session) + WSL2 PG | *Experimentally verified* (`#10`). |
| **`JSON` and `JSONB` (`@>`, `->>`, `jsonb_build_object`)** | 2.3, 2.4 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#9`). |
| **`DATE`, `TIMESTAMP`, `TIMESTAMPTZ`, `INTERVAL`, `DATE_TRUNC`** | 2.1, 2.2, 2.3 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#11`). |
| **`DISTINCT ON` & `FILTER (WHERE ...)`** | 2.1, 2.2 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#12`). |
| **System Catalogs (`pg_catalog`, `information_schema`)** | 2.3, 2.4 | **Partially supported / subject to limitations** | PGlite (schema) + WSL2 PG (activity/locks) | *Experimentally verified* (`#13`): `pg_tables` works; `pg_stat_activity` shows only `1` backend in PGlite. |
| **`EXPLAIN` & `EXPLAIN (ANALYZE, BUFFERS)` + Index Usage** | 2.4 | **Partially supported / subject to limitations** | PGlite (small) + **WSL2 PG** (large/disk) | *Experimentally verified* (`#9`): real PG plan returned, but WASM memory limits dataset scale to <=100k rows. |
| **Stored Functions (`PL/pgSQL`) & Triggers** | 2.3, 2.5 | **Supported and validated in PGlite** | PGlite (Browser) | *Experimentally verified* (`#14`). |
| **Roles & Permissions (`CREATE ROLE`, `GRANT`)** | 2.3, 2.4 | **Partially supported / subject to limitations** | PGlite (DDL) + WSL2 PG (multi-user auth) | *Experimentally verified* (`#15`): DDL succeeds, but PGlite runs as single superuser without multi-client auth. |
| **Isolation Levels (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`)** | 2.4 | **Requires real PostgreSQL** (for behavioral proof) | **WSL2 PostgreSQL 16+** | *Experimentally verified* (`#16`) + *Known limitation*: syntax accepted, but concurrent anomalies cannot occur in single-user mode. |
| **Concurrent Sessions, Locks & Deadlocks (`SELECT FOR UPDATE`, `pg_locks`)** | 2.4 | **Requires real PostgreSQL** | **WSL2 PostgreSQL 16+** | *Known limitation* / *Verified from authoritative documentation*: Emscripten WASM runs single-user mode (`pg_stat_activity = 1`). |
| **Logical Backups (`pg_dump` / `pg_restore`), Alembic & `psycopg_pool`** | 2.3, 2.4, 2.5 | **Requires real PostgreSQL** | **WSL2 PostgreSQL 16+** | *Known limitation*: OS CLI tools and TCP connection pooling cannot run inside browser WASM. |
| **Large Datasets (>=250k–500k rows) & Analytical Benchmarks** | 2.4, 2.5 | **Requires real PostgreSQL** | **WSL2 PostgreSQL 16+** | *Known limitation*: Browser WASM heap/IDB serialization bottlenecks above ~100k rows. |
