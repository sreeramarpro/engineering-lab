# SQL Assessment Security & Isolation Review

## 1. Threat Model (Client-Side Local-First Browser App)

Engineering Lab has **no server-side grader**—all code and SQL execute in the learner's own browser. A motivated user with DevTools can always inspect client-side JS/JSON. Therefore, the realistic MVP threat model is **not** preventing a local user from reading their own browser memory; it is protecting:
1. **Correctness Isolation:** One attempt or exercise cannot corrupt another attempt's database state.
2. **Execution Safety:** Infinite, Cartesian, or malformed queries cannot freeze the main UI thread or brick the worker permanently.
3. **Reference-Data Protection (In-Engine):** An untrusted learner query cannot silently alter the reference answer or assertion tables during grading.

---

## 2. Critical Review of Previous Controls

| Control | Claimed Role | Security Review Verdict |
|---|---|---|
| **Per-attempt `PGlite('memory://')`** | Isolation between attempts | **Sound** for correctness isolation (*Verified through executable evidence*), provided instances are closed immediately in `finally`. |
| **`db.query()` extended protocol** | Blocks multi-statement `;` smuggling | **Sound** for single-statement `SELECT` queries (*Verified through executable evidence*: `cannot insert multiple commands into a prepared statement`). **Does NOT apply** if `db.exec()` is ever used on learner input! |
| **`BEGIN READ ONLY`** | Blocks data/schema tampering | **Sound ONLY for `SELECT`-only exercises.** Fails for **Book 2.3 DDL/DML exercises** (`CREATE TABLE`, `INSERT`, `UPDATE`, `DELETE`) where writes are required. Also does **not** block CPU/memory DoS (`generate_series(1, 1e8)`). |
| **JS `worker.terminate()` Watchdog** | Prevents UI freeze / infinite loops | **Essential & Sound** (*Verified through executable evidence*). `SET statement_timeout` alone is **insufficient** in PGlite. |
| **Running `expectedSql` in same DB** | Computes expected result dynamically | **Unsafe for DDL/DML exercises** if `expectedSql` runs *after* `learnerSql` in the same DB (learner could drop/alter tables before `expectedSql` runs). |

---

## 3. Minimum Safe MVP Assessment Architecture (*Architectural recommendation*)

1. **Always run `learnerSql` in a fresh `PGlite('memory://')` inside the Web Worker** with an `8_000 ms` `worker.terminate()` watchdog.
2. **Never use `db.exec()` for `SELECT`-only assessments:** Use `BEGIN READ ONLY` + `db.query(learnerSql)` + `ROLLBACK`.
3. **Never compute `expectedResult` after `learnerSql`:** Either pre-compute `expectedResult` JSON at build/seed time, or run `expectedSql` on a clean DB *before* `learnerSql` (as `test-sql-assessment.mjs` did) and cache it in JS memory outside PGlite.
4. **For DDL/DML Exercises (Book 2.3+):** Execute `learnerSql` inside the disposable `memory://` DB, then run read-only `pg_catalog` / `information_schema` / constraint-probe assertions (and verify `ROLLBACK` of any outer guard isn't needed because the entire DB is discarded right after).
5. **No Backend Required:** This achieves full correctness isolation and execution safety within Engineering Lab's local-first browser model.
