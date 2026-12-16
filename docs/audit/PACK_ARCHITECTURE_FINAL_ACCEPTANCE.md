# Engineering Lab — Pack Architecture Final Acceptance Report

**Date:** 2026-12-16  
**Status:** **ACCEPTED**  
**Scope:** Final stabilization, legacy Python metadata reconciliation, disposable-profile browser E2E, real Project ZIP submission verification, learner data preservation, and full validation pipeline.

---

## 1. Legacy Python Metadata Reconciliation

- **Root Cause:** Pre-existing browser profiles that installed `python` when its manifest/qualityReport carried `lifecycleStatus: "draft"` retained `"draft"` in IndexedDB (`installed_books` and `book_packages`), causing `libraryService.listCatalogBooks()` to surface `"draft"` instead of `"published"` in Bookshelf availability.
- **Implementation (`src/lib/library/libraryService.ts`):**
  - Added `reconcileInstalledMetadata(installedBooks)` invoked safely during `loadInstalledState()`.
  - Compares installed `contentVersion` against canonical bundled metadata via SemVer (`compareSemverStrings`).
  - Promotes stale `lifecycleStatus` (and `pedagogicalVerification` / `reviewedBy`) to canonical `published` / `verified` atomically via `idb.putBookAtomic(updatedRecord, updatedPkg)` without touching `book_assets`, `installedFromPackIds`, `localStorage`, or `workspaceStore`.
  - **Safety guarantees:** Strictly idempotent (zero writes when already reconciled), never downgrades a newer installed version, never overwrites custom `zip-import` versions, preserves `book_assets` via `{ preserveExistingAssets: true }` in `idbStore.putBookAtomic`, and handles interrupted/aborted IDB writes safely without throwing.
  - Separated catalog publication status in `listCatalogBooks` so canonical `published` books remain visible in Available Books even before reconciliation runs.

## 2. Migration & Compatibility Behavior

- Existing `python` (`pyf-01`..`pyf-21`, capstone `m1..m8`) and `linux` (`lin-01`..`lin-12`, capstone `linux:m1..linux:m8`) installations and storage keys remain untouched.
- Additive `v1.x` schema fields (`ProjectManifest`, `CompetencyDefinition`, `PackManifest.competencyIds`/`projectRefs`) preserve full compatibility with `1.0.0` packages.

## 3. Clean-Profile Installation Test (Disposable Chrome Profile)

Executed via headless Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) with an isolated temporary `--user-data-dir` against production `next start` (`http://localhost:3000`):
- **Step A (Initial 0-book state):** `/library` showed `0` installed books and listed both `Python Fundamentals: Engineering Edition` and `Linux Engineering Fundamentals` in Available Books; `/learning-paths` rendered the `"No Books Installed"` empty state.

## 4. Python-Only Learning Path Result

- **Step B (Install Python):** Installed `Python Fundamentals: Engineering Edition` from `/library`. `/learning-paths` rendered Python modules and chapters only, with zero Linux content.

## 5. Python + Linux Combined Learning Path & Restart Persistence

- **Step C (Install Linux):** Installed `Linux Engineering Fundamentals` from `/library`. Sidebar count updated to `2`. `/learning-paths` rendered both Python (21 chapters) and Linux (12 chapters) cleanly with no duplicate/colliding IDs, plus the `Programming Foundations Pack` progression summary.
- **Step D (Browser Restart Persistence):** Closed Chrome completely and relaunched with the same disposable profile directory; both books and the combined Learning Path persisted intact.

## 6. Project Starter ZIP Verification

- Verified `buildProjectStarterZip` generates project-only starter archives (`personal-data-collector-starter.zip`, `linux-service-diagnostics-starter.zip`) containing `project-submission.json` (`projectId`, `projectVersion`, `title`) and starter deliverables without bundling unrelated Books or Packs.

## 7. Project Submission & History Verification

- **Step E (Live Browser ZIP Submission):** Uploaded two distinct valid `personal-data-collector` v2.0.0 submission ZIPs on `/projects` via real file input:
  - **Attempt #1:** Validated and persisted under `targetKey = "project:personal-data-collector"` with status `Archive Validated · Pending Review` (`gradingMode: "human-review"`, `pendingHumanReview: true`). Persisted across navigation to `/library` and back to `/projects`.
  - **Attempt #2:** Recorded separately as `Attempt #2` while `Attempt #1` remained immutable and intact.
  - Verified in `competencyEngine.ts` that `pendingHumanReview: true` submissions do **not** auto-award competency mastery until reviewed.

## 8. Negative ZIP Security Tests

Verified in [tests/pack-architecture.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/pack-architecture.test.ts):
- Path traversal (`../evil.py`) → rejected (`ARCHIVE_INVALID`)
- Forbidden artifacts (`.venv/bin/python.py`) → rejected (`FORBIDDEN_PATH`)
- Unsupported file extensions (`.exe`) → rejected (`UNSUPPORTED_FILE_TYPE`)
- Mismatched `projectId` → rejected (`PROJECT_IDENTITY_MISMATCH`)
- Mismatched `projectVersion` → rejected (`PROJECT_VERSION_MISMATCH`)
- Missing required deliverables (`collector/client.py`) → rejected (`MISSING_REQUIRED_FILE`)
- Excessive file count (`> maxFileCount`) → rejected (`ARCHIVE_INVALID`)
- Malformed ZIP bytes → rejected (`ARCHIVE_INVALID`)
- Submitted code is never executed automatically.

## 9. Existing Learner Data Preservation

Verified across [tests/pack-architecture.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/pack-architecture.test.ts) (Tests 8 and 10), [tests/library-bookshelf.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/library-bookshelf.test.ts), [tests/zip-pack-installer.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/zip-pack-installer.test.ts), and [tests/workspace-persistence.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/workspace-persistence.test.ts):

- **Regression Test:** `10. Populated learner profile preservation across legacy Python metadata reconciliation` in [tests/pack-architecture.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/pack-architecture.test.ts).
- **Populated Profile Categories Verified Before & After `lib.loadInstalledState()`:**
  - Installed `python` book (`contentVersion: "1.0.0"`, `installedFromPackIds: ['programming-foundations']`, promoted `draft` → `published` / `verified`).
  - `book_assets` (`assets/pyf-01-programs-and-interpreter.svg` bytes compared byte-for-byte via `deepEqual`).
  - `localStorage` `lessonProgress` (`pyf-01-programs-and-interpreter` mastered state & `practiceResults`) and `capstoneMilestones` (`m1` completed state, criteria, and code).
  - `workspaceStore` workspace files (`m1_api_spec.py`), unsaved exercise drafts (`pyf-01-ex-2`), execution history (`pyf-01-ex-1`), and multiple immutable project submissions (`Attempt #1` & `Attempt #2` for `personal-data-collector` with `filesSnapshot` and `pendingHumanReview: true`).
- **Idempotency Evidence:** Running `lib.loadInstalledState()` a second time verified `libraryPutCalls === putsAfterRun1` (0 additional IndexedDB writes) with all learner and workspace records unchanged.
- Installing a second Book, reconciling legacy metadata, or removing a Pack with shared Books preserves `localStorage` learner progress, empty intentional editor drafts, workspace files, execution history, and submission snapshots.

## 10. Final Validation Results

All commands executed after final source edits:
- `npm run build:packages` — **Passed** (`linux-fundamentals-1.0.0.zip`, `python-programming-1.0.0.zip`, `programming-foundations-1.0.0.zip`)
- `npm run build:catalog` — **Passed** (1 pack, 5 books, SHA-256 verified in `public/downloads/`)
- `npm run validate:curriculum` — **Passed** (0 errors, 0 warnings)
- `npm run typecheck` — **Passed** (0 errors)
- `npm run lint` — **Passed** (0 errors, 0 warnings)
- `npm test` — **Passed** (**84/84 tests passing** across 13 test files)
- `npm run build` — **Passed** (**55/55 routes** generated)

## 11. Browser Verification

Verified in isolated disposable Chrome profile (`http://localhost:3000`):
- Routes visited: `/catalog`, `/catalog/packs`, `/catalog/packs/programming-foundations`, `/catalog/books/python`, `/catalog/books/linux`, `/library`, `/learning-paths`, `/projects`.
- Console errors: **0**
- Failed app/API network requests: **0** (Note: standard browser `/favicon.ico` request returned 404).

## 12. Remaining Limitations

- Automated human-review UI for grading `pendingHumanReview` Project ZIP submissions is intentionally out of scope (submissions remain accurately marked `Archive Validated · Pending Review`).
- No Git operations were performed.
