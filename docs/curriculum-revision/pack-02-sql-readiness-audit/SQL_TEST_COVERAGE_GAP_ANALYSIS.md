# SQL Test Coverage Gap Analysis (Audit I)

**Sources Inspected:** `tests/sql-platform.test.tsx` (`12` tests), `package.json` (`107` total tests)

---

## 1. Current Coverage Assessment (`3 / 5`)

### What `tests/sql-platform.test.tsx` Proves
1. All 14 staged files in `public/sql-runtime/v0.6.4/` exist and are non-empty.
2. `SqlRunner` state transitions, error recovery, `workerGeneration` stale-response fencing, and `worker.terminate()` watchdog recovery (against real `@electric-sql/pglite` WASM via an in-process `SqlWorkerLike` bridge).
3. `COMMERCE_ORDERS_DATASET` deterministic loading, FK enforcement, and `reset()`.
4. `evaluateSqlSubmission` across 11 scenarios (correct, wrong values, `orderMatters`, duplicates, `NULL` vs `0`, `floatTolerance` on `float8`, syntax error, `BEGIN READ ONLY` mutation block, isolation, empty result sets, concurrent calls).
5. `resolveSqlTimeoutMs` bounds (`500–30,000 ms`), `MockChannel` multi-tab `BroadcastChannel` notification, `withLock` fallback, SSR rendering of `SqlResultsGrid`/`SqlSchemaBrowser`, and Zod schemas.

### Coverage Gap Matrix

| Risk Area | Current Gap | Recommended Test |
|---|---|---|
| Real Browser Web Worker & `idb://` | `tests/sql-platform.test.tsx` uses an in-process `SqlWorkerLike` bridge (`memory://` only) | Automated Playwright E2E test covering `/sql-lab` worker init, `idb://` reload, and multi-tab `navigator.locks` |
| `SqlQuestionRenderer` & `SqlLab` DOM | Only `SqlResultsGrid`/`SqlSchemaBrowser` SSR markup is tested; `SqlLab` & `SqlQuestionRenderer` click/submit handlers are not unit-tested | Component integration test for `SqlQuestionRenderer` (including inline `seedSql`) |
| `sqlGrader.ts` `NUMERIC` & DDL | No test for `NUMERIC` string `floatTolerance` or `readOnly: false` DDL `expectedSql` failure | Regression tests after fixing `F-02` and `F-07` |
| True Offline Reload | `setOffline(true)` reload + query execution not automated | Playwright offline-context test (`context.setOffline(true)`) |
| Real `sql-worker.js` Multi-Statement | `runQueryWithMultiFallback` in `public/sql-runtime/v0.6.4/sql-worker.js` was verified in Chromium, not in Node unit tests | Extract or test `sql-worker.js` multi-statement handler directly |
