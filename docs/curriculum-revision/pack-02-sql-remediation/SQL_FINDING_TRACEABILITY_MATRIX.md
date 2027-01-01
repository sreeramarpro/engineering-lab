# SQL Finding Traceability Matrix (Stage 1.8)

| ID | Orig Sev | Verified in Code? | Stage 1.8 Status | Evidence | Affected Books | Remaining Dependencies |
|---|---|---|---|---|---|---|
| **F-01** | P1 | Yes | **RESOLVED** | `SqlLab.tsx` (`seedSql` + `initializedKeyRef`), `SqlQuestionRenderer.tsx`, `sqlGrader.ts`, `tests/sql-platform.test.tsx` (`Stage 1.8 F-01`) | Book 2.1+ | None |
| **F-02** | P1 | Yes | **DESIGNED & TESTED** | `SQL_ASSESSMENT_STATE_ISOLATION_DESIGN.md` + `Stage 1.8 F-07 & F-02` DDL test (`readOnly: false` + `assertionSql` + static `expectedRows`) | Book 2.3 | Authors must use static `expectedColumns`/`expectedRows` + `assertionSql` for DDL |
| **F-03** | P1 | Yes | **RESOLVED** (`ProjectManifestSchema` deferred) | `curriculum.ts`, `schemas.ts`, `LessonView.tsx`, `SqlLab.tsx`, `tests/sql-platform.test.tsx` (`Stage 1.8 F-03`) | Book 2.1+ | Add SQL `executionMode` to `ProjectManifestSchema` when authoring first SQL capstone |
| **F-04** | P2 | Yes | **PARTIAL / DEFERRED** | `runtimeCache.ts` updated to `cache: 'no-cache'`; `14/14` SW cache verified online; `setOffline(true)` reload unsupported in agent browser | Public Pack 02 release | Manual DevTools or full Playwright `setOffline(true)` check |
| **F-05** | P2 | Yes | **DEFERRED (Assessed)** | `SQL_DATASET_ARCHITECTURE_DECISION.md` (`commerce-orders-v1` sufficient for Book 2.1; package-asset loader needed for Books 2.2–2.5) | Books 2.2–2.5 | Extend `datasets.ts` to read `book_assets` before Book 2.2 |
| **F-06** | P2 | Yes | **DEFERRED** | `navigator.locks` + `BroadcastChannel` active; non-destructive `Reopen from IDB` button deferred | Book 2.3+ | Add `Reopen from IDB` (`forceReopen: true`) before sandbox-heavy Book 2.3 |
| **F-07** | P2 | Yes | **RESOLVED** | `POSTGRES_NUMERIC_OIDS` (`20,21,23,700,701,1700`) in `sqlGrader.ts`, `tests/sql-platform.test.tsx` (`Stage 1.8 F-07`) | Book 2.1+ | None |
| **F-08** | P2 | Yes | **DEFERRED** | Browser PGlite vs WSL2 PostgreSQL 16+ boundary documented; no bridge built prematurely | Book 2.4 | Implement WSL2 `psql` verification before Book 2.4 |
| **F-09** | P3 | Yes | **DEFERRED** | `Refresh Schema` & `Revert Starter SQL` not blocking Book 2.1 | Any | Optional UX polish |
| **F-10** | P3 | Yes | **IMPROVED** | Real Chromium module Worker verified (`Stop` cancellation + recreation + recovery on `/sql-lab`) | All | Automated CI Playwright spec optional later |
