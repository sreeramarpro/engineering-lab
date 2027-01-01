# Pack 02 — Recommended Target Architecture

Engineering Lab should adopt a **hybrid two-runtime, single-workspace SQL architecture** built on four clean layers—introducing only the layers required to unblock each Book sequentially.

---

## 1. Four-Layer Target Architecture

### Layer 1 — Shared SQL Learning Workspace (UI + State)
Implemented **once** and reused across all 5 Pack 02 Books (no per-book SQL UIs):
- **SQL Editor:** Reuse [CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx) patterns with `@codemirror/lang-sql` (PostgreSQL dialect), `Ctrl+Enter` run shortcut, and `workspaceStore` 350ms draft autosave.
- **Schema Browser:** Collapsible tree showing active database schemas, tables, columns, data types, `PK`/`FK` badges, and indexes (populated via `information_schema` / `pg_catalog` introspection).
- **Dataset Selector & Reset Control:** One-click load/reset of deterministic chapter datasets (rebuilds clean initial state without corrupting saved `.sql` drafts).
- **Results Grid & Query Plan Viewer:** Structured table output (distinguishing `NULL` badges from empty strings `""`, showing row count, execution duration, truncation indicator) + dedicated tab for `EXPLAIN` / error diagnostics (`LINE`, `HINT`, `DETAIL`).
- **Query History & Exercise Feedback:** Reuse `workspaceStore` `execution_history` + `AssessmentQuestionHost` deterministic grading feedback.

### Layer 2 — Browser SQL Runtime (`PGlite` Web Worker)
- **Engine:** `@electric-sql/pglite` (~3 MB gzipped) running inside a dedicated `/workers/sql-worker.js` + `SqlRunner` singleton (mirroring `PyodideRunner` in [src/lib/pyodide/runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)).
- **Execution Modes:**
  - **Exercise / Assessment Mode (`memory://`):** Fresh, isolated in-memory PostgreSQL instance seeded deterministically from the exercise's setup SQL/dataset. Zero cross-exercise state leakage, instant reset.
  - **Playground / Sandbox Mode (`idb://<workspaceId>`):** Optional persistent IndexedDB-backed database for multi-step exploration (avoiding `opfs-ahp://` due to Safari's 252-handle limit).
- **Deterministic SQL Grading (`sqlTestHarness`):** Executes learner SQL against isolated seeded DB, runs optional setup/assertion SQL, compares result sets (`columns`, `rows`, ordered vs. unordered, float tolerance, row-count bounds, or `pg_catalog`/`EXPLAIN` assertions), and rejects mutating/tampering tricks.
- **Offline Support:** Self-host PGlite WASM/data assets under `/public/sql-runtime/` and cache via `public/sw.js` (`cacheFirst`), matching Pyodide's offline model.

### Layer 3 — Real Local PostgreSQL Integration (WSL2 Ubuntu 24.04)
Because browsers cannot open raw TCP sockets to `localhost:5432` or run multi-process PostgreSQL concurrency:
- **Execution Model:** Extends Engineering Lab's existing `local-cli` + Project ZIP workflow ([ProjectZipWorkflow.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/projects/ProjectZipWorkflow.tsx), `localCommands`, `localGuide`).
- **Setup & Preflight:** Guided WSL2 PostgreSQL 16+ installation, `systemctl status postgresql`, role/DB provisioning, `psql` + Python `psycopg` v3 verification scripts.
- **Used For:** Multi-session MVCC isolation & deadlock labs (two terminal sessions), `psycopg_pool` connection pooling, `pg_dump` / `pg_restore` drills, Alembic migrations, and >=250k–500k row `EXPLAIN (ANALYZE, BUFFERS)` benchmarks.

### Layer 4 — Advanced Data Engineering & Analytical Layer (Optional / Deferred)
- **Capabilities:** Larger analytical datasets (CSV/Parquet), Python-driven data quality gates, and optional `DuckDB-Wasm` (single-thread MVP bundle to avoid COOP/COEP) if Pack 02 Book 5 or Pack 03 later needs in-browser Parquet scanning.
- **Not required to start Books 2.1–2.4.**

---

## 2. Layer Requirements & Minimum Viable Capability (MVC) per Book

| Book | Essential Layers | Optional / Deferred | Minimum Viable Capability (MVC) to Begin Authoring & Study |
|---|---|---|---|
| **2.1 `sql-foundations`** (16h) | **Layer 1 + Layer 2** | Layer 3 (optional CLI comparison) | SQL editor (`@codemirror/lang-sql`), PGlite worker (`memory://`), dataset seeding/reset, Results Grid with `NULL` distinction, deterministic `sqlTestHarness` grader. |
| **2.2 `analytical-sql`** (18h) | **Layer 1 + Layer 2** | Layer 3 (for >250k rows) | Everything in 2.1 + multi-table analytical datasets (10k–50k rows), ordered/unordered result comparison, `WITH RECURSIVE` & window frame support (all supported by PGlite). |
| **2.3 `relational-database-design`** (18h) | **Layer 1 + Layer 2 + Layer 3** | Layer 4 | Everything in 2.1 + Schema Browser (`PK`/`FK`/constraints introspection), multi-statement DDL execution, `JSONB` support (PGlite), **plus** `local-cli` guides for `pg_dump`/`pg_restore`, Alembic, and Python `psycopg`. |
| **2.4 `postgresql-internals-performance`** (18h) | **Layer 1 + Layer 2 (partial) + Layer 3 (mandatory)** | Layer 4 | Browser `EXPLAIN (ANALYZE, BUFFERS)` viewer (PGlite single-user) **plus** mandatory Layer 3 WSL2 PostgreSQL 16+ labs for real 2-session locking/deadlocks, `pg_stat_activity`, `psycopg_pool`, and 500k-row benchmarks. |
| **2.5 `data-modelling-warehousing`** (16h) | **Layer 1 + Layer 2 + Layer 3** | **Layer 4** (DuckDB-Wasm / Parquet deferred to Pack 03) | Everything in 2.2 + 2.3 (star schema DDL, SCD Type 2 `MERGE`, incremental watermark Python+`psycopg` labs via Project ZIP / WSL2 PostgreSQL). |
