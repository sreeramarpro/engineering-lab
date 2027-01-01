# SQL Architecture — Decision Recommendation

## Recommendation: **Approve With Conditions**

Approve the **PGlite (Web Worker) + Local WSL2 PostgreSQL 16+ Hybrid Architecture** with one shared `SqlLab` Learning Environment for Pack 02 (*SQL & Database Engineering*).

---

## 1. Explicit Reasoning

1. **PGlite solves Books 2.1, 2.2, and Browser DDL/JSONB in 2.3/2.5 cleanly:** Live testing (`PGlite 0.6.4`, PostgreSQL 19.0 WASM) verified 17/17 PostgreSQL syntax, constraint, `JSONB`, window-function, `WITH RECURSIVE`, `TIMESTAMPTZ`, `DISTINCT ON`, `FILTER`, and `EXPLAIN (ANALYZE, BUFFERS)` capabilities, plus clean browser Web Worker execution, `idb://` persistence across reloads, and 8/8 deterministic assessment cases.
2. **PGlite cannot stand alone for Book 2.4:** Experimentally verified `pg_stat_activity` shows `1` single-user process, and `SET statement_timeout` does not interrupt infinite CPU loops in Emscripten WASM. Real multi-session MVCC isolation/deadlock labs, `psycopg_pool`, `pg_dump`/`pg_restore`, and 500k-row disk benchmarks genuinely require **Local WSL2 PostgreSQL 16+**.
3. **No Pack 03/DuckDB Detour Needed Now:** Deferring `DuckDB-Wasm` avoids adding another 1.8–2.8 MB WASM runtime and `COOP`/`COEP` header complexity while Pack 02 focuses on PostgreSQL engineering.

---

## 2. Conditions & Unresolved Risks

1. **Mandatory JS Watchdog Termination:** Because `SET statement_timeout` does not abort tight CPU loops in PGlite, `SqlRunner` must enforce JS `worker.terminate()` timeouts.
2. **Safari Storage Constraint:** Production must use `memory://` (exercises/assessments) and `idb://` (sandboxes)—never `opfs-ahp://` (Safari 252 sync-handle limit).
3. **Dataset Size Cap in Browser:** Browser seed datasets must stay <=100k rows (~<=5 MB compressed in Book ZIPs); larger benchmarks belong in WSL2 PostgreSQL.
4. **Offline Pre-Caching Verification:** Self-hosted `/public/sql-runtime/` caching in `public/sw.js` was designed from existing Pyodide patterns and still requires live browser offline verification during Stage 2 implementation.

---

## 3. Cost, Complexity & Recommended Next Step

- **Complexity:** Medium–Large for MVP (Stage 1: **10–14 engineering days** to unblock Books 2.1 & 2.2); Large for full production quality (Stages 1–3: **22–30 engineering days**).
- **Recommended Next Step (After Human Approval):** Execute **Stage 1** (install `@electric-sql/pglite` + `@codemirror/lang-sql`, build `sql-worker.js`, `SqlRunner`, `SqlLab`, `SqlResultsGrid`, and `sqlGrader.ts`, and verify with unit + E2E tests) before authoring Book 2.1 (*SQL Querying & Relational Foundations*) chapters.
