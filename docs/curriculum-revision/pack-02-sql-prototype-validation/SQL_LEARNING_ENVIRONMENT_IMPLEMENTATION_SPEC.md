# Shared SQL Learning Environment — Implementation Specification

*Architectural recommendation:* Build **one** reusable SQL Learning Environment shared by all 5 Pack 02 Books (`sql-foundations`, `analytical-sql`, `relational-database-design`, `postgresql-internals-performance`, `data-modelling-warehousing`).

---

## 1. Five-Layer Component Architecture

| Layer | Proposed Modules / Files | Responsibility | Reused Existing Infrastructure |
|---|---|---|---|
| **1. Shared SQL Workspace UI** | `src/components/lab/SqlLab.tsx`, `SqlResultsGrid.tsx`, `SqlSchemaBrowser.tsx` | `@codemirror/lang-sql` (PG dialect), Run/Stop/Reset controls, tabular result grid (`NULL` badges, truncation), `EXPLAIN` tab, schema tree | `CodeLab.tsx` theme tokens, `OperationStatusPill`, `workspaceStore.ts` drafts & `execution_history` |
| **2. Runtime Adapter** | `src/lib/sql/types.ts`, `src/lib/sql/pgliteAdapter.ts`, `public/workers/sql-worker.js` | Uniform `SqlRuntimeAdapter` contract (`init`, `exec`, `query`, `reset`, `terminate`, `getSchema`, `capabilities`) | `PyodideRunner` state-machine & idle-release pattern, `sw.js` `cacheFirst` |
| **3. Dataset & Schema Mgmt** | `src/lib/sql/datasetLoader.ts` | Versioned `.sql`/`.csv` seed assets loaded from `book_assets`, deterministic reset/reseed | `idbStore.ts` `book_assets`, `ZipSecurityLimits` |
| **4. Assessment Integration** | `src/lib/sql/sqlGrader.ts`, `src/components/assessment/SqlQuestionRenderer.tsx` | Isolated 8-step `memory://` grading (`sqlTestHarness`), normalized row/column/order/`NULL` comparison | `evaluator.ts`, `AssessmentQuestionHost.tsx`, `questionVersion` & retry locks |
| **5. Persistence** | `workspaceStore` (`sql:<book>:<chap>:<ex>` keys) | Disposable `memory://` for exercises/assessments; `idb://` for persistent sandboxes; `.sql` drafts in `workspaceStore` | `workspaceStore.ts` (`editor_drafts`, `submissions`, `execution_history`) |

---

## 2. Book Configuration & Capability Selection Model

Books declare their runtime and dataset needs declaratively in chapter/exercise JSON—zero custom SQL code per Book:
- `runtime: 'pglite' | 'local-psql'` (plus optional `capabilities: ['ddl', 'jsonb', 'explain', 'concurrency-wsl2']`)
- `datasetRef: string` (asset path inside the Book ZIP, e.g. `datasets/ecommerce_v1.sql`)
- `sqlMode: 'read-only-query' | 'ddl-sandbox' | 'explain-plan'`
- `sqlTestHarness: { seedSql?, setupSql?, expectedSql, orderMatters, floatTolerance?, assertionSql? }`

| Book | Runtime | Dataset Scale | UI Panels Enabled |
|---|---|---|---|
| **2.1 `sql-foundations`** | `pglite` (`memory://`) | 1k–20k rows | Editor, Results Grid, Schema Browser, Reset |
| **2.2 `analytical-sql`** | `pglite` (`memory://`) | 10k–50k rows | Editor, Results Grid, Schema Browser, Reset |
| **2.3 `relational-database-design`** | `pglite` (`idb://` & `memory://`) + `local-psql` | 1k–10k rows + local DB | Editor, Schema Browser (`PK`/`FK`/`CHECK`), DDL Sandbox + WSL2 `pg_dump`/Alembic guides |
| **2.4 `postgresql-internals-performance`** | `pglite` (`EXPLAIN` drills) + **mandatory `local-psql`** | 5k–50k (browser) / 500k+ (WSL2) | Editor, `EXPLAIN` Tab + WSL2 multi-session & `psycopg_pool` labs |
| **2.5 `data-modelling-warehousing`** | `pglite` + `local-psql` | 10k–50k (browser) / 250k+ (WSL2) | Editor, Schema Browser, `ProjectZipWorkflow` (*Relational Data Platform*) |

---

## 3. Proposed Implementation Sequence

1. **Stage 1 (MVP — Unblocks Books 2.1 & 2.2):** Install `@electric-sql/pglite` + `@codemirror/lang-sql`; build `sql-worker.js`, `SqlRunner`, `SqlLab`, `SqlResultsGrid`, and `sqlGrader.ts`; extend `schemas.ts` cleanly.
2. **Stage 2 (Offline & DDL — Hardens 2.1–2.2, Unblocks Book 2.3):** Self-host PGlite WASM in `/public/sql-runtime/` + `sw.js` caching; add `SqlSchemaBrowser` and `book_assets` dataset loader.
3. **Stage 3 (Internals & Project — Unblocks Books 2.4 & 2.5):** Add `EXPLAIN` tab in `SqlResultsGrid`, WSL2 PostgreSQL 16+ `local-cli` guide templates, and `.sql`/Alembic support in `projectSubmissionService.ts`.
