# Engineering Lab — Learner Code & Project Persistence Audit

**Date:** 2026-12-15  
**Scope:** Read-only implementation audit of learner code, execution, submission, capstone, and artifact persistence.

---

## 1. Executive Summary

**Yes — with specific architectural caveats.**

Engineering Lab **does** persist learner-written Python code locally in browser `localStorage` (not IndexedDB) for:
- **Chapter interactive experiments** (`lessonProgress[lessonId].experimentDraftCode`)
- **Code-based guided practice, assessment questions, and mastery challenges** (`lessonProgress[lessonId].practiceResults[id].lastAnswer` / `assessmentResults[id].lastAnswer`)
- **Capstone milestones `m1`–`m7`** (`capstoneMilestones[milestoneId].code`)

Edits in `CodeLab` are debounced (`350 ms` via `TEXT_DEBOUNCE_MS`) and flushed on `visibilitychange` (`hidden`), `pagehide`, `beforeunload`, and provider unmount. Primary `localStorage` (`engineering-lab-learner-state-v1`) is mirrored to `engineering-lab-learner-state-v1:mirror`, with corrupted payloads archived to `engineering-lab-learner-state-v1:corrupted`.

However, **four major gaps** exist:
1. **No separation between draft and submitted code:** `ExerciseAttemptRecord.lastAnswer` stores both the live unsubmitted draft (`saveExerciseDraft`) and the last submitted code (`recordPracticeAttempt` / `recordAssessmentAttempt` / `recordMasteryChallenge`). Editing code after passing overwrites the previously submitted code.
2. **No submission history or persisted execution output:** Only the latest `attempts` count, `solved` flag, `lastAnswer`, and `lastUpdatedAt` are stored. `stdout`, `stderr`, `testsPassed`, `testError`, and `durationMs` live only in `CodeLab`'s ephemeral React `useState` and vanish on reload.
3. **No multi-file project workspace or persistent Pyodide filesystem:** Capstone milestones `m1`–`m7` store one string (`code`) per milestone, `m8` (`local-cli`) has no editable persisted state, and files written inside Pyodide's in-memory filesystem are lost on worker reset or reload.
4. **Empty-string fallback bug & non-code draft gaps:** Both `CodeQuestionRenderer` (`record?.lastAnswer && ...`) and `ProjectsPage` (`progress?.code || starterCode`) treat `""` as falsy, reverting an intentionally cleared editor back to `starterCode` on reload. Non-code rubric/short-answer/practical-challenge textareas (`ShortAnswerRubricRenderer`) only persist on submit, not while typing.

---

## 2. Actual Persistence Architecture

| Data Category | Storage Engine | Storage Key / Store | Trigger & Timing |
|---|---|---|---|
| Curriculum packages & SVG assets | **IndexedDB** (`engineering-lab-library`, v2) | `installed_books`, `book_packages`, `book_assets`, `installed_packs` | On install/uninstall/ZIP import (`idbStore.ts`, `libraryService.ts`) |
| Learner progress, code drafts, submissions, capstone, notes, bookmarks, learning time, revision schedules | **localStorage** | `engineering-lab-learner-state-v1` (+ `:mirror`, `:corrupted`) | Immediate (`commitImmediate`) for submissions/toggles; `350 ms` debounced (`commitDebounced`) for code & note drafts |
| Theme preference & palette | **localStorage** | `color-scheme`, `engineering-lab-color-theme` | Immediate on toggle + synced from `LearnerState.preferences` |
| Python execution output & Pyodide FS | **In-memory only** (React state + Web Worker) | `CodeLab` `result` state; Pyodide Emscripten MEMFS | **Not persisted**; lost on page reload or `pyodideRunner.resetWorker()` |

**Multi-tab & failure handling (`LearnerContext.tsx`, `learnerStore.ts`):**
- `saveLearnerStateMergedSafe` reads disk state before writing and calls `mergeLearnerStates(diskState, localState, dirtyMask)` so concurrent tabs do not clobber uncommitted drafts tracked in `dirtyMaskRef`.
- `window.addEventListener('storage', ...)` merges incoming cross-tab updates into `latestStateRef` when `hasPendingWriteRef.current` is true.
- On `QuotaExceededError`, `saveLearnerStateSafe` drops `BACKUP_MIRROR_KEY` and retries primary once; if still failing, `saveStatus` transitions to `'error'` and surfaces `SaveErrorInfo` in the header `SaveStatusIndicator`.

---

## 3. Capability Status Matrix

| Capability | Status | Evidence |
|---|---|---|
| **Exercise code draft autosave (Pyodide code editors)** | **IMPLEMENTED BUT NOT RUNTIME VERIFIED (in live browser UI)**; **IMPLEMENTED AND VERIFIED (store layer)** | `CodeQuestionRenderer.tsx` (`onDraftChange`), `LessonView.tsx` (`saveExerciseDraft`), `LearnerContext.tsx` (`commitDebounced` + `flushPendingSave`), `learnerStore.ts` (`saveLearnerStateSafe` / `loadLearnerStateWithRecovery` verified via disposable `tsx` run). |
| **Interactive experiment draft autosave** | **IMPLEMENTED BUT NOT RUNTIME VERIFIED** | `LessonView.tsx:925-929` passes `value={record?.experimentDraftCode ?? lesson.experiment.starterCode}` and `saveExperimentDraft(lesson.id, code)`. |
| **Draft restoration after refresh / close** | **PARTIALLY IMPLEMENTED** | Restores `record?.lastAnswer` on mount (`CodeQuestionRenderer.tsx:24-28`), **except** empty string `""` falls back to `starterCode` due to truthy check (`record?.lastAnswer && ...`), and cross-tab `storage` updates do not update an already-mounted `CodeQuestionRenderer` `useState`. |
| **Reset exercise behavior** | **IMPLEMENTED BUT NOT RUNTIME VERIFIED** | `CodeLab.tsx:173-177` `handleReset` calls `setCode(starterCode)` → triggers `onChange` → `saveExerciseDraft(..., starterCode)`, intentionally overwriting the saved draft with `starterCode`. |
| **Execution results (`stdout`, `stderr`, test pass/fail) persistence** | **NOT IMPLEMENTED** | `CodeLab.tsx:134` `const [result, setResult] = useState<PythonRunResult | null>(null)` is purely in-memory; `onRunComplete` only updates `attempts`/`solved`/`lastAnswer`, never execution output. |
| **Separate draft vs. last submitted answer** | **NOT IMPLEMENTED** | `ExerciseAttemptRecord` (`learnerStore.ts:69-88`) has only one `lastAnswer` string shared by `saveExerciseDraft` and `upsertExerciseAttempt`. |
| **Multi-attempt submission history** | **NOT IMPLEMENTED** | `upsertExerciseAttempt` overwrites `attempts`, `solved`, `hintsUsed`, `lastAnswer`, and `lastUpdatedAt` in place. |
| **Submission timestamps, grading mode & version metadata** | **IMPLEMENTED AND VERIFIED** | `learnerStore.ts:74-88`, `LearnerContext.tsx:723-865` persist `lastUpdatedAt`, `recordedQuestionVersion`, `gradingMode`, and `pendingHumanReview` (verified in `tests/m6-hardening.test.ts` and `tests/learning-experience-engine.test.ts`). |
| **Capstone milestone code persistence (`m1`–`m7`)** | **IMPLEMENTED BUT NOT RUNTIME VERIFIED (UI)**; **IMPLEMENTED AND VERIFIED (store layer)** | `src/app/projects/page.tsx:246-255` wires `CodeLab` to `saveCapstoneCode(milestone.id, val)` → `capstoneMilestones[milestoneId].code`; store round-trip verified via disposable `tsx` run. |
| **Capstone multi-file directory tree / Pyodide file retention** | **NOT IMPLEMENTED** | `capstoneMilestones[id]` stores only `{ completed, checkedCriteria, code: string, updatedAt }`. `m8` (`local-cli`) has no persisted editor. |
| **Short-answer / practical-challenge text draft autosave** | **NOT IMPLEMENTED** | `ShortAnswerRubricRenderer.tsx:49-110` keeps `text` and `checkedIds` in local `useState` and only persists when the user submits the form. |
| **Notes, bookmarks, chapter progress, mastery, learning time, revision schedules** | **IMPLEMENTED AND VERIFIED** | Persisted in `LearnerState` (`learnerStore.ts`), backed by `tests/learning-experience-engine.test.ts`, `tests/learning-time-and-revision.test.ts`, and `tests/m6-hardening.test.ts`. |

---

## 4. Detailed Findings by Subsystem

### A. Exercise Editor (`CodeLab.tsx`, `CodeQuestionRenderer.tsx`, `AssessmentQuestionHost.tsx`, `LessonView.tsx`)
- **Storage location & keying:** Stored in `localStorage` under `engineering-lab-learner-state-v1` inside `lessonProgress[lessonId].practiceResults[exerciseId].lastAnswer` (or `assessmentResults[questionId].lastAnswer` for Section H questions and mastery challenges).
- **Autosave & flush:** `onChange` → `saveExerciseDraft` (`LearnerContext.tsx:664-706`) marks `dirtyMaskRef` and schedules `commitDebounced` (`350 ms`). Navigating away (`LessonView` / provider unmount), hiding the tab (`visibilitychange`), `pagehide`, and `beforeunload` all invoke `flushPendingSave()` (`LearnerContext.tsx:351-391`).
- **Restoration quirk:** `CodeQuestionRenderer.tsx:24-28` initializes `useState` once on mount (`AppShell.tsx:256` holds rendering behind `StartupLoadingScreen` until `learnerHydrated` is true, so initial mount sees hydrated data). However:
  - Clearing the editor to `""` fails to persist as empty on reload because `record?.lastAnswer && !exercise.options` is falsy.
  - Non-code textareas in `ShortAnswerRubricRenderer.tsx` do not call `onDraftChange` while typing.

### B. Code Execution (`CodeLab.tsx`, `pyodideRunner`)
- Running code (`handleRun`, `CodeLab.tsx:160-171`) executes in the Pyodide Web Worker (`pyodideRunner.run(code, pythonTestHarness, timeoutMs)`), updates local `result` state, and invokes `onRunComplete(res, code)`.
- In exercises (`CodeQuestionRenderer.tsx:36-86`), running code **is** the submission action: unless `res.cancelled` or `res.initFailed`, `onRunComplete` calls `onSubmitOutcome` → `recordPracticeAttempt` / `recordAssessmentAttempt` / `recordMasteryChallenge`, immediately persisting `attempts`, `solved`, and `lastAnswer`.
- `stdout`, `stderr`, `testsPassed`, `testError`, and `durationMs` are **never** persisted to `localStorage` or `IndexedDB`.
- Clicking **Reset** (`CodeLab.tsx:173-177`) resets `code` to `starterCode` and clears `result`, which triggers `onChange(starterCode)` and overwrites the saved draft in `localStorage`.

### C. Exercise Submissions (`learnerStore.ts`, `LearnerContext.tsx`)
- **No draft/submission separation:** `ExerciseAttemptRecord` has a single `lastAnswer` field. If a learner solves an exercise (`solved: true`, `lastAnswer: <passing code>`) and later edits the code in the editor without running, `saveExerciseDraft` overwrites `lastAnswer` with the unsubmitted edit while keeping `solved: true` and `attempts` intact.
- **No submission history:** Subsequent runs/submissions overwrite `lastAnswer` and `lastUpdatedAt` in place. Previous attempts cannot be browsed.

### D. Capstone Projects (`src/app/projects/page.tsx`, `capstone-personal-data-collector.json`)
- **Per-milestone single-file code:** Milestones `m1`–`m7` (`runtime: 'pyodide'`) each bind `CodeLab` to `state.capstoneMilestones[milestone.id]?.code` via `saveCapstoneCode(milestone.id, val)` (`350 ms` debounced + lifecycle flush).
- **Empty-string quirk:** `projects/page.tsx:246` uses `progress?.code || milestone.practicalTask.starterCode` (falsy `""` reverts to `starterCode` on reload).
- **Independence:** `completed` and `checkedCriteria` (`toggleCapstoneCriterion`, immediate save) are stored independently from `code`, so learners can resume incomplete milestones with both checklist state and code preserved.
- **No multi-file workspace:** There is no directory tree or multi-file storage; `m8` (`runtime: 'local-cli'`, `README.md`) is static `<pre>` instructions only.

### E. Other Learning Artifacts (`learnerStore.ts`, `LearnerContext.tsx`)
- **Notes & `noteDraft`:** Persisted in `state.notes` (immediate) and `state.noteDraft` (`350 ms` debounced).
- **Bookmarks & difficult topics:** Persisted immediately in `state.bookmarks` and `state.difficultTopics`.
- **Chapter progress, assessments, mastery, learning time, revision schedules:** Persisted in `state.lessonProgress`, `state.learningTime`, and `state.revisionSchedules` (all in `localStorage`, merged across tabs via `mergeLearnerStates`).

---

## 5. Runtime Verification Results & Limitations

- **Disposable store-layer verification (`npx tsx` with isolated in-memory `localStorage`):**
  - **Executed:** Wrote `PERSISTENCE_AUDIT_TEST_2026` into `lessonProgress['pyf-01-programs-and-interpreter'].practiceResults['pyf01-p3'].lastAnswer` and `PERSISTENCE_AUDIT_TEST_2026_CAPSTONE` into `capstoneMilestones['m1'].code`, called `saveLearnerStateSafe()`, and reloaded via `loadLearnerStateWithRecovery()`.
  - **Observed result:** `saveOk: true`, `reloadDraft: "# PERSISTENCE_AUDIT_TEST_2026"`, `reloadCapstone: "# PERSISTENCE_AUDIT_TEST_2026_CAPSTONE"`, and `upsertExerciseAttempt` updated `solved: true` and `lastAnswer: "# SUBMITTED_PASSING"`.
- **Limitation:** Full browser UI interaction (typing in CodeMirror, navigating away, closing/reopening browser) was **not** executed against the live browser profile in order to strictly preserve existing browser `localStorage` and `IndexedDB` state. Those UI-wiring behaviors are classified as `IMPLEMENTED BUT NOT RUNTIME VERIFIED` based on direct source inspection.

---

## 6. Data-Loss & Reliability Risks

1. **Post-pass edit overwrites submitted solution (`Medium`–`High`):** Because `lastAnswer` is shared between live drafts and submitted solutions, experimenting in a solved exercise overwrites the passing code record.
2. **No execution output persistence (`Medium`):** Returning tomorrow restores the code, not the last `stdout`/`stderr`/test failure message—learners must re-run Pyodide to see output again.
3. **5 MB `localStorage` quota ceiling (`Medium`):** All code drafts, capstone code, notes, activity logs, and learning-time sessions share one serialized JSON string (`STORAGE_KEY` + `BACKUP_MIRROR_KEY`) in `localStorage`. Heavy long-term use could approach the ~5 MB browser limit (mitigated partially by dropping `:mirror` on `QuotaExceededError` and surfacing an error in `SaveStatusIndicator`).
4. **Empty editor string `""` reverts to `starterCode` (`Low`):** Clearing all code in `CodeQuestionRenderer` or `ProjectsPage` reverts to `starterCode` on reload because of `||` / truthy checks instead of `!== undefined`.
5. **Unmounted `ShortAnswerRubricRenderer` drafts (`Low`–`Medium`):** Unsubmitted text in `short-answer` and `practical-challenge` textareas is lost on refresh/navigation.
6. **Cross-tab open-editor staleness (`Low`):** If two tabs have the same exercise open, `CodeQuestionRenderer`'s `useState` initializer does not sync incoming `storage` event updates until remount/refresh.
7. **Browser data clearing (`Inherent`):** Clearing site data wipes `localStorage` unless the learner exports a JSON backup in `/settings`.

---

## 7. Relevant Source Files & Functions

- [learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts): `loadLearnerStateWithRecovery`, `saveLearnerStateSafe`, `saveLearnerStateMergedSafe`, `mergeLearnerStates`, `upsertExerciseAttempt`, `migrateLearnerState`
- [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx): `commitDebounced`, `commitImmediate`, `flushPendingSave`, `saveExerciseDraft`, `saveExperimentDraft`, `recordPracticeAttempt`, `recordAssessmentAttempt`, `recordMasteryChallenge`, `saveCapstoneCode`, `toggleCapstoneCriterion`
- [CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx): `handleRun`, `handleReset`, `result` state
- [CodeQuestionRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/CodeQuestionRenderer.tsx): `codeValue` state, `handleChange`, `handleRun`
- [AssessmentQuestionHost.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/AssessmentQuestionHost.tsx): `handleSubmitOutcome`, `onDraftChange` wiring
- [ShortAnswerRubricRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/ShortAnswerRubricRenderer.tsx): `text`, `checkedIds` local state
- [LessonView.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/LessonView.tsx): Section E experiment & Section F/H `ExerciseCard` wiring
- [projects/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/projects/page.tsx): `CodeLab` capstone milestone wiring
- [AppShell.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/AppShell.tsx): `StartupLoadingScreen` hydration gate

---

## 8. Prioritized Recommended Fixes

1. **P1 — Separate `draftCode` from `lastSubmittedCode` (plus bounded submission history):** Add distinct `draftAnswer` and `lastSubmittedAnswer` (and optionally recent submission timestamps/outcomes) on `ExerciseAttemptRecord` so post-solve experimentation never overwrites passing code.
2. **P1 — Use nullish coalescing (`??`) for restored code:** Change `record?.lastAnswer && ...` in `CodeQuestionRenderer.tsx` and `progress?.code || ...` in `projects/page.tsx` to `record?.lastAnswer !== undefined` / `progress?.code ?? ...` so intentionally cleared editors stay empty on reload.
3. **P2 — Autosave `ShortAnswerRubricRenderer` drafts:** Wire `onDraftChange` on `textarea` / rubric checkbox changes to `saveExerciseDraft`.
4. **P2 — Persist last execution summary (`stdout`/`stderr`/`testsPassed`) or move large code payloads to IndexedDB:** Offloading large code drafts/history to IndexedDB avoids the 5 MB `localStorage` ceiling while keeping metadata fast.
5. **P3 — Sync `CodeQuestionRenderer` when cross-tab `record.lastAnswer` updates** and add confirmation before **Reset** overwrites a modified draft.
