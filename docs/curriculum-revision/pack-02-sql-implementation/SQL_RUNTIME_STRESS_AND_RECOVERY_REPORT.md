# SQL Runtime Stress & Recovery Report

**Modules:** `src/lib/sql/sqlRunner.ts`, `public/sql-runtime/v0.6.4/sql-worker.js`

---

## 1. Timeout Policy (`resolveSqlTimeoutMs`)

A single fixed timeout is insufficient across simple lookups, multi-join analytical queries, and larger future datasets. `sqlRunner.ts` now provides `resolveSqlTimeoutMs(policy)`:

- **Profiles:** `'interactive'` (`8_000 ms`), `'assessment'` (`8_000 ms`), `'heavy-dataset'` (`15_000 ms`).
- **Hard Boundaries:** Clamped strictly between `MIN_SQL_TIMEOUT_MS = 500 ms` and `MAX_SQL_TIMEOUT_MS = 30_000 ms`. Unlimited execution is never permitted.
- **Learner-Facing Message:** When exceeded, `SqlRunner` calls `worker.terminate()`, transitions cleanly, and surfaces `"SQL query timed out after <N>ms and the worker was safely terminated."` so the learner can edit their query and re-run without reloading the page.

---

## 2. Stress & Recovery Verification

Verified in automated tests (`tests/sql-platform.test.tsx`) and live Chromium (`/sql-lab`):

- **Syntax / Constraint Errors:** Worker stays `READY`; next query executes immediately without re-initialization.
- **Watchdog Termination:** Hanging query triggers `worker.terminate()` at `timeoutMs`; next `init()` / query spawns a fresh worker generation and succeeds.
- **Stale Response Fencing:** Delayed responses from a terminated `workerGeneration` are ignored and cannot corrupt subsequent worker state.
- **User Cancellation:** Clicking `Stop` terminates the active worker and resets cleanly so the next `Run SQL` reinitializes PostgreSQL.
