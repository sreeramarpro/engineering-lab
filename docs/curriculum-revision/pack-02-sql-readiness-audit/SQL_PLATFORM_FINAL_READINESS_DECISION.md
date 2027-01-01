# SQL Platform Final Readiness Decision (Stage 1.75)

**Final Decision:** **B. READY WITH CONDITIONS**

Engineering Lab's SQL Learning Environment does **not** require a redesign. Its core architecture (`PGlite 0.6.4` in a dedicated module Web Worker, generation-fenced `SqlRunner`, bounded timeout watchdog, `memory://` vs `idb://` separation, and isolated `evaluateSqlSubmission`) is sound and verified. However, **three targeted pre-authoring conditions (F-01, F-02/F-07, F-03)** must be resolved before authoring Book 2.1 exercises, and **F-05 / F-08** before Books 2.2–2.4.

---

## Explicit Answers to the 12 Readiness Questions

1. **Can the current runtime support Books 2.1–2.5?**  
   **Partially / Yes with split runtime:** PGlite 0.6.4 (`PostgreSQL 19.0` WASM) supports **Books 2.1, 2.2, and 2.3** completely and single-session parts of **2.4 & 2.5** (11/11 advanced PostgreSQL features experimentally verified). Multi-session concurrency, locking, deadlocks, and server administration in **Book 2.4** require real local PostgreSQL 16+ via WSL2.
2. **Which capabilities require real PostgreSQL?**  
   True multi-session MVCC visibility, row/table locking, deadlocks, `pg_stat_activity` across concurrent clients, roles/permissions, backup/restore, and >50–100k wide-row analytical workloads.
3. **Is the assessment engine sufficiently correct and isolated?**  
   Isolation (`memory://` per attempt + `BEGIN READ ONLY`) is strong. Correctness is strong for `SELECT` queries using registered datasets, **subject to fixing F-01** (`SqlQuestionRenderer` passing inline `seedSql` to `SqlLab`), **F-02** (DDL `expectedSql` ordering), and **F-07** (`NUMERIC` string `floatTolerance`).
4. **Can learners trust persistent SQL sandboxes?**  
   **Yes for single-tab use** (verified across full Chromium page reload with `idb://`). For multi-tab use, `navigator.locks` serializes writes and `BroadcastChannel` warns sibling tabs, though a non-destructive `Reopen from IDB` button (**F-06**) is needed so sibling tabs don't have to reload the page.
5. **Is offline execution sufficiently reliable?**  
   All 14 runtime files are staged and `14/14` Service Worker caching was verified online in Chromium. However, **live `setOffline(true)` reload execution has not yet been verified** due to agent browser limitations (**F-04**).
6. **Is dataset infrastructure suitable for multiple realistic databases?**  
   Not yet beyond `commerce-orders-v1` (**F-05**). `DATASET_REGISTRY` is currently a static in-memory `Map`; it must be extended to load versioned SQL/CSV datasets from `book_assets` before authoring Books 2.2–2.5.
7. **Can future SQL chapters integrate without special-case implementations?**  
   **Mostly yes** (`LessonView` + `AssessmentQuestionHost` already route `pglite` and `sql-challenge`), once **F-01** (`seedSql`) and **F-03** (`timeoutMs`/`readOnly` pass-through + SQL `ProjectManifestSchema` modes) are wired.
8. **Are performance and browser limitations acceptable?**  
   **Yes** for foundational through intermediate analytical datasets (`1.8–14.4 ms` observed in Chromium; `500`-row grid cap prevents DOM hangs; 32-bit WASM memory bounds large multi-way joins).
9. **Is the test suite strong enough to protect future development?**  
   It protects core `SqlRunner` and `sqlGrader` logic (`12` tests against real PGlite WASM), but lacks automated Playwright Web Worker, `idb://`, and offline tests (**F-10**).
10. **What must be fixed before curriculum authoring (Book 2.1)?**  
    - **F-01:** Pass `seedSql` into `SqlLab` from `SqlQuestionRenderer`.  
    - **F-03:** Forward `timeoutMs`/`readOnly` in `LessonView` and add SQL `executionMode`s to `ProjectManifestSchema`.  
    - **F-07:** Clarify or handle `NUMERIC` string comparison with `floatTolerance` in `sqlGrader.ts`.
11. **What can safely be deferred until later Books?**  
    - **F-02** (DDL `expectedSql` helper) & **F-06** (multi-tab reopen button): before Book 2.3.  
    - **F-05** (package-bundled dataset loader): before Book 2.2/2.3.  
    - **F-08** (WSL2 PostgreSQL 16+ runner): before Book 2.4.  
    - **F-09 / F-10** (P3 UX polish & Playwright E2E): alongside Stage 2.
12. **Is the platform ready to become the foundation of the user's SQL education before placements?**  
    **Yes, with the Stage 1.8 remediation conditions above.** The foundation is clean, honest, and avoids architectural bloat.
