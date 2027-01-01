# SQL Stage 1.8 Remediation Report

**Stage:** Stage 1.8 — SQL Platform Remediation & Book 2.1 Readiness  
**Date:** 2026-12-31  
**Result:** **COMPLETE WITH DEFERRED ITEMS**  
**Book 2.1 Readiness:** **READY**

---

## 1. Executive Summary

Stage 1.8 closed every pre-authoring blocker identified in the Stage 1.75 Readiness Audit (**F-01**, **F-03**, **F-07**), established a deterministic DDL/DML grading contract (**F-02**), and added real-browser module Web Worker cancellation/recreation verification (**F-10**). All automated checks (`typecheck`, `lint`, `validate:curriculum`, `110/110` tests, `npm run build` 93/93 pages) and live Chromium Web Worker checks passed with zero regressions to Python or Linux workflows.

---

## 2. Changes Implemented

| Finding | Summary of Fix | Files Changed |
|---|---|---|
| **F-01 (P1)** | Added `seedSql?: string` to `SqlLabProps`; combined `dataset` + `seedSql` deterministically in both `SqlLab` and `sqlGrader.ts`; forwarded `sqlTestHarness.seedSql` from `SqlQuestionRenderer.tsx` and `lesson.experiment.seedSql` from `LessonView.tsx`; fenced `initializedKeyRef` to prevent duplicate seeding on rerenders | `SqlLab.tsx`, `SqlQuestionRenderer.tsx`, `LessonView.tsx`, `sqlGrader.ts`, `curriculum.ts`, `schemas.ts` |
| **F-03 (P1)** | Added optional `timeoutMs` and `readOnly` to `LabExperiment` / `LabExperimentSchema`, forwarded `timeoutMs` and `readOnly` from `LessonView.tsx` and `SqlQuestionRenderer.tsx` to `SqlLab` -> `sharedSqlRunner.query()` via `resolveSqlTimeoutMs`. Documented `ProjectManifestSchema` expansion as deferred until first SQL capstone manifest | `curriculum.ts`, `schemas.ts`, `SqlLab.tsx`, `LessonView.tsx`, `SqlQuestionRenderer.tsx` |
| **F-07 (P2)** | Added `POSTGRES_NUMERIC_OIDS` (`20, 21, 23, 700, 701, 1700`) and OID-aware numeric string parsing (including scientific notation) in `normalizeSqlCell` / `normalizeSqlResult` / `evaluateSqlSubmission`, while preserving exact strings for `TEXT`/`VARCHAR` identifiers | `src/lib/sql/sqlGrader.ts` |
| **F-04 (P2)** | Updated `prewarmSqlRuntimeCache()` to use `{ cache: 'no-cache' }` | `src/lib/sql/runtimeCache.ts` |

---

## 3. Verification Evidence

- **`npm run typecheck`:** Passed (`0` errors).
- **`npm run lint`:** Passed (`0` errors).
- **`npm run validate:curriculum`:** Passed (`6/6` technical checks, `0` errors, `0` warnings).
- **`npm test`:** `110/110` passing (`15/15` in `tests/sql-platform.test.tsx`).
- **`npm run build`:** Passed (`93/93` static pages generated).
- **Live Chromium Real Worker Verification (`http://localhost:3006/sql-lab`):** Verified dataset init, multi-statement DDL/DML, syntax error recovery, `Stop` cancellation during heavy recursive CTE (`n < 25000000`) -> `"SQL execution stopped by user."` -> immediate Worker recreation (`SELECT 42 AS recovered;` -> `42` in `0.6 ms`), and Python CodeLab (`/lessons/pyf-01-programs-and-interpreter`, `200 OK`, `0` console errors).

---

## 4. Remaining Risks

- Live `setOffline(true)` reload remains unverified in Chromium (`webview_browser` facade limitation).
- Book 2.4 multi-session concurrency/MVCC/locks require local PostgreSQL 16+ via WSL2 (**F-08**, deferred until Book 2.4).
