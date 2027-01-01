# SQL Assessment Implementation

**Modules:** `src/lib/sql/sqlGrader.ts`, `src/components/assessment/SqlQuestionRenderer.tsx`, `src/components/assessment/AssessmentQuestionHost.tsx`  
**Schemas:** `src/types/assessment.ts`, `src/lib/assessment/schemas.ts`

---

## 1. Isolated 8-Step Grading Pipeline (`evaluateSqlSubmission`)

1. **Reject empty submissions** (`EMPTY_SUBMISSION`) before spawning a runtime.
2. **Spawn a fresh `SqlRunner`** configured with `memory://` (completely isolated from the learner's interactive workspace or sandbox).
3. **Seed clean reference data** from `sqlTestHarness.seedSql` or `getRegisteredSqlDataset(sqlTestHarness.datasetId)`.
4. **Compute expected result BEFORE learner SQL runs** (when `expectedSql` is provided), ensuring learner mutations can never taint the reference answer even if `readOnly: false`.
5. **Execute learner SQL** using `readOnly: true` by default (`BEGIN READ ONLY; ... COMMIT;`), catching syntax or mutation errors as `SQL_EXECUTION_ERROR`.
6. **Optional `assertionSql` check** (`ASSERTION_FAILED`) for DML/DDL grading exercises where `readOnly: false` is explicitly configured.
7. **Compare normalized results** (`normalizeSqlResult`):
   - Lowercase column names (`COLUMN_MISMATCH` if count or names differ)
   - Exact row count (`ROW_COUNT_MISMATCH` — catches missing or duplicate rows)
   - Cell-by-cell comparison (`ROW_VALUE_MISMATCH`): preserves `NULL` vs `0` vs `''`, normalizes `Date` to ISO strings, handles numeric `floatTolerance` (default `1e-6`), and supports `orderMatters: true | false` (canonical row sorting when `orderMatters: false`).
8. **Always dispose** the temporary `SqlRunner` in `finally`.

---

## 2. Backward-Compatible Schema & UI Integration

- `CanonicalAssessmentType` includes `'sql-challenge'`.
- `PracticeExercise` and `ValidatedExerciseSchema` accept optional `datasetId` and `sqlTestHarness` (`SqlTestHarnessSchema`).
- `AssessmentQuestionHost` routes `'sql-challenge'` (or `'code-challenge'` with `sqlTestHarness`) to `<SqlQuestionRenderer>`, preserving all existing Python/Linux/Git question types unchanged.
