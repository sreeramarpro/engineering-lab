# Phase 1 Migration & Compatibility Report

## 1. Structural Migration Summary

All existing Phase 1 educational content has been migrated into the standalone **Curriculum Package Architecture** under `content/` without rewriting explanations, exercises, code snippets, Python test harnesses, hints, or interactive visualization behaviors.

### Migrated Pack
- **`content/packs/programming-foundations/pack.json`**
  - Pack ID: `programming-foundations`
  - `schemaVersion`: `"1.0.0"` | `packageVersion`: `"1.0.0"` | `lifecycleStatus`: `"draft"`
  - References 5 independent books via relative paths (`../../books/<book-dir>`), plus the 8-week learning schedule and capstone project pointer.

### Five Independently Addressable Books (`content/books/`)
1. **Python Programming** (`id: "python"`, `content/books/python-fundamentals/`) — 12 chapters (Modules 1 & 2) + Capstone Milestones (`projects/capstone-personal-data-collector.json`).
2. **Linux Fundamentals** (`id: "linux"`, `content/books/linux-fundamentals/`) — 6 chapters.
3. **Git & GitHub** (`id: "git"`, `content/books/git-and-github/`) — 5 chapters.
4. **Networking Fundamentals** (`id: "networking"`, `content/books/networking-fundamentals/`) — 6 chapters.
5. **Computer Science Fundamentals** (`id: "cs"`, `content/books/computer-science-fundamentals/`) — 7 chapters + 16 weekly programming problems (`projects/weekly-cs-problems.json`).

Each book directory ships with `book.json`, `curriculum-map.json`, `chapters/*.json`, `glossary.json`, `references.json`, `quality-report.json`, and verified relative `assets/*.svg` diagrams.

---

## 2. Backward Compatibility with Existing Learner Data & Engine

- **Stable IDs preserved**:
  - Course / Book IDs remain `'python'`, `'linux'`, `'git'`, `'networking'`, `'cs'`.
  - All 36 chapter IDs (`py-01-variables-types` .. `cs-07-processes-threads-concurrency`), 16 weekly CS problem IDs (`w1-p1` .. `w8-p2`), 8 capstone milestone IDs (`m1` .. `m8`), and glossary term IDs are 100% preserved.
  - Existing browser `localStorage` data (`engineering-lab-learner-state-v1`) restores cleanly with zero progress reset or re-keying needed.
- **Engine decoupling completed cleanly**:
  - `CourseId` and `VisualizationId` in `src/types/curriculum.ts` are now open `string` types rather than closed hardcoded unions of the initial 5 courses.
  - `src/lib/curriculum/engine.ts` loads validated pack/book bundles into an extensible `CurriculumEngine` consumed by `src/data/curriculum.ts` and all routes.
  - `src/components/visualizations/visualizationRegistry.tsx` and `VisualizationHost.tsx` resolve built-in interactive visualizers through an explicit safety-bounded map with a declarative fallback panel for unregistered IDs, never executing arbitrary JS from package JSON.
  - `AppShell.tsx` and `src/app/courses/[courseId]/page.tsx` render icons, modules, problem banks, curriculum map competencies, references, and lifecycle badges dynamically from book manifests.

---

## 3. Quality Lifecycle Policy

All 5 migrated books, chapters, and the Programming Foundations pack explicitly start with `lifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"` in `quality-report.json`. Validator policy guards forbid marking content `"verified"` without verified pedagogical review attribution.

---

## 4. Milestone 2 — Bookshelf, Local Library & IndexedDB Separation

- **Personal Technical Library (`src/lib/library/`)**:
  - Added browser-local catalog source ([catalog.ts](src/lib/library/catalog.ts)) exposing the 5 Phase 1 books and `Programming Foundations Pack` without duplicating curriculum files.
  - Added UI-independent Local Library Service ([libraryService.ts](src/lib/library/libraryService.ts)) handling install, pack batch install, duplicate detection, reinstallation, uninstall, and runtime `CurriculumEngine` construction strictly from installed books.
- **IndexedDB Persistence (`engineering-lab-library-v1`, v1)**:
  - Stores installed book metadata (`installed_books`), validated book packages (`book_packages`), and pack records (`installed_packs`) in atomic transactions (`src/lib/library/idbStore.ts`).
  - Automatically cleans up interrupted (`installing`) records and orphan metadata on startup recovery.
  - Translates `QuotaExceededError`, `AbortError`, and unavailable IndexedDB contexts into non-destructive UI alerts.
- **Strict Separation from Learner Progress**:
  - Learner progress, assessment history, notes, bookmarks, difficult topics, and capstone milestone records remain in `localStorage` (`engineering-lab-learner-state-v1`).
  - First launch begins with an empty personal bookshelf (`0/5` installed) and clear **My Bookshelf** vs **Available Books** separation.
  - Direct visits to `/courses/[courseId]` or `/lessons/[lessonId]` for an uninstalled book display an explicit **Book Not Installed** gate with one-click installation instead of granting reader access.
  - Uninstalling a book removes only the IndexedDB package records while leaving all `localStorage` learner progress intact; reinstalling the book restores full study access with all prior mastery, notes, and bookmarks preserved.

## 5. Milestone 3 — Offline ZIP Import, Versioning & Pack Management

- **Browser-Only Extraction & Security (`src/lib/packages/zipReader.ts`, `src/lib/packages/zipPackageLoader.ts`)**:
  - Parses and extracts `.zip` packs and standalone book archives locally in the browser using `fflate`.
  - Inspects PKZIP Central Directory headers prior to inflation, blocking path traversal (`..`), absolute/Windows paths, null-byte tricks, duplicate paths, unsupported compression, script/executable/nested-archive extensions, active SVGs (`<script>` / external `https://`), and compression bombs.
- **IndexedDB `v2` & Offline Assets (`src/lib/library/idbStore.ts`)**:
  - Seamlessly upgrades `engineering-lab-library-v1` schema from `v1` to `v2`, adding `book_assets` for offline diagram/asset Blob resolution (`ChapterAssetsSection.tsx`) and `installedFromPackIds` for shared-book deduplication across multiple packs.
  - Imported packs & books work completely offline without rebuilding static Next.js bundles (`LessonReader.tsx` and `/courses/[courseId]` dynamically resolve installed content from IndexedDB).
- **Learner Progress & Version Safety**:
  - Book updates and replacements (`importPlanner.ts`) never delete `lessonProgress`, mastery, notes, bookmarks, assessments, capstone progress, or drafts in `localStorage`.
  - Updates that remove chapter IDs tied to existing learner progress are flagged as `incompatible-content` and never silently remapped by title similarity.

---

## 6. Deferred Scope (Future Milestones)

- Public package marketplace & remote package registry downloads.
- Cloud services, user accounts, cloud synchronization, ratings/reviews, or payments.
