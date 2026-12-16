# Engineering Lab — Pack Architecture Specification (v1.x)

## 1. Core Architectural Principles

1. **Pack = Professional Learning Path:** A Pack (`content/packs/<slug>/pack.json`) organizes Books, Competencies, Projects, prerequisites, environment requirements, professional practices, and progression stages around a role or coherent learning journey.
2. **Book = Independent Course:** A Book (`content/books/<slug>/book.json`) is independently authored, versioned, validated, distributed, and installed. Books never depend on Packs and are never duplicated when shared across multiple Packs.
3. **Project = First-Class Practical Artifact:** A Project (`content/projects/<slug>.json`) has its own identity, version, execution mode, milestones, starter files, rubric, and submission requirements, and may be referenced by Books or Packs.
4. **Competency = Demonstrable Ability:** A Competency (`content/competencies/competencies.json`) is reusable across Books, Projects, and Packs, and is only achieved through verifiable assessment or submission evidence.
5. **Learning Path = Active Installed Environment:** The learner's `/learning-paths` view is dynamically derived from installed Books and installed Packs in IndexedDB, never from hardcoded Pack constants or unmaterialized catalog entries.

---

## 2. Canonical Data & Ownership Model

```mermaid
erDiagram
    PACK ||--o{ PACK_BOOK_REF : "references"
    BOOK ||--o{ PACK_BOOK_REF : "included in"
    PACK ||--o{ COMPETENCY : "targets"
    PACK ||--o{ PACK_PROJECT_REF : "references"
    BOOK ||--|{ CHAPTER : "contains"
    BOOK ||--o{ PROJECT : "may reference"
    PROJECT ||--|{ MILESTONE : "contains"
    PROJECT ||--o{ PROJECT_SUBMISSION : "receives"
    COMPETENCY }o--o{ EVIDENCE : "verified by"
```

### Source-of-Truth Rules

| Domain | Authoritative Source | Derived Output |
|---|---|---|
| Packs & Membership | `content/packs/<slug>/pack.json` | `content/catalog/packs/*.json`, `dist/packages/*.zip` |
| Materialized Books | `content/books/<slug>/book.json` + `quality-report.json` | `content/catalog/books/*.json`, `content/generated/bundle.ts` |
| Proposed Roadmap Books | `content/proposed/books.json` & `content/proposed/subjects.json` | `content/catalog/books/*.json` (`publicationStatus: "proposed"`) |
| Independent Projects | `content/projects/*.json` | `content/generated/projects.ts` |
| Competencies | `content/competencies/competencies.json` | `content/generated/projects.ts` |
| Installed Library | IndexedDB `engineering-lab-library-v1` | In-memory `CurriculumEngineData` |
| Learner Progress & Submissions | `localStorage` (`engineering-lab-learner-state-v1`) + IndexedDB `engineering-lab-learner-workspace` | Dashboard, Learning Paths, Revision Queue |

---

## 3. Lifecycle, Versioning & Dependency Graph

- **Lifecycle States (`ContentLifecycleStatus`):** `proposed` → `draft` → `reviewed` → `verified` → `published`.
- **Pedagogical Gate:** `auditBookLifecycle` blocks `verified` and `published` unless `pedagogicalVerification === 'verified'` and `reviewedBy` is recorded.
- **Proposed Books in Expanding Packs:** A Pack may list upcoming books with `lifecycleHint: "proposed"`. `loadPackFromDirectory`, `validatePackBundle`, `zipPackageLoader`, and `libraryService.installPack` skip unmaterialized `proposed` entries during installation while exposing them as non-downloadable upcoming entries in the public catalog.
- **Dependency Graph Validation (`src/lib/packages/dependencyGraph.ts`):** Validates Book→Book, Competency→Competency, Project→Book/Competency/Project, and Pack→Pack/Book/Competency/Project references for missing IDs, circular dependencies, SemVer incompatibilities (`^`, `~`, `>=`, exact), and impossible prerequisite chains.

---

## 4. Shared Multi-Pack Installation & Removal

- `InstalledBookRecord.installedFromPackIds` tracks all Packs that installed or attached a Book.
- Installing a second Pack that shares an already-installed Book attaches the Pack ID (`attach-pack`) without duplicating `book_packages` or `book_assets`.
- `deletePackAtomic(packId, { removeUnsharedBooks: true })` removes `packId` from `installedFromPackIds` and only deletes a Book when no remaining Pack owns it. Learner progress and workspace data are never deleted on uninstall.
