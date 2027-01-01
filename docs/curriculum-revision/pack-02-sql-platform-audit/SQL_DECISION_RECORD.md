# Architectural Decision Record: Pack 02 SQL Execution Architecture

**Status:** Proposed for Human Approval  
**Context:** Pack 02 (*SQL & Database Engineering*) requires real SQL execution, deterministic grading, PostgreSQL-specific semantics (`TIMESTAMPTZ`, `JSONB`, `DATE_TRUNC`, `DISTINCT ON`, `FILTER`, `CHECK`/`FK` constraints, `EXPLAIN`), and real concurrency/locking/index-benchmarking labs across 5 Books (106 hours). Engineering Lab currently has **zero** SQL execution infrastructure.

---

## 1. Decision

Adopt a **Hybrid Two-Runtime, Single-Workspace Architecture**:

1. **Shared SQL Workspace (Layer 1):** Build one reusable `SqlLab` (`@codemirror/lang-sql` PostgreSQL dialect, `SqlSchemaBrowser`, `SqlResultsGrid` with `NULL` distinction and `EXPLAIN` tab, dataset reset, and `workspaceStore` persistence) and one `sqlTestHarness` grading engine.
2. **Browser PostgreSQL Runtime (Layer 2 — `@electric-sql/pglite`):** Run PGlite (~3 MB gzipped) self-hosted inside a dedicated Web Worker (`/workers/sql-worker.js`) using `memory://` for deterministic per-exercise isolation and `idb://` for optional persistent sandboxes. This covers **100% of Books 2.1 and 2.2** and the browser DDL/`JSONB`/`EXPLAIN` portions of **Books 2.3, 2.4, and 2.5** completely offline.
3. **Local WSL2 PostgreSQL 16+ (Layer 3 — `local-cli` & Project ZIP):** Use Engineering Lab's existing `local-cli` and `ProjectZipWorkflow` patterns for **Book 2.4**'s true multi-session MVCC locking/deadlock labs, `psycopg_pool` connection pooling, `pg_dump`/`pg_restore` (Book 2.3), and 250k–500k row benchmarks (Books 2.4–2.5).

---

## 2. Rejected Alternatives (and Why)

### Alternative A: SQLite-Wasm (`@sqlite.org/sqlite-wasm` or `sql.js`) as Primary Engine — **Rejected**
- Although `@sqlite.org/sqlite-wasm` is tiny (~64–212 KB) and fast, SQLite's dynamic affinity typing, lack of `TIMESTAMPTZ`, `JSONB` `@>` operators, `DATE_TRUNC`, `DISTINCT ON`, `FILTER (WHERE ...)`, `SERIAL`/`GENERATED ALWAYS AS IDENTITY`, and PostgreSQL `pg_catalog`/`EXPLAIN` would force Pack 02 to either teach non-PostgreSQL workarounds in Book 2.1 or break learner mental models when transitioning to Book 2.3.

### Alternative B: DuckDB-Wasm Alone as Primary Engine — **Rejected**
- DuckDB-Wasm is strong for OLAP/Parquet scans, **not** for relational OLTP database engineering: it lacks PostgreSQL's `pg_catalog`, `JSONB` GIN indexing, MVCC tuple/locking semantics, and PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` planner output, and its multi-threaded bundle requires `COOP`/`COEP` headers absent from [next.config.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/next.config.ts). It remains a clean optional Layer 4 addition for Pack 03 if Parquet-in-browser is needed.

### Alternative C: Pyodide `sqlite3` Stdlib — **Rejected**
- Loads a ~20+ MB Python runtime just to run SQLite (non-PostgreSQL) with no schema browser or SQL result-grid ergonomics.

### Alternative D: Hosted Backend PostgreSQL Sandbox — **Rejected**
- Violates Engineering Lab's non-negotiable local-first, zero-account, offline-capable architecture and introduces server cost, auth, and security surface.

---

## 3. Decisions Requiring Human Approval

1. **Approve PGlite + Local WSL2 PostgreSQL Hybrid:** Confirm accepting PGlite's ~3 MB gzipped self-hosted WASM asset footprint for in-browser PostgreSQL parity, paired with WSL2 PostgreSQL 16+ for Book 2.4 concurrency/locking labs.
2. **Approve Shared `SqlLab` + `sqlTestHarness` Schema Extension:** Authorize adding `sql-challenge` / `sqlTestHarness` and `runtime: 'pglite' | 'local-psql'` as optional backward-compatible fields in `src/lib/packages/schemas.ts`.
3. **Approve Deferring Layer 4 (`DuckDB-Wasm`):** Confirm deferring browser Parquet/columnar execution until Pack 03 (*Data Pipeline Quality & Formats*), using PGlite + local PostgreSQL for Book 2.5's dimensional star-schema labs.
