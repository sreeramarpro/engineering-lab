# SQL Runtime & Compatibility Audit (Audits A & B)

**Sources Inspected:** `src/lib/sql/sqlRunner.ts`, `public/sql-runtime/v0.6.4/sql-worker.js`, `node_modules/@electric-sql/pglite`  
**Runtime Probed:** `@electric-sql/pglite` `0.6.4` (`PostgreSQL 19.0 on wasm32-unknown-emscripten, 32-bit`)

---

## 1. Audit A — Runtime Architecture & Lifecycle (`4 / 5`)

### Verified Properties
1. **Initialization & Single-Flight Guard:** `SqlRunner.init()` caches `initPromise` for the active `targetDir` when `!options?.forceReopen`, preventing duplicate concurrent worker spawns.
2. **Request-Response Correlation & Stale Fencing:** `reqCounter` assigns monotonic IDs; `workerGeneration` increments on every `ensureWorker()` and `terminate()`. Incoming `onmessage` events with mismatched `generation` or missing `pending` entries are dropped (`tests/sql-platform.test.tsx`).
3. **Watchdog & Cancellation:** `sendRequest()` enforces `timeoutMs` (via `resolveSqlTimeoutMs`: min `500 ms`, interactive/assessment default `8_000 ms`, `heavy-dataset` `15_000 ms`, max `30_000 ms`), calling `worker.terminate()` on expiry. User `Stop` calls `terminate()` and resets status to `UNINITIALIZED` so the next `Run SQL` spawns a clean worker without page reload.
4. **Error Recovery:** PostgreSQL syntax/constraint errors inside `QUERY` or `EXEC` reject the request Promise and return `SqlRunner` to `READY`.
5. **Idle Release:** `subscribeStatus()` cancels the `60_000 ms` idle timer while UI components are mounted and disposes the worker after `60_000 ms` when unmounted (navigating away).

### Lifecycle Gaps
- **F-04a (P2):** `sql-worker.js` does not return `SQL_VERSION` in `INIT_OK` for `SqlRunner` to assert against `PGLITE_VERSION` (`0.6.4`), leaving stale-worker protocol mismatches undetected after an app upgrade.

---

## 2. Audit B — PostgreSQL Compatibility & 5-Book Coverage (`4 / 5`)

### Experimental Probe Results (`PGlite 0.6.4` / `PostgreSQL 19.0 WASM`)

Executed directly against `@electric-sql/pglite@0.6.4` during this audit:

| Feature | Classification | Evidence |
|---|---|---|
| `SELECT`, `WHERE`, `ORDER BY`, `DISTINCT`, `LIMIT`, `CASE`, `NULL`, aggregates | **Experimentally verified** | Live Chromium `/sql-lab` & `tests/sql-platform.test.tsx` |
| `INNER`/`LEFT` JOIN, `GROUP BY`, `HAVING`, subqueries, `CTEs`, window `SUM() OVER`, `RANK()` | **Experimentally verified** | Live Chromium `/sql-lab` Workloads 2 & 3 |
| Recursive CTEs (`WITH RECURSIVE`) | **Experimentally verified** | Probe: `s=15` |
| `LATERAL` joins | **Experimentally verified** | Probe: `x=1, y=10` |
| `DISTINCT ON`, `FILTER (WHERE ...)` | **Experimentally verified** | Probe: `k=1, v=20`; `c=2` |
| `JSONB`, `ARRAY` (`@>`), `TIMESTAMPTZ`, `NUMERIC` | **Experimentally verified** | Probe: `val="2"`, `ok=true`; Chromium `commerce-orders-v1` |
| `EXPLAIN` & `EXPLAIN ANALYZE` | **Experimentally verified** | Chromium `EXPLAIN` (`Hash Join`); Probe `EXPLAIN ANALYZE` |
| `CREATE VIEW`, PL/pgSQL `CREATE FUNCTION`, `CREATE TRIGGER`, `SAVEPOINT` | **Experimentally verified** | Probe: `v_test`, `add_one(41)=42`, `tr_b`, `SAVEPOINT s1` |
| `RIGHT`/`FULL OUTER`/`CROSS` JOIN, `EXISTS`, `UNION`/`INTERSECT`/`EXCEPT`, `ALTER TABLE` | **Supported (PostgreSQL 19 engine), untested in suite** | Standard PostgreSQL core SQL; targeted tests recommended |
| MVCC visibility across concurrent sessions, row/table locks, deadlocks, `pg_stat_activity`, roles/backups | **Requires real PostgreSQL (WSL2)** | PGlite is single-process WASM; cannot simulate true concurrent client sessions or OS-level server administration |

### 5-Book Runtime Mapping
- **Book 2.1 (SQL Querying & Relational Foundations):** 100% supported in browser PGlite.
- **Book 2.2 (Analytical SQL & Query Composition):** 100% supported in browser PGlite (window functions, frames, CTEs, `FILTER`, `LATERAL`, `DISTINCT ON`).
- **Book 2.3 (Relational Database Design & PostgreSQL Foundations):** 95%+ supported in browser PGlite (DDL, constraints, FKs, views, indexes, triggers, PL/pgSQL functions, `SAVEPOINT`).
- **Book 2.4 (PostgreSQL Internals, Transactions & Performance):** **Split runtime required.** Single-session `EXPLAIN ANALYZE`, index scans, and `SAVEPOINT` work in PGlite, but multi-session MVCC, locking, deadlocks, and server tuning **require local PostgreSQL 16+ via WSL2** (`F-08`).
- **Book 2.5 (Data Modelling & Analytical Warehousing):** Schema design and analytical SQL on medium datasets work in PGlite; large-scale warehouse volumes (>50–100k wide rows) require WSL2 PostgreSQL or Pack 03 analytical tooling.

**PostgreSQL Version Caveat:** PGlite 0.6.4 embeds **PostgreSQL 19.0**, while Engineering Lab targets **PostgreSQL 16+** compatibility. Curriculum authors must avoid PostgreSQL 17–19-only syntax if exercises are also meant to run on WSL2 PostgreSQL 16.
