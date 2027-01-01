# Pack 02 SQL Learning Environment — Independent Architectural Review

**Reviewer Role:** Independent Technical Architecture Review  
**Reviewed Artifacts:** All 8 documents in `docs/curriculum-revision/pack-02-sql-prototype-validation/`, all 7 documents in `docs/curriculum-revision/pack-02-sql-platform-audit/`, prototype artifacts in `scratch/pglite-prototype/`, and existing Engineering Lab source (`public/sw.js`, `src/lib/pyodide/runtimeCache.ts`, `src/lib/pyodide/runner.ts`, `src/lib/assessment/evaluator.ts`).

---

## 1. What Is Technically Sound

1. **PGlite in a Web Worker as Browser PostgreSQL Runtime** (*Verified through executable evidence*): Live tests on `@electric-sql/pglite@0.6.4` (`PostgreSQL 19.0` WASM) confirmed full syntax, `JSONB`, window functions, `WITH RECURSIVE`, `TIMESTAMPTZ`, `DISTINCT ON`, `FILTER`, `EXPLAIN (ANALYZE, BUFFERS)`, and clean Chromium Web Worker lifecycle (`Uninitialized → Initializing → Ready → Executing → Ready`, termination, reinit, and `idb://` reload persistence).
2. **Watchdog `worker.terminate()` Discovery** (*Verified through executable evidence*): The prototype proved `SET statement_timeout` does **not** abort tight CPU `WITH RECURSIVE` loops in Emscripten single-user WASM, making JS `worker.terminate()` non-negotiable.
3. **Guided WSL2 CLI + Project ZIPs Instead of a Browser-to-Localhost Bridge** (*Verified through source inspection*): Avoids CSRF/RCE exposure on `localhost:5432`, avoids user-managed local daemons, and reuses [projectSubmissionService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/projects/projectSubmissionService.ts).

---

## 2. What Is Overstated or Unsupported

### Critical Finding 1 — Incomplete Offline Asset List (`index.js` Chunk Graph Missed)
- **Claim Reviewed:** `SQL_RUNTIME_LIFECYCLE_DESIGN.md` and `SQL_PROTOTYPE_REPORT.md` state that caching `pglite.wasm`, `pglite.data`, and `index.js` enables offline execution.
- **Forensic Evidence** (*Verified through source inspection*): Direct inspection of `scratch/pglite-prototype/node_modules/@electric-sql/pglite/dist/index.js` (520 bytes) shows it is an ESM wrapper importing **8 hashed JS chunks** (`chunk-M6BQQ6KB.js`, `chunk-CN4FP43F.js`, `chunk-3LNCYGQA.js`, `chunk-BVTJVUF5.js`, `chunk-7UUTIDJI.js`, `chunk-I3XONW5N.js`, `chunk-TOAXALXS.js`, `chunk-QYLHZBC4.js`). Caching only 3 files will **fail offline** unless `sql-worker.js` is bundled by Next.js/esbuild or the full chunk manifest is cached.

### Critical Finding 2 — PostgreSQL 19.0 (PGlite) Generalized to PostgreSQL 16+
- **Claim Reviewed:** Compatibility matrix treats PGlite's PostgreSQL 19.0 output as directly representative of PostgreSQL 16+.
- **Evidence** (*Verified through executable evidence* + *Supported by authoritative documentation*): `SELECT version()` returned `PostgreSQL 19.0 (PGlite 0.6.4)`. PostgreSQL 17–19 introduces planner, `EXPLAIN`, and SQL features (e.g., `JSON_TABLE`, `MERGE ... RETURNING`) absent in PostgreSQL 16. Curriculum authors must not rely on PG 17–19-only syntax in Books targeting PG 16+.

### Critical Finding 3 — `public/sw.js` Cache Versioning Hazard for Workers
- **Evidence** (*Verified through source inspection*): [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js#L1-L72) caches `/workers/` under `APP_CACHE = 'engineering-lab-app-v1'` with `cacheFirst` and no versioned path (`/workers/sql-worker.js`). Updating main-thread `SqlRunner` message protocols without versioning `/workers/` or bumping `APP_CACHE` risks serving mismatched worker code to returning learners.

### Critical Finding 4 — Assessment Isolation Tested Only for `SELECT`, Not DDL/DML Exercises
- **Evidence** (*Verified through executable evidence*): `test-sql-assessment.mjs` only tested `BEGIN READ ONLY` + `db.query()`. Book 2.3 requires DDL/DML grading (`CREATE TABLE`, `INSERT`, `UPDATE`, `DELETE`) where `BEGIN READ ONLY` cannot be used and `expectedResult` must be pre-computed or run in a separate instance so learner DDL cannot alter reference checks.

### Critical Finding 5 — Premature `SqlRuntimeAdapter` Abstraction & Optimistic Effort Estimates
- **Evidence** (*Architectural inference*): A multi-engine `SqlRuntimeAdapter` (for PGlite + hypothetical future localhost PG adapter) adds premature indirection when Layer 3 uses WSL2 `local-cli` + Project ZIPs, not a browser adapter. Meanwhile, 10–14 days for Stage 1 underestimates `LessonView` / `ChapterSchema` / `AssessmentQuestionHost` integration, ARIA-accessible `SqlResultsGrid`, and Safari/Firefox testing.

---

## 3. Summary of Required Changes Before Implementation

1. Bundle `sql-worker.js` (or cache the complete PGlite file manifest) and version worker URLs (`/sql-runtime/v0.6.4/`).
2. Enforce pre-computed expected results (or separate DB instances) for DDL/DML grading in `sqlGrader.ts`, never sharing a mutable DB with `expectedSql`.
3. Drop the premature `SqlRuntimeAdapter` abstraction; build `SqlRunner` directly around PGlite and keep WSL2 PostgreSQL cleanly in `local-cli` / Project ZIPs.
4. Adjust estimates to **14–18 days** (Stage 1 MVP) and **28–38 days** (Stages 1–3 Production).
