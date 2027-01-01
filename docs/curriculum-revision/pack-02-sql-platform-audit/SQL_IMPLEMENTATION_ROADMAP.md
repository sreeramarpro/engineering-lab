# Pack 02 — Phased SQL Implementation Roadmap & Effort Estimates

One shared SQL workspace (`SqlLab` + `SqlRunner` + `sqlTestHarness`) is built **once** and reused across all five Pack 02 Books—never five separate SQL implementations.

---

## 1. Phased Implementation Plan

### Phase 1 — Browser PostgreSQL Core & SQL Workspace MVP (`Unblocks Book 2.1 & Book 2.2`)
- **Objective:** Enable zero-friction, offline-capable PostgreSQL querying, dataset reset, and deterministic SQL grading in the browser.
- **Features:**
  - `@electric-sql/pglite` Web Worker (`/workers/sql-worker.js`) + `SqlRunner` (`idle`/`initializing`/`ready`/`executing`/`error`, timeout & worker termination on cancel).
  - Shared `SqlLab` component (`@codemirror/lang-sql` PostgreSQL dialect, `SqlResultsGrid` with explicit `NULL` badges, row cap, timing).
  - Deterministic `memory://` per-exercise DB seeding & one-click Reset.
  - `sqlTestHarness` grading engine (rowset equality, ordered vs. unordered mode, float tolerance, `NOT NULL` / edge-case assertions).
- **Reused Components:** `PyodideRunner` state-machine pattern ([runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)), `CodeLab` theme-aware CodeMirror config ([CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)), `AssessmentQuestionHost` & `evaluator.ts`, `workspaceStore.ts` drafts & `execution_history`.
- **New Components:** `sql-worker.js`, `src/lib/sql/sqlRunner.ts`, `src/lib/sql/sqlGrader.ts`, `src/components/lab/SqlLab.tsx`, `src/components/lab/SqlResultsGrid.tsx`, schema extensions in `src/lib/packages/schemas.ts` & `src/types/curriculum.ts`.
- **Validation Requirements:** Unit tests for `SqlRunner` timeout/cancel/offline errors, `sqlGrader` row/order/NULL edge cases, and E2E browser test confirming draft + query persistence.

### Phase 2 — Schema Browser, Offline Cache & Analytical Datasets (`Hardens 2.1–2.2, Unblocks Book 2.3`)
- **Objective:** Support DDL/constraint inspection, multi-table 10k–100k row analytical datasets, and full offline PWA operation.
- **Features:**
  - Self-hosted PGlite WASM assets in `/public/sql-runtime/` + `cacheFirst` handler in [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js).
  - `SqlSchemaBrowser` querying `information_schema` / `pg_catalog` (tables, columns, types, `PK`/`FK`/`CHECK`/`UNIQUE`, indexes).
  - Bundled `.sql`/`.csv` seed dataset loading from `book_assets` in Book ZIPs (`idbStore.ts`).
  - `idb://` persistent sandbox mode for multi-step DDL exploration (with one-click Reset).
- **Reused Components:** `runtimeCache.ts` offline verification pattern, `idbStore.ts` `book_assets`, `ZipSecurityLimits` ([limits.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/limits.ts)).
- **Dependencies:** Phase 1 complete.

### Phase 3 — Local WSL2 PostgreSQL 16+ Integration & `EXPLAIN` Tooling (`Unblocks Book 2.4 & Book 2.5`)
- **Objective:** Deliver true PostgreSQL server capabilities (multi-session MVCC locking/deadlocks, `psycopg_pool`, `pg_dump`/`pg_restore`, 500k-row benchmarks) without breaking browser-only local-first guarantees.
- **Features:**
  - Standardized WSL2 Ubuntu 24.04 PostgreSQL 16+ preflight & verification scripts (`local-cli` labs).
  - `EXPLAIN (ANALYZE, BUFFERS)` formatted viewer tab in `SqlResultsGrid` (works on PGlite plans and pasted local `psql` plans).
  - Project ZIP support for `.sql`, `.ini`, and `alembic` migrations in `projectSubmissionService.ts` / `limits.ts` for *Relational Data Platform*.
  - Optional ER / star-schema SVG visualization component (`src/components/visualizations/`).
- **Reused Components:** `ProjectZipWorkflow.tsx`, `projectSubmissionService.ts`, `localCommands` / `localGuide` UX.
- **Dependencies:** Phase 2 complete.

### Phase 4 — Optional Layer 4 Analytical Expansion (`Deferred to Pack 03 / Future`)
- **Objective:** In-browser Parquet / multi-million-row columnar analytics (`DuckDB-Wasm` MVP bundle) if needed for Pack 03 (*Data Pipeline Quality & Formats*). Not required for Pack 02.

---

## 2. Effort & Complexity Estimation

| Scope | Complexity | Defensible Estimate | What Is Delivered |
|---|---|---:|---|
| **Prototype** | Small–Medium | **3–4 engineering days** | PGlite worker + bare SQL editor + raw JSON/table output on a single test route (no grading, no offline SW cache, no `workspaceStore`). |
| **MVP (Unblocks Book 2.1 & 2.2)** | Medium–Large | **10–14 engineering days** | Phase 1 complete: `SqlRunner` worker with cancel/timeout, `SqlLab` (`@codemirror/lang-sql`), `SqlResultsGrid` (`NULL`/truncation), `memory://` deterministic reset, `sqlTestHarness` grader, `workspaceStore` draft wiring, and unit tests. |
| **Production-Quality (Full Pack 02)** | Large | **22–30 engineering days** | Phases 1 + 2 + 3 complete: self-hosted offline SW caching, `SqlSchemaBrowser`, `book_assets` dataset loader, `EXPLAIN` viewer tab, WSL2 PostgreSQL `local-cli` templates, Project ZIP `.sql`/Alembic support, and Playwright E2E acceptance tests. |

**Highest-Risk Architectural Decision:** Selecting the **Browser SQL Engine** (`PGlite` vs. `SQLite-Wasm` vs. `DuckDB-Wasm`) and defining the strict boundary between **Browser PGlite** (single-user WASM) and **Local WSL2 PostgreSQL** (real concurrency & disk `EXPLAIN`), documented in [SQL_DECISION_RECORD.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-revision/pack-02-sql-platform-audit/SQL_DECISION_RECORD.md).
