# Book 2.1 — Assessment Blueprint
## SQL Querying & Relational Foundations (`sql-foundations`)

All assessments strictly respect the Stage 1.8 `sqlGrader.ts` (`evaluateSqlSubmission`) and `ExerciseBaseObjectSchema` contracts verified in `SQL_STAGE_1_8_FINAL_READINESS_DECISION.md`.

---

## 1. Supported Assessment Categories & Grading Contracts

| Assessment Type | Schema `kind` | Grading Mechanism | What It Measures | Common Failure Cases Caught |
|---|---|---|---|---|
| **Conceptual & 3VL Checks** | `mcq`, `multiple-select` | Exact option index (`auto-check`) | Relational vs bag theory, `WHERE` vs `HAVING`, `NULL` 3VL truth values | Confusing `COUNT(*)` with `COUNT(col)` or `WHERE` with `HAVING` |
| **Output Prediction** | `predict-output` | Exact predicted output/choice | Ability to trace logical execution order, `NULL` propagation, fan-out row counts *before* running SQL | Guessing row counts wrong on `LEFT JOIN` or `GROUP BY` on empty sets |
| **Read-Only SQL Query Challenges** | `sql-challenge` (`readOnly: true`) | `sqlGrader.ts`: isolated `memory://` PGlite + `BEGIN READ ONLY` + `expectedSql` or `expectedColumns`+`expectedRows` | Column names/order, exact row multiset (or ordered list when `orderMatters: true`), `NUMERIC` OID tolerance (`1e-6`), `NULL` accuracy | Wrong column aliases, missing `COALESCE`, `LEFT JOIN` collapsed to `INNER`, fan-out duplicate rows |
| **DML Mutation Challenges** (Ch 4, 10) | `sql-challenge` (`readOnly: false`) | `sqlGrader.ts`: `executor.exec(learnerSql)` followed by `assertionSql` + static `expectedRows` (F-02 contract) | Safe `INSERT`/`UPDATE`/`DELETE` mutations without clobbering unrelated rows | Missing `WHERE` clause (mutates all rows) or `<>` skipping `NULL` rows |
| **Query Debugging** | `sql-challenge` or `short-answer` (`rubric-self`) | Broken starter SQL fixed to match `expectedSql` / rubric | Isolating `NOT IN (..., NULL)`, `BETWEEN` timestamp cutoff, integer division, or outer-join filter bugs | Treating symptoms instead of fixing grain/NULL/boundary root cause |
| **Integrated Application** (Ch 10) | `sql-challenge` + `short-answer` (`rubric-self`) | Multi-query verification + structured explanation rubric | Independent synthesis and query-verification reasoning | Plausible-looking numbers with silent 1:N fan-out or excluded `NULL` discounts |

---

## 2. Grader Rules & Platform Guardrails (Stage 1.8 Verified)

1. **Isolated Assessment Sandbox:** Every `evaluateSqlSubmission` run spins up a fresh `memory://` PGlite instance (`forceReopen: true`), never sharing state with the learner's interactive `SqlLab` (`idb://`) sandbox.
2. **Column & Duplicate Strictness:** `sqlGrader.ts` checks `JSON.stringify(expectedCols) === JSON.stringify(actualNorm.columns)` and compares row multisets (preserving duplicates!). Every `sql-challenge` prompt MUST explicitly state the exact required output column names/aliases.
3. **Order Sensitivity (`orderMatters`):** Set `orderMatters: true` whenever the prompt asks for `ORDER BY` / top-N / deterministic pagination; set `orderMatters: false` when row order is unspecified (reinforcing set/bag unordering!).
4. **`NUMERIC` vs `TEXT` Safety (F-07):** `POSTGRES_NUMERIC_OIDS` normalizes `NUMERIC(10, 2)` strings cleanly without coercing `TEXT` IDs (`'001'` vs `'1'`).
5. **DML & `RETURNING` Rule (F-02):** Every `readOnly: false` DML exercise MUST provide `assertionSql` and static `expectedColumns` + `expectedRows` (never relying on `expectedSql` alone for mutations). Because `sqlGrader.ts` calls `executor.exec(trimmed)` (discarding `RETURNING` rows) and grades post-DML table state via `assertionSql`, `RETURNING` should be practiced in `SqlLab` and tested via `predict-output` / `mcq` rather than `sql-challenge`.
6. **No Unsupported DDL/Multi-Session Grading:** Book 2.1 does **not** grade `CREATE TABLE` DDL design, concurrent transaction locks, or `EXPLAIN ANALYZE` plans (those belong to Books 2.3–2.4).

---

## 3. Mastery Criteria (`curriculumMap.completionCriteria`)
- `minimumPracticeSolvedRatio: 1.0`
- `requireAllAssessmentQuestions: true`
- `requireMasteryChallenge: true`
- `requireExperimentRun: true`
- Every chapter `learningObjective` has symmetric `assessedBy` <-> `objectiveIds` links across practice, assessment, and `masteryChallenge`.
