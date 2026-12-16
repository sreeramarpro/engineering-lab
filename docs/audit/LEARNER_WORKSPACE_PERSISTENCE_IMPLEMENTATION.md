# Engineering Lab — Learner Workspace Persistence Implementation

**Date:** 2026-12-15  
**Scope:** Local-first IndexedDB persistence for editor drafts, multi-file project workspaces, immutable submissions, execution history, and Pyodide `/workspace` filesystem synchronization.

---

## 1. Architecture Overview

Engineering Lab separates learner work into five independent data models stored in IndexedDB (`engineering-lab-learner-workspace`, schema `v1`), while preserving `localStorage` (`engineering-lab-learner-state-v1`) for learner progress, notes, bookmarks, learning time, revision schedules, and backward compatibility:

1. **Editor Drafts (`editor_drafts`):** Live working buffers keyed by `draftId` (`<scope>:<lessonId>::<exerciseId>` or `experiment:<lessonId>`), preserving intentional empty drafts (`isEmptyIntentional: true`) so an emptied editor never silently reverts to `starterCode`.
2. **Multi-File Project Workspaces (`workspaces` + `workspace_files`):** Persistent file trees supporting nested directories (`src/utils/helpers.py`, `data/out.json`), file creation, renaming, deletion, and active-file tracking.
3. **Immutable Submissions (`submissions`):** Append-only snapshots keyed by `targetKey` (`lesson:<lessonId>::<exerciseId>` or `capstone:<milestoneId>`), storing `attemptNumber`, `answer`, optional `filesSnapshot`, `passed`, `feedback`, `hintsUsed`, `questionVersion`, `gradingMode`, `pendingHumanReview`, and `submittedAt`. Continuing to edit a draft never overwrites previous submissions.
4. **Execution History (`execution_history`):** Persists `stdout`, `stderr`, `testsPassed`, `testError`, `durationMs`, `timedOut`, `cancelled`, `initFailed`, `sourceRevision`, and `executedAt` per `targetKey`, automatically pruned to the latest `15` runs per target (`MAX_EXECUTIONS_PER_TARGET`).
5. **Milestone Progress & Accepted Snapshots:** Capstone completion (`completed`, `checkedCriteria`) remains independent from active workspace files and accepted milestone snapshots.

---

## 2. IndexedDB Schema (`src/lib/workspace/workspaceStore.ts`)

| Object Store | Key Path | Indexes | Responsibility |
|---|---|---|---|
| `workspaces` | `workspaceId` | — | Workspace metadata, `entryFile`, `activeFile`, `revision`, timestamps |
| `workspace_files` | `fileKey` (`${workspaceId}::${relativePath}`) | `by_workspace` (`workspaceId`) | Per-file content, normalized path, `sizeBytes`, `revision` |
| `editor_drafts` | `draftId` | — | Live drafts for exercises, assessments, mastery, experiments, and written responses |
| `submissions` | `submissionId` | `by_target` (`targetKey`) | Immutable attempt/snapshot history |
| `execution_history` | `execId` | `by_target` (`targetKey`) | Bounded console/test execution logs |
| `migration_meta` | `key` | — | Idempotent migration checkpoint (`learner-state-to-workspace-v1`) |

### Atomicity, Reliability & Limits (`src/lib/workspace/pathSafety.ts`)
- All multi-record operations (creating/renaming/deleting files, syncing runtime files, pruning execution history, migrating legacy state) run inside atomic `readwrite` IndexedDB transactions (`txDone`).
- Path validation rejects `..`, `.`, leading `/` or `\`, Windows drive letters, control characters, reserved Windows filenames, `.pyc`, and `__pycache__`.
- File size is capped at `512 KB` (`WORKSPACE_MAX_FILE_BYTES`), file count at `200` (`WORKSPACE_MAX_FILES`), and workspace size at `10 MB` (`WORKSPACE_MAX_TOTAL_BYTES`).

---

## 3. Autosave Lifecycle (`src/context/WorkspaceContext.tsx`)

- **Debounced Writes (`350 ms`):** Keystrokes update in-memory React state immediately and schedule a serialized IDB write (`enqueueKeyed` ensures older slow writes cannot overtake newer writes).
- **Lifecycle Flushes:** Pending writes flush automatically on `document.visibilitychange` (`hidden`), `pagehide`, `beforeunload`, and provider unmount.
- **Explicit Status & Retry (`SaveStatusIndicator.tsx`):** Surfaces `Saving…`, `Saved locally`, and `Save failed` (retaining unsaved content in memory and providing one-click retry).

---

## 4. Pyodide `/workspace` Filesystem Synchronization

Implemented across `public/workers/pyodide-worker.js`, `src/lib/pyodide/runner.ts`, and `src/lib/workspace/pyodideSync.ts`:
1. Before execution, persisted workspace files (with any unsaved active editor buffer overlaid via `prepareFilesForPyodide`) are materialized into `/workspace` inside Pyodide's MEMFS, with `/workspace` set as `cwd` and prepended to `sys.path`.
2. After execution completes (in `finally`, even if Python raises an exception), `/workspace` is recursively snapshotted (excluding `__pycache__`, `.pyc`, and oversized/binary files) and returned as `workspaceFilesAfter`.
3. `WorkspaceContext.syncRuntimeFiles` reconciles runtime-created, modified, or deleted files back to IndexedDB atomically while protecting any paths with newer unsaved editor buffers (`protectedPaths`).
4. Persisted files are **never** executed automatically on open; execution remains an explicit learner action (`Run Code` / `Run & Verify`).

---

## 5. Multi-Tab Concurrency & Migration

- **Optimistic Concurrency + BroadcastChannel:** Drafts and workspaces carry monotonically increasing `revision` numbers. Writes pass `expectedRevision` / `expectedWorkspaceRevision`; if another tab committed a newer revision, `workspaceStore` aborts and returns `CONFLICT`, and `BroadcastChannel('engineering-lab-workspace-sync')` notifies sibling tabs. Conflicts surface inline with **Keep My Draft / Version** and **Use Other Tab** resolution actions.
- **Idempotent Migration (`migrateFromLearnerState`):** On startup, existing `localStorage` `experimentDraftCode`, `practiceResults` / `assessmentResults` (`lastAnswer`, including `""`), `attempts > 0` submissions, and `capstoneMilestones[id].code` are migrated once into IndexedDB under a `migration_meta` checkpoint without deleting `localStorage` data.

---

## 6. Automated & Browser Verification

- **Unit & Integration (`tests/workspace-persistence.test.ts`):**
  1. Editor draft persistence, serialized rapid writes, and intentional empty draft (`""`) preservation.
  2. Multi-file nested directory creation, rename, delete, path traversal rejection, and size limits.
  3. Independent submission history & bounded execution history retention (`15` per target).
  4. Multi-tab `CONFLICT` detection & `QuotaExceededError` atomic transaction rollback.
  5. Idempotent migration from legacy `LearnerState`.
  6. Pyodide `/workspace` round-trip & full project reconstruction after `resetWorker()`.
- **Browser Compatibility:** Uses standard IndexedDB (`v1`), `BroadcastChannel` (guarded with feature detection for environments without it), and `visibilitychange` / `pagehide` / `beforeunload`.
