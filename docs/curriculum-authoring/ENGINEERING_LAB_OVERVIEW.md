# Engineering Lab — Overview for Curriculum Authors

## 1. What Engineering Lab Is

**Engineering Lab** is a local-first, text-first interactive engineering education platform and reader.

Unlike video-based course sites or generic Learning Management Systems, Engineering Lab combines:
- Deep first-principles technical textbooks.
- Explicit step-by-step internal execution models.
- Interactive visualizations and offline vector/image diagrams.
- Live coding experiments (in-browser via Pyodide Web Worker + local Windows/WSL2 terminal workflows).
- Progressive practice exercises and mastery assessments with staged hints.
- Browser-local persistence (`IndexedDB` for installed curriculum packages, `localStorage` for learner progress, notes, bookmarks, drafts, and mastery).

There are **no user accounts, no cloud LMS database, no mandatory video lectures, and no execution of arbitrary JavaScript from imported books**.

---

## 2. Intended Learners

Engineering Lab is designed for serious self-directed learners—especially engineering students and early-career developers preparing for real technical independence.

Assume learners:
- Have light prior coding exposure or basic computer literacy, not production systems mastery.
- Typically develop on Windows + VS Code, Python 3.14, and Ubuntu via WSL2 (or standard Unix/macOS terminals).
- Want to understand *how software and operating systems actually work beneath abstractions*, not merely copy recipes.
- Prefer dense, lucid prose paired with experiments over talking-head videos.

Never assume a reader already knows an engineering term that has not been defined in a prerequisite chapter or the current lesson's definitions/glossary.

---

## 3. Core Learning Philosophy

Every concept and chapter follows a consistent causal progression:

1. **What is this concept?** Define it cleanly in plain engineering language.
2. **Why does it exist?** What historical or systems constraint forced engineers to invent it?
3. **What problem does it solve?** Contrast life *with* the abstraction vs. *without* it.
4. **How does it work internally?** Trace memory, processes, packets, files, AST/bytecode, or state transitions step by step.
5. **What happens when we use it?** Show concrete code/commands and inspect side effects.
6. **How does it connect to other concepts?** Link upstream prerequisites and sibling subjects (e.g., Python dictionaries ↔ CS hash tables ↔ HTTP JSON parsing).
7. **Where is it used in real engineering?** Show real production roles and failure modes.
8. **Can the learner experiment safely?** Give small runnable labs + suggested tweaks + real local workflow instructions.
9. **Can the learner prove independent mastery?** Require synthesis through diagnostic questions and implementation challenges rather than passive page views.

---

## 4. Three-Level Content Hierarchy (`Pack → Book → Chapter`)

```text
Pack (pack.json)                ── Curated collection of books + weekly roadmap + optional capstone
  └── Book (book.json)          ── Self-contained installable subject (modules, map, chapters, glossary, refs)
        └── Chapter (*.json)    ── Individual lesson unit mapped 1:1 to LessonView in the reader
```

- **Pack**: Bundles books by reference (`bookId`, `slug`, relative `path`, `versionConstraint`, `order`). Multiple packs can share the same canonical book without duplicating chapters.
- **Book**: An independently installable, reusable subject (for example, `python`, `linux`, `git`, `networking`, `cs`, or a new book such as `sql-databases`). Contains `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`, chapters, optional projects/weekly problems, and safe static `assets/`.
- **Chapter**: The atomic lesson taught in Engineering Lab, structured across Sections **A–H** (plus troubleshooting).

---

## 5. How Curriculum Is Consumed by the Application

1. Authors produce declarative JSON files (`.json`) and static assets (`.svg`, `.png`, `.webp`, `.jpg`, `.gif`) in a book directory.
2. Automated validation checks schemas (`zod`), IDs, prerequisites, objective coverage, exercise integrity, asset existence, lifecycle compliance, and reproducible ZIP generation.
3. Packaged `.zip` archives are downloaded from the static Public Catalog (`/catalog`) or loaded locally from disk into `/library` (`My Bookshelf`).
4. The browser ZIP installer (`fflate` + `zipPackageLoader`) rejects path traversal, external scripts, or unsafe archives, then atomically stores the validated declarative data in `IndexedDB`.
5. The Learning Engine reads exclusively declarative JSON via `CurriculumEngine` and renders chapters inside `LessonReader` → `LessonView`.

Imported books **never run custom React code or embedded `<script>` tags**. Interactivity comes strictly from:
- Registered declarative visualization IDs (or the safe declarative spec fallback + static SVG/PNG assets).
- Sandboxed browser Python execution (`Pyodide`) for Python/algorithm experiments and tests.
- Explicitly labeled browser simulations (`git-sim`, `network-sim`, `wsl-local`) paired with real local Windows/WSL2 commands.

---

## 6. Source Files vs. Generated Packages

| Artifact Type | Purpose | Git / Distribution Role |
|---|---|---|
| **Curriculum Source Directory** (`content/books/<slug>/`, `content/packs/<slug>/`) | Human/Claude-authored JSON files, SVG diagrams, curriculum maps, and quality reports. | Canonical single source of truth checked into source control. |
| **Distributable Package ZIP** (`dist/packages/<slug>-<version>.zip`) | Self-contained binary archive built reproducibly via `npm run build:packages`. | Excluded from Git (`/dist/` ignored); verified through `extractAndValidateCurriculumZip`. |
| **Static Public Distribution** (`public/downloads/*.zip` + `content/catalog/*`) | SHA-256 checksummed ZIP downloads and generated catalog metadata built by `npm run build:catalog`. | Binary `.zip` excluded from Git; metadata derived deterministically from canonical sources. |
