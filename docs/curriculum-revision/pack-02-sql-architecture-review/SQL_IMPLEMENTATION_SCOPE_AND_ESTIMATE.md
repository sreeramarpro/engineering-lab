# SQL Implementation Scope & Realistic Effort Estimate

## 1. Critique of Proposed 5-Layer Design

- **Appropriate:** Separating UI (`SqlLab` + `SqlResultsGrid`), worker lifecycle (`SqlRunner` + `sql-worker.js`), grading (`sqlGrader.ts`), and `workspaceStore` persistence.
- **Premature (Drop in Stage 1):** A generic multi-engine `SqlRuntimeAdapter` abstracting over both PGlite and a hypothetical future browser-to-WSL2 bridge. Layer 3 uses WSL2 CLI + Project ZIPs, not a browser runtime adapter. Keep `SqlRunner` concrete for PGlite.

---

## 2. Realistic Phased Breakdown

### Stage 1 — Minimum Viable SQL Environment (`14–18 engineering days`, revised from 10–14)
*Unblocks Book 2.1 (`sql-foundations`) and Book 2.2 (`analytical-sql`).*
- **Deliverables:**
  - Install `@electric-sql/pglite` & `@codemirror/lang-sql`; bundle versioned `sql-worker.js` + `SqlRunner` (with `8_000 ms` `worker.terminate()` watchdog & idle release). (**3–4d**)
  - `SqlLab.tsx` + accessible `SqlResultsGrid.tsx` (ARIA table semantics, keyboard scroll, `NULL` badges, 500-row truncation, `workspaceStore` 350ms `.sql` draft autosave). (**4–5d**)
  - `sqlGrader.ts` (`memory://` isolated 8-step grading, `BEGIN READ ONLY` for `SELECT`, pre-computed expected results, `SqlQuestionRenderer.tsx`). (**3–4d**)
  - Backward-compatible schema/UI wiring (`schemas.ts`, `evaluator.ts`, `AssessmentQuestionHost.tsx`, `LessonView`) + unit & Playwright E2E tests + Safari/Firefox check. (**4–5d**)

### Stage 2 — Schema Browser, Offline Cache & Bundled Datasets (`6–8 engineering days`)
*Hardens 2.1–2.2 and unblocks Book 2.3 (`relational-database-design`).*
- Self-hosted `/public/sql-runtime/v<ver>/` + complete manifest in `public/sw.js` + live offline test.
- `SqlSchemaBrowser` (`information_schema` / `pg_catalog` tree).
- `book_assets` `.sql`/`.csv` dataset loader + `idb://` sandbox mode with multi-tab lock guard.

### Stage 3 — WSL2 PostgreSQL Tooling & `EXPLAIN` Support (`8–12 engineering days`)
*Unblocks Book 2.4 (`postgresql-internals-performance`) and Book 2.5 (`data-modelling-warehousing`).*
- `EXPLAIN (ANALYZE, BUFFERS)` formatted viewer tab in `SqlResultsGrid`.
- Standardized WSL2 PostgreSQL 16+ preflight/verification scripts (`local-cli`).
- Extend `ProjectZipWorkflow` / `limits.ts` for `.sql` / Alembic / `psycopg` submissions (*Relational Data Platform*).

### Total Realistic Estimate (Stages 1–3): **28–38 engineering days** (revised from 22–30).
*Key schedule risks:* Safari WebKit testing, bundling `pglite` cleanly inside Next.js 16 Turbopack worker assets, and `book_assets` dataset packaging.
