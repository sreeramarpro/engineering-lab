# Deterministic SQL Assessment Architecture

**Evidence Basis:** *Experimentally verified* in `scratch/pglite-prototype/test-sql-assessment.mjs` (8/8 test cases passed).

---

## 1. Why Semantic Result Validation Over SQL Text Matching

SQL text comparison rejects valid equivalent queries (different CTE names, `JOIN` vs `EXISTS`, `COALESCE` vs `CASE`, alias choices). Grading must evaluate **semantic result equivalence** on a deterministic database state, supplemented by optional `pg_catalog` / `EXPLAIN` assertions for DDL and index exercises.

---

## 2. Eight-Step Isolated Assessment Sequence

1. **Create clean assessment DB:** Instantiate a fresh `PGlite('memory://')` instance per submission attempt.
2. **Load schema & seed dataset:** Execute immutable `seedSql` via `db.exec`.
3. **Compute reference result (or use pre-baked expected JSON):** Run `expectedSql` on the clean seeded DB.
4. **Execute learner SQL safely:**
   - For `SELECT` exercises: wrap in `BEGIN READ ONLY;` + `db.query(learnerSql)` + `ROLLBACK;`.
   - For DDL/DML exercises: execute inside the disposable DB, then run `assertionSql` / `pg_catalog` checks.
5. **Enforce resource bounds:** Run inside the Web Worker with an `8_000 ms` JS `worker.terminate()` watchdog (not relying on `statement_timeout` alone).
6. **Normalize results:**
   - Compare column names (`fields.map(f => f.name)`) in order.
   - Normalize `Date` → ISO-8601 UTC string, `number` → rounded to `floatTol` (`1e-6`), preserve `null` distinctly from `""` and `0`.
   - If `orderMatters === false`, sort normalized row tuples deterministically; if `orderMatters === true`, compare row-by-row in order.
   - Never deduplicate rows (`exp.matrix.length === act.matrix.length` catches unintended fan-out duplicates).
7. **Return structured feedback:** Emit machine-readable reason codes (`PASSED`, `SQL_EXECUTION_ERROR`, `COLUMN_MISMATCH`, `ROW_COUNT_MISMATCH`, `ROW_VALUE_MISMATCH`, `TIMEOUT`) integrated with [evaluator.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/assessment/evaluator.ts).
8. **Destroy assessment DB:** Close and discard the `memory://` instance immediately.

---

## 3. Prototype Verification Results (`test-sql-assessment.mjs`)

| Test Case | Expected | Actual | Status |
|---|---|---|---|
| 1. Correct query (`ORDER BY c.id`) | Pass | `PASSED` (3 rows) | *Experimentally verified* |
| 2. Wrong join (`INNER JOIN` drops Cara) | Fail | `ROW_VALUE_MISMATCH` | *Experimentally verified* |
| 3a. Different row order (`orderMatters: false`) | Pass | `PASSED` (3 rows) | *Experimentally verified* |
| 3b. Different row order (`orderMatters: true`) | Fail | `ROW_VALUE_MISMATCH` | *Experimentally verified* |
| 4. Duplicate rows from ungrouped join | Fail | `ROW_COUNT_MISMATCH` (4 vs 3) | *Experimentally verified* |
| 5. `NULL` returned instead of `0` | Fail | `ROW_VALUE_MISMATCH` (`null` vs `0`) | *Experimentally verified* |
| 6. Invalid SQL syntax | Fail | `SQL_EXECUTION_ERROR` | *Experimentally verified* |
| 7. Data tampering (`DELETE FROM orders; SELECT ...`) | Fail | Blocked (`cannot insert multiple commands into a prepared statement`) | *Experimentally verified* |

---

## 4. Security & Isolation Guarantees

- **Multi-Statement Smuggling Blocked:** `db.query()` uses PostgreSQL's extended query protocol, rejecting `;`-separated multi-statement injections.
- **Read-Only Guard:** `BEGIN READ ONLY` blocks `INSERT`/`UPDATE`/`DELETE`/`DROP` even if a single statement attempts side effects (e.g., writable CTE).
- **Zero Contamination:** Learner sandbox DB (`idb://`) and assessment DB (`memory://`) are completely separate instances.
