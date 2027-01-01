# SQL Architectural Debt & Remediation Plan (Audit J)

**Classification:** Appropriately Simple Core (`4 / 5`) — No Fundamental Redesign Required

---

## 1. Architectural Assessment

Keeping `SqlRunner` concrete (without a premature multi-engine `SqlRuntimeAdapter`) was the right call: the codebase is small, readable, and easy to evolve. There are no circular dependencies or leaked Pack 02 hardcodings in Pack 01.

---

## 2. Prioritized Remediation Backlog

| ID | Sev | Finding | Blocks | Recommended Minimal Fix |
|---|---|---|---|---|
| **F-01** | **P1** | `SqlQuestionRenderer` ignores `sqlTestHarness.seedSql` when passing config to `SqlLab` | **Must fix before Book 2.1 authoring** | Support optional `seedSql` prop on `SqlLab` and pass `resolvedSeedSql` from `SqlQuestionRenderer` |
| **F-02** | **P1** | `sqlGrader.ts` runs `expectedSql` before `learnerSql` even for `readOnly: false` DDL exercises | **Must fix before Book 2.3 authoring** | Document `expectedColumns`/`expectedRows` requirement for DDL, or run `expectedSql` on a separate clean reference DB |
| **F-03** | **P1** | `LessonView` lacks `timeoutMs`/`readOnly` experiment pass-through; `ProjectManifestSchema` lacks SQL `executionMode` | **Must fix before Book 2.1 chapters/capstones** | Add optional `timeoutMs`, `readOnly` to `LabExperimentSchema` and `'in-browser-pglite' | 'local-psql'` to `ProjectManifestSchema` |
| **F-07** | **P2** | `normalizeSqlCell` does not apply `floatTolerance` to PostgreSQL `NUMERIC` strings | **Fix before Book 2.1/2.2 `AVG`/`SUM` grading** | Optionally parse numeric strings in `normalizeSqlCell` when `floatTolerance` is configured (preserving leading-zero/non-numeric strings) |
| **F-04** | **P2** | Offline `setOffline(true)` reload unverified; `runtimeCache.ts` lacks `no-cache` & worker version check | **Fix before public Pack 02 release** | Add `SQL_VERSION` check in `INIT_OK`, `{ cache: 'no-cache' }` in `prewarmSqlRuntimeCache`, and Playwright `setOffline(true)` test |
| **F-05** | **P2** | `datasets.ts` only has hardcoded `commerce-orders-v1` | **Fix before Book 2.2–2.5 datasets** | Allow `datasets.ts` to register/load SQL/CSV seed bundles from `book_assets` in IndexedDB |
| **F-06** | **P2** | `idb://` sibling tab lacks non-destructive `Reload from IDB` sync | **Fix before Book 2.3 sandbox-heavy chapters** | Add a `Reload Schema & Reopen` action (`forceReopen: true`, no `reset`) in `SqlLab` conflict banner |
| **F-08** | **P2** | WSL2 PostgreSQL 16+ bridge not yet implemented | **Required for Book 2.4** (MVCC, locks, deadlocks) | Implement WSL2 local `psql` runner / verification workflow before Book 2.4 authoring |
| **F-09** | **P3** | Missing `Refresh Schema` & `Revert Starter SQL` buttons | Deferrable UX polish | Add compact toolbar actions in `SqlSchemaBrowser` / `SqlLab` |
| **F-10** | **P3** | No automated Playwright Web Worker + offline suite | Deferrable CI hardening | Add Playwright spec targeting `/sql-lab` |
