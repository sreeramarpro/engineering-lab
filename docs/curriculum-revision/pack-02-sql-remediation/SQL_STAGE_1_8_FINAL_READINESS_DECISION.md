# SQL Stage 1.8 Final Readiness Decision

**Date:** 2026-12-31  
**Stage 1.8 Result:** **COMPLETE WITH DEFERRED ITEMS**  
**Book 2.1 Readiness:** **READY**

---

## 1. Decision Summary

All pre-authoring conditions for **Book 2.1 (SQL Querying & Relational Foundations)** are resolved and verified:
- **F-01** (`seedSql` consistency between `SqlQuestionRenderer`, `SqlLab`, `LessonView`, and `sqlGrader`): **Resolved & tested**.
- **F-03** (`timeoutMs` and `readOnly` propagation): **Resolved & tested** (`ProjectManifestSchema` expansion deferred until first SQL capstone).
- **F-07** (PostgreSQL `NUMERIC` OID-aware grading tolerance without coercing `TEXT` IDs): **Resolved & tested**.
- **F-10** (Real Chromium module Web Worker execution, `Stop` cancellation, and recreation recovery): **Verified live**.
- **F-02** (DDL/DML `readOnly: false` + `assertionSql` + static `expectedRows` contract): **Documented & tested**.

Book 2.1 curriculum authoring may now begin cleanly on top of this foundation.

---

## 2. Deferred Items Tracked for Later Stages

| Item | Target Milestone | Reason Deferred |
|---|---|---|
| **F-04** (`setOffline(true)` live test) | Before public Pack 02 release | Unsupported in `webview_browser` facade; `14/14` SW cache & `no-cache` prewarm verified |
| **F-05** (`book_assets` dataset loader) | Before Book 2.2 / 2.3 | `commerce-orders-v1` + inline `seedSql` suffice for Book 2.1 |
| **F-06** (Non-destructive `Reopen from IDB`) | Before Book 2.3 | `navigator.locks` + `BroadcastChannel` active for sandboxes |
| **F-08** (WSL2 PostgreSQL 16+ bridge) | Before Book 2.4 | Single-session SQL in Books 2.1–2.3 runs in browser PGlite |
| **F-09** (`Refresh Schema` / `Revert` buttons) | Optional UX polish | Non-blocking for Book 2.1 |
