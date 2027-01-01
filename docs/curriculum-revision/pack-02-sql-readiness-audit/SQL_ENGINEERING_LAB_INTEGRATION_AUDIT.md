# SQL Engineering Lab Integration Audit (Audit G)

**Sources Inspected:** `src/components/lesson/LessonView.tsx`, `src/components/assessment/AssessmentQuestionHost.tsx`, `src/components/assessment/SqlQuestionRenderer.tsx`, `src/lib/assessment/schemas.ts`, `src/lib/packages/schemas.ts`, `src/types/curriculum.ts`, `src/types/assessment.ts`

---

## 1. Curriculum & Assessment Integration (`3 / 5`)

### What Works Today
- **Shared Component Reuse:** SQL execution is **not** hardcoded to `/sql-lab`. `LessonView.tsx` renders `<SqlLab>` whenever `lesson.experiment.runtime === 'pglite'`, and `AssessmentQuestionHost.tsx` routes `kind === 'sql-challenge'` (or `'code-challenge'` with `sqlTestHarness`) to `<SqlQuestionRenderer>`.
- **Backward Compatibility:** `LabExperimentSchema` (`runtime: 'pglite'`, optional `datasetId`) and `ValidatedExerciseSchema` (`'sql-challenge'`, optional `sqlTestHarness`) preserve all existing Pack 01 Python/Linux/Git books (`npm run validate:curriculum`: `6/6` passing).
- **Workspace Persistence:** `SqlLab` saves editor drafts and execution records (`runtime: 'pglite'`) into `workspaceStore` cleanly.

### Integration Gaps
- **F-01 (P1 — `seedSql` Missing in `SqlLab` / `SqlQuestionRenderer`):** `SqlLabProps` accepts `datasetId` or `dataset`, not raw `seedSql`. Exercises with custom `sqlTestHarness.seedSql` cannot seed the interactive editor before submission.
- **F-03 (P1 — Missing Experiment Config & Project Execution Modes):**
  - `LessonView.tsx` does not forward `readOnly`, `timeoutMs`, or `mode` (`'exercise'` vs `'sandbox'`) from `lesson.experiment` into `<SqlLab>`, and defaults `datasetId` to `'commerce-orders-v1'`.
  - `ProjectManifestSchema.executionMode` (`src/lib/packages/schemas.ts`) only allows `'in-browser-pyodide' | 'local-ide-zip' | 'hybrid'` — SQL capstone projects in Books 2.1–2.5 cannot declare `'in-browser-pglite'` or `'local-psql'` without a small schema extension.
- **F-08 (P2 — WSL2 Bridge Missing):** `runtime: 'wsl-local'` currently renders `CodeLab` local CLI guide instructions rather than an automated `psql` verification bridge for Book 2.4 concurrency/MVCC labs.
