# SQL Execution Engine Comparison (Pack 02)

This document evaluates five candidate SQL execution approaches against Pack 02 (*SQL & Database Engineering*, PostgreSQL 16+ target) using verified official technical documentation and Engineering Lab repository constraints.

---

## 1. Engine Categories

1. **Browser SQL Engines (Non-PostgreSQL):** SQLite (`@sqlite.org/sqlite-wasm`, `sql.js`), DuckDB-Wasm (`@duckdb/duckdb-wasm`).
2. **PostgreSQL-Compatible Browser Runtime:** PGlite (`@electric-sql/pglite` — PostgreSQL compiled to WebAssembly).
3. **Full Local PostgreSQL Server:** Native PostgreSQL 16+ running in WSL2 Ubuntu (or native OS) + Python `psycopg` v3 / `psql`.
4. **External Database Tools / Clients:** `psql`, DBeaver, pgAdmin, VS Code PostgreSQL extensions.

> **Key Distinction:** Neither SQLite nor DuckDB is PostgreSQL. While DuckDB's SQL dialect borrows heavily from PostgreSQL for `SELECT` analytics, **neither** implements PostgreSQL's `pg_catalog`, MVCC `xmin`/`xmax` internals, `READ COMMITTED` vs. `SERIALIZABLE` locking, `EXPLAIN (ANALYZE, BUFFERS)` planner nodes, `GIN` indexes on `JSONB`, or `pg_dump`/`pg_restore`.

---

## 2. Detailed Comparison Matrix

| Criterion | A. SQLite-Wasm (`@sqlite.org/sqlite-wasm` / `sql.js`) | B. DuckDB-Wasm (`@duckdb/duckdb-wasm`) | C. PGlite (`@electric-sql/pglite`) | D. Local PostgreSQL 16+ (WSL2) | E. External DB Clients (`psql` / DBeaver / pgAdmin) |
|---|---|---|---|---|---|
| **PostgreSQL Compatibility** | **Low** (dynamic typing, no `TIMESTAMPTZ`, no `JSONB` `@>`, different `DATE_TRUNC`/`GENERATE_SERIES`, no `SERIAL`/`IDENTITY` parity) | **Medium-High for SELECT**, **Low for DDL/Internals** (no PG `pg_catalog`, no MVCC/locks, different `EXPLAIN`) | **Very High** (real PostgreSQL compiled to WASM: PG types, `JSONB`, `CTE`, `WINDOW`, `DISTINCT ON`, `FILTER`, `pg_catalog`, `EXPLAIN`) | **100% Native** (reference target for Pack 02) | Connects to D (client only, not an engine) |
| **SQL Feature Coverage** | Core SQL, CTEs, window functions (SQLite 3.25+) | Rich OLAP SQL, Parquet/CSV/JSON, CTEs, window functions | Full single-user PostgreSQL SQL, DDL, constraints, triggers, views, PL/pgSQL | Full PostgreSQL 16+ feature set | Depends on connected server (D) |
| **Browser Execution** | Yes (100% client-side WASM) | Yes (100% client-side WASM) | Yes (100% client-side WASM) | **No** (OS process / WSL2 service) | **No** (external desktop/CLI tools) |
| **Offline Operation** | Yes (once cached in SW) | Yes (once cached in SW) | Yes (once self-hosted & cached in SW) | Yes (100% local on learner machine) | Yes (against local server) |
| **Bundle Size (Gzipped)** | `@sqlite.org/sqlite-wasm`: ~64 KB–212 KB; `sql.js`: ~500–600 KB | ~1.8 MB–2.8 MB core (+ optional extensions) | ~3 MB gzipped | 0 KB browser bundle (OS package) | 0 KB browser bundle |
| **Memory Requirements** | Very low (~10–30 MB) | Moderate–High (~50–300 MB for analytical scans) | Moderate (~50–150 MB in-memory / IDB VFS) | OS RAM (configurable `shared_buffers`) | OS RAM |
| **Dataset Size** | Small–Medium (10k–100k rows easily; OPFS up to GBs) | **Large** (columnar vectorized; 500k–millions of rows smoothly) | Small–Medium (10k–250k rows well; large DBs hit `idb://` flush overhead) | **Large** (millions of rows, 500k+ index benchmarks) | N/A |
| **Startup Performance** | <100 ms | ~300–800 ms | ~400–1200 ms | Instant once WSL2 `systemd` service runs | Instant |
| **Persistence** | `sqlite-wasm`: OPFS (`opfs-sahpool`); `sql.js`: in-memory + manual IDB export | In-memory or OPFS | `idb://` (all browsers, serialization overhead) or `opfs-ahp://` (broken on Safari due to 252 sync-handle limit) | Native ext4 disk (`PGDATA`) | N/A |
| **Dataset Reset & Isolation** | Instant (drop/recreate in-memory DB or fresh worker) | Instant (re-create DB instance) | Fast (`new PGlite()` in-memory for exercises; `idb://` clear for workspace) | Schema/DB drop & recreate via `psql` / migration | Manual via SQL/scripts |
| **Multiple DBs / Workspaces** | Trivial (multiple instances) | Trivial | Supported via distinct `dataDir` / in-memory instances | Native multi-DB + schemas | Multi-connection tabs |
| **Concurrent Sessions & Locking** | **No** (single writer, no PG MVCC) | **No** (single-instance analytical engine) | **No real concurrency** (Emscripten single-user mode; multiplexes calls sequentially—cannot demonstrate real blocking deadlocks!) | **Yes (Full)** — real multi-session `READ COMMITTED`, `SERIALIZABLE`, `SELECT FOR UPDATE`, deadlocks | **Yes** (multi-tab against D) |
| **Transactions** | Basic ACID | Basic | Full PG transaction syntax (`BEGIN`/`COMMIT`/`ROLLBACK`/`SAVEPOINT`) | Full MVCC + multi-session isolation | Full (against D) |
| **Query Plans (`EXPLAIN`)** | SQLite `EXPLAIN QUERY PLAN` (not PG) | DuckDB physical plan (not PG) | Real PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` (within single-user WASM limits) | Full PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` on large tables | Full (against D) |
| **Extensions** | Limited | `httpfs`, `parquet`, `json` | Core PG extensions (`pgvector`, etc.) | Full PG ecosystem | N/A |
| **Security & Sandboxing** | Full browser WASM sandbox | Full browser WASM sandbox | Full browser WASM sandbox | Local OS user permissions (`0750`/least privilege) | Local OS |
| **Maintenance & Risk** | Very low (`@sqlite.org/sqlite-wasm` official) | Low–Medium (active, heavier) | Medium (active ElectricSQL project; Safari OPFS caveat) | Zero app bundle risk; OS setup variance on Windows/WSL2 | Zero app bundle risk |
| **Licensing** | Public Domain / Apache-2.0 (`sqlite-wasm`), MIT (`sql.js`) | MIT | Apache-2.0 / PostgreSQL License | PostgreSQL License | Open Source |
| **Next.js / Worker Integration** | Clean in dedicated Web Worker | Clean for MVP/EH single-thread; **COOP/COEP required** for COI threads (`SharedArrayBuffer`) | Clean in dedicated Web Worker using `memory://` (exercises) or `idb://` (persistent sandbox); no COOP/COEP required | Guided `local-cli` / Project ZIP workflow (no direct browser TCP socket!) | Companion tool only |

---

## 3. Critical Architectural Conclusions

1. **SQLite-Wasm is NOT sufficient for Pack 02** because Book 2.1 already relies on PostgreSQL-specific semantics (`TIMESTAMPTZ`, `DATE_TRUNC`, `DISTINCT ON`, `FILTER`, strict typing) and Books 2.3–2.5 are explicitly PostgreSQL engineering books.
2. **DuckDB-Wasm excels at OLAP/Parquet (Layer 4 / Book 2.5 & Pack 03)**, **not** as a PostgreSQL substitute for DDL constraints, `JSONB`, or `EXPLAIN` plans. Moreover, its multi-threaded bundle requires `COOP`/`COEP` headers absent from [next.config.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/next.config.ts).
3. **PGlite is the ideal Browser PostgreSQL Runtime (Layer 2)** for Books 2.1, 2.2, 2.3, and browser-level drills in 2.4/2.5 (~3 MB gzipped, no COOP/COEP required, 100% PostgreSQL syntax/types/CTEs/windows/`JSONB`/`EXPLAIN`).
4. **PGlite CANNOT replace Local WSL2 PostgreSQL (Layer 3)** for Book 2.4's concurrent multi-session locking/deadlock experiments, `psycopg_pool` connection pooling, `pg_dump`/`pg_restore` CLI workflows, or 500k-row disk buffer benchmarks—because PGlite runs PostgreSQL in Emscripten single-user mode.
