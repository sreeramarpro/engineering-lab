# Engineering Lab — Curriculum Package Specification (Schema v1.0.0)

## 1. Purpose & Architecture

Engineering Lab separates the **learning application (the library & reader)** from **curriculum packages (the books & packs)**.

- The application runs entirely client-side / locally in the browser with no user accounts, no application backend, no cloud database, and no cloud progress sync.
- Educational material is organized into standalone, versioned, declarative JSON packages that pass runtime schema and referential-integrity validation before entering the reader.
- **No imported package may execute arbitrary JavaScript or inject React components.** Interactive behavior (e.g., visual simulations or sandboxed Python execution) is invoked strictly by referencing **registered declarative runtime/visualization IDs** or local static assets.

---

## 2. Three-Level Content Hierarchy

1. **Pack (`pack.json`)**
   - A distributable collection of books curated for a learning goal (for example, `programming-foundations`).
   - References books by `(bookId, path, versionConstraint)` rather than duplicating book chapters inside the pack manifest.
   - Enables the same book (for example, `linux-fundamentals`) to appear in both `Programming Foundations Pack` and a future `DevOps Foundations Pack` with zero duplication.
   - Optionally defines cross-book weekly schedules (`learningPath`) and capstone project definitions (`projects`).

2. **Book (`book.json`)**
   - An independently installable, self-contained subject with its own chapters, learning outcomes, curriculum map, projects, glossary, references, and quality metadata.
   - Identified globally by a stable unique `id` (e.g., `python`, `linux`, `git`, `networking`, `cs`) and human-readable `slug`.

3. **Chapter (`chapters/*.json`)**
   - A structured learning unit within a book (mapped 1:1 to a lesson in the reader).
   - Preserves the full Engineering Lab instructional flow:
     - **A. Introduction** (`objectives`, `prerequisiteConcepts`, `estimatedMinutes`, `shortDescription`)
     - **B. Explanation** (overview, why it exists, problem it solves, term definitions, real-world examples, code examples, command breakdowns, misconceptions / troubleshooting)
     - **C. Internals** (`internals`: summary, step-by-step execution/memory mechanisms, deep-dive note)
     - **D. Visual Exploration** (`visualization`: registered `visualizationId` + description + "what you are seeing", plus optional declarative `assets`)
     - **E. Experiment** (`experiment`: sandboxed runtime guide, starter code, local terminal workflow, suggested tweaks)
     - **F. Practice** (`practice`: staged-hint exercises — MCQ, output prediction, fill-in-code, debugging, coding)
     - **G. Practical Application** (`practicalApplication`: real-world engineering scenarios)
     - **H. Completion Assessment** (`assessment`: check questions + mastery coding/CLI challenge)

---

## 3. Package Schema Versioning vs Content Versioning

Engineering Lab strictly distinguishes **Package Schema Version** from **Content Version**:

| Concept | Field | Governs | When It Changes |
|---|---|---|---|
| **Package Schema Version** | `schemaVersion` (e.g., `"1.0.0"`) | Structural JSON shape, required keys, validation rules, and reader compatibility. | Incremented only when JSON format fields, enum values, or contract rules change. |
| **Pack Content Version** | `packageVersion` (e.g., `"1.0.0"`) | Curated pack metadata, book selection, and week pacing. | Incremented when pack authors add/remove books or adjust pack pacing. |
| **Book Content Version** | `contentVersion` (e.g., `"1.0.0"`) | Educational prose, examples, exercises, hints, assets, and quality sign-offs inside a book. | Incremented when book authors fix typos, improve explanations, or update exercises. |

### Schema Migration Policy

- All packages declare `schemaVersion` using SemVer (`MAJOR.MINOR.PATCH`).
- Currently supported schema major version: **`1`** (`1.0.0` – `1.x.x`), plus built-in migration from legacy **`0.9.x`** draft manifests via `migratePackageSchema()`.
- Packages carrying an unsupported major version (e.g., `2.0.0` or `99.0.0`) are rejected with an explicit diagnostic error rather than silently coerced.
- Legacy learner progress keys (`lessonProgress[chapterId]`, `capstoneMilestones[id]`, `csProblemResults[id]`) remain tied to stable `book.id` and `chapter.id` identifiers so schema or content upgrades never reset learner progress.

---

## 4. Standard Package Directory Format

### Multi-Pack Workspace Layout (Shared Canonical Books)

```text
content/
  packs/
    programming-foundations/
      pack.json
  books/
    python-fundamentals/
      book.json
      curriculum-map.json
      glossary.json
      references.json
      quality-report.json
      chapters/
        01-py-01-variables-types.json
        ...
      projects/
        capstone-personal-data-collector.json
      assets/
        ...
    linux-fundamentals/
      book.json
      curriculum-map.json
      glossary.json
      references.json
      quality-report.json
      chapters/
        ...
      assets/
        ...
    git-and-github/
      ...
    networking-fundamentals/
      ...
    computer-science-fundamentals/
      ...
      projects/
        weekly-cs-problems.json
```

### Self-Contained Distributable Pack Layout

When distributed as a standalone bundle, a pack may also colocate its referenced books directly under `<pack-root>/books/<book-slug>/` (e.g. `./books/python-fundamentals`), resolved relative to `pack.json`. Both layouts resolve cleanly without absolute filesystem paths.

For ZIP packaging and browser offline extraction rules, security caps, and reproducible build instructions (`npm run build:packages`), see [ZIP_INSTALLER_AND_SECURITY.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/ZIP_INSTALLER_AND_SECURITY.md).

---

## 5. Safe Relative Asset Referencing

All asset references (`AssetReference`) and internal file links (`book.json`, `chapters/*.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`) **must use safe relative POSIX paths**:

- **Allowed**: `chapters/01-py-01-variables-types.json`, `assets/diagrams/tcp-handshake.svg`, `../../books/linux-fundamentals` (only for pack-to-book pointers when shared across packs).
- **Rejected by validator**:
  - Leading `/` or `\` (absolute Unix/UNC paths)
  - Windows drive letters (`C:\...`, `D:/...`)
  - URL schemes (`http://`, `https://`, `file://`, `javascript:`, `data:`) in `relativePath` (external reading links belong in `references.json` with validated `https://` URLs, never `AssetReference.relativePath`)
  - Directory traversal (`..`) inside book-internal `assets/`, `chapters/`, `projects/`, `glossaryPath`, `curriculumMapPath`, or `qualityReportPath`.

---

## 6. Educational Quality & Content Lifecycle

Each book ships a `curriculum-map.json` and `quality-report.json` enabling independent editorial and pedagogical review:

- **Curriculum Map (`curriculum-map.json`)**:
  - Subject-wide learning outcomes (`LearningObjective` with Bloom level and mapped `assessedBy` IDs)
  - Cross-book prerequisites & intra-book concept dependency DAG (`conceptDependencies`)
  - Chapter outcome mappings & assessment coverage summary
  - Practical competency requirements and mastery completion criteria
- **Content Lifecycle Statuses**:
  - `draft` — Initial authoring or automated structural migration; schema-valid does **not** imply pedagogically verified.
  - `reviewed` — Technical accuracy and prerequisite ordering reviewed by an engineer/editor.
  - `verified` — All code examples, test harnesses, exercises, and learning outcomes verified against target runtimes.
  - `published` — Released for general learner distribution inside packs.

> **Important policy**: Automated migration tools must assign `draft` (or preserve an explicit prior status) — passing technical Zod validation never auto-promotes content to `verified`.

---

## 7. Security Boundaries for Imported Packages

1. Strict Zod runtime validation with explicit schema version enforcement before package registration.
2. Visualization rendering accepts only a `visualization.id` string looked up in an explicit built-in component registry (`REGISTERED_VISUALIZATIONS`), falling back cleanly to a declarative diagram/text panel when an ID is unknown.
3. Code execution runs only in the existing sandboxed Pyodide Web Worker (`pyodide`) or displays non-executing local CLI instructions (`wsl-local`, `git-sim`, `network-sim`, `declarative`).
4. No `eval`, `new Function`, dynamic script URLs, or untrusted HTML injection from package JSON.
