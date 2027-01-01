# PGlite Technical Prototype — Validation Report

**Prototype Location (Isolated Outside Production Tree):**  
`C:\Users\ayith\.gemini\antigravity\brain\b695faae-3006-47d0-9e6e-ce2735f7dc70\scratch\pglite-prototype\`  
**Installed Package:** `@electric-sql/pglite` `0.6.4` (**PostgreSQL 19.0** on `wasm32-unknown-emscripten`)  
**Production Files Modified:** None (`package.json`, `src/`, `public/`, `content/`, and Git state untouched).

---

## 1. Prototype Setup & Bundle Footprint

- **Evidence Classification:** *Experimentally verified*
- Installed `@electric-sql/pglite` (`0.6.4`) in an isolated directory outside `c:\Users\ayith\OneDrive\Desktop\learning`.
- Measured uncompressed distribution artifact sizes in `node_modules/@electric-sql/pglite/dist/`:
  - `pglite.wasm`: **9,468,638 bytes** (~9.03 MiB)
  - `pglite.data`: **6,339,387 bytes** (~6.05 MiB)
  - `index.js`: **520 bytes**
  - **Total raw WASM + data payload:** ~15.08 MiB uncompressed (~3 MB gzipped per official PGlite docs).

---

## 2. Experiments Performed & Actual Results

### Experiment A — PostgreSQL Feature Compatibility Suite (`test-pg-compatibility.mjs`)
- **Evidence Classification:** *Experimentally verified*
- **17/17** live test groups executed and passed against `PGlite 0.6.4` (`PostgreSQL 19.0`):
  - **DDL, DML & Constraints:** `GENERATED ALWAYS AS IDENTITY`, `CHECK`, `FOREIGN KEY ... ON DELETE RESTRICT`, `UNIQUE NULLS NOT DISTINCT`, `RETURNING` — **passed**.
  - **Analytics & PG Dialect:** `WITH RECURSIVE`, `ROW_NUMBER`/`LAG`/`ROWS BETWEEN`, `MATERIALIZED VIEW` + `REFRESH`, `DISTINCT ON`, `FILTER (WHERE ...)`, `TIMESTAMPTZ`/`DATE_TRUNC`/`INTERVAL`, `JSONB` `@>` + `GIN` index — **passed**.
  - **Introspection & Programmability:** `pg_tables`, `pg_stat_activity` (returned `procs = 1`, confirming single-user mode), `PL/pgSQL` trigger + function, `CREATE ROLE` + `GRANT` — **passed**.
  - **Query Plans:** `EXPLAIN (ANALYZE, BUFFERS)` on 5,000 generated `events` rows returned real PostgreSQL planner output (`Seq Scan on events (cost=0.00..109.50 rows=1000 ...) Buffers: shared hit=93 dirtied=1 written=1`).
  - **Critical Limitation Discovered (`statement_timeout`):** Executing `WITH RECURSIVE inf(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM inf) SELECT count(*) FROM inf;` after `SET statement_timeout = '150'` **hung indefinitely (>60s)** until the Node process was killed. *Known limitation:* single-user Emscripten WASM lacks OS `SIGALRM` interrupt handling for tight CPU loops, proving Web Worker termination (`worker.terminate()`) is mandatory.

### Experiment B — Real Browser Web Worker Lifecycle & IndexedDB Persistence (`serve.mjs` + `web/index.html` + `web/sql-worker.js`)
- **Evidence Classification:** *Experimentally verified* (live Chromium at `http://127.0.0.1:4179`, zero console errors)
- Verified full state machine:
  1. `Uninitialized → Initializing → Ready` (`memory://` mode).
  2. Sequential `EXEC` + `QUERY` + deliberate missing-table error (`relation "missing_tbl" does not exist`) followed by recovery `SELECT count(*)` returning `[{"cnt":2}]` without crashing the worker.
  3. Infinite `WITH RECURSIVE` query interrupted at 400ms via `worker.terminate()` → `Terminated`, followed by clean reinitialization → `Ready` (`[{"answer":42}]`).
  4. `idb://proto-db` seeded (`[{"id":1,"body":"persisted_across_reload"}]`), survived a **full browser page reload**, and reset cleanly via `indexedDB.deleteDatabase('/pglite/proto-db')` → `[{"cnt":0}]`.

### Experiment C — Deterministic SQL Assessment (`test-sql-assessment.mjs`)
- **Evidence Classification:** *Experimentally verified*
- Executed 8/8 grading scenarios against fresh isolated `PGlite('memory://')` instances:
  - Correct query (`PASSED`), wrong join (`ROW_VALUE_MISMATCH`), unordered match when `orderMatters=false` (`PASSED`), unordered rejection when `orderMatters=true` (`ROW_VALUE_MISMATCH`), duplicate rows (`ROW_COUNT_MISMATCH`), `NULL` vs `0` (`ROW_VALUE_MISMATCH`), syntax error (`SQL_EXECUTION_ERROR`), and `DELETE` smuggling attempt blocked by extended query protocol + `BEGIN READ ONLY` (`SQL_EXECUTION_ERROR`).

### Experiment D — Untested / Documentation-Only Areas
- **Offline Service Worker caching (`public/sw.js`):** *Verified from authoritative documentation & existing `pyodide` SW code* (not tested in production `sw.js` because modifying `sw.js` was out of scope).
- **Safari OPFS (`opfs-ahp://`) & Multi-Tab IDB Contention:** *Known limitation / Verified from authoritative documentation* (Safari caps open sync access handles at 252 vs >300 PG files).
- **Local PostgreSQL 16+ Comparison:** *Untested assumption* in this run (`psql` inside WSL2 was not invoked).
