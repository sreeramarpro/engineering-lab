# SQL Stage 1 Implementation Report

**Project:** Engineering Lab — Pack 02 (SQL & Database Engineering)  
**Stage:** Stage 1 — Foundation of the SQL Learning Environment  
**Status:** Implemented & Verified (awaiting final test/build/browser sign-off)  
**Primary Runtime:** `@electric-sql/pglite` `0.6.4` (WebAssembly PostgreSQL in a dedicated module Web Worker)

---

## 1. Architectural Decisions Implemented

Following the conditions in `docs/curriculum-revision/pack-02-sql-architecture-review/SQL_FINAL_ARCHITECTURE_SIGN_OFF.md`:

1. **Concrete `SqlRunner` (no premature multi-engine adapter):** Implemented directly in `src/lib/sql/sqlRunner.ts` with explicit lifecycle states (`UNINITIALIZED`, `INITIALIZING`, `READY`, `EXECUTING`, `TERMINATING`, `ERROR`).
2. **Mandatory JavaScript Watchdog Termination:** Every `INIT`, `EXEC`, `QUERY`, `SCHEMA`, and `RESET` call has a `timeoutMs` watchdog (default `8_000 ms`) that terminates the Web Worker (`worker.terminate()`), rejects pending calls, and advances `workerGeneration` to fence off stale responses.
3. **Complete Chunk Graph Staged & Versioned:** All 13 PGlite runtime files (`sql-worker.js`, `index.js`, `pglite.wasm`, `pglite.data`, and 9 `chunk-*.js` files) are staged under `public/sql-runtime/v0.6.4/` and cached in `public/sw.js` under `engineering-lab-sql-v0.6.4`.
4. **Supported Persistence Only:** Uses `memory://` for disposable exercises/assessments and `idb://englab-sql-<scope>` for persistent sandboxes. OPFS synchronous access handles are not used.
5. **Multi-Tab Coordination:** `src/lib/sql/sandboxCoordinator.ts` uses `BroadcastChannel('engineering-lab-sql-sync')` to warn learners if another tab mutates the same `idb://` sandbox.
6. **Isolated 8-Step Assessment:** `src/lib/sql/sqlGrader.ts` runs each submission in a fresh `memory://` instance, computes `expectedSql` before `learnerSql`, enforces `BEGIN READ ONLY` by default, and compares normalized columns/rows.

---

## 2. File Inventory

| Area | File | Purpose |
|---|---|---|
| Worker & Assets | `public/sql-runtime/v0.6.4/sql-worker.js` | Dedicated module Web Worker wrapping PGlite |
| Worker & Assets | `public/sql-runtime/v0.6.4/*` | Staged `index.js`, `pglite.wasm`, `pglite.data`, 9 `chunk-*.js` |
| Cache & SW | `src/lib/sql/runtimeCache.ts` | Asset manifest (`SQL_REQUIRED_ASSETS`) and cache prewarm/status |
| Cache & SW | `public/sw.js` | `engineering-lab-sql-v0.6.4` cache + `PREWARM_SQL` handler |
| Runtime | `src/lib/sql/sqlRunner.ts` | `SqlRunner` & `sharedSqlRunner` with watchdog & generation fence |
| Datasets | `src/lib/sql/datasets.ts` | `SqlDatasetDefinition`, `COMMERCE_ORDERS_DATASET`, verification |
| Persistence | `src/lib/sql/sandboxCoordinator.ts` | `memory://` vs `idb://` routing + `BroadcastChannel` sync |
| Assessment | `src/lib/sql/sqlGrader.ts` | 8-step deterministic `evaluateSqlSubmission` & normalizers |
| UI | `src/components/lab/SqlLab.tsx` | Shared SQL workspace (`@codemirror/lang-sql` PostgreSQL dialect) |
| UI | `src/components/lab/SqlResultsGrid.tsx` | Accessible result grid (`NULL` pills, 500-row truncation banner) |
| UI | `src/components/lab/SqlSchemaBrowser.tsx` | Collapsible table/column/PK/FK/index explorer |
| UI | `src/components/assessment/SqlQuestionRenderer.tsx` | Assessment host adapter for `sql-challenge` |
| Integration | `src/types/assessment.ts`, `src/types/curriculum.ts`, `src/types/workspace.ts` | Backward-compatible `'sql-challenge'` and `'pglite'` types |
| Integration | `src/lib/assessment/schemas.ts`, `src/lib/packages/schemas.ts` | Zod schemas for `sqlTestHarness` and `runtime: 'pglite'` |
| Integration | `src/components/assessment/AssessmentQuestionHost.tsx`, `src/components/lesson/LessonView.tsx` | Renders `SqlQuestionRenderer` and `SqlLab` when configured |
| Tests | `tests/sql-platform.test.tsx` | Automated runtime, dataset, grading, coordinator, and UI tests |

---

## 3. Scope Boundaries Preserved

- Pack 01 (Python, Linux, Git) content, packages, and Pyodide runtime (`public/pyodide-worker.js`, `engineering-lab-pyodide-v0.27.4`) were not altered.
- Pack 02 lifecycle status remains `draft` / `pending_human_review`.
- Authoring of all 5 Pack 02 Books is deferred to curriculum authoring stages.
