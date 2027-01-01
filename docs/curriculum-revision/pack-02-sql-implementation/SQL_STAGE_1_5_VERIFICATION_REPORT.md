# SQL Stage 1.5 Verification Report

**Milestone:** Stage 1.5 — SQL Learning Environment Verification, Hardening & Learner Experience Validation  
**Date:** 2026-12-31  
**Target Route:** `/sql-lab` (`src/app/sql-lab/page.tsx`, `src/components/lab/SqlSandboxPageClient.tsx`)  
**Runtime:** `@electric-sql/pglite` `0.6.4`

---

## 1. Defects Discovered & Fixed During Verification

| Severity | Defect | Root Cause | Resolution |
|---|---|---|---|
| **P0** | Browser WebAssembly initialization failed (`Failed to execute 'compile' on 'WebAssembly': HTTP status code is not ok`) | `PGlite 0.6.4` fetches `./initdb.wasm` alongside `./pglite.wasm` at runtime; `initdb.wasm` was missing from `public/sql-runtime/v0.6.4/` and cache manifests | Staged `initdb.wasm` in `public/sql-runtime/v0.6.4/initdb.wasm` and added it to `sql-worker.js`, `src/lib/sql/runtimeCache.ts`, `public/sw.js`, and `tests/sql-platform.test.tsx` (14 total assets) |
| **P1** | Multi-statement SQL scripts (`CREATE TABLE ...; INSERT ...; SELECT ...;`) failed in `SqlLab` | `db.query()` uses PostgreSQL's extended-query protocol (`cannot insert multiple commands into a prepared statement`) | Added `runQueryWithMultiFallback()` in `sql-worker.js` to fall back to `db.exec()` on multi-statement SQL and return the final tabular result |
| **P1** | Reopening `idb://` sandbox or running sequential `memory://` statements clobbered or crashed existing tables | `SqlLab.ensureInitialized()` called `initializeAndVerifyDataset` with `forceReopen: true` on every query | `SqlLab.ensureInitialized()` now skips re-init when `sharedSqlRunner` is already `READY` on `dataDir`, and seeds `idb://` sandboxes only when `tables.length === 0` |
| **P1** | `handleReset` double-seeded and did not notify sibling tabs | `handleReset` called both `reset()` and `initializeAndVerifyDataset(..., { reset: true })` without `notifyReset()` | Consolidated into a single `reset()` + verification query + `coordinatorRef.current?.notifyReset()` |
| **P2** | Fixed `8_000 ms` timeout without profile bounds; advisory-only `BroadcastChannel` | No `resolveSqlTimeoutMs` bounds or Web Locks serialization | Added `resolveSqlTimeoutMs` (`500–30_000 ms`) in `sqlRunner.ts` and `withLock` (`navigator.locks`) in `sandboxCoordinator.ts` |

---

## 2. Live Chromium Workload Results (`/sql-lab`)

All 5 progressive workloads executed cleanly via visible UI controls on `http://localhost:3005/sql-lab` (`0` console errors, `0` failed network requests):

1. **Foundations (`SELECT`/`WHERE`/`ORDER BY`/`LIMIT`):** `3 row(s)` in `1.8 ms`.
2. **Relational (`LEFT JOIN`/`GROUP BY`/`COALESCE`):** `4 row(s)` in `10 ms`; confirmed zero-order customer `Devon Brooks` returned `order_count = 0`, `gross_spend = 0.00`.
3. **Advanced (`WITH` CTE + `SUM(...) OVER` + `RANK() OVER`):** `3 row(s)` in `6.7 ms` (`running_customer_total`, `order_rank`).
4. **DDL/DML (Multi-statement `CREATE TABLE` + `INSERT` + `SELECT`):** `1 row(s)` in `14.4 ms`; `Schema Explorer` updated from `4` to `5` tables (`learner_notes`).
5. **`EXPLAIN`:** `6 row(s)` in `9.8 ms` (`QUERY PLAN` showing `Hash Join`).
6. **Error Recovery & `Reset DB`:** `SELEC * FROM customers;` displayed `syntax error at or near "SELEC"`; immediate follow-up `SELECT COUNT(*)::int AS total_customers FROM customers;` returned `4` without reload; `Reset DB` removed `learner_notes` and restored `Schema Explorer (4)`.

---

## 3. Regression Checks

- **Python Lesson & CodeLab (`/lessons/pyf-01-programs-and-interpreter`):** Verified `200 OK`, `0` console errors, `0` failed requests, and interactive Pyodide CodeLab rendered cleanly.
- **Narrow Viewport (`390x844`):** Verified `<main>` width `380px` with zero horizontal overflow and usable editor/Run controls.
- **Pack 02 Lifecycle:** Remains `draft` / `pending_human_review`.
