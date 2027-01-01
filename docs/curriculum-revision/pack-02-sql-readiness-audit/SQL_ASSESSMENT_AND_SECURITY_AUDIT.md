# SQL Assessment & Security Audit (Audit D)

**Sources Inspected:** `src/lib/sql/sqlGrader.ts`, `src/components/assessment/SqlQuestionRenderer.tsx`, `src/lib/assessment/schemas.ts`

---

## 1. Grading Correctness (`3 / 5`)

### Verified Behavior (`tests/sql-platform.test.tsx`)
`evaluateSqlSubmission()` reliably grades: exact matches, value mismatches, `orderMatters: false` vs `true`, duplicate row counts, `NULL` vs `0`, `floatTolerance` on `float8`, invalid SQL (`SQL_EXECUTION_ERROR`), empty result sets (`0` rows with column check), and concurrent isolated attempts.

### Identified Defects
- **F-01 (P1 — `SqlQuestionRenderer` Ignores Inline `seedSql`):** `SqlQuestionRenderer.tsx` resolves `dataset` only via `getRegisteredSqlDataset(sqlTestHarness.datasetId)` and passes `dataset={dataset}` to `<SqlLab>`, omitting `sqlTestHarness.seedSql`. Any exercise using inline `seedSql` without a registered `datasetId` will run `Run SQL` against an empty database in the editor while `Submit SQL Answer` grades against `seedSql`.
- **F-02 (P1 — DDL/DML `expectedSql` Execution Ordering):** In `sqlGrader.ts`, Step 3 executes `config.expectedSql` **before** `learnerSql` runs. For `readOnly: false` DDL exercises (e.g., `CREATE TABLE ...` where the learner creates the table), `expectedSql` querying the newly created table fails in Step 3 unless static `expectedColumns` + `expectedRows` are supplied instead.
- **F-07 (P2 — `NUMERIC` String Precision Comparison):** PGlite returns PostgreSQL `NUMERIC` columns (e.g., `SUM()`, `AVG()`, `1.0 / 3.0`) as JS `string`s (`"0.3333333333333333"`). `normalizeSqlCell()` applies `floatTolerance` only when `typeof value === 'number'`, so `NUMERIC` strings require exact string equality unless cast to `float8` or parsed cleanly.
- **Column Alias Sensitivity:** `normalizeSqlResult` preserves column names verbatim (`f.name`), so queries must specify exact expected column aliases (standard for SQL graders, but must be stated in exercise prompts).

---

## 2. Three-Property Security & Isolation Evaluation

| Property | Status | Actual Mechanism & Honest Boundary |
|---|---|---|
| **1. Correctness Isolation** | **Strong** | Fresh `memory://` `SqlRunner` per submission, disposed in `finally`; concurrent submissions do not cross-contaminate |
| **2. Reference-Data Protection** | **Strong (for `SELECT`)** | `expectedSql` runs before `learnerSql`; `readOnly: true` wraps learner SQL in `BEGIN READ ONLY; ... ROLLBACK;` |
| **3. Execution Safety** | **Client-side only** | `resolveSqlTimeoutMs` (`500–30,000 ms`) terminates runaway recursive CTEs via `worker.terminate()`. Web Workers + `BEGIN READ ONLY` do **not** prevent a learner from inspecting client-side `expectedSql`/`expectedRows` in browser DevTools. Suitable for local self-study; high-stakes proctored grading would require server-side execution |
