# Python Fundamentals — Book Blueprint

> **Status: DRAFT planning artifact.** Follows `BOOK_BLUEPRINT_TEMPLATE.md`. Nothing here is reviewed, verified or published. Lifecycle for the eventual book: `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`.
> Companion files: `curriculum-map.md`, `concept-dependency-map.md`, `assessment-architecture.md`, `practical-progression.md`, `existing-content-migration.md`, `sources.md`, `architecture-review.md`.

**Tag legend used across all files:** `[LANG]` Python language semantics · `[CPY]` CPython implementation detail · `[VER]` version-specific behaviour · `[GEN]` general programming concept.

---

## 1. Book Identity & Purpose

| Field | Proposal |
|---|---|
| Book ID (`id`) | `python` — **immutable**. The Phase 1 audit lists a `python` book already; other books and learner progress may reference it. Not renamed. |
| Slug (`slug`) | `python` (keep existing; confirm against current `book.json`) |
| Full title | Python Fundamentals |
| Short title (≤ 16 chars) | `Python` (confirm existing value) |
| Subject category | Programming & Software Engineering |
| Accent tag (≤ 10 chars) | `PYTHON` |
| Icon key | `code` |
| Difficulty tier | `foundational` |
| Target `schemaVersion` | `1.0.0` |
| Target `contentVersion` | **Maintainer decision.** The template says `1.0.0` for a new book, but this is a rewrite of an existing book. Recommendation: a MAJOR bump over the current version, with all retained chapter IDs unchanged (see `existing-content-migration.md` §5). |
| Documented target Python | 3.14 (see §2 version policy) |

**Core purpose.** Teach a true beginner to understand *why* Python behaves as it does — names and objects, call frames, hash tables, iterators, exceptions, the import system, bytes versus text — and then use that understanding to build small, tested, observable programs that read files, exchange JSON/CSV, expose a command-line interface and call HTTP APIs. It fills the gap between "can copy a snippet" and "can reason about what a program is doing", which is the capability the later Linux, networking, database, backend, data, cloud and distributed-systems books assume.

---

## 2. Target Learner & Prerequisites

- **Target learner.** Engineering student or career-changer with little or no programming experience, comfortable with files, folders, a terminal-like text interface and a browser. Wants to become a capable software/systems engineer, not just pass a quiz. Will tolerate dense prose paired with experiments.
- **Operating environment assumptions.** Windows 11 + VS Code + Ubuntu on WSL2 (or macOS/Linux terminals); Python 3.14 as the documented target; in-browser experiments in Pyodide.
- **Version policy (new finding).** Python 3.15.0 was released on 9 October 2026, so a learner installing "latest Python" today gets 3.15, not 3.14. Policy: *every graded item and every code example must run unchanged on 3.14 and 3.15.* Behaviour that differs between them is taught explicitly and tagged `[VER]` (examples: default text encoding, GC implementation, lazy imports, `frozendict`). Details in `architecture-review.md` §3.
- **Required prior book IDs (`manifest.prerequisites`).** `[]`.
- **External chapter prerequisites (`curriculumMap.externalPrerequisites`).** None.
- **Assumed, not re-taught.** Using a file manager and a text editor; what a file and a folder are; basic arithmetic and algebra notation; reading English technical prose.
- **Explicitly not assumed.** Any programming concept, any engineering term (process, byte, encoding, stack, hash), the command line. Each is defined at first use and registered in `glossary.json`.

---

## 3. Book Learning Outcomes (`manifest.learningOutcomes`)

`assessedBy` values are *provisional* IDs following `py{NN}-mastery`; final IDs are fixed in each chapter spec (see `assessment-architecture.md` §8 for the naming conflict between source documents).

| Outcome ID | Bloom | Statement (measurable) | `assessedBy` |
|---|---|---|---|
| `python-outcome-1` | `understand` | Explain, with a step-by-step trace, how CPython compiles and executes a program and how names, objects, frames and namespaces interact. | `py01-mastery`, `py03-mastery`, `py05-mastery` |
| `python-outcome-2` | `analyze` | Predict and diagnose the behaviour of programs involving mutability, aliasing, scope, closures, exceptions and generators, distinguishing language guarantees from CPython details. | `py03-mastery`, `py08-mastery`, `py09-mastery`, `py10-mastery` |
| `python-outcome-3` | `apply` | Choose and use `str`, `bytes`, `list`, `tuple`, `dict` and `set` according to their internal cost models, and justify the choice with counted operations. | `py06-mastery`, `py07-mastery` |
| `python-outcome-4` | `apply` | Write, decompose and document functions, classes and data-model protocols that satisfy a written specification, including edge cases. | `py05-mastery`, `py11-mastery`, `py12-mastery` |
| `python-outcome-5` | `analyze` | Diagnose text-encoding, newline, path and flush/durability failures and write I/O code that is correct on both Windows and Linux. | `py14-mastery`, `py15-mastery` |
| `python-outcome-6` | `apply` | Exchange structured data (JSON, CSV, HTTP) with validation and explicit failure handling. | `py16-mastery`, `py21-mastery` |
| `python-outcome-7` | `evaluate` | Judge correctness and maintainability using tests, logs and a debugger; critique and strengthen a test suite. | `py17-mastery`, `py18-mastery` |
| `python-outcome-8` | `create` | Organise a multi-module project with a testable command-line entry point and an isolated environment. | `py13-mastery`, `py19-mastery`, `py20-mastery` |

The capstone (§7) supports outcome 8 but is **not** listed in `assessedBy`, because the schema for `projects/*.json` is not documented (see `architecture-review.md` §2).

---

## 4. Required Practical Competencies (`curriculumMap.practicalCompetencies`)

A graduate can, without copying a solution:

1. Create a virtual environment and a multi-module project (with tests and a command-line entry point) from an empty directory, on Windows and in WSL2.
2. Ingest a messy CSV, JSON or log file (wrong encoding, malformed rows, embedded delimiters), validate it, transform it lazily and emit a report plus a meaningful exit status.
3. Debug an unfamiliar failing program using the traceback, targeted logging, `pdb`, a minimal reproduction and a regression test.
4. Write a unit-test suite covering boundaries, exception paths and test doubles that demonstrably catches seeded bugs.
5. Consume a JSON-over-HTTP API resiliently (timeouts, retries, error taxonomy) and test that code without a network.
6. Choose among built-in containers using their cost model and confirm the choice with counted or measured evidence.

---

## 5. Module & Chapter Sequence

21 chapters in 5 modules. `week` is a sequencing field only (self-paced; ~3.5 h of chapter time per week plus practice). Minutes are *design targets for focused work*, to be recalibrated in a learner pilot; real beginner time is likely 1.5–2.5×. Chapter IDs use the prefix `py-`; **any legacy chapter ID that is reused takes precedence** (see migration plan).

Total: 2,940 min = **49 h** of chapter time.

### Module 1 — Programs, Values, and the Object Model (`m1-object-model`)
Establishes the execution model and the reference semantics on which everything else rests.
| # | Week | ID | Title | Min | Prerequisites |
|---|---|---|---|---|---|
| 1 | 1 | `py-01-programs-and-interpreter` | Programs and the Python Interpreter | 120 | — |
| 2 | 1 | `py-02-values-types-expressions` | Values, Types, and Expressions | 150 | 01 |
| 3 | 2 | `py-03-names-objects-memory` | Names, Objects, and Memory | 150 | 02 |
| 4 | 3 | `py-04-control-flow` | Decisions and Loops | 150 | 02, 03 |

### Module 2 — Functions and Core Data Structures (`m2-functions-data-structures`)
| # | Week | ID | Title | Min | Prerequisites |
|---|---|---|---|---|---|
| 5 | 3 | `py-05-functions-call-stack` | Functions and the Call Stack | 150 | 03, 04 |
| 6 | 4 | `py-06-sequences` | Sequences: str, list, tuple | 150 | 03, 04, 05 |
| 7 | 5 | `py-07-dicts-and-sets` | Hash Tables: dict and set | 150 | 03, 06 |
| 8 | 5 | `py-08-scope-closures-first-class` | Arguments, Scope, Closures, First-Class Functions | 150 | 05, 06, 07 |

### Module 3 — Errors, Iteration, and Objects (`m3-errors-iteration-objects`)
| # | Week | ID | Title | Min | Prerequisites |
|---|---|---|---|---|---|
| 9 | 6 | `py-09-exceptions-context-managers` | Exceptions and Context Managers | 150 | 04, 05 |
| 10 | 7 | `py-10-iterators-generators` | Iterators, Comprehensions, Generators | 150 | 04, 05, 06, 09 |
| 11 | 8 | `py-11-classes-instances` | Classes and Instances | 150 | 05, 07, 09 |
| 12 | 9 | `py-12-inheritance-data-model` | Inheritance, Composition, and the Data Model | 150 | 09, 10, 11 |

### Module 4 — Modules and Data Exchange (`m4-modules-data`)
| # | Week | ID | Title | Min | Prerequisites |
|---|---|---|---|---|---|
| 13 | 9 | `py-13-modules-imports-packages` | Modules, Imports, and Packages | 150 | 03, 05, 09 |
| 14 | 10 | `py-14-text-bytes-encodings` | Text, Bytes, and Encodings | 120 | 02, 06, 09 |
| 15 | 10 | `py-15-files-filesystem` | Files and the Filesystem | 120 | 09, 10, 14 |
| 16 | 11 | `py-16-json-csv` | Structured Data: JSON and CSV | 120 | 07, 14, 15 |

### Module 5 — Engineering Practice and Integration (`m5-engineering-practice`)
| # | Week | ID | Title | Min | Prerequisites |
|---|---|---|---|---|---|
| 17 | 12 | `py-17-testing` | Testing | 150 | 09, 12, 13 |
| 18 | 12 | `py-18-debugging-logging` | Debugging and Logging | 120 | 09, 13, 17 |
| 19 | 13 | `py-19-command-line-programs` | Command-Line Programs | 120 | 13, 15 |
| 20 | 13 | `py-20-environments-project-layout` | Environments, Dependencies, and Project Layout | 120 | 13, 19 |
| 21 | 14 | `py-21-http-web-apis` | HTTP and Web APIs | 150 | 09, 16, 17, 20 |

All prerequisite edges point to lower `order` numbers, satisfying the topological rule in `CONTENT_FORMAT_SPEC.md` §4. Full chapter specifications: `curriculum-map.md`.

### Scope
**In scope:** the execution and object model; core types and containers; functions, scope and closures; exceptions and context managers; iterators and generators; classes and the data model; imports and packages; text/bytes/encodings; files; JSON/CSV; testing; debugging and logging; command-line programs; virtual environments and project layout; HTTP clients.

**Out of scope (deferred, with destination):**
| Excluded topic | Why | Where it should go |
|---|---|---|
| Concurrency (`threading`, `multiprocessing`, `asyncio`, subinterpreters, free-threading) | Needs OS/process concepts from later books; GIL discussion without them is misleading | Python Systems/Concurrency book (proposed) |
| Static typing in depth (generics, Protocols, mypy/pyright) | Annotations are introduced only as documentation (Ch. 5) and in dataclasses (Ch. 12). **Open decision** — see `architecture-review.md` §5 | Python Engineering Practices book, or optional Ch. 22 |
| Regular expressions; `datetime`/time zones (beyond ISO-8601 strings in Ch. 16) | Large, self-contained topics; log parsing in this book uses `str` methods | Text/Data-processing book |
| Packaging and publishing to PyPI | Ch. 20 covers layout and installation only | Python Engineering Practices |
| Metaclasses, descriptors in depth, C extensions, `ctypes` | Beyond foundational scope | Advanced Python |
| Databases (`sqlite3`), sockets, web frameworks | Separate Engineering Lab books | `sql-databases`, `networking`, backend book |
| Algorithms & data-structure design (trees, graphs, DP) | Separate subject; this book teaches the built-in containers only | DSA book |

---

## 6. Concept Dependency Graph (`curriculum-map.conceptDependencies`)

Full 78-row table, hubs, critical path and forward-reference register: `concept-dependency-map.md`. Representative rows:

| `fromConcept` | `relation` | `toConcept` | Chapter |
|---|---|---|---|
| object (type, value, identity) | `prerequisite` | name binding | `py-03-names-objects-memory` |
| mutability | `prerequisite` | parameter passing semantics | `py-05-functions-call-stack` |
| call stack | `prerequisite` | exception propagation | `py-09-exceptions-context-managers` |
| immutability | `prerequisite` | hashability | `py-07-dicts-and-sets` |
| scope (LEGB) | `prerequisite` | closures | `py-08-scope-closures-first-class` |
| exceptions | `prerequisite` | `for`-loop termination (`StopIteration`) | `py-10-iterators-generators` |
| `str` (code points) | `contrasts-with` | `bytes` | `py-14-text-bytes-encodings` |
| `sys.path` resolution | `prerequisite` | virtual environments | `py-20-environments-project-layout` |

---

## 7. Practical Projects & Drills

- **Capstone (`projects/capstone-project.json`, optional).** *Incident Data Toolkit*: a tested, packaged command-line program that ingests CSV/JSON/log inputs, validates and transforms them lazily, models records as dataclasses, logs its behaviour, optionally enriches records through an injected HTTP transport, and reports via exit status. Five milestones, one per module. Scope and rubric: `practical-progression.md` §6. **Blocked on** the undocumented project schema.
- **Weekly problem set (`weekly-problems.json`, optional).** ~2 transfer problems per week that deliberately revisit earlier chapters (interleaving). Same schema caveat.
- **`estimatedHours`:** **49** (sum of chapter minutes ÷ 60, per template). Capstone (~10 h) and weekly problems (~7 h) are additional and not included in that figure.

---

## 8. Assessment & Completion Strategy (`curriculumMap.completionCriteria`)

| Field | Proposal |
|---|---|
| `minimumPracticeSolvedRatio` | `1.0` (template default; revisit after pilot — see review §6) |
| `requireAllAssessmentQuestions` | `true` |
| `requireMasteryChallenge` | `true` |
| `requireExperimentRun` | `true` — every chapter therefore needs a runnable experiment, including chapters whose real work is local (Ch. 19–21 use labelled simulations plus local guides) |

**Per-chapter budget:** 3 practice items (concept/prediction → trace/debug → implementation), 2 assessment questions (transfer + misconception-based), 1 mastery challenge = 126 items across the book. **Grading mix:** ≥ 85 % `auto`; `rubric-self` only for `short-answer` and local-command checklists; **no `human-review` items inside chapters**, because those can never reach `mastered` and would block completion (`ASSESSMENT_TEMPLATE.md` §1). Full strategy: `assessment-architecture.md`.

---

## 9. Authoritative References (`references.json`)

Register of 45+ candidate sources with verification status: `sources.md`. Backbone: Python 3.14 Language Reference, Library Reference, HOWTOs and tutorial; PEPs; CPython devguide/internals; IETF RFCs (HTTP, JSON, CSV, UTF-8, URI); Pyodide documentation. Unversioned `docs.python.org/3/…` URLs now resolve to **3.15** documentation, so every reference must be pinned to `/3.14/`.

---

## 10. Relationship to Future Engineering Lab Books

| Future / sibling book | What it takes from this book |
|---|---|
| `linux` (Phase 1, exists) | Ch. 15 (files/paths), 19 (streams, exit status, argv), 20 (PATH, environments). Python gives a safe laboratory for ideas the Linux book makes real. |
| `git` (Phase 1, exists) | Ch. 20 project layout and `.gitignore`; text-file discipline from Ch. 14–15. |
| `networking` (Phase 1, exists) | Ch. 21 is client-side HTTP only; the networking book owns TCP/TLS/DNS. |
| `cs` (Phase 1, exists) | Ch. 2 (binary/float), 3 (memory), 6–7 (cost models) give concrete Python anchors. |
| Databases (e.g. `sql-databases`) | Ch. 7 hashing/indexes intuition, Ch. 9 context managers (transactions), Ch. 16 data shapes. |
| Backend engineering | Ch. 11–12 (objects/protocols), 17–21. |
| Data engineering | Ch. 10 (streaming), 14–16. |
| Cloud / distributed systems | Ch. 19–21 (CLI tools, config, retries/idempotency). |

Whether existing Phase 1 books list `python` or specific chapter IDs as prerequisites is **unknown** and drives the ID-preservation policy (migration plan §3).
