# SQL Assessment Security & Correctness Verification

**Modules:** `src/lib/sql/sqlGrader.ts`, `src/components/assessment/SqlQuestionRenderer.tsx`

---

## 1. Three Independent Properties

1. **Assessment Correctness:**
   - Verified across 11 automated scenarios in `tests/sql-platform.test.tsx`: exact match, value mismatch, `orderMatters: false` vs `true`, duplicate row detection, `NULL` vs `0` distinction, `floatTolerance` precision, invalid SQL (`SQL_EXECUTION_ERROR`), empty result sets (`0` rows with column-name verification), and concurrent isolated submissions.
2. **Reference-Data Protection:**
   - Every submission spawns a fresh `memory://` `SqlRunner` instance (`forceReopen: true`), never sharing the learner's interactive `SqlLab` or `idb://` sandbox.
   - When `expectedSql` is used, it is executed **before** `learnerSql` runs, so even `readOnly: false` DML/DDL exercises cannot taint the reference answer.
3. **Execution Safety:**
   - `readOnly` defaults to `true`, executing learner SQL inside `BEGIN READ ONLY; ... ROLLBACK;`. Mutations (`DELETE`, `DROP`, `INSERT`, `UPDATE`) are rejected by PostgreSQL (`SQL_EXECUTION_ERROR`).
   - **Honest Boundary:** Web Workers + `BEGIN READ ONLY` provide client-side isolation and bounded execution (`resolveSqlTimeoutMs`), **not** a server-grade cryptographic security boundary against a learner inspecting browser memory or client-side bundle assets. High-stakes proctored exams would require server-side grading.
