# Engineering Lab — Pack Architecture Audit & Formalization

**Status:** Implementation Complete (Updated post-implementation; all identified gaps resolved in [PACK_ARCHITECTURE_IMPLEMENTATION_REPORT.md](../audit/PACK_ARCHITECTURE_IMPLEMENTATION_REPORT.md))  
**Scope:** Pack → Book → Chapter → Project → Catalog → Local Library → Learner Workspace  
**Basis:** Direct inspection of the Engineering Lab repository (`src/`, `scripts/`, `content/`, `docs/`).

> [!NOTE]
> All gaps identified in Section C of this audit (dual source of truth in `pack.json` vs `build-catalog.ts`, single-pack build assumptions, missing `CompetencyDefinition` / `ProjectManifest` schemas, local-IDE ZIP submission pipeline, and Pack-level progression aggregation) have now been implemented and verified. See [PACK_ARCHITECTURE_SPEC.md](./PACK_ARCHITECTURE_SPEC.md), [PROJECT_ARCHITECTURE_SPEC.md](./PROJECT_ARCHITECTURE_SPEC.md), and [COMPETENCY_AND_EVIDENCE_SPEC.md](./COMPETENCY_AND_EVIDENCE_SPEC.md).

---

## Section A — Current Architecture (Observed)

Engineering Lab currently operates as a **local-first, browser-hosted engineering learning platform** with zero backend, zero user accounts, and zero cloud synchronization. Curriculum content is authored as declarative JSON packages, validated by Zod schemas, compiled into static bundles and catalog manifests, and installed into the learner's browser via IndexedDB.

### 1. Observed Content & Package Layer

| Entity | Canonical Location | Primary Type / Schema | Key Observed Fields |
|---|---|---|---|
| **Pack** | `content/packs/<slug>/pack.json` | `PackManifest` (`src/types/package.ts:290-312`), `PackManifestSchema` (`src/lib/packages/schemas.ts:331-387`) | `schemaVersion`, `id`, `slug`, `title`, `subtitle?`, `description`, `packageVersion`, `lifecycleStatus`, `authors`, `license`, `tags`, `books[]` (`bookId`, `slug`, `path`, `versionConstraint`, `required`, `order`), `learningPath[]` (`PackLearningWeek`), `capstoneProjectPath?`, `metadata` |
| **Book** | `content/books/<slug>/book.json` | `BookManifest` (`src/types/package.ts:245-270`), `BookManifestSchema` (`src/lib/packages/schemas.ts:295-329`) | `schemaVersion`, `id`, `slug`, `title`, `shortTitle`, `description`, `accentLabel`, `iconKey`, `contentVersion`, `subject`, `difficulty`, `estimatedHours`, `prerequisites[]`, `learningOutcomes[]`, `modules[]`, `chapterFiles[]`, `curriculumMapPath`, `glossaryPath`, `referencesPath`, `qualityReportPath`, `projectsPath?`, `weeklyProblemsPath?`, `assetsDir`, `lifecycleStatus` |
| **Chapter** | `content/books/<slug>/chapters/*.json` | `Chapter` (`src/types/package.ts`), `ChapterSchema` (`src/lib/packages/schemas.ts:169-229`) | `id`, `slug`, `bookId`, `moduleId`, `order`, `week`, `prerequisites[]`, `relatedChapters[]`, `learningObjectives[]`, `sections[]`, `explanation`, `internals`, `assets[]`, `visualization`, `experiment`, `practice[]`, `troubleshooting[]`, `practicalApplication`, `assessment`, `contentBlocks?`, `lifecycleStatus` |
| **Book Projects (Capstone)** | `content/books/<slug>/projects/*.json` | `BookProjectsFile` (`src/types/package.ts:137-142`), `BookProjectsFileSchema` (`src/lib/packages/schemas.ts:427-449`) | `schemaVersion`, `bookId`, `contentVersion`, `milestones[]` (`id`, `number`, `title`, `summary`, `instructions[]`, `acceptanceCriteria[]`, `practicalTask` with `runtime: 'pyodide' | 'local-cli'`, `starterCode`, `testHarness?`, `localCommands[]`, `filename`) |
| **Lifecycle & Verification** | `quality-report.json` + manifests | `ContentLifecycleStatus` (`src/types/package.ts:19`), `QualityReport` (`src/types/package.ts:226-236`), `src/lib/packages/lifecycle.ts` | `lifecycleStatus`: `'proposed' | 'draft' | 'reviewed' | 'verified' | 'published'`; `pedagogicalVerification`: `'pending_human_review' | 'verified'`; `reviewedBy?`. `auditBookLifecycle` blocks `verified`/`published` unless `pedagogicalVerification === 'verified'` and `reviewedBy` is present. |

### 2. Observed Build & Public Catalog Layer

- **Package & Bundle Builder (`scripts/build-packages.ts`):**
  - Validates `python-fundamentals` and `programming-foundations` (`PACK_DIR = 'content/packs/programming-foundations'`), plus standalone books in `content/books/` (`linux-engineering-fundamentals`).
  - Emits `content/generated/bundle.ts`, `content/generated/assets.ts`, and downloadable ZIP packages under `public/packages/`.
- **Catalog Builder (`scripts/build-catalog.ts`):**
  - Generates `content/catalog/catalog-manifest.json`, `content/catalog/books/*.json`, and `content/catalog/packs/*.json`.
  - Uses `CatalogBookEntry` and `CatalogPackEntry` (`src/types/catalog.ts`, `src/lib/catalog/schemas.ts`) with `publicationStatus`, `curriculumLifecycleStatus`, `pedagogicalVerification`, and `packageArtifact` (`downloadAvailable`, `downloadUrl`, `sha256`, `sizeBytes`).
- **Catalog Service (`src/lib/catalog/catalogService.ts`):**
  - Exposes `isVerifiedPublishedEntry`, `isProposedUpcomingEntry`, `getPublishedPacks`, `getDiscoverablePacks`, `getPackMembershipByLifecycle`, `getUpcomingBooks`, `getCatalogBookById`, `searchCatalog`.
  - `getDiscoverablePacks()` exposes non-published (`draft`) packs such as `programming-foundations` with `packageArtifact.downloadAvailable: false`, while `getPackMembershipByLifecycle()` groups a pack's books into `released`, `upcoming` (`proposed`), and `other`.

### 3. Observed Local Library & Runtime Adapter Layer

- **IndexedDB Library (`src/lib/library/idbStore.ts`, `src/types/library.ts`):**
  - Database: `engineering-lab-library-v1` (`LIBRARY_SCHEMA_VERSION = 2`).
  - Object stores: `installed_books`, `book_packages`, `installed_packs`, `book_assets`.
  - `InstalledBookRecord` stores `installedFromPackIds?: string[]` alongside `packId?`, `sourceKind` (`'bundled-pack' | 'bundled-book' | 'zip-import'`), and `installStatus`.
  - Atomic transactions: `putBookAtomic`, `putImportBundleAtomic`, `deleteBookAtomic`, and `deletePackAtomic({ removeUnsharedBooks })`.
- **Library Service (`src/lib/library/libraryService.ts`):**
  - `installBook`, `installPack`, `inspectZipPackage`, `installStagedPackage` (supports `attach-pack` when an incoming pack references an already-installed book), `uninstallBook`, `removePack`, and `buildInstalledEngine`.
- **ZIP Security & Extraction (`src/lib/packages/zipReader.ts`, `src/lib/packages/zipPackageLoader.ts`):**
  - Enforces path traversal checks, central-directory vs local-file-header consistency, decompression bomb limits, CRC32 validation, and SVG/asset sanitization (`assetSecurity.ts`).
  - Supports `pack.json` at root (multi-book pack ZIP) and `book.json` at root (standalone book ZIP).
- **Curriculum Engine Adapter (`src/lib/packages/adapter.ts`):**
  - `buildEngineDataFromBooks` / `buildEngineDataFromBundles` converts installed `LoadedBookPackage[]` and `PackManifest[]` into `CurriculumEngineData` (`packs`, `books`, `courses`, `lessons`, `glossaryTerms`, `weeklyProblems`, `weeklyProblemsByBook`, `capstoneMilestones`, `learningPathWeeks`).
- **Dynamic Learning Paths & Projects UI:**
  - `src/app/learning-paths/page.tsx` dynamically derives the learner's path from `installedEngine.books`, `bookEntry.manifest.modules`, chapter prerequisite readiness, and `bookEntry.projects`.
  - `src/app/projects/page.tsx` lists `installedEngine.books.filter(b => b.projects.length > 0)`, scopes milestone keys via `getMilestoneStorageKey(bookId, milestoneId)`, and runs `pyodide` milestones inside `CodeLab` with `WorkspaceContext`.

### 4. Observed Learner Progress & Workspace Layer

- **Learner Progress (`src/lib/storage/learnerStore.ts`):**
  - `STORAGE_KEY = 'engineering-lab-learner-state-v1'`, `CURRENT_SCHEMA_VERSION = 2`.
  - Stores `lessonProgress`, `exerciseAttempts`, `assessmentResults`, `capstoneMilestones` (`Record<string, boolean>`), `csProblemResults`, `notes`, `bookmarks`, `difficultTopics`, and learning-time logs.
  - Provides `exportLearnerBackup()` and `validateAndParseBackup()`.
- **Learner Workspace (`src/lib/workspace/workspaceStore.ts`, `src/types/workspace.ts`):**
  - IndexedDB: `engineering-lab-learner-workspace` with stores `workspaces`, `workspace_files`, `editor_drafts`, `submissions`, `execution_history`, `migration_meta`.
  - `SubmissionRecord` already supports `targetKey`, `filesSnapshot?: Record<string, string>`, `attemptNumber`, `passed`, `feedback`, and `submittedAt`.

### 5. What Already Works Well

1. **Book Independence at the Storage Level:** `InstalledBookRecord.installedFromPackIds` and `deletePackAtomic({ removeUnsharedBooks })` in `idbStore.ts` already model many-to-many Pack-to-Book ownership without duplicating `LoadedBookPackage` or `StoredBookAssetRecord` payloads.
2. **ZIP Security & Validation Pipeline:** `zipReader.ts`, `assetSecurity.ts`, and `zipPackageLoader.ts` provide strong archive validation, sanitization, and conflict-resolution planning (`attach-pack`, `update`, `skip`).
3. **Pedagogical Safeguards:** `lifecycle.ts` and `validator.ts` strictly prevent `verified` or `published` status without `pedagogicalVerification === 'verified'` and `reviewedBy`.
4. **Dynamic Installed-Book Paths & Scoped Milestones:** `/learning-paths` and `/projects` already avoid showing uninstalled courses and isolate workspace milestone keys per book.
5. **Multi-File Workspace & Submission Primitives:** `workspaceStore.ts` already stores multi-file workspaces and `SubmissionRecord.filesSnapshot`.

---

## Section B — Implementation Classification

| Component / File | Classification | Evidence & Rationale |
|---|---|---|
| `src/lib/library/idbStore.ts` (`InstalledBookRecord.installedFromPackIds`, `deletePackAtomic`) | **Sound & Reusable** | Atomic multi-book/pack transactions, reference-counted pack ownership, zero book duplication. |
| `src/lib/packages/zipReader.ts`, `zipPackageLoader.ts`, `assetSecurity.ts` | **Sound & Reusable** | Secure ZIP reader, manifest/path validation, conflict plan (`attach-pack`), extensible for future archive consumers. |
| `src/lib/packages/lifecycle.ts`, `src/lib/packages/validator.ts` | **Sound & Reusable** | Enforces lifecycle order and human pedagogical verification gates cleanly. |
| `src/lib/workspace/workspaceStore.ts`, `src/types/workspace.ts` (`SubmissionRecord`) | **Sound & Reusable** | IndexedDB multi-file workspace, drafts, and `filesSnapshot` submission history already exist. |
| `src/lib/storage/learnerStore.ts` | **Sound & Reusable** | Versioned localStorage state with backup export/import; needs additive Pack/Project fields only. |
| `src/lib/packages/adapter.ts` | **Partially Implemented** | Separates `books` and `weeklyProblemsByBook`, but still flattens `capstoneMilestones` into one array (`adapter.ts:153`) and uses the first pack's `learningPath` (`learningPathWeeks`). |
| `src/lib/catalog/catalogService.ts` & `src/types/catalog.ts` | **Partially Implemented** | Supports `getDiscoverablePacks()` and `getPackMembershipByLifecycle()`, but lacks Pack-level competencies, standalone Project catalog entries, and Pack lifecycle rules aligned with `pack.json`. |
| `src/app/learning-paths/page.tsx` | **Partially Implemented** | Dynamically renders installed books and modules, but has no Pack-level role framing, cross-book progression, or Pack-level competency view. |
| `src/app/projects/page.tsx` | **Partially Implemented** | Supports per-book milestone tabs, but hardcodes display metadata for `'linux'` and `'python'` (`projects/page.tsx`) and only supports `BookProjectsFile` milestones rather than independent Projects. |
| `scripts/build-packages.ts` | **Incompatible / Single-Pack Assumed** | Hardcodes `PACK_DIR = 'content/packs/programming-foundations'` (`build-packages.ts`) and assumes a single bundled pack with `python` only. |
| `scripts/build-catalog.ts` | **Incompatible / Single-Pack Assumed** | Hardcodes `SUBJECT_DEFS`, `UPCOMING_ROADMAP_BOOKS`, and links `['python', 'linux', 'git', 'networking', 'cs']` into `programming-foundations` in code rather than reading canonical `pack.json`. |
| `content/packs/programming-foundations/pack.json` | **Incompatible / Single-Pack Assumed** | Only lists `python` in `books[]` and has a hardcoded 6-week Python+CS `learningPath` and `capstoneProjectPath` pointing inside `python-fundamentals`. |
| `src/components/library/BookshelfView.tsx` | **Partially Implemented** | Uses `ARCHIVED_OFFLINE_BOOK_IDS` (`cs`, `git`, `networking`) and filters `availablePackEntries` by `lifecycleStatus === 'published'`, while `programming-foundations` is `draft`. |
| **Pack Competency & Role Model** | **Missing** | `PackManifest` lacks structured `competencies[]`, `projects[]` (pack-level), `environmentRequirements[]`, and `professionalPractices[]`. |
| **Independent Project Entity & Rubric** | **Missing** | Projects exist only as `BookProjectsFile` (`milestones[]` with `bookId`). No standalone `ProjectManifest`, project ID, version, competencies, or submission/verification spec exists. |
| **Local-IDE Project ZIP Submission Pipeline** | **Missing** | `zipReader.ts` only accepts `pack.json` or `book.json`. There is no project ZIP submission validator, file-manifest matcher, or evaluation/recording flow for external local-IDE projects. |
| **Pack-Level Competence & Progress Aggregation** | **Missing** | Progress is tracked per chapter (`lessonProgress`) and per milestone (`capstoneMilestones`), with no Pack-level completion, competency coverage, or project evidence aggregation. |

---

## Section C — Architecture Gaps

### Gap 1 — Dual Source of Truth for Pack Membership (`pack.json` vs `build-catalog.ts`)
- **Observed:** `content/packs/programming-foundations/pack.json` declares only `python` in `books[]`. Meanwhile, `scripts/build-catalog.ts` hardcodes `['python', 'linux', 'git', 'networking', 'cs']` when emitting `content/catalog/packs/programming-foundations.json`.
- **Impact:** Canonical `pack.json` and the public catalog disagree on what books belong to `programming-foundations`. Any ZIP built from `pack.json` would not match the catalog's 5-book membership.

### Gap 2 — Single-Pack Assumptions in Build Scripts (`build-packages.ts` & `build-catalog.ts`)
- **Observed:** `scripts/build-packages.ts` hardcodes `PACK_DIR = 'content/packs/programming-foundations'` and `BUILTIN_PACK_BUNDLES_RAW` generation around a single pack. `scripts/build-catalog.ts` hardcodes `UPCOMING_ROADMAP_BOOKS` and `SUBJECT_DEFS` in TypeScript instead of discovering canonical `content/packs/*/pack.json` and `content/books/*/book.json` (or proposed book manifests).
- **Impact:** Adding a second pack (e.g., Backend Development or Infrastructure Engineering) or promoting `git`/`networking`/`cs` requires editing build-script constants instead of authoring canonical manifests.

### Gap 3 — `PackManifest` Lacks Role, Competency, Environment, and Pack-Project Fields
- **Observed:** `PackManifest` (`src/types/package.ts:290-312`) only models `books[]`, `learningPath[]` (`PackLearningWeek` with `csTopicNote`), and a single `capstoneProjectPath?`.
- **Impact:** A Pack cannot yet formally express role-level competencies, tool/environment requirements (e.g., WSL2, Python 3.12+, Git), professional practices, or Pack-level integrative projects.

### Gap 4 — `PackLearningWeek` Couples Pack Pacing to Legacy 6-Week CS Notes
- **Observed:** `PackLearningWeek` (`src/types/package.ts:282-288`) requires `csTopicNote: string` and flat `lessonIds[]`, and `adapter.ts` assumes a single `learningPathWeeks` array from `packs[0]`.
- **Impact:** Multi-book and multi-pack learning paths cannot represent cross-book stages cleanly without legacy CS-specific fields.

### Gap 5 — Projects Are Strictly Book-Scoped (`BookProjectsFile`) with Hardcoded UI Metadata
- **Observed:** `BookProjectsFile` (`src/types/package.ts:137-142`) has no project `id`, `slug`, `title`, `version`, `competencies`, or `submissionMode`; it is keyed only by `bookId`. `src/app/projects/page.tsx` hardcodes titles/descriptions for `'linux'` and `'python'`. `adapter.ts:153` still flattens `capstoneMilestones` across all books.
- **Impact:** Projects cannot exist independently of a single book, cannot be shared or referenced by a Pack as integrative capstones, and new books with projects require code changes in `projects/page.tsx`.

### Gap 6 — No Local-IDE Project Export or ZIP Submission Pipeline
- **Observed:** `zipPackageLoader.ts` only handles curriculum `pack.json` and `book.json`. `BookProjectsFile` milestones with `runtime: 'local-cli'` have `localCommands[]` and `filename`, but there is no starter-bundle ZIP export and no learner project ZIP upload/validation flow.
- **Impact:** Learners working in VS Code / WSL2 / local terminals cannot export a project brief/starter repo or submit a local project ZIP back into Engineering Lab for structural verification, rubric checks, and portfolio recording in `SubmissionRecord`.

### Gap 7 — No Pack-Level Lifecycle & Publication Gate Equivalent to Books
- **Observed:** `validator.ts` and `lifecycle.ts` enforce `pedagogicalVerification === 'verified'` for books before `published`, whereas `PackManifest` has `lifecycleStatus` with no pack-level readiness/integrity audit (e.g., checking whether required books are `published` before a Pack can be `published`).
- **Impact:** Risk of publishing a Pack whose required books are still `draft` or `proposed`, or keeping a Pack indefinitely in `draft` without clear promotion rules.

### Gap 8 — No Pack-Level Progress or Competence Aggregation
- **Observed:** `learnerStore.ts` tracks chapter mastery and milestone booleans (`capstoneMilestones`), and `installedBooks` tracks `installedFromPackIds`, but nothing computes Pack completion, required vs optional book readiness, competency attainment, or project submission status per Pack.

---

## Section D — Target Pack Architecture

### 1. Conceptual Entity Model

1. **Pack (`PackManifest`):** A role-oriented learning path (e.g., `programming-foundations`). Owns role metadata, target competencies, environment requirements, ordered book references (`bookId`, `versionConstraint`, `required`, `order`), cross-book progression stages, and references to integrative Pack Projects. **Never duplicates Book chapters.**
2. **Book (`BookManifest`):** An independent, versioned, self-contained course (e.g., `python`, `linux`, `git`). Owns modules, chapters, curriculum map, glossary, references, quality report, and optional book-internal labs/capstones. May be referenced by 0, 1, or N Packs.
3. **Chapter (`Chapter`):** A structured instructional unit inside a Book with explanation, internals, visualization, experiment, practice, troubleshooting, practical application, and assessment.
4. **Competency (`CompetencyDefinition`):** A measurable engineering capability declared by a Pack (and optionally mapped to Book `learningOutcomes` and Project `acceptanceCriteria`).
5. **Project (`ProjectManifest`):** An independent or Pack/Book-referenced practical engineering deliverable with stable `projectId`, `version`, `scope` (`'book' | 'pack' | 'standalone'`), `executionMode` (`'in-browser-pyodide' | 'local-ide-zip' | 'hybrid'`), `milestones[]`, starter files, and verification contract.
6. **PackMembership (`InstalledBookRecord.installedFromPackIds` + `InstalledPackRecord.bookIds`):** Many-to-many link in IndexedDB allowing shared Books to be installed once and retained safely when one Pack is removed.
7. **PackProgress & ProjectSubmission:** Derived progress across a Pack's required books, competencies, and `SubmissionRecord` entries (including local-IDE ZIP snapshots/verification results).

### 2. Entity Relationship Diagram

```mermaid
erDiagram
    PACK ||--o{ PACK_BOOK_REF : "references"
    BOOK ||--o{ PACK_BOOK_REF : "included in"
    PACK ||--o{ COMPETENCY : "defines"
    PACK ||--o{ PACK_PROJECT_REF : "requires or recommends"
    BOOK ||--|{ MODULE : "organizes"
    BOOK ||--|{ CHAPTER : "contains"
    BOOK ||--o{ PROJECT : "may include book capstone"
    PROJECT ||--|{ MILESTONE : "composed of"
    PROJECT ||--o{ PROJECT_SUBMISSION : "receives"
    COMPETENCY }o--o{ LEARNING_OBJECTIVE : "mapped to"
    LEARNER_STATE ||--o{ CHAPTER_PROGRESS : "tracks"
    LEARNER_STATE ||--o{ PROJECT_SUBMISSION : "records"
```

### 3. End-to-End Data Flow

```mermaid
flowchart LR
    A["Canonical Source (content/packs, content/books, content/projects)"] --> B["Schema & Lifecycle Validator"]
    B --> C["Package & Catalog Builder (build-packages, build-catalog)"]
    C --> D["Public Catalog (content/catalog + public/packages/*.zip)"]
    D --> E["Bookshelf / ZIP Installer (zipPackageLoader + idbStore)"]
    E --> F["Local Library (IndexedDB: installed_books shared across packs)"]
    F --> G["Curriculum Engine Adapter (Packs, Books, Learning Paths, Projects)"]
    G --> H["Learner Workspace (Pyodide CodeLab OR Local-IDE ZIP Export/Import)"]
    H --> I["Local Persistence (learnerStore + workspaceStore SubmissionRecord)"]
```

### 4. How Books Stay Reusable Across Multiple Packs

- Canonical books live in `content/books/<book-slug>/` and are never nested inside `content/packs/<pack-slug>/`.
- `PackManifest.books[]` stores `{ bookId, slug, path, versionConstraint, required, order }`.
- In IndexedDB (`engineering-lab-library-v1`), `installed_books` is keyed by `bookId`. Installing Pack A and Pack B that both reference `linux` stores `linux` **once** and appends both pack IDs to `installedFromPackIds`.
- Removing Pack A via `deletePackAtomic(packId, { removeUnsharedBooks: true })` removes `packId` from `installedFromPackIds` and only deletes `linux` if `installedFromPackIds` becomes empty.

### 5. Pack-Level Projects vs Book-Level Exercises & Local-IDE ZIP Submissions

- **Book-Level Exercises & Book Capstones:** Reinforce a single subject (e.g., Python file handling or Linux service diagnostics) inside `CodeLab` / `pyodide` or guided CLI instructions.
- **Pack-Level Projects:** Synthesize multiple books in a Pack (e.g., Python + Linux + Git + Networking) into a realistic engineering deliverable.
- **Local-IDE ZIP Submission Flow:**
  1. Learner downloads a generated **Project Starter ZIP** (containing `project-manifest.json`, `README.md`, starter files, and test/check scripts) to work in VS Code / WSL2 / local terminal.
  2. Learner packages their completed directory as a `.zip` and uploads it in Engineering Lab's Project Workspace.
  3. A dedicated **Project Submission ZIP Reader** (reusing `zipReader.ts` security limits and path/size/extension guards, without requiring `book.json`/`pack.json`) validates expected file structure, size limits, and optional deterministic checks, then records a `SubmissionRecord` (with `filesSnapshot` of text files, timestamp, attempt number, and checklist/verification status) in `workspaceStore`.

---

## Section E — Source-of-Truth Rules

To eliminate dual sources of truth, every layer has exactly one authoritative owner:

| Data Domain | Single Source of Truth | Derived / Cached Artifacts (Never Edited Manually) |
|---|---|---|
| **Pack Definitions & Membership** | `content/packs/<pack-slug>/pack.json` | `content/catalog/packs/*.json`, `content/generated/bundle.ts`, `public/packages/*.zip` |
| **Book Content & Lifecycle** | `content/books/<book-slug>/book.json` + `quality-report.json` + `chapters/*.json` | `content/catalog/books/*.json`, `content/generated/bundle.ts`, `content/generated/assets.ts` |
| **Upcoming (`proposed`) Book Metadata** | Canonical `book.json` + `quality-report.json` under `content/books/` (or `content/proposed/`), not hardcoded arrays in `scripts/` | `content/catalog/books/*.json`, `content/catalog/catalog-manifest.json` |
| **Projects (Book or Pack)** | Canonical `project.json` (or `projects/*.json`) referenced by `book.json` / `pack.json` | Catalog project summaries, Project Starter ZIPs |
| **Installed Library State** | Browser IndexedDB `engineering-lab-library-v1` (`installed_books`, `installed_packs`, `book_packages`, `book_assets`) | In-memory `CurriculumEngineData` built by `adapter.ts` |
| **Learner Progress & Submissions** | `localStorage` (`engineering-lab-learner-state-v1`) + IndexedDB (`engineering-lab-learner-workspace`) | Dashboard metrics, Pack progress views, Revision Queue |

**Non-negotiable rule:** `scripts/build-catalog.ts` and `scripts/build-packages.ts` must **read** canonical manifests rather than maintaining hardcoded book lists (`UPCOMING_ROADMAP_BOOKS`, `SUBJECT_DEFS`) or hardcoded pack-to-book membership arrays.

---

## Section F — Migration & Compatibility

1. **Preserving `python`, `linux`, `git`, `networking`, `cs`, and `programming-foundations`:**
   - Existing `bookId` values (`python`, `linux`, `git`, `networking`, `cs`) and `packId` (`programming-foundations`) remain unchanged.
   - `python` (`pyf-01`..`pyf-21`) and `linux` (`lin-01`..`lin-12`) remain `published` and pedagogically `verified`.
   - `git`, `networking`, `cs` remain `proposed` until each completes its own curriculum authoring and review.
2. **Schema Forward Compatibility (`schemaVersion: "1.0.0"` → `"1.1.0"` or additive optional fields):**
   - All new `PackManifest` fields (`competencies?`, `environmentRequirements?`, `projects?`, `progressionStages?`) and `ProjectManifest` fields must be **additive/optional** in `v1.x` or handled by `migratePackageSchema()` (`src/lib/packages/schemas.ts:476-503`) so existing `1.0.0` `python` and `linux` ZIPs continue to validate and install without modification.
3. **Learner Progress & Workspace Key Compatibility:**
   - `lessonProgress[chapterId]` (`pyf-*`, `lin-*`), `notes`, `bookmarks`, and `difficultTopics` stay keyed by stable `chapterId` / `bookId`.
   - `getMilestoneStorageKey(bookId, milestoneId)` (`python` -> `m1..m8`, `linux` -> `linux:m1..linux:m8`) in `src/app/projects/page.tsx` must be preserved so existing `capstoneMilestones`, `editor_drafts`, and `submissions` in IndexedDB never orphan.
4. **Learning Paths Continuity:**
   - `/learning-paths` continues deriving dynamic progression from `installedEngine.books` when no Pack manifest is installed, and layers Pack-level role framing and cross-book order on top when a Pack is installed.
