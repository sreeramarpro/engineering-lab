# Engineering Lab — Milestone M6 Completion Report

**Milestone:** M6 — Critical Security, Persistence & Runtime Hardening  
**Branch:** `feature/public-curriculum-catalog` (uncommitted working tree, per Git restrictions)  
**Baseline:** `docs/audit/` (preserved unmodified as historical baseline)

---

## 1. Executive Summary

Milestone M6 resolved every confirmed `Critical` and `High` security, data-integrity, packaging, runtime recovery, and publication-gate defect identified during the Milestone 5.2 audit (`FIX-01` through `FIX-06`, `REL-01`, and the Public Catalog Publication Safeguard).

- **Automated Verification Suite:** 46/46 tests pass (`0` failed, `0` skipped), `tsc --noEmit` exits `0`, `eslint .` exits `0`, `validate:curriculum` exits `0` (`0` errors, `0` warnings), `build:packages` exits `0`, `build:catalog` exits `0` (`5` books honestly held in `draft`), `build:catalog:strict` exits `1` cleanly without promoting drafts, `next build` builds all 49 routes cleanly, and both scratch verification scripts pass (`verify_persistence.ts`: ALL CHECKS PASSED; `verify_curriculum.ts`: 122/122 passed).
- **Live Browser Verification:** Production Next.js server (`next start -p 3006`) tested in Chromium across `/catalog`, `/library`, `/lessons/py-01-variables-types`, and `/notes` with `0` console/page errors.

---

## 2. Task-by-Task Audit Status & Implementation Summary

### `FIX-01` — Hardened ZIP Reader & Safe SVG/Asset Sanitization
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `zipReader.ts` skipped bit-3 data descriptor length checks (`localSize` vs central directory), skipped Central Directory vs Local File Header filename reconciliation, relied on post-inflation array slicing rather than bounded streaming inflation (allowing compressed-size header spoofing / decompression bombs), and accepted naive `<svg` string checks.
  - Disguised SVG payloads (`image.png` with `image/svg+xml` or SVG XML bytes), zero-whitespace attributes (`<svg/onload=...>`), XML entities, UTF-16 BOM/NUL encodings, and SMIL animation tags (`<animate>`, `<set>`) could bypass naive checks.
- **Files Changed / Created:**
  - [assetSecurity.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/assetSecurity.ts) *(new)*
  - [zipReader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipReader.ts)
  - [zipPackageLoader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipPackageLoader.ts)
  - [RichContentRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/content/RichContentRenderer.tsx)
  - [ChapterAssetsSection.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/ChapterAssetsSection.tsx)
- **Implementation Details:**
  - Added magic-byte MIME sniffing, UTF-16/BOM/NUL rejection, XML entity & comment decoding, `<script>`/`<foreignObject>`/SMIL element blocking, zero-whitespace event-handler (`on*=`) blocking, `javascript:`/`data:text/html` href blocking, and strict filename-extension-to-content matching in `validateSafeSvgBytes` / `validateSafeAssetEntry`. Preserved `<title>`/`<desc>` accessibility tags inside verified diagram SVGs.
  - Updated `zipReader.ts` to pair Local File Headers with Central Directory headers (`lfRawName === rawName`), enforce `allowedCompressionMethods` before method mismatch errors, enforce general-purpose bit-3 / ZIP64 / encryption checks, run chunked 16 KB `fflate.Inflate` bounded by `maxFileSizeBytes` and `maxTotalUncompressedBytes`, verify CRC-32, and validate every asset through `validateSafeAssetEntry`.
  - Enforced `resolveSafeRenderableImageMime()` in both `DiagramBlockView` and `ChapterAssetsSection` before creating `blob:` URLs.
- **Tests Added:** `tests/m6-hardening.test.ts` (`FIX-01` adversarial test block covering `.png` + SVG bytes, `<svg/onload=...>`, XML entity bypass, SMIL `<animate>`, UTF-16, spoofed uncompressed size bomb, LF/CD filename mismatch, and bit-3 descriptor anomalies) + `tests/zip-pack-installer.test.ts`.

### `FIX-02` — Pyodide Worker Init Failure Recovery & Coalescing
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `ensurePyodide()` in `public/workers/pyodide-worker.js` cached a permanently rejected `pyodideReadyPromise`.
  - When `ensurePyodide()` failed inside `type === 'run'`, the worker posted a normal execution `{ id, ok: false }` error without `initFailed: true`, causing `PyodideRunner` to reset `status` to `'ready'` instead of `'error'`. Concurrent `warmup()` calls also risked duplicate worker creation.
- **Files Changed:**
  - [pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js)
  - [runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)
- **Implementation Details:**
  - Reset `pyodideReadyPromise = null` and `pyodideInstance = null` inside `ensurePyodide().catch(...)`.
  - Split `try { pyodide = await ensurePyodide(); } catch (err) { self.postMessage({ type: 'result', id, ok: false, initFailed: true, ... }) }` in `pyodide-worker.js`.
  - Updated `PyodideRunner` to terminate stale/failed workers when `initFailed === true` or `worker.onerror` fires, transition cleanly to `'error'`, allow clean retry without duplicate workers, and coalesce concurrent `warmup()` calls via `warmupPromise`.
- **Tests Added:** `tests/m6-hardening.test.ts` (`FIX-02` mock worker test simulating `initFailed: true` during `run()`, transitioning to `'error'`, and recovering on retry) + `tests/loading-states.test.ts` (`PyodideRunner lifecycle`).

### `FIX-03` — Bundled Book Assets Generation, Storage & Update Pruning
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `scripts/build-packages.ts` and `content/generated/bundle.ts` omitted SVG assets, causing built-in Bookshelf installations to skip `book_assets` and render `"Declared relative asset..."` placeholders instead of diagrams.
  - Book updates also left orphan `book_assets` behind in IndexedDB.
- **Files Changed / Created:**
  - [build-bundled-assets.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-bundled-assets.ts) *(new)*
  - [assets.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/generated/assets.ts) *(new generated file, 5 validated SVGs)*
  - [build-packages.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-packages.ts)
  - [catalog.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/catalog.ts)
  - [idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts)
  - [libraryService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/libraryService.ts)
- **Implementation Details:**
  - Generated `content/generated/assets.ts` directly from validated disk book assets using `validateSafeAssetEntry`.
  - Updated `getBookPackage` & `libraryService.installBook` to validate and pass bundled assets into IndexedDB `book_assets`.
  - Added asset key pruning in `putBookAtomic` and `putImportBundleAtomic` (controlled by `replaceAssetBookIds` so `attach-pack` preserves existing shared book assets).
- **Tests & Live Verification:** Verified in `tests/m6-hardening.test.ts` (`FIX-03 & FIX-04` test block) and in live Chromium on `/lessons/py-01-variables-types` (`blob:` SVG rendered at `606.67x183.08`, zero fallback box).

### `FIX-04` — Atomic Pack Installation & Failure Surfacing
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `libraryService.installPack` installed books sequentially in a loop, creating partial installs on failure and failing silently in `LibraryContext` while leaving stale IDs in `installed_packs.bookIds`.
- **Files Changed:**
  - [libraryService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/libraryService.ts)
  - [idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts)
  - [LibraryContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LibraryContext.tsx)
  - [tests/loading-states.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/loading-states.test.ts) *(test harness tx timing alignment)*
- **Implementation Details:**
  - Refactored `installPack` to stage and validate all pending pack books + assets upfront and commit in a single atomic `putImportBundleAtomic` IndexedDB transaction (`replaceAssetBookIds: booksToCommit.map(b => b.bookId)`), preserving already-installed books and learner progress if any transaction fails.
  - Updated `readSnapshot` to filter orphaned/interrupted IDs from `installed_packs.bookIds`.
  - Exposed `failedBooks` in `LibraryContext` pack results and exported `useOptionalLibrary` for shared provider consumers.
- **Tests & Live Verification:** Verified in `tests/m6-hardening.test.ts` (simulated failure inside `putImportBundleAtomic` leaves 0 partial books installed and preserves existing book + learner progress) and live Chromium (`Install All Pack Books (5)` installed all 5 books and survived page reload).

### `FIX-05` — Installed-Engine Lookup, Assessment Draft Metadata & Mastery Dedup
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `LearnerContext.tsx` and `src/app/notes/page.tsx` looked up titles/sections via static `@/data/curriculum` instead of `installedEngine`, breaking notes, bookmarks, difficult topics, and activity logging for imported custom books.
  - `saveExerciseDraft` and `saveCSProblemDraft` overwrote existing assessment records without preserving `recordedQuestionVersion`, `gradingMode`, and `pendingHumanReview`.
  - `recordMasteryChallenge` appended duplicate `'mastery_achieved'` activity entries when triggered repeatedly on an already-solved topic.
- **Files Changed:**
  - [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx)
  - [LessonView.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/LessonView.tsx)
  - [notes/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/notes/page.tsx)
- **Implementation Details:**
  - Replaced `@/data/curriculum` lookups in `LearnerContext` and `/notes` with `useOptionalLibrary()?.installedEngine.getLessonById(lessonId)` and graceful fallback labels (`(book currently uninstalled)`) so uninstalled/custom book notes and difficult topics remain visible and clearable.
  - Updated `LessonView` to pass the active `lesson` object explicitly to `markVisualizationExplored` and `markExperimentRun`.
  - Preserved `recordedQuestionVersion`, `gradingMode`, and `pendingHumanReview` across `saveExerciseDraft` and `saveCSProblemDraft`.
  - Guarded `recordMasteryChallenge` activity emission with `!wasSolved`.
- **Tests & Live Verification:** Verified in `tests/m6-hardening.test.ts` (draft preservation + mastery dedup + custom book compatibility) and live Chromium (`/notes` persisted notes, bookmarks, and difficult topics across reload).

### `FIX-06` — Assessment Locking Enforcement (`allowRetry: false` & `maxAttempts`)
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `CodeQuestionRenderer` failed to accept/pass `disabled` to `CodeLab`, `AssessmentQuestionHost` allowed re-submissions when `allowRetry === false` after a recorded attempt, and individual renderers lacked defensive `disabled` guards in their event handlers.
- **Files Changed:**
  - [evaluator.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/assessment/evaluator.ts)
  - [AssessmentQuestionHost.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/AssessmentQuestionHost.tsx)
  - [CodeQuestionRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/CodeQuestionRenderer.tsx)
  - [CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)
  - [ChoiceQuestionRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/ChoiceQuestionRenderer.tsx)
  - [FillCodeBlanksRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/FillCodeBlanksRenderer.tsx)
  - [NumericalRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/NumericalRenderer.tsx)
  - [OrderingMatchingRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/OrderingMatchingRenderer.tsx)
  - [ShortAnswerRubricRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/ShortAnswerRubricRenderer.tsx)
- **Implementation Details:**
  - Added pure helper `isQuestionSubmissionLocked(question, progress)` checking both `question.allowRetry === false && attemptCount >= 1` and `maxAttempts` bounds.
  - Enforced lock checks in `AssessmentQuestionHost.handleSubmitOutcome`, passed `disabled={locked}` across all renderers, enforced `disabled` in `CodeQuestionRenderer` -> `CodeLab` (`editable={!disabled}`, `readOnly={disabled}`, disabled Run/Reset), and added `if (disabled) return;` guards in all 5 remaining question renderers.
- **Tests:** `tests/m6-hardening.test.ts` (`FIX-06 & Publish Gate` test block) verifies `isQuestionSubmissionLocked` and `AssessmentQuestionHost` + `CodeLab` read-only props; live Chromium verified interactive Practice & Assessment submission on `py-01-variables-types`.

### `REL-01` — Multi-Tab `localStorage` Merge, Draft Preservation & Recovery
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - Concurrent `storage` events between tabs could overwrite uncommitted text drafts/notes or newer lesson progress with older tab snapshots; external resets (`e.newValue === null`) were not cleanly handled; non-integer `schemaVersion` values could pass loose checks; mirror recovery returned backup data without repairing the corrupted primary key.
- **Files Changed:**
  - [learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts)
  - [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx)
- **Implementation Details:**
  - Implemented `LearnerDirtyMask` (`lessonDrafts`, `csDrafts`, `notes`, `bookmarks`, `difficultTopics`, `assessmentKeys`, `lessonProgressKeys`, `capstoneSteps`, `preferences`) and `mergeLearnerStates(incoming, current, dirtyMask, syncedAt)` so uncommitted edits in the active tab survive remote sync while non-conflicting remote progress/notes merge cleanly.
  - Implemented `saveLearnerStateMergedSafe()` reading the latest storage state prior to writing so stale tabs never silently overwrite newer peer writes.
  - Added external `e.newValue === null` reset handling in `LearnerContext`'s `storage` listener.
  - Tightened `migrateLearnerState()` to require `Number.isInteger(schemaVersion)` and repair `STORAGE_KEY` in-place when restoring from `BACKUP_MIRROR_KEY`.
- **Tests:** Verified in `tests/m6-hardening.test.ts` (`FIX-05 & REL-01` test block) and `scratch/verify_persistence.ts`.

### Section 6 — Public Catalog Publication Safeguard
- **Status:** `Completed and verified`
- **Original Defect & Root Cause:**
  - `scripts/build-catalog.ts` carried `LEGACY_MIGRATED_PHASE1_ALLOWLIST`, silently promoting unreviewed Phase 1 draft packages to `published` inside the public catalog.
- **Files Changed:**
  - [build-catalog.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-catalog.ts)
  - [catalogService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/catalog/catalogService.ts)
  - [catalog/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/catalog/page.tsx)
  - [package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json) *(added `"build:catalog:strict"`)*
  - [content/catalog/*.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/catalog/catalog.json) *(regenerated honestly with `draft` status)*
  - [tests/public-catalog.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/public-catalog.test.ts)
- **Implementation Details:**
  - Removed `LEGACY_MIGRATED_PHASE1_ALLOWLIST`; non-strict `build:catalog` keeps unverified Phase 1 books/pack at `draft` with `downloadAvailable: false`, while `build:catalog:strict` exits `1` without mutating catalog outputs.
  - Added `INVALID_PUBLICATION_LIFECYCLE` enforcement in `validateCatalogManifest` and `isVerifiedPublishedEntry` gating inside `createPublicCatalogService`.
  - Updated `/catalog` homepage to clearly display when `0` packs/books have completed human pedagogical verification yet and point learners to their local Bookshelf for study drafts.

---

## 3. Observed Verification Outputs

| Command | Result | Details |
|---|---|---|
| `npm test` | **PASS** (exit `0`) | **46 passed, 0 failed, 0 skipped, 0 todo** (`6939.2ms`) across 8 test suites |
| `npm run typecheck` | **PASS** (exit `0`) | `tsc --noEmit` completed with 0 errors |
| `npm run lint` | **PASS** (exit `0`) | `eslint .` completed with 0 errors/warnings |
| `npm run validate:curriculum` | **PASS** (exit `0`) | `7/7` technical validation passed, `0/7` strict publish eligible (`draft`), `0` errors, `0` warnings |
| `npm run build:packages` | **PASS** (exit `0`) | Built `content/generated/assets.ts` + 5 book ZIPs + 1 pack ZIP |
| `npm run build:catalog` | **PASS** (exit `0`) | `[PUBLISH GATE HELD]` kept all 5 books in `draft`; verified 6 ZIPs + SHA-256 checksums |
| `npm run build:catalog:strict` | **EXPECTED FAIL** (exit `1`) | Blocked unverified draft publication cleanly before modifying `content/catalog/` |
| `npm run build` | **PASS** (exit `0`) | Compiled Next.js 16.5.1 Turbopack build, generated 49 static/SSG pages |
| `verify_persistence.ts` | **PASS** (exit `0`) | `Persistence & safety suite: ALL CHECKS PASSED` |
| `verify_curriculum.ts` | **PASS** (exit `0`) | `Curriculum Python verification: 122/122 passed (0 failed).` |

---

## 4. Browser Verification Evidence (`http://localhost:3006`)

Verified in live Chromium against freshly built production bundle (`next start -p 3006`):
- **`/catalog`**: `HTTP 200`, `0` console/page errors; rendered `Published Packs: 0`, `Standalone Books: 0`, and honest draft notice explaining no Phase 1 package has human pedagogical sign-off yet.
- **`/library`**: Installed **Programming Foundations Pack** (`Install All Pack Books (5)`) into IndexedDB; reloaded page and confirmed all 5 books persisted under `"My Bookshelf (5)"`.
- **`/lessons/py-01-variables-types`**:
  - Confirmed bundled SVG asset rendered via `blob:` URI (`606.67x183.08` bounding box), with no `"Declared relative asset"` fallback text.
  - Ran Pyodide CodeLab experiment (`1475 ms`, `"Web Worker Ready"`), observing live Python `stdout`.
  - Toggled Bookmark, Marked as Difficult, saved a Note (`"Reference semantics insight"`), and submitted both Guided Practice (`Predict Aliasing vs Rebinding`) and Mastery Assessment (`Boolean Subclass & Division`) checks (`Passed`).
- **`/notes`**: Confirmed `"Notes & Questions (1)"` and `"Bookmarks & Difficult (2)"` rendered accurately and persisted identically across `page.reload()` (`0` console/page errors).

---

## 5. Remaining Limitations & Next Milestone Readiness

1. **Human Pedagogical Review (`M9`) Required Before Public Publishing:** All 5 Phase 1 books + Programming Foundations Pack intentionally remain `draft` (`pending_human_review`) and are withheld from `/catalog` public distribution until human review is completed.
2. **Offline Pyodide Runtime (`M7 CORE-02`):** Browser Pyodide warmup still loads Pyodide assets externally unless offline-bundled in Milestone M7.
3. **Cross-Browser & Manual Live ZIP Upload:** Multi-tab conflict merging, worker `initFailed` error recovery, `allowRetry: false` UI locking, and malicious ZIP payload rejection were exhaustively verified in automated Node/React-render tests; Safari/Firefox manual validation and `<xl` drawer ergonomics remain scheduled in M7/M8.
4. **`src/app/lessons/[lessonId]/page.tsx` Static Params:** Intentionally retains static `ALL_LESSONS` strictly for Next.js SSG `generateStaticParams()` build-time routes; runtime content resolution flows through `LessonReader` + `installedEngine`.

---

## 6. Final Git Status

- **Current Branch:** `feature/public-curriculum-catalog`
- **Historical Audit Baseline:** `docs/audit/` left untouched (`?? docs/audit/`).
- **Working Tree State:** All M6 modifications remain uncommitted and unstaged per repository instructions (`M` modified files + `?? content/generated/assets.ts`, `?? scripts/build-bundled-assets.ts`, `?? src/lib/packages/assetSecurity.ts`, `?? tests/m6-hardening.test.ts`, `?? docs/milestones/`).
