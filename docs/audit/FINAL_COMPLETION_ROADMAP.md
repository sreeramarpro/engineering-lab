# Engineering Lab — Final Completion Roadmap

Prioritized roadmap of every remaining requirement between the current repository (`feature/public-curriculum-catalog` @ `52f68ab`) and a release-ready, pedagogically verified Engineering Lab platform.

---

## Logical Implementation Milestones Overview

- **Milestone M6 — Critical Security, Runtime & Persistence Hardening** (Critical bugs, ZIP/SVG security fixes, IDB/localStorage safety)
- **Milestone M7 — Missing Core Capabilities, Responsive Study Panel & Learning Time Tracking** (Offline/PWA + self-hosted Pyodide, `<xl` rightPanel drawer, error boundaries, active Learning Time tracker)
- **Milestone M8 — Accessibility, UX Polish & Phase 1 Decoupling** (CodeMirror escape, dialog a11y, dynamic catalog/workspace decoupling, E2E test infrastructure)
- **Milestone M9 — Phase 1 Curriculum Remediation, Content Upgrades & Human Review** (Fix broken prompts/SVGs/troubleshooting, upgrade to v2 blocks/assessments, complete human SME pedagogical sign-off)
- **Milestone M10 — Release Pipeline, Strict Catalog Publishing & Learner Acceptance Sign-Off** (CI/CD, `--strict` catalog build, prebuild ZIP generation, cross-browser E2E acceptance)

---

## 1. Critical Fixes (Milestone M6)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **FIX-01** | **Fix SVG MIME-type spoofing & harden SVG/ZIP security checks** | Currently `.png` entry + `"image/svg+xml"` chapter `mimeType` bypasses `validateSafeSvgBytes`; bit-3 data descriptors, `compressedSize=0`, LF/CD `rawName` mismatch, and `<svg/onload=...>` bypass zip bomb/SVG sanitization. | `zipReader.ts`, `zipPackageLoader.ts`, `RichContentRenderer.tsx` (`DiagramBlockView`), `ChapterAssetsSection.tsx` | None | **Critical** | Crafted `.png` declaring `image/svg+xml`, UTF-16 SVG, `<svg/onload=...>`, bit-3 zip bomb, and `compressedSize=0` ZIPs all fail extraction with explicit error codes in automated security tests. | Implementation |
| **FIX-02** | **Fix Pyodide worker init failure on `run` & `pyodideReadyPromise` poison** | Failed CDN fetch during `run` keeps `pyodideReadyPromise` rejected permanently and sets status `'ready'` (`Web Worker Ready`) falsely. | `public/workers/pyodide-worker.js`, `src/lib/pyodide/runner.ts` | None | **Critical** | Simulated network failure on `run()` transitions `PyodideRunner` to `'error'`, clears `pyodideReadyPromise`, and succeeds cleanly on Retry once network returns. | Implementation |
| **FIX-03** | **Bundle/store `book_assets` on built-in installs & prune stale assets on updates** | Built-in Bookshelf install calls `putBookAtomic` (skipping `book_assets`), so built-in SVG diagrams never render; ZIP updates also leave orphan assets behind. | `scripts/migrate-phase1-to-packages.ts` (or asset manifest generator), `content/generated/bundle.ts`, `src/lib/library/libraryService.ts`, `src/lib/library/idbStore.ts` | None | **Critical** | Installing any built-in book via Bookshelf populates `book_assets` and renders `<img src="blob:...">` SVG diagrams identically to ZIP install; updating a book removes deleted prior assets. | Implementation |
| **FIX-04** | **Make `installPack` report/rollback partial failures accurately & clean interrupted packs** | Sequential loop masks `failedBooks` behind `ok: true`; `putPackRecord` error is ignored; `readSnapshot` leaves stale `bookIds` in `installed_packs`. | `src/lib/library/libraryService.ts`, `src/context/LibraryContext.tsx`, `src/lib/library/idbStore.ts` | None | **Critical** | Simulated quota failure on book 3/5 either rolls back the pack cleanly or surfaces explicit partial-failure diagnostics without a false success state. | Implementation |
| **FIX-05** | **Fix `LearnerContext` static curriculum lookup, draft metadata loss & mastery double-counting** | Custom ZIP books stay `'not_started'` in storage on experiment/visual runs and vanish from `/notes` difficult topics; `saveExerciseDraft`/`saveCSProblemDraft` wipe `recordedQuestionVersion`/`gradingMode`/`pendingHumanReview`; `recordMasteryChallenge` re-inflates `activityLog` & `weeklyActivity`. | `src/context/LearnerContext.tsx`, `src/app/notes/page.tsx` | None | **Critical** | Automated tests & browser checks verify custom ZIP books transition to `'in_progress'`/`'practiced'` in stored state, appear in `/notes`, preserve version/review fields across post-solve edits, and prevent repeated mastery activity inflation. | Implementation |
| **FIX-06** | **Enforce `disabled` & `!allowRetry` in `CodeQuestionRenderer` and `AssessmentQuestionHost`** | Learners hitting `maxAttempts` or `allowRetry: false` can keep editing/submitting coding challenges. | `src/components/assessment/CodeQuestionRenderer.tsx`, `src/components/assessment/AssessmentQuestionHost.tsx`, `src/components/lab/CodeLab.tsx` | None | **Critical** | Reaching `maxAttempts` or `!allowRetry` locks editor/submit across all 11 question types in component/browser checks. | Implementation |

---

## 2. Missing Core Functionality (Milestone M7)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **CORE-01** | **Implement Next.js Route Error, Global Error, Not-Found & Loading Boundaries** | Any uncaught React render error currently crashes the app without recovery or backup-export guidance; invalid `/lessons/<id>` shows BookGate instead of 404. | `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`, `src/app/loading.tsx`, `src/components/lesson/LessonReader.tsx` | None | **Critical** | Throwing a component error renders a monochrome recovery UI with "Export Progress Backup", "Retry", and "Bookshelf"; unknown lesson IDs render 404 when not matching any catalog/installed book. | Implementation |
| **CORE-02** | **Self-host or Cache Pyodide WASM/Stdlib + Add Service Worker & Web App Manifest (Offline/PWA)** | Offline reloads outside HTTP cache fail, and in-browser Python fails completely without internet access (`cdn.jsdelivr.net`). | `public/manifest.webmanifest` (or `src/app/manifest.ts`), `public/sw.js` (or Serwist/custom SW), `public/workers/pyodide-worker.js`, `next.config.ts` | FIX-02 | **High** | Going offline (`network disabled`) after first load allows cold reload of `/`, `/library`, `/lessons/*`, and executing Python snippets cleanly without network calls to `cdn.jsdelivr.net`. | Implementation |
| **CORE-03** | **Add Responsive Tablet/Mobile Access to Lesson `rightPanel`** | Below `1280px` (`xl`), `AppShell` hides bookmarks, difficult-topic flagging, mastery requirements checklist, prerequisites, related lessons, and quick lesson notes completely. | `src/components/shell/AppShell.tsx`, `src/components/lesson/LessonView.tsx` | None | **High** | At `390x844` and `768x1024`, a slide-over drawer or tab toggle exposes 100% of `rightPanel` controls without horizontal overflow. | Implementation |
| **CORE-04** | **Enforce `versionConstraint` & `minAppVersion` during package validation & ZIP preview** | Declared compatibility constraints in `pack.json` are currently unverified and could allow incompatible content installs. | `src/lib/packages/validator.ts`, `src/lib/packages/zipPackageLoader.ts`, `src/lib/library/importPlanner.ts` | None | **Medium** | Installing a pack whose `minAppVersion` > app version or whose book fails SemVer `versionConstraint` is caught cleanly in preview/validation tests. | Implementation |

---

## 3. Learning Experience Improvements (Milestone M7 / M8)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **UX-01** | **Wire `localGuide` local execution mode into Section F & Section H coding assessments** | Learners whose Pyodide runtime is blocked/offline cannot switch coding exercises or mastery challenges to local `.py` + CLI mode. | `src/components/assessment/CodeQuestionRenderer.tsx`, `src/types/assessment.ts`, `src/components/lesson/AssessmentEngine.tsx` | FIX-06 | **Medium** | Coding practice and mastery items offer Browser / Local `.py` download toggle cleanly. | Implementation |
| **UX-02** | **Enable editing existing notes, deleting lesson notes inline & indexing notes/bookmarks in `SearchDialog`** | `LearnerContext.updateNote` exists but `/notes` has no edit UI; `SearchDialog` skips user notes/bookmarks and lacks arrow-key navigation. | `src/app/notes/page.tsx`, `src/components/lesson/LessonView.tsx`, `src/components/shell/SearchDialog.tsx` | FIX-05 | **Medium** | Users can edit notes in `/notes`, delete notes in lesson panel, navigate `SearchDialog` via `ArrowUp`/`ArrowDown`/`Enter`, and find notes/bookmarks via search. | Implementation |
| **UX-03** | **Bind Capstone acceptance criteria or verify test passes & remove hardcoded Phase 1 assumptions** | Capstone test passes don't reflect in milestone verification status; `/projects`, `/courses/[id]`, `/learning-paths`, `/settings` hardcode `"Phase 1"` / `8` milestones even for arbitrary books. | `src/app/projects/page.tsx`, `src/app/courses/[courseId]/page.tsx`, `src/app/learning-paths/page.tsx`, `src/types/curriculum.ts` | None | **Medium** | Installing arbitrary books/projects renders dynamic titles, counts, and tracks verified test runs on Capstone milestones cleanly. | Implementation |
| **UX-04** | **Clean up minor UI/visual edge bugs** | Fix `LessonView` duplicate Section C/G render when both `contentBlocks` and legacy exist, dead ternary in `RichContentRenderer:519`, `GitVisuals:37` key generation, `NetworkingVisuals:34` validation, and `SettingsPage` corrupt-archive UI + clear IDB action. | `LessonView.tsx`, `RichContentRenderer.tsx`, `GitVisuals.tsx`, `NetworkingVisuals.tsx`, `settings/page.tsx` | None | **Low** | Lint/tests pass and visual widgets + Settings diagnostics display cleanly without duplicate/corrupt artifacts. | Implementation |

---

## 4. Learning Time Tracking (Milestone M7)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **TIME-01** | **Add `LearningTimeState` to `LearnerState` v3 schema with backward-compatible v1/v2 migration & export/import** | Lifetime, daily, weekly, per-book, and per-chapter active learning totals must persist safely across upgrades without coupling to package files. | `src/types/curriculum.ts`, `src/lib/storage/learnerStore.ts` | None | **High** | v1/v2 backups import cleanly into v3 with `learningTime` initialized; v3 backups export/restore exact per-date, per-book, and per-chapter seconds. | Implementation |
| **TIME-02** | **Implement `useLearningTimeTracker` with route gating, 2-min idle pause, sleep guard & cross-tab lease** | Must track *active* learning only (`/lessons/*`, `/projects`, `#weekly-problems`), pause on tab hidden/blur/2-min inactivity, cap sleep gaps, and prevent multi-tab double counting. | `src/lib/learning/learningTimeTracker.ts` (new), `src/context/LearnerContext.tsx`, `LessonView.tsx`, `CodeLab.tsx`, `AssessmentQuestionHost.tsx`, `VisualizationHost.tsx`, `projects/page.tsx` | TIME-01, REL-01 | **High** | Unit tests verify idle timeout, hidden pause, sleep-jump capping, and delta-merge; Playwright test verifies `/`, `/library`, `/catalog` log `0s` while 2 simultaneous tabs log `1x` elapsed lesson time. | Implementation |
| **TIME-03** | **Surface active Learning Time metrics on Dashboard, Weekly Stats & Book/Chapter progress views** | Makes tracked study hours/minutes visible to the learner on Dashboard (`Weekly Learning Statistics`), Bookshelf/Course summaries, and Settings backups. | `src/components/dashboard/DashboardView.tsx`, `src/app/courses/[courseId]/page.tsx`, `src/app/settings/page.tsx` | TIME-02 | **Medium** | Dashboard displays daily/weekly/lifetime active study time without triggering 1-second full-tree re-renders. | Implementation |

---

## 5. Curriculum Production & Verification (Milestone M9)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **CURR-01** | **Fix immediate content defects across all 5 Phase 1 books & Capstone** | `git03-mastery` has raw author self-talk; `linux-01` exposes `C:\Users\ayith\Desktop\learning`; Capstone `m1` instructs `describe_endpoint` vs `build_request_url`; **13 chapters** have mismatched `passingDescription`; `cs-01`/`cs-06` standalone prerequisites are inverted. | `content/books/**`, `content/generated/bundle.ts` | None | **Critical** | Zero personal paths, zero draft dialogue, 100% alignment between prompts, `passingDescription`, and test harnesses, and valid standalone topological chapter ordering. | Content Production |
| **CURR-02** | **Replace all 5 boilerplate SVGs and add authentic diagrams across chapters** | All 5 existing SVGs are identical 3-box `buildDiagramSvg` templates; Chapters 2–N have 0 diagrams. | `content/books/*/assets/*.svg`, chapter JSON `assets[]` | FIX-03 | **High** | Every book contains bespoke technical SVGs verified against actual chapter mechanics (e.g., object heap pointers, FHS tree, Git DAG/rebase, TCP/TLS sequence, Big-O/memory hierarchy). | Content Production |
| **CURR-03** | **Upgrade 36 Phase 1 chapters to Milestone 5.1 richness (`contentBlocks[]`, `troubleshooting[]`, v2 assessments, glossaries, references)** | Currently 0/36 chapters use `contentBlocks[]`, 0/36 have `troubleshooting[]`, `cs`/`networking`/`git` lack depth/references/glossary terms, and `assessedBy` mappings are synthetic round-robin; `benchmark-python-memory` object-copy concepts are absent from `python-fundamentals`. | `content/books/**`, `scripts/validate-curriculum.ts`, `src/lib/packages/authoringAudit.ts` | CURR-01 | **High** | Enhanced `authoringAudit` confirms real `troubleshooting[]`, semantic `assessedBy` mapping, non-boilerplate SVGs, `contentBlocks[]` usage, and mixed v2 assessment types (especially `practical-challenge`, `ordering`, `numerical`, `short-answer`). | Implementation + Content Production |
| **CURR-04** | **Author Stages 02–09 curriculum packs or remove empty root scaffold folders** | `02-sql-and-database-engineering` through `09-production-projects-job-prep` exist as empty directories (`0` files), creating ambiguity about Phase 2+ scope. | Root `01-*..09-*` or future `content/books/*` | CURR-03 | **Low** | Either clean up empty root stubs for Phase 1 release or document Phase 2+ roadmap outside main bundle. | Content Production |
| **CURR-05** | **Conduct human Subject-Matter & Pedagogical Review across all 5 Phase 1 books** | Passing technical Zod checks does not prove technical accuracy or teaching quality; `0/5` books have human `reviewedBy` sign-off. | `content/books/*/quality-report.json`, `book.json`, `pack.json` | CURR-01..03 | **Critical** | Every book passes [CURRICULUM_REVIEW_CHECKLIST.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CURRICULUM_REVIEW_CHECKLIST.md), records `reviewedBy` + `pedagogicalVerification: "verified"`, and advances `draft -> reviewed -> verified`. | Human Review |

---

## 6. Reliability & Data Safety (Milestone M6 / M7)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **REL-01** | **Eliminate `localStorage` cross-tab clobbering & add atomic field-level merge / `newValue === null` handling** | Prevents Tab A debounced drafts or Learning Time ticks from overwriting Tab B's progress/notes, and handles external storage clear. | `src/context/LearnerContext.tsx`, `src/lib/storage/learnerStore.ts` | None | **Critical** | Two simulated/browser tabs saving independent notes & progress retain both entries with zero lost writes. | Implementation |
| **REL-02** | **Harden `migrateLearnerState` validation & clean up `CORRUPTED_ARCHIVE_KEY`** | Non-integer `schemaVersion` coerces to v1; imported notes/bookmarks skip date/title validation; primary key isn't immediately repaired after mirror fallback; corrupt blobs linger in quota forever. | `src/lib/storage/learnerStore.ts`, `src/app/settings/page.tsx` | None | **Medium** | Malformed note/bookmark backups fail cleanly; mirror fallback immediately repairs primary key; `/settings` surfaces corrupt archive inspection/clear. | Implementation |
| **REL-03** | **Request `navigator.storage.persist()`, add IDB cross-tab sync & optimize `getBookAsset`** | Prevents silent browser eviction of installed books, syncs bookshelf changes across open tabs via `BroadcastChannel`, and replaces `getAll()` scans with `store.get(assetKey)`. | `src/lib/library/idbStore.ts`, `src/context/LibraryContext.tsx`, `src/app/settings/page.tsx` | None | **Medium** | Opening `/library` or installing updates syncs to other tabs; `getBookAsset` uses keyed lookup; Settings shows storage quota usage & persistence status. | Implementation |

---

## 7. Accessibility & Compatibility (Milestone M8)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **A11Y-01** | **Fix CodeMirror Tab trap (`indentWithTab` toggle + Escape hint) & mobile drawer `role="dialog"` / focus trap** | Keyboard-only and screen-reader users currently get trapped in CodeMirror editors and can tab behind the open mobile sidebar. | `src/components/lab/CodeLab.tsx`, `src/components/shell/AppShell.tsx` | None | **High** | Tabbing reaches every control without getting trapped; `Escape` closes mobile drawer and restores focus to Menu trigger. | Implementation |
| **A11Y-02** | **Standardize `<dialog>` semantics, single-`<h1>` hierarchy, `aria-pressed` & Safari/Firefox fallbacks** | Removes duplicate `<h1>`s inside modals, adds backdrop click fallback for `<dialog closedby="any">`, and adds missing `aria-pressed`/`role="tablist"` attributes. | `BookshelfView.tsx`, `InstalledPacksSection.tsx`, `SearchDialog.tsx`, `settings/page.tsx`, `CodeLab.tsx`, `notes/page.tsx`, `*Visuals.tsx` | None | **Medium** | Zero duplicate `<h1>` violations; backdrop dismissal & keyboard controls work in Chromium, Firefox, and Safari/WebKit. | Implementation |

---

## 8. Public Release & Deployment (Milestone M10)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **REL-DIST-01** | **Generalize `scripts/build-catalog.ts` & add automated prebuild/CI pipeline with `--strict` gate** | Fresh deploys lack gitignored `public/downloads/*.zip`; current `build:catalog` forces `draft` Phase 1 books to `published` and only reads `programming-foundations`. | `scripts/build-catalog.ts`, `package.json`, `.github/workflows/ci.yml` (new), `scripts/migrate-phase1-to-packages.ts` (remove destructive wipe hazard) | CURR-05 | **Critical** | `npm run build:catalog -- --strict` passes with `0` allowlist overrides only after Phase 1 books reach `verified`/`published`; CI builds `public/downloads/*.zip` cleanly before `next build`. | Implementation + Human Review |
| **REL-DIST-02** | **Bundle/promote existing scratch persistence & curriculum verification scripts into `package.json` + CI** | Critical persistence & 122-check Python curriculum verification scripts currently exist only outside git in conversation scratch space. | `scripts/` (new checked-in scripts), `package.json` | None | **High** | `npm run verify:all` runs unit tests, curriculum validation, Python harness execution, strict catalog build, typecheck, lint, and production build cleanly in CI. | Implementation |

---

## 9. Final End-to-End Learner Acceptance Testing (Milestone M10)

| ID | Task | Why Necessary | Files / Subsystems | Deps | Priority | Verification Criteria | Type |
|---|---|---|---|---|---|---|---|
| **E2E-01** | **Add Playwright E2E + Accessibility (`axe`) test suite across Desktop (`1440x900`) & Mobile (`390x844`)** | Current test suite runs 100% in Node with mocked IDB/localStorage/Worker and misses DOM, Pyodide, SW offline, SVG asset, and responsive regressions. | `tests/e2e/*.spec.ts` (new), `playwright.config.ts` (new) | M6, M7, M8 | **High** | Automated Playwright suite passes against `next start` across Chromium (+ Firefox/WebKit checks) covering startup, IDB install/uninstall/ZIP import, CodeLab Pyodide online+offline, all 11 assessment types, Learning Time tracking, export/import/reset, reduced motion, and `0` axe critical/serious violations. | Implementation |
| **E2E-02** | **Execute Fresh-Profile End-to-End Phase 1 Learner Acceptance Walkthrough** | Final human verification that a real learner on Windows + WSL2 + browser can complete onboarding, study offline, solve Phase 1 + Capstone cleanly, and backup/restore state. | Full application + distributed ZIP packs | CURR-05, E2E-01, REL-DIST-01 | **Critical** | Signed acceptance log confirming every Phase 1 book, Capstone milestone, download ZIP SHA-256 checksum, offline reload, and Learning Time counter works end-to-end without console/UI defects. | Human Review |
