# Engineering Lab — Current State & Architecture Audit

**Audit Date:** 2026-12-09  
**Audit Mode:** Read-only repository inspection + automated verification run (no application code, config, Git state, or curriculum modified)  
**Target Repository:** `c:\Users\ayith\OneDrive\Desktop\learning`

---

## 1. Repository & Git State

Observed via `git status`, `git branch -a`, and `git log -n 8 --oneline`:

- **Current Branch:** `feature/public-curriculum-catalog` (up to date with `origin/feature/public-curriculum-catalog`)
- **Working Tree at Audit Start:** Clean (`nothing to commit, working tree clean`)
- **Branches Present:**
  - Local: `main`, `feature/bookshelf`, `feature/pack-installer`, `feature/public-curriculum-catalog`
  - Remotes: `origin/main`, `origin/feature/bookshelf`, `origin/feature/public-curriculum-catalog`
- **Recent Commit History:**
  1. `52f68ab` — `feat: add loading states, async feedback, and runtime cancellation controls` (Milestone 5.2)
  2. `f9c32a1` — `feat: implement public curriculum catalog and static package distribution` (Milestone 4 + Milestone 5/5.1 baseline commits rolled/committed prior)
  3. `38b394f` — `feat: implement offline ZIP package installer and pack management` (Milestone 3)
  4. `39db420` — `feat: implement dynamic bookshelf and local library` (Milestone 2)
  5. `800d378` — `chore: establish Engineering Lab baseline after curriculum architecture` (Milestone 1)
  6. `3accb7c` — `docs(stage-1): add sequential this-does-this guides for Python, Linux, and Git`
  7. `78ea318` — `chore: scaffold 9-stage engineering curriculum and Stage 1 labs`
- **Root Directory Structure:**
  - Application & tests: `src/`, `public/`, `scripts/`, `tests/`, `docs/`
  - Canonical curriculum & catalog data: `content/` (`books/`, `packs/`, `samples/`, `catalog/`, `generated/`)
  - Build / distribution outputs (gitignored): `.next/`, `dist/` (`dist/packages/*.zip`, `dist/reports/*`), `public/downloads/*.zip`
  - Legacy pre-app scaffold folders still in root: `01-programming-linux-git/` (2 files in subfolders) and `02-sql-and-database-engineering/` through `09-production-projects-job-prep/` (`0` files each)

---

## 2. Technology Stack & Frontend/Runtime Architecture

Inspected via [package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json), [next.config.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/next.config.ts), [tsconfig.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/tsconfig.json), and `src/app/`:

- **Framework:** Next.js `16.5.1` (Turbopack, App Router, `reactStrictMode: true`), React `19.3.1`, TypeScript `6.0.3` (`strict: true`), Tailwind CSS `4.3.5`.
- **Core Runtime Dependencies:** `@uiw/react-codemirror` + `@codemirror/lang-python` + `@codemirror/theme-one-dark` + `@codemirror/state` + `@codemirror/view`, `fflate` (`^0.8.4`), `lucide-react`, `zod` (`^4.6.7`).
- **Backend / Accounts / Cloud Sync:** None (`0` API route handlers under `src/app/api/`, `0` server actions, `0` user accounts, `0` cloud database).
- **Providers (`src/app/layout.tsx`):** Root layout wraps all routes in `<LibraryProvider>` → `<LearnerProvider>`, configures Google Fonts (`IBM_Plex_Sans`, `JetBrains_Mono`) via `next/font/google`, and injects a synchronous pre-hydration `themeInitScript` updating `<meta name="color-scheme">`.
- **Two Top-Level Route Experiences:**
  1. **Local Engineering Lab App (`AppShell`)**: `/`, `/library`, `/courses/[courseId]`, `/lessons/[lessonId]`, `/projects`, `/learning-paths`, `/notes`, `/settings`.
  2. **Public Curriculum Catalog (`PublicCatalogShell`)**: `/catalog`, `/catalog/packs`, `/catalog/packs/[packId]`, `/catalog/books`, `/catalog/books/[bookId]`, `/catalog/subjects/[subjectId]`, `/robots.txt`, `/sitemap.xml`.

---

## 3. Storage & Library Subsystems

### 3.1 Learner Data (`localStorage`)
- **Files:** [learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts), [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx)
- **Schema:** `CURRENT_SCHEMA_VERSION = 2` stored under `engineering-lab-learner-state-v1` with backup mirror `engineering-lab-learner-state-v1:mirror` and corrupt-blob archive `engineering-lab-learner-state-v1:corrupted`.
- **Persistence Behavior:** Immediate persistence for discrete completions/submissions; `TEXT_DEBOUNCE_MS = 350` for editor/note drafts, flushed on `visibilitychange` (`hidden`), `pagehide`, `beforeunload`, and unmount. `SaveStatusIndicator` reports `'saved' | 'saving' | 'error'`.
- **Progress State Machine (`computeTopicStatus`):** Distinguishes `not_started`, `in_progress`, `practiced`, and `mastered`. Opening a lesson only updates `lastVisitedAt` (status remains `not_started` unless activity occurs).

### 3.2 Installed Library (`IndexedDB`)
- **Files:** [idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts), [libraryService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/libraryService.ts), [LibraryContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LibraryContext.tsx)
- **Database:** `engineering-lab-library-v1` (`LIBRARY_SCHEMA_VERSION = 2`) with 4 object stores:
  - `installed_books` (`keyPath: 'bookId'`)
  - `book_packages` (`keyPath: 'bookId'`)
  - `installed_packs` (`keyPath: 'packId'`)
  - `book_assets` (`keyPath: 'assetKey'`, `${bookId}::${relativePath}`)
- **Decoupling:** Uninstall/remove operations only modify IndexedDB stores; `localStorage` learner progress (`lessonProgress`, `capstoneMilestones`, `csProblemResults`, `notes`, `bookmarks`) is never deleted on book removal.

---

## 4. Curriculum Package, Catalog & Distribution Architecture

- **Package Hierarchy (`Pack` → `Book` → `Chapter`):** Defined in [package.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/types/package.ts), [schemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/schemas.ts), [contentBlockSchemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/contentBlockSchemas.ts), and [assessment/schemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/assessment/schemas.ts). Supports SemVer schema `1.x.x` plus `0.9.x` forward migration.
- **Validation & Lifecycle Tooling:** [validator.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/validator.ts), [authoringAudit.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/authoringAudit.ts), [lifecycle.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/lifecycle.ts), [validate-curriculum.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/validate-curriculum.ts). Enforces `draft → reviewed → verified → published` and keeps technical pass checks separate from human `pedagogicalVerification`.
- **ZIP Installer:** [zipReader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipReader.ts), [zipPackageLoader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipPackageLoader.ts), [importPlanner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/importPlanner.ts), [PackImportPanel.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/library/PackImportPanel.tsx).
- **Distribution Pipeline:**
  - `npm run build:packages` ([build-packages.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-packages.ts)) creates 6 ZIPs in `dist/packages/`.
  - `npm run build:catalog` ([build-catalog.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-catalog.ts)) copies ZIPs to `public/downloads/` (gitignored), hashes SHA-256 bytes, generates `content/catalog/*.json` + `content/catalog/generated/catalogBundle.ts`.
  - **Lifecycle Bypass Flagged:** `build-catalog.ts` uses `LEGACY_MIGRATED_PHASE1_ALLOWLIST` unless `--strict` is passed, so all 5 Phase 1 draft books and `programming-foundations` currently ship with `publicationStatus: "published"` despite having `curriculumLifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"`.

---

## 5. Offline / PWA & Code Execution Infrastructure

- **PWA / Service Worker Status:** **Not implemented.** Neither a Web App Manifest (`manifest.json` / `manifest.webmanifest`) nor a Service Worker (`sw.js`) exists anywhere in the repo. Installed curriculum JSONs/assets persist in IndexedDB, but reloading app routes offline depends purely on volatile browser HTTP cache.
- **Python Execution (`CodeLab` + Pyodide):** [runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts), [pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js), [CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx).
  - External CDN Dependency: `pyodide-worker.js:5` hardcodes `https://cdn.jsdelivr.net/pyodide/v0.27.3/full/`. Browser Python execution **cannot initialize offline** unless Pyodide assets are cached or self-hosted.
- **Visualizations:** [visualizationRegistry.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/visualizationRegistry.tsx) maps 36 registered IDs to 5 subject-specific React widget files (`PythonVisuals`, `LinuxVisuals`, `GitVisuals`, `NetworkingVisuals`, `CSVisuals`); [VisualizationHost.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/VisualizationHost.tsx) provides a safe declarative fallback card for unknown IDs.

---

## 6. Architectural Inconsistencies, Technical Debt & Fragile Dependencies

1. **Multi-Source Content Duplication:** Legacy TS curriculum (`src/data/courses.ts`, `src/data/lessons/*.ts`), canonical package JSON (`content/books/**`), bundled static TS (`content/generated/bundle.ts`), and catalog JSON (`content/catalog/**`) coexist. Furthermore, [LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx#L40) and [notes/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/notes/page.tsx#L10) still import static `getLessonById` from `@/data/curriculum` instead of `installedEngine`, breaking status updates/note resolution for custom ZIP-imported books and pulling all 36 legacy chapters into the client bundle.
2. **Bundled vs. ZIP Asset Divergence:** `content/generated/bundle.ts` does not bundle SVG files, and `libraryService.installBook` calls `idb.putBookAtomic` (which ignores `book_assets`), so built-in Bookshelf installs never populate `book_assets` (unlike `.zip` installs via `putImportBundleAtomic`).
3. **Hardcoded Phase 1 UI Assumptions:** Multiple workspace routes (`/projects`, `/courses/[courseId]`, `/learning-paths`, `/settings`, `AppShell` sidebar icons/progress labels) hardcode Phase 1 titles, capstone copy, `/8` milestone counts, and `build-catalog.ts` throws on books outside its hardcoded `SUBJECT_DEFS` list.
4. **Destructive Migration Script Hazard:** Re-running [migrate-phase1-to-packages.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/migrate-phase1-to-packages.ts#L273-L275) runs `fs.rmSync(CONTENT_DIR, { recursive: true, force: true })` on `content/`, which would delete `content/catalog/` and `content/samples/`.
5. **Unenforced Package Constraints:** `PackManifest.books[].versionConstraint` and `metadata.minAppVersion` are validated syntactically by Zod but never evaluated during install or validation.

---

## 7. Learning Time Tracking — Architecture & Design Blueprint (Not Yet Implemented)

### 7.1 Target Rules
- **Counted Activities:** Active engagement on `/lessons/[lessonId]` (reading, scrolling/interacting, experiments, visualizations, assessments, exercises), `/projects` (active capstone work when Python book is installed), and `#weekly-problems` problem-solving inside `/courses/[courseId]`.
- **Excluded Activities:** Dashboard (`/`), Bookshelf (`/library`), Public Catalog (`/catalog/**`), Learning Paths (`/learning-paths`), Notes (`/notes`), Settings (`/settings`), and gated/loading screens (`BookNotInstalledGate`, `StartupLoadingScreen`).
- **Behavioral Rules:** Pause immediately when `document.visibilityState === 'hidden'`, when window focus is lost (`!document.hasFocus()`), after **2 minutes (120,000 ms)** of no meaningful activity (keydown, pointer, scroll, CodeMirror `onChange`, simulation interaction, exercise submission), or upon leaving an eligible study route. Resume immediately on renewed activity/focus.

### 7.2 Recommended Implementation Location & Persistence Strategy
- **Schema (`LearnerState` v3):** Bump `CURRENT_SCHEMA_VERSION` from `2` to `3` in [learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts) with backward-compatible v1/v2 migration (defaulting missing `learningTime` to empty maps). Store a compact aggregate object independent of package manifests:
  ```ts
  export interface LearningTimeState {
    totalSeconds: number;
    byDate: Record<string, number>;      // YYYY-MM-DD -> integer seconds (enables daily & 7-day weekly rollups)
    byBook: Record<string, number>;      // bookId -> integer seconds (stable across chapter/pack upgrades)
    byChapter: Record<string, number>;   // chapterId/lessonId -> integer seconds
    lastActivityAt?: string;             // ISO timestamp for diagnostics
  }
  ```
- **Why Aggregate Maps vs. Per-Session Logs:** Bounded key count (`localStorage` stays small over months), fast O(1) lifetime/daily/weekly/per-book/per-chapter queries for Dashboard & Notes/Settings, and zero breakage when books are uninstalled or upgraded via ZIP.

### 7.3 Key Technical Edge Cases & Mitigations
1. **Multi-Tab Double Counting & Monolithic State Clobbering:**
   - Because `LearnerContext` currently writes the entire `LearnerState` JSON blob as one key and `onStorage` overwrites `latestStateRef.current` whenever `nextTime >= curTime`, two open tabs writing whole snapshots would double-count time and clobber concurrent note/exercise edits.
   - **Solution:** Enforce a single active timer lease via `navigator.locks.request('engineering-lab-learning-timer', { ifAvailable: true })` (with a `localStorage` heartbeat lease fallback `{ tabId, updatedAt, expiresAt }`) so at most **one** tab accrues time at once. Buffer unflushed elapsed delta seconds in memory (`pendingDeltaSecondsRef`) and flush deltas atomically via a `mergeLearningTimeDelta(delta)` helper that re-reads fresh `STORAGE_KEY` state from `localStorage` immediately before adding deltas, rather than writing a stale React state snapshot.
2. **High-Frequency Render Avoidance:** Keep the 1-second active-session stopwatch/idle check in a dedicated `useLearningTimeTracker` hook/context with `useRef` counters; only update React state/persist to `LearnerStore` every 30s (or on pause, idle timeout, route exit, `visibilitychange`, `pagehide`, `beforeunload`).
3. **Sleep / Browser Suspension Jumps:** Do **not** compute elapsed time naively as `now - sessionStartTime` across suspend/sleep! Tick using capped `Math.min(deltaMs, MAX_TICK_GAP_MS)` (e.g., max `2000ms` per `1000ms` interval tick) so an OS sleep gap of 6 hours cannot register as 6 hours of study time.
4. **Refresh / Crash Recovery:** Flushing every 15–30s plus `visibilitychange`/`pagehide` keeps worst-case crash/tab-kill loss bounded to ≤15–30s without thrashing `localStorage` every second.

### 7.4 Required Verification Tests for Learning Time
- Pure state-machine unit tests: eligible vs ineligible route classification, 120s idle pause/resume, clock-jump / OS-sleep capping (`now - lastTick > 2s`), v2 → v3 migration, and `mergeLearningTimeDelta` concurrency preservation against concurrent note/exercise writes.
- Browser E2E test: 5s visible activity increments chapter/book/daily totals; switching tab/hiding pauses accumulation; visiting `/`, `/library`, `/catalog` adds 0s; two open tabs obey single-tab lock (total added = 1x wall time, not 2x).
