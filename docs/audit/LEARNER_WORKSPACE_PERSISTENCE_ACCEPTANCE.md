# Engineering Lab — Automated End-to-End Persistence Acceptance Report

**Date:** 2026-12-15  
**Application URL:** `http://localhost:3000` (Production build: `npm run start`)  
**Browser:** `Chrome/156.0.8078.4` (`chromium-1248`, headless)  
**Disposable Profile:** `C:\Users\ayith\AppData\Local\Temp\eng-lab-acceptance-IjsbfO` (deleted on completion; user's normal browser profile untouched)

---

## 1. Final Acceptance Decision

**ACCEPTED WITH CAVEATS**

- **All critical learner persistence, browser process shutdown/relaunch, multi-file workspace, runtime-created file sync, and fresh Pyodide restoration tests (Tests A, B, C, D, E, and F) PASSED** with zero console errors and zero page errors.
- **Caveat (Test G — Cleanup):** Sequential file deletion in `/projects` `/workspace` failed on `data/output.txt` (timed out after `5000 ms` waiting for the delete button to disappear, and `remainingButtons` still listed the workspace files). Because the disposable profile directory was removed after the run, no test data remains on disk or in any user profile.

---

## 2. Plain Answer

**Yes — a learner can close Engineering Lab, shut down their browser, return later, and continue their code and multi-file project work.**

Across two complete `SIGKILL` browser process terminations and relaunches using the same disposable profile directory:
- An **unsubmitted exercise draft** (`# PERSISTENCE_ACCEPTANCE_EXERCISE_2026`) in `/lessons/pyf-01-programs-and-interpreter` was restored verbatim.
- A **multi-file project** (`main.py`, `helpers.py`, `data/sample.json`) and a **runtime-created file** (`data/output.txt` containing `PERSISTED_FILE_CONTENT_2026`) in `/projects` were restored verbatim and executed cleanly in a fresh Pyodide Web Worker.

---

## 3. Test-by-Test Evidence

| Test | Status | Actions & Observed Evidence | Console / Page Errors |
|---|---|---|---|
| **A — Unsubmitted exercise draft** | **PASS** | Opened `/lessons/pyf-01-programs-and-interpreter`, edited `[data-exercise-id="pyf01-p3"]` to `# PERSISTENCE_ACCEPTANCE_EXERCISE_2026\nprint("ok")` without submitting, waited for `Saved locally`, navigated to `/` and back, then reloaded page. Both `afterNav` and `afterReload` matched `# PERSISTENCE_ACCEPTANCE_EXERCISE_2026\nprint("ok")`. | `0` |
| **B — Complete browser process shutdown** | **PASS** | Terminated Chromium PID `21688` via `SIGKILL`, relaunched fresh Chromium PID `25924` with the same disposable `--user-data-dir`, reopened `/lessons/pyf-01-programs-and-interpreter`. Observed `# PERSISTENCE_ACCEPTANCE_EXERCISE_2026\nprint("ok")` restored in editor. | `0` |
| **C — Multi-file capstone project** | **PASS** | Opened `/projects` (Milestone 1 `/workspace`), created `main.py`, `helpers.py`, and nested `data/sample.json` with exact test contents, waited for `Saved locally`. All 3 files listed and saved without submission. *(Note: `/projects` scopes `/workspace` per milestone `m1`–`m7` rather than having an arbitrary top-level project folder picker.)* | `0` |
| **D — Runtime-created file persistence** | **PASS** | Selected `main.py`, executed in Pyodide (`PROJECT_PERSISTENCE_ACCEPTANCE_OK` observed in stdout), confirmed `data/output.txt` appeared in `/workspace`, clicked `data/output.txt`, and observed `PERSISTED_FILE_CONTENT_2026`. | `0` |
| **E — Browser shutdown with project** | **PASS** | Terminated Chromium PID `25924` via `SIGKILL`, relaunched Chromium PID `32320` with the same disposable `--user-data-dir`, reopened `/projects`. Verified `main.py`, `helpers.py`, `data/sample.json`, and `data/output.txt` (`PERSISTED_FILE_CONTENT_2026`) all restored with exact contents. | `0` |
| **F — Fresh Pyodide runtime restoration** | **PASS** | In freshly relaunched Chromium PID `32320`, selected `main.py`, executed in a fresh Pyodide worker (`PROJECT_PERSISTENCE_ACCEPTANCE_OK` observed), and verified `data/output.txt` remained `PERSISTED_FILE_CONTENT_2026`. | `0` |
| **G — Cleanup** | **FAIL (Non-critical UI defect)** | Attempted sequential deletion of `main.py`, `helpers.py`, `data/sample.json`, and `data/output.txt` via `button[aria-label="Delete <path>"]`. `data/output.txt` timed out (`5000 ms`) and `remainingButtons` still listed all 5 workspace files. Disposable temp profile directory was cleaned up via `fs.rmSync`. | `0` |

---

## 4. Defect Identified (Out of Scope to Patch Here)

- **Workspace file deletion in `CodeLab` / `WorkspaceContext`:**
  - **Component:** `src/components/lab/CodeLab.tsx` (`handleDeleteFile`) / `src/context/WorkspaceContext.tsx` (`deleteWorkspaceFile`).
  - **Symptom:** Sequential deletion clicks on `/workspace` file chips in `/projects` left `data/output.txt` (and previously clicked files) present in the rendered button list and timed out waiting for the delete button to disappear.
  - **Recommendation:** Inspect `deleteWorkspaceFile` state updates and `flushPendingWrites` interaction during rapid sequential deletes in a separate fix task.
