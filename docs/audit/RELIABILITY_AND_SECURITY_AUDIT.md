# Engineering Lab — Reliability, Security & Compatibility Audit

All findings below are grounded in direct source inspection and automated/live verification results.

---

## 1. Local Persistence, Schema Migrations & Data Recovery

### 1.1 `localStorage` Learner State ([learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts), [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx))
- **Observed Protections:** Schema v1 → v2 migration (`migrateLearnerState`), write mirroring (`BACKUP_MIRROR_KEY`), `QuotaExceededError` fallback that drops mirror and retries primary, corrupt JSON archiving (`CORRUPTED_ARCHIVE_KEY`), `400ms` submission dedup window (`upsertExerciseAttempt`), and unload/hidden flushes (`visibilitychange`, `pagehide`, `beforeunload`).
- **Observed Risks & Bugs:**
  1. **Silent Multi-Tab Clobbering (`LearnerContext.tsx:259-285`):** Storing the full `LearnerState` under one monolithic key and overwriting `latestStateRef.current` inside `onStorage` creates a two-way race: Tab B's save overwrites Tab A's uncommitted debounced drafts (`hasPendingWriteRef === true`), while Tab A's delayed flush overwrites Tab B's newly recorded progress. Additionally, `if (e.key !== STORAGE_KEY || !e.newValue) return` ignores cross-tab resets (`newValue === null`).
  2. **Draft Saves Strip Assessment Metadata (`LearnerContext.tsx:481-511, 740-761`):** `saveExerciseDraft` and `saveCSProblemDraft` reconstruct the `ExerciseAttemptRecord` without copying `recordedQuestionVersion`, `gradingMode`, and `pendingHumanReview`, silently erasing question-version mastery/review state if a learner edits code after solving.
  3. **Custom Book Progress Status Bug (`LearnerContext.tsx:40, 394, 427`):** `markVisualizationExplored` and `markExperimentRun` query static `getLessonById` (`@/data/curriculum`) instead of the installed book, leaving `updatedRec.status` stuck at `'not_started'` in stored state for external ZIP books.
  4. **Mastery Challenge Double-Counting (`LearnerContext.tsx:690-703`):** `recordMasteryChallenge` does not check `!wasSolved` before appending to `activityLog` and incrementing `weeklyActivity`.
  5. **Migration Validation & Corrupt Cleanup Gaps:** `migrateLearnerState` (`learnerStore.ts:161-164`) treats non-integer/string `schemaVersion` values as v1 instead of rejecting them cleanly; notes/bookmarks/activity entries in backups omit validation for secondary fields (`updatedAt`, `createdAt`, `timestamp`, `title`); corrupt mirror recovery does not repair primary immediately; and `clearCorruptedArchive()` is never exposed in `/settings`.

### 1.2 IndexedDB Library Persistence ([idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts), [libraryService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/libraryService.ts))
- **Observed Protections:** Single-book and ZIP bundle writes execute atomically inside `readwrite` transactions; interrupted installs (`installStatus !== 'installed'`) are swept on hydration; `QuotaExceededError` and `AbortError` map to structured `LibraryActionResult` codes without deleting `localStorage` learner progress.
- **Observed Risks & Bugs:**
  1. **Partial Pack Install Consistency (`libraryService.ts:398-431`):** `installPack` writes each book in a separate transaction and succeeds (`ok: true`) whenever `>= 1` book succeeds, even writing the `installed_packs` record without surfacing `failedBooks` in `LibraryContext`. `putPackRecord` return result is unchecked.
  2. **Missing `book_assets` on Bundled Installs:** `installBook` calls `putBookAtomic`, omitting `book_assets` (and `bundle.ts` omits SVGs).
  3. **Orphaned Assets on Book Update (`idbStore.ts:336-338`):** `putImportBundleAtomic` overwrites matching `assetKey` entries but never deletes removed assets from prior versions of the same book.
  4. **Interrupted Pack Cleanup (`idbStore.ts:173-219`):** `readSnapshot` removes interrupted `installed_books` rows without pruning their IDs from `installed_packs.bookIds`.
  5. **Unindexed Full-Store Scans & Storage Eviction:** `getBookAsset` calls `.getAll()` across every asset of every book rather than `store.get(assetKey)`. Furthermore, `navigator.storage.persist()` / `navigator.storage.estimate()` are never requested or displayed, leaving installed books susceptible to silent browser eviction.

---

## 2. ZIP Archive & Imported Content Security

**Files:** [zipReader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipReader.ts), [zipPackageLoader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipPackageLoader.ts), [limits.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/limits.ts), [ChapterAssetsSection.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/ChapterAssetsSection.tsx), [RichContentRenderer.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/content/RichContentRenderer.tsx)

### Strengths
- Path traversal (`..`), Windows drive letters, null bytes, backslash paths, forbidden executable extensions, depth `>10`, and oversized archives (`>25 MB` compressed / `>100 MB` extracted / `>2000` entries) are rejected by `readAndValidateZipArchive`.
- Declarative content rendering uses typed React JSX nodes (zero `dangerouslySetInnerHTML` on curriculum content), restricts inline links via `isSafeContentHref`, renders registered visualization widgets via allowlist lookup (`REGISTERED_VISUALIZATIONS`), and displays assets in `<img src={blobUrl}>` (which blocks embedded JS in modern browsers).

### Security Vulnerabilities Identified
1. **High — Asset MIME-Type Spoofing Bypasses `validateSafeSvgBytes` (`zipReader.ts:539`, `zipPackageLoader.ts:144`, `RichContentRenderer.tsx:292`):**
   - `validateSafeSvgBytes` only executes when the archive entry filename ends in `.svg`. Meanwhile, `extractBookAssetsFromArchive` copies untrusted `asset.mimeType` from chapter JSON without verifying extension parity, and `DiagramBlockView` builds `new Blob([copy], { type: res.data.mimeType })` without `isRenderableImageMime` validation. An attacker can pack executable SVG/HTML inside `assets/diagram.png` with `mimeType: "image/svg+xml"` (or `text/html`), bypassing `validateSafeSvgBytes` completely; opening that same-origin `blob:` URL in a new tab executes arbitrary JavaScript with full access to `localStorage` and IndexedDB.
2. **High — Decompression Bomb Pre-Allocation DoS & Compression-Ratio Bypasses (`zipReader.ts:295, 441, 511-515`):**
   - `unzipSync` inflates all accepted entries synchronously into memory before post-inflation checks (`line 500`) run. Spoofing `uncompressedSize = 1` in Central Directory + Local Header (or setting ZIP bit-3 data descriptor where `originalSize === 0`) bypasses `filter` (`estSize = 1`) and allows multi-hundred-MB decompression into RAM prior to detection.
   - `compressedSize > 0` guards at `lines 295` and `515` let a crafted entry with `compressedSize = 0` skip `ARCHIVE_BOMB_DETECTED`.
   - `cdMap.get(rawName)` at `line 511` skips post-inflation ratio verification if Local Header filename differs from Central Directory `rawName`.
3. **Medium — `validateSafeSvgBytes` Regex Bypasses (`zipReader.ts:341-365`):**
   - `/\son[a-z]+\s*=/i` misses `<svg/onload=...>`; UTF-16 BOM payloads break UTF-8 substring scanning; XML entities (`&#x6a;avascript:`), `<embed>`, SMIL `<animate>`/`<set>`, and `<use href="data:...">` are unchecked.
4. **Low/Medium — Public Catalog Lifecycle Policy Override ([build-catalog.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-catalog.ts#L32-L39)):** Without `--strict`, `LEGACY_MIGRATED_PHASE1_ALLOWLIST` forces `draft` Phase 1 packages into `publicationStatus: "published"` in `content/catalog/`.

---

## 3. Offline Compatibility, Pyodide Recovery & Error Boundaries

1. **Offline Operation Fails Cold Starts & Python Execution:**
   - Zero Service Worker / Web App Manifest; cold reloads offline fail outside volatile browser cache.
   - [pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js#L5) requires `https://cdn.jsdelivr.net/pyodide/v0.27.3/full/` at runtime.
2. **Broken Pyodide Init-on-Run Recovery (`pyodide-worker.js:7-20, 90-101`, `runner.ts:124-135`):**
   - If `ensurePyodide()` fails during `type === 'run'`, the worker leaves `pyodideReadyPromise` permanently rejected and returns `{ type: 'result', testsPassed: false }` without `initFailed: true`, causing `PyodideRunner` to transition to `status = 'ready'` (`"Web Worker Ready"`) despite having no loaded Python runtime!
3. **Missing Route Error Boundaries:** No `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`, or `src/app/loading.tsx` exists; runtime exceptions crash without backup-export or safe-navigation recovery options.

---

## 4. Accessibility, Theme Contrast, Responsive Layout & Browser Compatibility

- **Accessibility Defects:**
  - **Keyboard Tab Trap:** CodeMirror 6 in [CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx#L281-L294) keeps `indentWithTab` enabled with no toggle or escape hint, trapping keyboard-only learners inside every code editor.
  - **Mobile Drawer Semantics ([AppShell.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/AppShell.tsx#L431-L460)):** Plain `<div className="fixed inset-0 z-50">` lacks `role="dialog"`, `aria-modal="true"`, `Escape` close handling, focus trap, and focus restoration.
  - **Dialog Inconsistencies:** `SearchDialog` and `SettingsPage` modals render duplicate `<h1>` headings; `BookshelfView` & `InstalledPacksSection` `<dialog closedby="any">` lack pointer backdrop fallback for browsers without `closedBy` support (Safari/older browsers); `SearchDialog` lacks Up/Down arrow navigation.
  - **Missing ARIA State:** `aria-pressed` / `aria-selected` missing on `CodeLab` Browser/Local toggles, `NotesPage` tabs, course module filters, and visual interactive controls.
- **Responsive Lockout `<1280px`:** `AppShell.tsx:413-428` (`hidden ... xl:block`) hides `rightPanel` completely on `<1280px` screens, blocking mobile/tablet/small-laptop users from `LessonView` bookmarks, difficult-topic flagging, mastery requirements, prerequisites, related lessons, and quick notes.
- **Reduced Motion & Themes:** [globals.css](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/globals.css) defines comprehensive Dark (`#171717`/`#262626`/`#404040`) and Light (`#FFFFFF`/`#F5F5F5`/`#E5E5E5`) tokens (`color-scheme` + `light-dark()`) and `@media (prefers-reduced-motion: reduce)` rules disabling spin/pulse/transitions cleanly. Tested live in Chromium desktop (`1440x900`) and mobile (`390x844`) with `0` console/page errors and `0` horizontal overflow (though `<640px` left header label truncates aggressively at `max-w-[84px]`).
- **Browser Compatibility:** App targets modern evergreen Chromium/Firefox/Safari (`CSS light-dark()`, `:has()`, Web Workers, `crypto.subtle`, IndexedDB, `<dialog>`). `closedby="any"` and CSS `light-dark()`/`@supports` behavior remain untested in real Safari and Firefox in this repo.
