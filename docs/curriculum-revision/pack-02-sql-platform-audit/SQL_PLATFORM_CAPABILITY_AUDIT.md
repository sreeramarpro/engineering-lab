# Engineering Lab — SQL Platform Capability Audit (Pack 02)

**Audit Scope:** Strictly read-only technical audit of Engineering Lab's current codebase against Pack 02 (*SQL & Database Engineering*) requirements.  
**Target Pack:** `sql-database-engineering` (`sql-foundations`, `analytical-sql`, `relational-database-design`, `postgresql-internals-performance`, `data-modelling-warehousing`)

---

## 1. Existing SQL Support Investigation: Verdict = **Zero Implemented SQL Infrastructure**

A full search across `package.json`, `src/`, `public/`, and `scripts/` confirms:

- **Installed Dependencies ([package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json)):**
  - CodeMirror is installed (`@uiw/react-codemirror` `^4.25.14`, `@codemirror/state`, `@codemirror/view`), **only** with `@codemirror/lang-python` (`^6.2.1`). `@codemirror/lang-sql` is **not** installed.
  - Zero SQL/WASM database packages exist (`@electric-sql/pglite`, `@duckdb/duckdb-wasm`, `@sqlite.org/sqlite-wasm`, `sql.js`, `pg` are all absent).
- **Executable Source & Workers ([src/](file:///c:/Users/ayith/OneDrive/Desktop/learning/src), [public/workers/](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers)):**
  - Only `pyodide-worker.js` exists in `public/workers/`.
  - `RuntimeEnvironment` in [src/types/curriculum.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/types/curriculum.ts#L20) and [src/lib/packages/schemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/schemas.ts#L158) only supports `'pyodide' | 'wsl-local' | 'git-sim' | 'network-sim' | 'declarative'`.
  - Exercise `practicalTask.runtime` in [schemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/schemas.ts#L522) only supports `'pyodide' | 'local-cli'`.
  - Note: Pyodide 0.27.3 (Python 3.12.7) ships Python's `sqlite3` module in stdlib, **but** there is no SQL workspace, SQL schema browser, SQL result grid, SQL grader, or PostgreSQL engine anywhere in the codebase. Using Pyodide `sqlite3` as a makeshift SQL runtime would load a ~20+ MB Python WASM bundle just to teach non-PostgreSQL SQLite syntax.
- **Abandoned/Experimental SQL Code:** None found.

---

## 2. Audit of Existing Reusable Platform Architecture

### A. Execution Infrastructure
- **Worker & Runner Pattern ([src/lib/pyodide/runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts), [public/workers/pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js)):**
  - Well-engineered Web Worker lifecycle: lazy initialization, `idle` → `initializing` → `ready` → `executing` → `error` state machine, request queue with timeouts, cancellation (`terminateWorkerOnly()`), and idle worker release (`DEFAULT_PYODIDE_IDLE_RELEASE_MS = 60_000`).
  - **Directly reusable pattern** for a dedicated `sql-worker.js` + `SqlRunner` class.
- **Offline / PWA Caching ([public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js), [src/lib/pyodide/runtimeCache.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runtimeCache.ts)):**
  - Self-hosted assets under `/pyodide/v0.27.3/` cached with `cacheFirst` in a dedicated Cache Storage bucket (`engineering-lab-pyodide-v0.27.3`), completely offline-capable without CDN dependency.
  - **Directly reusable pattern** for self-hosting WASM SQL binaries under `/sql-runtime/` and pre-caching them in `sw.js`.
- **Cross-Origin Isolation ([next.config.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/next.config.ts)):**
  - Currently defines only `reactStrictMode: true`—**no** `COOP` / `COEP` headers. Any engine requiring `SharedArrayBuffer` (e.g., multi-threaded DuckDB-Wasm) cannot run multi-threaded without header changes.
- **CodeMirror Editor ([src/components/lab/CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)):**
  - Theme-aware CodeMirror wrapper (`themeAwareEditor`) using CSS custom properties (`--bg-code`, `--code-text`, `--accent`, etc.) across all 19+ themes, supporting multi-file tabs, autosave, and `Ctrl+Enter` execution shortcuts.
  - **Reusable** with `@codemirror/lang-sql` (PostgreSQL dialect) added.

### B. Assessment Infrastructure ([src/lib/assessment/evaluator.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/assessment/evaluator.ts), [src/components/assessment/](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment))
- Supports 11 question types (`multiple-choice`, `multiple-select`, `predict-output`, `ordering`, `matching`, `fill-code-blanks`, `numerical`, `short-answer`, `code-challenge`, `debugging`, `practical-challenge`).
- Supports `auto`, `rubric-self`, and `human-review` grading modes, `questionVersion` invalidation (`isAttemptCurrentForVersion`), `allowRetry: false`, `maxAttempts` locks (`isQuestionSubmissionLocked`), and deterministic `pythonTestHarness` execution.
- **Gap:** No `sql-challenge` / `sqlTestHarness` grading mode exists (e.g., deterministic result-set comparison with ordered/unordered row matching, float tolerance, schema/constraint assertions, or `EXPLAIN` plan assertions).

### C. Data & Persistence ([src/lib/workspace/workspaceStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/workspace/workspaceStore.ts), [src/lib/library/idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts))
- **Two IndexedDB Databases:**
  1. `engineering-lab-learner-workspace` (`workspaces`, `workspace_files`, `editor_drafts`, `submissions`, `execution_history`, `migration_meta`) — 350ms debounced autosave, multi-tab revision conflict detection, immutable `SubmissionRecord` snapshots, `buildWorkspaceId` / `targetKey` scoping.
  2. Library DB (`idbStore.ts`) — transactional Book/Pack ZIP installation, `book_assets` storage, SHA-256 verification.
- **Directly Reusable:** SQL editor drafts (`.sql` files), query execution history, and project ZIP submissions (`projectSubmissionService.ts`) already work via `workspaceStore` without schema rewrites.
- **Gap:** Dataset binary/CSV/SQL seed storage and per-exercise isolated DB reset/snapshot management do not exist yet.

### D. Learning Interface
- **Existing:** `CodeLab.tsx` (plain text `stdout`/`stderr` terminal), `LessonView`, `AssessmentQuestionHost`, `ProjectZipWorkflow`, and custom SVG/declarative visualization components (`src/components/visualizations/`).
- **Missing for SQL:** Tabular **Results Grid** (sortable/scrollable, type-aware `NULL` badges, row counts, execution time), **Schema Browser** (tables, columns, types, PK/FK/indexes), **Dataset Selector & Reset control**, **Query Plan / `EXPLAIN` viewer**, and **ER / Relational Schema diagram** support.
