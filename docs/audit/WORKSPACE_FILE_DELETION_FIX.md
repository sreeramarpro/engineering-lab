# Workspace File Deletion Bug Fix

## 1. Defect Summary & Reproduction

During Test G of `docs/audit/LEARNER_WORKSPACE_PERSISTENCE_ACCEPTANCE.md`, sequential deletion of files in a multi-file `/projects` workspace timed out after 5 seconds on `data/output.txt`, and all five files remained visible in the workspace file list.

Targeted reproduction against the production build (`npm run start` on `http://localhost:3000`, `Chrome/156.0.8078.4` in a disposable profile) created `main.py`, `helpers.py`, `data/sample.json`, and `data/output.txt` alongside the starter file `m1_api_spec.py`, then sequentially clicked each file's `Delete` button.

## 2. Root Cause Analysis

Inspection of the full deletion path identified three contributing defects:

1. **Missing nonexistent-file validation and directory-scoped deletion in `src/lib/workspace/workspaceStore.ts`**
   - `deleteWorkspaceFile` did not verify that `relativePath` actually existed in `existingFiles` before deleting and incrementing the workspace `revision`, allowing deletion of a missing path to silently succeed and bump `revision`.
   - There was no `deleteWorkspaceDirectory` helper to atomically remove all files under a directory with exact prefix boundary checking (`${dir}/`).
2. **Pending-write flush ordering in `src/context/WorkspaceContext.tsx`**
   - `deleteWorkspaceFile` called `await flushPendingWrites()` *before* removing `${workspaceId}::${relativePath}` from `pendingFilesRef.current`. Any debounced edit pending for the target file could flush right before the delete transaction ran.
3. **Missing in-flight UI serialization in `src/components/lab/CodeLab.tsx`**
   - `handleDeleteFile` and the file-chip `Delete` buttons lacked an in-flight `deletingPath` lock, allowing overlapping deletion clicks while asynchronous IndexedDB transactions were still executing.

## 3. Implemented Fixes

- **`src/lib/workspace/workspaceStore.ts`**
  - Updated `deleteWorkspaceFile` to abort with `NOT_FOUND` when `!existingFiles.some(f => f.relativePath === pathCheck.path)`, leaving workspace state and `revision` untouched.
  - Added `deleteWorkspaceDirectory(workspaceId, dirPath)` using strict `${dir}/` prefix boundary matching (so deleting `data` does not affect sibling paths such as `data_backup/keep.json`), atomic multi-file deletion, `NOT_FOUND` on empty match, and `VALIDATION_FAILED` last-file protection.
- **`src/context/WorkspaceContext.tsx`**
  - Updated `deleteWorkspaceFile` to remove `${workspaceId}::${relativePath}` from `pendingFilesRef.current` and call `refreshPendingFlag()` *before* `await flushPendingWrites()`.
  - Added and exposed `deleteWorkspaceDirectory` on the workspace context.
- **`src/components/lab/CodeLab.tsx`**
  - Added `deletingPath` state (`useState<string | null>(null)`), guarded `handleDeleteFile`, and disabled `Delete` buttons (`disabled={deletingPath !== null}`) while a deletion is in flight.

## 4. Regression Tests Added

Added Test 7 in `tests/workspace-persistence.test.ts`:

- `7. Workspace deletion regression: single, sequential, nested, directory, unrelated survival, nonexistent, and rollback`

Verified scenarios in persisted IndexedDB storage:
1. Deleting a single nested file (`a/b/c/deep.py`).
2. Deleting multiple files sequentially (`main.py`, `helpers.py`).
3. Deleting a directory containing multiple files (`data`, removing `data/output.txt` and `data/sample.json`).
4. Ensuring unrelated and similarly prefixed files survive directory deletion (`data_backup/keep.json`, `m1_api_spec.py`, `metadata.json`).
5. Attempting to delete a nonexistent file (`NOT_FOUND` error and unchanged `revision`).
6. Ensuring a failed deletion (simulated `AbortError`) rolls back atomically without corrupting workspace state.

## 5. Verification Results

All checks ran after the final edit:

- `npm run typecheck` — Passed (exit 0).
- `npm run lint` — Passed (exit 0).
- `npm run validate:curriculum` — Passed (`Books audited: 3`, `Technical validation passing: 3/3`, `Diagnostics: 0 error(s), 0 warning(s)`).
- `npm test` — Passed (`tests 72`, `pass 72`, `fail 0`, `skipped 0`), including `7. Workspace deletion regression: single, sequential, nested, directory, unrelated survival, nonexistent, and rollback` (`180.6716ms`).
- `npm run build` — Passed (`Generating static pages using 7 workers (34/34)`).
- Targeted disposable Chromium verification (`repro-delete.mjs` against `http://localhost:3000`, `Chrome/156.0.8078.4`):
  - `beforeLabels`: `["Delete data/output.txt", "Delete data/sample.json", "Delete helpers.py", "Delete m1_api_spec.py", "Delete main.py"]`
  - Sequential deletion of `main.py`, `helpers.py`, `data/sample.json`, and `data/output.txt` all returned `found: true, gone: true, hasErr: false`, `afterLabels` shrank step-by-step to `[]` (leaving only `m1_api_spec.py` as the last remaining file), with `logs: []`.

## 6. Remaining Limitations

- The targeted disposable browser script (`repro-delete.mjs`) created the multi-file set via the UI `+ File` flow rather than re-running the Pyodide `Test F` runtime-sync flow; Pyodide-synced file persistence and deletion are covered by Tests 6 and 7 in `tests/workspace-persistence.test.ts`.
