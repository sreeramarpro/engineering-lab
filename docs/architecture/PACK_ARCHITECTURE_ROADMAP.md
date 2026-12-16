# Engineering Lab — Pack Architecture Implementation Roadmap

**Companion to:** [PACK_ARCHITECTURE_AUDIT.md](./PACK_ARCHITECTURE_AUDIT.md)  
**Status:** Phases 1–9 Implemented & Verified (see [PACK_ARCHITECTURE_IMPLEMENTATION_REPORT.md](../audit/PACK_ARCHITECTURE_IMPLEMENTATION_REPORT.md))  
**Constraint:** Dependency-aware phased plan. No phase alters existing `python` or `linux` content or resets learner progress.

---

## Dependency Overview

```mermaid
flowchart TD
    P1["Phase 1: Canonical Pack & Book Schema Formalization"] --> P2["Phase 2: Canonical programming-foundations Alignment & Build Pipeline"]
    P2 --> P3["Phase 3: Lifecycle & Catalog Pack Publication Rules"]
    P2 --> P4["Phase 4: Shared Multi-Pack Library & Bookshelf Experience"]
    P3 --> P5["Phase 5: Pack-Aware Learning Paths & Role Progression"]
    P4 --> P5
    P1 --> P6["Phase 6: Independent Project Model & Project Catalog"]
    P6 --> P7["Phase 7: Local-IDE Project Export & ZIP Submission Pipeline"]
    P5 --> P8["Phase 8: Pack-Level Competence & Progress Aggregation"]
    P6 --> P8
    P7 --> P8
    P8 --> P9["Phase 9: End-to-End Verification & Migration Tests"]
```

---

## Phase 1 — Canonical Pack & Book Schema Formalization

- **Objective:** Extend `PackManifest`, `PackManifestSchema`, and `ProjectManifest` types/schemas additively (`v1.x` backward-compatible) to support role competencies, environment requirements, professional practices, cross-book progression stages, and project references without breaking existing `1.0.0` packages.
- **Existing components to reuse:**
  - `src/types/package.ts` (`PackManifest`, `BookManifest`, `LearningObjective`)
  - `src/lib/packages/schemas.ts` (`PackManifestSchema`, `BookProjectsFileSchema`, `migratePackageSchema`)
  - `src/lib/packages/validator.ts` (`validatePackBundle`)
- **Required changes:**
  - Add optional `competencies?`, `environmentRequirements?`, `professionalPractices?`, `progressionStages?`, and `projectRefs?` to `PackManifest` / `PackManifestSchema`.
  - Keep legacy `learningPath` (`PackLearningWeek`) optional/supported for backward compatibility.
  - Define an additive `ProjectManifest` / `ProjectManifestSchema` (`projectId`, `slug`, `title`, `version`, `scope`, `executionMode`, `competencies`, `milestones`).
- **Dependencies:** None (foundation phase).
- **Risks:** Breaking existing `1.0.0` ZIP validation if new fields are marked required instead of optional.
- **Acceptance criteria:** All existing `python`, `linux`, and `programming-foundations` manifests pass schema validation unchanged; new optional fields validate strictly when present.
- **Tests required:** Unit tests in `tests/` validating `1.0.0` backward compatibility and invalid/valid extended `PackManifest` and `ProjectManifest` payloads.

---

## Phase 2 — Canonical `programming-foundations` Pack Alignment & Build Pipeline

- **Objective:** Eliminate the dual source of truth between `content/packs/programming-foundations/pack.json` and `scripts/build-catalog.ts` / `scripts/build-packages.ts` so `pack.json` is the single canonical source of pack membership and metadata.
- **Existing components to reuse:**
  - `content/packs/programming-foundations/pack.json`
  - `scripts/build-packages.ts`
  - `scripts/build-catalog.ts`
- **Required changes:**
  - Update `content/packs/programming-foundations/pack.json` to reference all 5 intended books (`python`, `linux`, `git`, `networking`, `cs`) with accurate `order`, `required`, and `versionConstraint` (and `proposed` metadata where applicable).
  - Refactor `scripts/build-packages.ts` to discover packs under `content/packs/*/pack.json` instead of hardcoding `PACK_DIR`, and handle `proposed` vs `published` book inclusion cleanly.
  - Refactor `scripts/build-catalog.ts` to read pack membership from canonical `pack.json` files and book metadata from canonical manifests rather than hardcoded `UPCOMING_ROADMAP_BOOKS` / `SUBJECT_DEFS`.
- **Dependencies:** Phase 1.
- **Risks:** `build-packages.ts` failing if a pack references a `proposed` book whose directory only contains a lightweight manifest rather than full chapters.
- **Acceptance criteria:** Running `npm run build:packages` and `npm run build:catalog` produces identical pack membership derived solely from `content/packs/programming-foundations/pack.json`.
- **Tests required:** Script/integration tests verifying canonical `pack.json` membership matches emitted `content/catalog/packs/programming-foundations.json`.

---

## Phase 3 — Lifecycle & Catalog Pack Publication Rules

- **Objective:** Formalize pack-level lifecycle validation (`validatePackLifecycle`) and catalog publication rules so packs can be `draft` (expanding), `verified`, or `published` based on verifiable rules rather than ad-hoc flags.
- **Existing components to reuse:**
  - `src/lib/packages/lifecycle.ts` (`auditBookLifecycle`, `validateLifecycleTransition`)
  - `src/lib/catalog/catalogService.ts` (`getDiscoverablePacks`, `getPackMembershipByLifecycle`)
  - `src/lib/catalog/schemas.ts` (`CatalogPackEntrySchema`)
- **Required changes:**
  - Add `auditPackLifecycle()` in `lifecycle.ts`: a `published` pack must have at least one `published` required book, valid version constraints, and no broken book references; an expanding pack with `proposed` books may remain `draft` or explicitly mark optional/future books.
  - Ensure `catalogService.ts` derives pack download availability and membership counts strictly from validated catalog manifests.
- **Dependencies:** Phase 2.
- **Risks:** Blocking valid expanding packs if `proposed` future books prevent a pack from ever reaching `published` when its core books are ready.
- **Acceptance criteria:** `validate:curriculum` audits both books and packs; pack lifecycle rules distinguish `required` vs `optional`/roadmap books cleanly.
- **Tests required:** Lifecycle unit tests for pack promotion rules (e.g., blocking `published` pack with `draft` required books; allowing expanding optional/roadmap books).

---

## Phase 4 — Shared Multi-Pack Library & Bookshelf Experience

- **Objective:** Expose multi-pack book sharing cleanly in `BookshelfView` and `LibraryContext`, allowing learners to install Packs, install standalone Books, attach shared Books across Packs without duplication, and remove Packs safely.
- **Existing components to reuse:**
  - `src/lib/library/idbStore.ts` (`InstalledBookRecord.installedFromPackIds`, `deletePackAtomic`)
  - `src/lib/library/libraryService.ts` (`installPack`, `installStagedPackage`, `removePack`)
  - `src/components/library/BookshelfView.tsx`
- **Required changes:**
  - Remove hardcoded `ARCHIVED_OFFLINE_BOOK_IDS` filtering in `BookshelfView.tsx` in favor of lifecycle/catalog-driven status.
  - Surface Pack installation & removal UI in Bookshelf with clear shared-book preservation messaging (`removeUnsharedBooks`).
  - Surface multi-pack membership tags on installed books (e.g., `installedFromPackIds`).
- **Dependencies:** Phase 2.
- **Risks:** Accidentally deleting a shared book when uninstalling one pack if `installedFromPackIds` is out of sync.
- **Acceptance criteria:** Installing two packs that share `linux` stores one copy of `linux` in IndexedDB; removing one pack preserves `linux` for the second pack.
- **Tests required:** IndexedDB / `libraryService` tests covering shared-book installation, `attach-pack`, and `removePack({ removeUnsharedBooks: true })`.

---

## Phase 5 — Pack-Aware Learning Paths & Role Progression

- **Objective:** Upgrade `/learning-paths` and `adapter.ts` so learners see both their installed standalone Books and Pack-level role progression (which books are installed, which are next, and cross-book prerequisites).
- **Existing components to reuse:**
  - `src/app/learning-paths/page.tsx`
  - `src/lib/packages/adapter.ts` (`buildEngineDataFromBooks`)
- **Required changes:**
  - Update `adapter.ts` to preserve per-pack progression stages alongside `books[]` instead of collapsing to `packs[0]?.learningPath`.
  - Update `/learning-paths` to render Pack-level role context when a Pack is installed, while preserving the current dynamic Book-level path for standalone books and empty-state guidance when 0 books are installed.
- **Dependencies:** Phase 3, Phase 4.
- **Risks:** Overcomplicating `/learning-paths` for learners who only installed a single standalone book.
- **Acceptance criteria:** Standalone book learners see their clean dynamic book path; Pack learners see cross-book stages and role competencies.
- **Tests required:** Component/integration tests for `/learning-paths` with 0 books, 1 standalone book, and an installed multi-book Pack.

---

## Phase 6 — Independent Project Model & Project Catalog

- **Objective:** Decouple Projects from hardcoded `bookId` switch logic in `src/app/projects/page.tsx` and `adapter.ts`, enabling both Book capstones and Pack-level integrative projects to be described declaratively.
- **Existing components to reuse:**
  - `src/app/projects/page.tsx` (`getMilestoneStorageKey`, `CodeLab` integration)
  - `src/lib/packages/adapter.ts`
  - `src/types/package.ts` (`CapstoneMilestone`, `BookProjectsFile`)
- **Required changes:**
  - Replace hardcoded `'linux'` / `'python'` metadata in `projects/page.tsx` with manifest-driven project metadata (`title`, `summary`, `scope`, `executionMode`, `milestones`).
  - Stop flattening `capstoneMilestones` across books in `adapter.ts`; expose `projectsByBook` and `packProjects` cleanly while keeping `capstoneMilestones` as a backward-compatible view if needed.
- **Dependencies:** Phase 1.
- **Risks:** Regressing existing `m1..m8` (`python`) and `linux:m1..linux:m8` workspace/learner storage keys.
- **Acceptance criteria:** Existing Python and Linux capstones render identically with preserved storage keys; new projects require zero UI code edits.
- **Tests required:** Unit tests for `getMilestoneStorageKey` preservation and `adapter.ts` project grouping.

---

## Phase 7 — Local-IDE Project Export & ZIP Submission Pipeline

- **Objective:** Allow learners to download starter project ZIPs for local IDE/WSL2 work and upload completed project `.zip` archives for structural validation, deterministic verification, and local portfolio recording.
- **Existing components to reuse:**
  - `src/lib/packages/zipReader.ts` (security limits, path normalization, CRC32, bomb protection)
  - `src/lib/workspace/workspaceStore.ts` (`SubmissionRecord` with `filesSnapshot`, `passed`, `feedback`, `attemptNumber`)
- **Required changes:**
  - Add a **Project Starter ZIP exporter** for `local-ide-zip` / `hybrid` projects (bundling `README.md`, starter files, and acceptance checklist).
  - Add a **Project Submission ZIP validator** built on `readAndValidateZipArchive` (`zipReader.ts`) that validates expected entry paths, size/extension safety, and required deliverables without requiring `book.json` or `pack.json`.
  - Record validated submissions in `workspaceStore.recordSubmission()` with `filesSnapshot` and verification summary.
- **Dependencies:** Phase 6.
- **Risks:** Oversized ZIPs (e.g., `node_modules` or `.venv` accidentally zipped by learner) hitting `ARCHIVE_TOO_LARGE` without actionable user error messages.
- **Acceptance criteria:** Learner can export a starter ZIP, upload a completed project ZIP, see clear validation/checklist feedback, and inspect saved submission snapshots across reloads.
- **Tests required:** Unit and adversarial ZIP tests (oversized archives, path traversal, `.venv`/binary rejection, valid project submission recording).

---

## Phase 8 — Pack-Level Competence & Progress Aggregation

- **Objective:** Aggregate chapter mastery, exercise completion, and project submissions into Pack-level competence and progress views without altering raw `learnerStore` truth.
- **Existing components to reuse:**
  - `src/lib/storage/learnerStore.ts`
  - `src/lib/workspace/workspaceStore.ts`
  - `src/context/LearnerContext.tsx`
- **Required changes:**
  - Add pure selector/aggregation helpers computing Pack progress (% required books mastered, competency coverage, project submission status).
  - Surface Pack progress summaries on Dashboard and Pack detail views.
- **Dependencies:** Phase 5, Phase 6, Phase 7.
- **Risks:** Misleading completion percentages if optional or `proposed` books are counted against a learner's Pack progress.
- **Acceptance criteria:** Pack progress distinguishes **available/installed** vs **upcoming/unreleased** books and reflects real chapter mastery and project submissions.
- **Tests required:** Pure aggregation unit tests covering partial installs, shared books, and completed capstones.

---

## Phase 9 — End-to-End Verification & Migration Tests

- **Objective:** Verify the complete Pack architecture end-to-end across schema validation, catalog generation, browser ZIP installation, shared-book removal, local-IDE project submission, and legacy learner-state migration.
- **Existing components to reuse:**
  - `tests/m6-hardening.test.ts` and existing Vitest/Playwright setup
- **Required changes:**
  - Add migration fixture tests using existing `python` (`pyf-*`), `linux` (`lin-*`), `m1..m8`, and `linux:m1..linux:m8` learner states.
  - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate:curriculum`, `npm run build:packages`, `npm run build:catalog`, and `npm run build`.
- **Dependencies:** Phases 1–8.
- **Risks:** None (verification gate).
- **Acceptance criteria:** All automated checks and browser E2E flows pass with zero data loss for legacy learner fixtures.
- **Tests required:** Full regression suite + disposable-profile browser E2E test.

---

## Recommended Smallest Useful Next Implementation Milestone

**Milestone PA-1: Phases 1 + 2 (Canonical Pack Schema Formalization & `programming-foundations` Source-of-Truth Alignment)**

- **Why this is the smallest useful milestone:**
  - It fixes the most immediate architectural defect (the dual source of truth between `content/packs/programming-foundations/pack.json` and `scripts/build-catalog.ts`) and puts the additive `PackManifest` / `ProjectManifest` contract in place.
  - It requires zero UI rewrites, zero IndexedDB migrations, and preserves 100% of existing `python` and `linux` functionality while unblocking all downstream Pack phases (Phases 3–8).
