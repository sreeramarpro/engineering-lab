# Python Fundamentals — Architecture Reconciliation

**Date:** 2026-12-10  
**Scope:** Reconciles the 8 draft planning documents in `docs/curriculum-authoring/proposals/python-fundamentals/` against [PYTHON_CURRICULUM_REPOSITORY_INVENTORY.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/PYTHON_CURRICULUM_REPOSITORY_INVENTORY.md) and the live Engineering Lab codebase.

**Epistemic Labels Used Throughout:**
- **[Repo Fact]** — Confirmed directly in repository source code, schemas, or content files.
- **[Claude Proposal]** — Proposed in Claude's 8 planning documents.
- **[Recommendation]** — Reconciled engineering/pedagogical recommendation.
- **[Maintainer Decision]** — Requires explicit human approval before Phase 3 authoring.

---

## 1. Executive Recommendation

**Recommendation: Approve the proposed architecture with targeted revisions before chapter specification authoring.**

Claude's core pedagogical spine (execution model → object/reference model → call stack → containers/hash tables → protocols → modules/I/O → engineering practice) and assessment philosophy (anti-gaming harnesses, counting complexity probes, mutant-killing tests, zero `human-review` inside chapters) are strong and compatible with Engineering Lab. However, **four concrete mismatches** between the proposal and the actual repository must be reconciled first:

1. **Runtime Policy Mismatch:** `[Repo Fact]` Pinned Pyodide `v0.27.3` runs **Python `3.12.7`** (`public/pyodide/v0.27.3/pyodide-lock.json`), not 3.14/3.15. Browser-executed code and harnesses must target **Python 3.12+ compatibility**, treating 3.14/3.15 additions as `[VER]` prose/local notes until a separate Pyodide upgrade is scoped.
2. **Legacy ID & Cross-Book Preservation:** `[Repo Fact]` `cs`, `git`, and `linux` hard-depend on `py-01`, `py-02`, `py-03`, `py-11`, `py-12` (and soft-link `py-07`, `py-08`, `py-10`). Renaming IDs to `py-01-programs-and-interpreter` etc. would break cross-book prerequisites and trigger `importPlanner.ts` `incompatible-content` conflicts. **Option A (In-Place Evolution)** must keep all 12 existing chapter IDs (`py-01`..`py-12`) and assign new IDs (`py-13`..`py-21`) only to newly added chapters.
3. **Schema & Harness Corrections:** `[Repo Fact]` `fill-code` only supports `blanks[]` (not `pythonTestHarness`); `ChapterSchema` requires legacy `explanation`/`internals`/`practice`/`useCases` alongside `contentBlocks[]`; `input()`/`stdin` is absent in `pyodide-worker.js`; `requiredPatterns` is unused.
4. **Typing Gap Resolution:** `[Recommendation]` Folding **Type Hints** into existing `py-12-typing-pytest` (positioned in Module 5 as Testing & Type Hints while preserving its immutable ID) resolves `architecture-review.md §5.3`'s biggest omission without adding a 22nd chapter or breaking `git-05-github-actions`'s prerequisite on `py-12-typing-pytest`.

---

## 2. Approved vs. Disputed Architectural Decisions

| Decision | Source | Status | Reconciliation Position |
|---|---|---|---|
| Object model & reference semantics before syntax sugar (Ch. 1–3) | `[Claude Proposal]` | **Approved** | Strong foundation; aligns with `benchmark-python-memory`. |
| In-place evolution on `book.id = "python"` (`Option A`) | `[Claude Proposal]` | **Approved** | `[Repo Fact]` `pack.json` and learner progress key on `book.id = "python"`. Keep `slug: "python-programming"` (note: `book-blueprint.md §1` guessed `slug: "python"`, which conflicts with `importPlanner.ts` slug check). |
| Renaming legacy chapter IDs (`py-01-programs-and-interpreter`, etc.) | `[Claude Proposal]` | **Disputed → Override** | `[Recommendation]` Keep all 12 legacy IDs (`py-01`..`py-12`) to preserve `cs`/`git`/`linux` links and learner progress. |
| "All code runs on 3.14 and 3.15" + unverified Pyodide 3.14 assumption | `[Claude Proposal]` | **Disputed → Revise** | `[Repo Fact]` Pyodide `v0.27.3` is **Python `3.12.7`**. Sandbox code must be 3.12–3.15 portable. |
| 0% `human-review` inside chapters; `rubric-self` ≤ 15%; `auto` ≥ 85% | `[Claude Proposal]` | **Approved** | `[Repo Fact]` Matches `LearningEngine` completion rules and `evaluator.ts`. |
| Omitting `typing` from core 21 chapters | `[Claude Proposal]` | **Disputed → Revise** | `[Recommendation]` Retain & expand typing inside `py-12-typing-pytest` (Testing & Type Hints). |
| `minimumPracticeSolvedRatio: 1.0` + `requireExperimentRun: true` | `[Claude Proposal]` | **Approved (Pilot)** | `[Repo Fact]` Supported by `CurriculumMapSchema`; revisit ratio after learner pilot. |
| `wsl-local` / `network-sim` labelled simulations + `localGuide` for Ch. 19–21 | `[Claude Proposal]` | **Approved** | `[Repo Fact]` Supported by `LabExperimentSchema.runtime`; honest about sandbox limits. |

---

## 3. Recommended Final Curriculum Structure (21 Chapters, 5 Modules)

`[Recommendation]` Adopt Claude's 5-module, 21-chapter conceptual progression, anchored to **immutable legacy IDs** for the 12 existing chapters and **new IDs (`py-13`..`py-21`)** for the 9 added chapters:

| Order | Week | Recommended Chapter ID | Title | Proposed Source Slot | Module |
|---:|---:|---|---|---|---|
| 1 | 1 | `py-13-programs-and-interpreter` *(New)* | Programs and the Python Interpreter | Claude Ch. 1 | M1: Programs, Values & Object Model |
| 2 | 1 | `py-01-variables-types` *(Existing)* | Values, Types, and Expressions | Claude Ch. 2 | M1 |
| 3 | 2 | `py-14-names-objects-memory` *(New, from Benchmark)* | Names, Objects, and Memory | Claude Ch. 3 | M1 |
| 4 | 3 | `py-15-control-flow` *(New)* | Decisions and Loops | Claude Ch. 4 | M1 |
| 5 | 3 | `py-02-control-flow-functions` *(Existing)* | Functions and the Call Stack | Claude Ch. 5 | M2: Functions & Core Data Structures |
| 6 | 4 | `py-16-sequences` *(New)* | Sequences: `str`, `list`, `tuple` | Claude Ch. 6 | M2 |
| 7 | 5 | `py-03-collections` *(Existing)* | Hash Tables: `dict` and `set` | Claude Ch. 7 | M2 |
| 8 | 5 | `py-17-scope-closures-first-class` *(New)* | Arguments, Scope, Closures, First-Class Functions | Claude Ch. 8 | M2 |
| 9 | 6 | `py-09-exceptions-validation` *(Existing)* | Exceptions and Context Managers | Claude Ch. 9 | M3: Errors, Iteration & Objects |
| 10 | 7 | `py-04-strings-comprehensions` *(Existing)* | Iterators, Comprehensions, and Generators | Claude Ch. 10 | M3 |
| 11 | 8 | `py-06-oop-basics` *(Existing)* | Classes and Instances | Claude Ch. 11 | M3 |
| 12 | 9 | `py-18-inheritance-data-model` *(New)* | Inheritance, Composition, and the Data Model | Claude Ch. 12 | M3 |
| 13 | 9 | `py-05-modules-packages` *(Existing)* | Modules, Imports, and Packages | Claude Ch. 13 | M4: Modules & Data Exchange |
| 14 | 10 | `py-19-text-bytes-encodings` *(New)* | Text, Bytes, and Encodings | Claude Ch. 14 | M4 |
| 15 | 10 | `py-07-file-handling` *(Existing)* | Files and the Filesystem | Claude Ch. 15 | M4 |
| 16 | 11 | `py-20-json-csv` *(New)* | Structured Data: JSON and CSV | Claude Ch. 16 | M4 |
| 17 | 12 | `py-12-typing-pytest` *(Existing)* | Testing and Type Hints | Claude Ch. 17 + Typing | M5: Engineering Practice & Integration |
| 18 | 12 | `py-10-logging-debugging` *(Existing)* | Debugging and Logging | Claude Ch. 18 | M5 |
| 19 | 13 | `py-21-command-line-programs` *(New)* | Command-Line Programs | Claude Ch. 19 | M5 |
| 20 | 13 | `py-11-venv-dependencies` *(Existing)* | Environments, Dependencies, and Project Layout | Claude Ch. 20 | M5 |
| 21 | 14 | `py-08-http-rest-apis` *(Existing)* | HTTP and Web APIs | Claude Ch. 21 | M5 |

*(Note: Ordering `py-04`, `py-05`, `py-07`, `py-08`, `py-10`, `py-11`, `py-12` in their natural dependency slots is safe because `[Repo Fact]` `LearnerState` and `importPlanner.ts` key on `chapter.id`, not `order`.)*

---

## 4. Existing-to-Proposed Chapter Migration Table

| Existing ID (Title) | Disposition | Target Slot (Order) | Inbound Cross-Book Refs Preserved | Migration & `questionVersion` Notes |
|---|---|---|---|---|
| `py-01-variables-types` (*Variables, Data Types and Operators*) | **Split + Rewrite** | Order 2 (`Values, Types, and Expressions`) | `cs-01` (prereq), `cs-06` (related) | Keep ID for Values/Types; move deep object/aliasing content into `py-14-names-objects-memory`; bump rewritten items to `questionVersion: "2.0.0"`. |
| `py-02-control-flow-functions` (*Conditions, Loops and Functions*) | **Split + Rewrite** | Order 5 (`Functions and the Call Stack`) | `cs-03` (prereq), `cs-04` (related) | Keep ID for Functions & Call Stack (`cs-03`/`cs-04` depend on recursion/stack); move Decisions/Loops to `py-15-control-flow` (Order 4). |
| `py-03-collections` (*Lists, Tuples, Sets and Dictionaries*) | **Split + Rewrite** | Order 7 (`Hash Tables: dict and set`) | `cs-02` (prereq), `cs-01`/`cs-05` (related) | Keep ID for `dict`/`set` (`cs-02-hash-maps-sets` requires it); move `str`/`list`/`tuple` to `py-16-sequences` (Order 6). |
| `py-04-strings-comprehensions` (*Strings, Slicing and Comprehensions*) | **Split + Rewrite** | Order 10 (`Iterators, Comprehensions, Generators`) | None | Keep ID for comprehensions/iteration; slicing moves to `py-16-sequences`, encodings to `py-19-text-bytes-encodings`. |
| `py-05-modules-packages` (*Modules, Packages and Imports*) | **Expand + Rewrite** | Order 13 (`Modules, Imports, and Packages`) | None | Same topic; expand with virtual-FS import lab, `sys.modules`, cycles, `contentBlocks[]`. |
| `py-06-oop-basics` (*Object-Oriented Programming Basics*) | **Split + Rewrite** | Order 11 (`Classes and Instances`) | None | Keep ID for Classes & Instances; split inheritance/MRO/protocols/dataclasses into `py-18-inheritance-data-model` (Order 12). |
| `py-07-file-handling` (*File Handling: CSV, JSON and Text Files*) | **Split + Rewrite** | Order 15 (`Files and the Filesystem`) | `linux-02` (related) | Keep ID for File I/O (`linux-02` link); split JSON/CSV into `py-20-json-csv` (Order 16). |
| `py-08-http-rest-apis` (*HTTP Requests and REST API Consumption*) | **Rewrite** | Order 21 (`HTTP and Web APIs`) | `net-04`, `cs-07`, `linux-06` (related) | Move to Order 21 (after `py-11` venvs and `py-12` testing); note outgoing prereq `net-04-http-methods-status` in `curriculum-map.json`. |
| `py-09-exceptions-validation` (*Exception Handling and Input Validation*) | **Expand + Rewrite** | Order 9 (`Exceptions and Context Managers`) | None | Expand with call-stack unwinding, chaining, `with` protocol. |
| `py-10-logging-debugging` (*Logging and Debugging*) | **Expand + Rewrite** | Order 18 (`Debugging and Logging`) | `linux-04` (related) | Expand with in-memory `LogRecord` handler lab & local `pdb` guide. |
| `py-11-venv-dependencies` (*Virtual Environments and Dependency Management*) | **Expand + Rewrite** | Order 20 (`Environments, Dependencies, and Project Layout`) | `linux-05` (prereq), `git-04` (related) | Expand with `pyproject.toml`/`tomllib` validation & `src` layout. |
| `py-12-typing-pytest` (*Type Hints and Testing with pytest*) | **Expand + Rewrite** | Order 17 (`Testing and Type Hints`) | `git-05` (prereq), `git-03` (related) | Expand with `unittest`, mutant-killing harness, and practical type hints (`list[int]`, `X \| None`, `Protocol` intro). |
| `py-mem-01-names-objects-aliasing` *(Benchmark Sample)* | **Retain as Seed → Expand** | Order 3 (`py-14-names-objects-memory`) | None (lives in `content/samples/`) | Copy & expand into `python-fundamentals` as `py-14-names-objects-memory` without mutating `content/samples/benchmark-python-memory/`. |

---

## 5. Concept Dependency Corrections

`[Claude Proposal]` `concept-dependency-map.md` is internally acyclic (`order` and `week` rules pass). `[Recommendation]` Three corrections are needed when reconciling with the repository:

1. **Cross-Book Outgoing Prerequisite (`py-08-http-rest-apis` → `net-04-http-methods-status`):** `[Repo Fact]` Existing `py-08` lists `net-04-http-methods-status` as a prerequisite, whereas `book-blueprint.md §2` states `externalPrerequisites: []`. Decide whether `python` remains standalone (`[]`, moving `net-04` to `relatedChapters`) or preserves the `net-04` external prerequisite.
2. **Container Preview vs. Benchmark Chapter:** `benchmark-python-memory` uses `list`/`dict` literals directly; placing `py-14-names-objects-memory` (Order 3) before `py-16-sequences` (Order 6) requires keeping the registered "just-enough container literal" preview in Order 3.
3. **Typing Integration:** Adding practical type hints to `py-12-typing-pytest` (Order 17) creates clean forward continuity from Order 5 (`py-02` annotations mention) and Order 12 (`py-18` dataclasses).

---

## 6. Assessment Compatibility Matrix

| Proposed Pattern (`assessment-architecture.md`) | Platform Support | Required Work / Constraint |
|---|---|---|
| Namespace-binding harnesses (Ch. 1–4) | **Supported** `[Repo Fact]` | `pyodide-worker.js` executes `code` + `testHarness` in the same fresh `dict()` namespace. |
| Function-based harnesses & counting wrappers (Ch. 5–16) | **Supported** `[Repo Fact]` | `testHarness` can define wrapper classes, generate inputs, and call learner functions repeatedly. |
| `stdout` / `stderr` / `logging` inspection (Ch. 9, 18, 19) | **Supported with harness pattern** `[Repo Fact]` | `pyodide-worker.js` captures `stdout`/`stderr` for UI, **not** as variables inside `testHarness`; harnesses must capture `sys.stdout`/`io.StringIO` or attach an in-memory `logging.Handler` directly in Python. |
| Mutant-killing tests (`TEST_CASES` vs seeded bugs, Ch. 17) | **Supported** `[Repo Fact]` | Fully expressible in `pythonTestHarness` (`timeoutMs` up to `30000` ms). |
| `fill-code` with `pythonTestHarness` | **Not supported as described** `[Repo Fact]` | `FillCodeBlanksRenderer` only grades `blanks[]` (`codeTemplate`). Use `code-challenge` for harness-graded partial code, or `fill-code` strictly with `blanks[]`. |
| Interactive `input()` / `stdin` | **Impossible in browser** `[Repo Fact]` | `pyodide.setStdin` is not configured. Use `io.StringIO` / function parameters (`main(argv, stdin, stdout, stderr)`). |
| `requiredPatterns` static AST/regex checks | **Not enforced** `[Repo Fact]` | `ExerciseBaseObjectSchema` parses `requiredPatterns`, but `CodeQuestionRenderer` ignores it. Enforce via `ast` inside `pythonTestHarness` if needed. |
| Capstone & Weekly Problems (`projects/*.json`, `weekly-problems.json`) | **Supported** `[Repo Fact]` | Validated by `BookProjectsFileSchema` (`pyodide \| local-cli`) and `BookWeeklyProblemsFileSchema` (`schemas.ts:426-469`), resolving `architecture-review.md §2.5`. |

---

## 7. Python Runtime & Version Recommendation

- **`[Repo Fact]`** Browser execution uses **Pyodide `v0.27.3` (`Python 3.12.7`, `wasm32`)** (`public/pyodide/v0.27.3/pyodide-lock.json`).
- **`[Recommendation]`**
  1. **Code & Harness Baseline = Python 3.12+ Portable Subset:** Every `starterCode`, `experiment`, `solutionCode`, and `pythonTestHarness` must run unchanged on **Pyodide 3.12.7**, **local Python 3.14**, and **local Python 3.15**.
  2. **Prohibit 3.14/3.15-Only Syntax in Graded Browser Code:** Do not use PEP 758 bracketless `except A, B:`, PEP 750 `t"..."`, PEP 810 `lazy import`, `frozendict`, or PEP 798 comprehension unpacking in browser-runnable code. Teach them as `[VER]` callouts / local-only notes.
  3. **Always Pass `encoding="utf-8"`** in `open()` / `read_text()` / `write_text()` so behavior is identical across 3.12, 3.14 (locale-dependent), and 3.15 (PEP 686 UTF-8 default).
  4. **Pyodide Upgrade Separate:** Upgrading Pyodide to a 3.13/3.14 build is a **separate platform engineering task** outside this curriculum milestone.

---

## 8. Practical Progression Evaluation

- **Difficulty & Independence:** `[Claude Proposal]` Stage 0 (`Observe`) → Stage 6 (`Integrate`) ramps cleanly from single expressions to multi-file modules, virtual-FS I/O, and dependency-injected HTTP clients.
- **Testability Caveat:** Ch. 19–21 (`wsl-local`, `network-sim`) rely on browser simulations + `rubric-self` checklists for real CLI/`venv`/`pdb` skills; this is honest and acceptable under `requireExperimentRun: true`.
- **Capstone Integration:** `[Repo Fact]` The existing `python` book already ships `projects/capstone-personal-data-collector.json` (8 milestones, `m1`–`m8`), whereas Claude proposes a new *Incident Data Toolkit* (5 milestones, `M1`–`M5`). `[Recommendation]` **Keep existing milestone IDs `m1`–`m8`** (or expand `m1`–`m8` in-place) rather than replacing them with `M1`–`M5`, because `LearnerState.capstoneMilestones` persists by milestone ID (`src/types/curriculum.ts`).

---

## 9. Source Verification Gaps (`sources.md`)

| Classification | Rows in `sources.md` | Action Required Before Chapter Authoring |
|---|---|---|
| **Verified (`V`)** | Claim Ledger #1 (`3.14`/`3.15` dates), #3 (3.14.5 GC revert), #4 (PEP 758/765), #5 (PEP 649), #6 (PEP 810/814/798), #14 (`argparse`), #15 (`python -m json`, `pdb -p`), #16 (unpinned URLs → 3.15) | Safe to cite from `src-whatsnew-314` / `src-whatsnew-315` (with `/3.14/` pinned URLs). |
| **Supported, Needs Version Verification (`S`)** | #2 (`open()` 3.14 exact wording), #8 (WASM limits), `src-pyorg-3150` | Fetch `docs.python.org/3.14/library/functions.html#open` and `library/intro.html`. |
| **Unverified (`U`)** | #9 (32-bit `sys.maxsize`/`getsizeof` in Pyodide), #10 (`dict` order), #11 (`round`/`bool`), #12 (3.12+ recursion limit), #13 (PowerShell 5.1 UTF-16 redirection), plus **all** rows in `sources.md` §§2–4 | Verify #9 and #12 by running directly in Pyodide `3.12.7` and local Python; fetch primary docs before drafting chapters. |
| **Incorrect / Outdated** | Claim #7 (`src-pyodide-314-*` implying repo might run 3.13/3.14); `PRACTICAL_LAB_TEMPLATE.md` `"3.14.7"` example | **Corrected by repo:** Engineering Lab pins Pyodide **`v0.27.3` (Python `3.12.7`)**. |

---

## 10. Unresolved Decisions Requiring Maintainer Approval

1. **Approve Chapter ID & Capstone ID Preservation:** Confirm keeping all 12 legacy IDs (`py-01`..`py-12`) in their reconciled order + `py-13`..`py-21` for new chapters, and keeping capstone milestone IDs `m1`–`m8` (or approving a breaking `2.0.0` migration).
2. **Approve Runtime Policy:** Confirm capping all browser-executed code/harnesses at **Python 3.12–3.15 portable subset** (matching Pyodide `3.12.7`) while keeping 3.14/3.15 differences as `[VER]` notes.
3. **Approve Typing Placement:** Confirm integrating practical Type Hints into `py-12-typing-pytest` (Order 17) rather than adding a 22nd chapter.
4. **Confirm `py-08` External Prerequisite:** Confirm whether `py-08-http-rest-apis` keeps `net-04-http-methods-status` in `prerequisites` (as in current repo) or moves it to `relatedChapters` so `python` has `externalPrerequisites: []`.
5. **Confirm Pilot Slice & `contentVersion`:** Approve `contentVersion: "2.0.0"` (for in-place major structural expansion) and the 5-chapter pilot slice before full 21-chapter authoring.

---

## 11. Recommended Implementation Sequence

1. **Maintainer Sign-Off** on the 5 decisions in §10.
2. **Update Authoring Spec (`CONTENT_FORMAT_SPEC.md`)** to fix the `fill-code` (`blanks[]` only) and `BookProjectsFileSchema` documentation gaps, and pin `Pyodide v0.27.3 (Python 3.12.7)` in `PRACTICAL_LAB_TEMPLATE.md`.
3. **Verify Unchecked Sources (`sources.md` §§2–5)** and run runtime probes in Pyodide `3.12.7` (`sys.maxsize`, recursion limit, virtual FS imports).
4. **Update Book Metadata (`draft`)**: `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`.
5. **Author & Pilot 5-Chapter Vertical Slice** (`py-14-names-objects-memory`, `py-02-control-flow-functions`, `py-03-collections`, `py-09-exceptions-validation`, `py-07-file-handling`) using `contentBlocks[]` and verified harnesses.
6. **Complete Remaining Chapters + Validate (`npm run validate:curriculum`)** → human pedagogical review (`CURR-05`) before any lifecycle promotion.
