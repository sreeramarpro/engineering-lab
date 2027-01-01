# SQL Assessment State Isolation Design (F-02)

**Module:** `src/lib/sql/sqlGrader.ts`

---

## 1. The DDL/DML Grading Constraint

In `evaluateSqlSubmission`:
- **Read-Only (`SELECT`) Exercises (`readOnly: true`, default):** `expectedSql` runs against the clean seeded `memory://` instance **before** `learnerSql` runs inside `BEGIN READ ONLY; ... ROLLBACK;`. Learner SQL can never mutate reference data.
- **DDL/DML Exercises (`readOnly: false`):** `learnerSql` runs via `executor.exec(trimmed)`, modifying the isolated `memory://` instance, and then `assertionSql` queries the resulting state.
  - Because `expectedSql` in Step 3 runs *before* `learnerSql`, a DDL exercise where `learnerSql` creates a new table **must not** rely on `expectedSql` querying that table.

---

## 2. Safe Contract for Book 2.3 DDL/DML Assessments

For all `readOnly: false` exercises in Book 2.3+:
1. Provide **static `expectedColumns` and `expectedRows`** (so Step 3 does not depend on pre-existing learner-created tables).
2. Provide **`assertionSql`** (e.g., `SELECT col1, col2 FROM learner_table ORDER BY col1;`) to inspect the post-mutation state.
3. Because each submission spawns and disposes a fresh `memory://` `SqlRunner`, learner mutations are strictly isolated per attempt.

*(Tested in `tests/sql-platform.test.tsx`: `Stage 1.8 F-07 & F-02`.)*
