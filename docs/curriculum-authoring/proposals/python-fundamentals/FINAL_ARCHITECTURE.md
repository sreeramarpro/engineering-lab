# Python Fundamentals — Final Architecture (Approval Gate)

**Status:** Approved for Pilot Chapter Specification (`lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"` — approval to begin detailed chapter specifications, not approval to publish)  
**Scope:** Freezes the Python Fundamentals curriculum architecture, migration mapping, assessment contract, runtime policy, and capstone integration prior to Phase 3 chapter-specification authoring.

> **Legend:** Items marked **[Frozen Design]** are approved for pilot chapter specification. Items marked **[Maintainer Note]** document conservative defaults or non-blocking preferences.

---

## 1. Book Identity & Metadata `[Frozen Design]`

| Field | Final Value | Source / Rationale |
|---|---|---|
| `id` | `python` | Immutable canonical book ID referenced by `pack.json` and `LearnerState`. |
| `slug` | `python-programming` | Must match existing `book.json` (`importPlanner.ts` rejects slug changes). |
| `title` | `Course 1 — Python Programming` *(conservative default; display title may be updated to `Python Fundamentals` without breaking `id`/`slug`)* | Keep `slug` invariant; display title is non-breaking. |
| `shortTitle` | `Python` | Fits sidebar/navigation constraints (≤ 16 chars). |
| `contentVersion` | `2.0.0` | Major bump over `1.0.0` reflecting structural expansion from 12 to 21 chapters. |
| `schemaVersion` | `1.0.0` | Current supported package schema (`schemas.ts`). |
| `lifecycleStatus` | `draft` | Never promoted automatically; `pedagogicalVerification: "pending_human_review"`. |
| `prerequisites` | `[]` | Entry-point foundational book. |
| `externalPrerequisites` | `[]` | `net-04-http-methods-status` moved to `py-08`'s `relatedChapters` (§4.1). |

---

## 2. Final Chapter Structure Justification & Sequence (21 Chapters, 5 Modules) `[Frozen Design]`

**Why 21 Chapters:** Retaining 21 chapters is justified pedagogically — not as mechanical expansion, but because each chapter isolates one coherent mental model within a 120–150 minute study unit:
- Merging Ch. 19 (CLI / process interface) and Ch. 20 (`venv` / `pyproject.toml` / layout) would overload a single 240-minute unit mixing OS streams with packaging resolution.
- Folding **Type Hints** into existing `py-12-typing-pytest` (Module 5, Order 17) closes the typing gap identified in `architecture-review.md` without inflating the book to 22 chapters and preserves `git-05-github-actions`'s prerequisite on `py-12-typing-pytest`.

| Order | Week | Chapter ID | Title | Min | Module | Prerequisites | Outcomes |
|---:|---:|---|---|---:|---|---|---|
| 1 | 1 | `py-13-programs-and-interpreter` *(New)* | Programs and the Python Interpreter | 120 | M1: Programs, Values & Object Model | `[]` | `python-outcome-1` |
| 2 | 1 | `py-01-variables-types` *(Existing)* | Values, Types, and Expressions | 150 | M1 | `py-13` | `python-outcome-1`, `python-outcome-3` |
| 3 | 2 | `py-14-names-objects-memory` *(New, Benchmark Seed)* | Names, Objects, and Memory | 150 | M1 | `py-01` | `python-outcome-1`, `python-outcome-2` |
| 4 | 3 | `py-15-control-flow` *(New)* | Decisions and Loops | 150 | M1 | `py-01`, `py-14` | `python-outcome-2` |
| 5 | 3 | `py-02-control-flow-functions` *(Existing)* | Functions and the Call Stack | 150 | M2: Functions & Core Data Structures | `py-14`, `py-15` | `python-outcome-1`, `python-outcome-4` |
| 6 | 4 | `py-16-sequences` *(New)* | Sequences: `str`, `list`, `tuple` | 150 | M2 | `py-14`, `py-15`, `py-02` | `python-outcome-3` |
| 7 | 5 | `py-03-collections` *(Existing)* | Hash Tables: `dict` and `set` | 150 | M2 | `py-14`, `py-16` | `python-outcome-3` |
| 8 | 5 | `py-17-scope-closures-first-class` *(New)* | Arguments, Scope, Closures, First-Class Functions | 150 | M2 | `py-02`, `py-16`, `py-03` | `python-outcome-2` |
| 9 | 6 | `py-09-exceptions-validation` *(Existing)* | Exceptions and Context Managers | 150 | M3: Errors, Iteration & Objects | `py-15`, `py-02` | `python-outcome-2` |
| 10 | 7 | `py-04-strings-comprehensions` *(Existing)* | Iterators, Comprehensions, and Generators | 150 | M3 | `py-15`, `py-02`, `py-16`, `py-09` | `python-outcome-2` |
| 11 | 8 | `py-06-oop-basics` *(Existing)* | Classes and Instances | 150 | M3 | `py-02`, `py-03`, `py-09` | `python-outcome-4` |
| 12 | 9 | `py-18-inheritance-data-model` *(New)* | Inheritance, Composition, and the Data Model | 150 | M3 | `py-09`, `py-04`, `py-06` | `python-outcome-4` |
| 13 | 9 | `py-05-modules-packages` *(Existing)* | Modules, Imports, and Packages | 150 | M4: Modules & Data Exchange | `py-14`, `py-02`, `py-09` | `python-outcome-8` |
| 14 | 10 | `py-19-text-bytes-encodings` *(New)* | Text, Bytes, and Encodings | 120 | M4 | `py-01`, `py-16`, `py-09` | `python-outcome-5` |
| 15 | 10 | `py-07-file-handling` *(Existing)* | Files and the Filesystem | 120 | M4 | `py-09`, `py-04`, `py-19` | `python-outcome-5` |
| 16 | 11 | `py-20-json-csv` *(New)* | Structured Data: JSON and CSV | 120 | M4 | `py-03`, `py-19`, `py-07` | `python-outcome-6` |
| 17 | 12 | `py-12-typing-pytest` *(Existing)* | Testing and Type Hints | 150 | M5: Engineering Practice & Integration | `py-09`, `py-18`, `py-05` | `python-outcome-7` |
| 18 | 12 | `py-10-logging-debugging` *(Existing)* | Debugging and Logging | 120 | M5 | `py-09`, `py-05`, `py-12` | `python-outcome-7` |
| 19 | 13 | `py-21-command-line-programs` *(New)* | Command-Line Programs | 120 | M5 | `py-05`, `py-07` | `python-outcome-8` |
| 20 | 13 | `py-11-venv-dependencies` *(Existing)* | Environments, Dependencies, and Project Layout | 120 | M5 | `py-05`, `py-21` | `python-outcome-8` |
| 21 | 14 | `py-08-http-rest-apis` *(Existing)* | HTTP and Web APIs | 150 | M5 | `py-09`, `py-20`, `py-12`, `py-11` | `python-outcome-6` |

Total study time: `2,940` min = **`49` hours** (excluding ~10 h capstone and ~7 h weekly drills). All prerequisites strictly precede dependents in `order` and `week`.

---

## 3. Existing-to-Final Migration Mapping `[Frozen Design]`

All 12 existing chapter IDs (`py-01`..`py-12`) are preserved in semantically matching chapters, guaranteeing zero broken `cs`/`git`/`linux`/`networking` references and zero `importPlanner` missing-chapter conflicts:

| Existing Chapter ID | Disposition | Final Chapter Title (Order) | Exercise ID & `questionVersion` Policy | Cross-Book Refs Preserved |
|---|---|---|---|---|
| `py-01-variables-types` | **Split + Rewrite** | *Values, Types, and Expressions* (2) | Keep `py01-*` IDs for equivalent value/type checks (`1.0.0` or `2.0.0` if prompt/target changes); move object-aliasing items to `py-14` with new `py14-*` IDs. | `cs-01` (prereq), `cs-06` (rel) |
| `py-02-control-flow-functions` | **Split + Rewrite** | *Functions and the Call Stack* (5) | Keep `py02-*` IDs for function/recursion items; move loop/condition items to `py-15` (`py15-*`). | `cs-03` (prereq), `cs-04` (rel) |
| `py-03-collections` | **Split + Rewrite** | *Hash Tables: `dict` and `set`* (7) | Keep `py03-*` IDs for `dict`/`set` items; move sequence/slicing items to `py-16` (`py16-*`). | `cs-02` (prereq), `cs-01`/`cs-05` (rel) |
| `py-04-strings-comprehensions` | **Split + Rewrite** | *Iterators, Comprehensions, Generators* (10) | Keep `py04-*` IDs for comprehensions; slicing moves to `py-16`, encodings to `py-19`. | None |
| `py-05-modules-packages` | **Expand + Rewrite** | *Modules, Imports, and Packages* (13) | Retain equivalent `py05-*` IDs; bump rewritten items to `2.0.0`. | None |
| `py-06-oop-basics` | **Split + Rewrite** | *Classes and Instances* (11) | Keep `py06-*` IDs for class/instance basics; split inheritance/MRO/data model to `py-18` (`py18-*`). | None |
| `py-07-file-handling` | **Split + Rewrite** | *Files and the Filesystem* (15) | Keep `py07-*` IDs for file I/O; split JSON/CSV to `py-20` (`py20-*`). | `linux-02` (rel) |
| `py-08-http-rest-apis` | **Rewrite** | *HTTP and Web APIs* (21) | Retain `py08-*` IDs where equivalent; bump modified harnesses to `2.0.0`. | `net-04`, `cs-07`, `linux-06` (rel) |
| `py-09-exceptions-validation` | **Expand + Rewrite** | *Exceptions and Context Managers* (9) | Retain equivalent `py09-*` IDs; add new context-manager items. | None |
| `py-10-logging-debugging` | **Expand + Rewrite** | *Debugging and Logging* (18) | Retain equivalent `py10-*` IDs; add `LogRecord` handler checks + `pdb` `rubric-self`. | `linux-04` (rel) |
| `py-11-venv-dependencies` | **Expand + Rewrite** | *Environments, Dependencies, Project Layout* (20) | Retain equivalent `py11-*` IDs; add `tomllib` config-checker mastery. | `linux-05` (prereq), `git-04` (rel) |
| `py-12-typing-pytest` | **Expand + Rewrite** | *Testing and Type Hints* (17) | Retain equivalent `py12-*` IDs; add mutant-killing tests + typing checks. | `git-05` (prereq), `git-03` (rel) |
| `py-mem-01-names-objects-aliasing` *(Benchmark)* | **Copy + Expand** | `py-14-names-objects-memory` (3) | Mint `py14-*` IDs in `python`; leave `content/samples/benchmark-python-memory/` untouched. | None |

### 3.1 Legacy Chapter ID Semantic Compatibility & Cross-Book Dependency Table `[Frozen Design]`

Preserving an identifier alone does not prove compatibility. Every retained legacy chapter ID (`py-01`..`py-12`) MUST obey:
- **Objective & Scope Fidelity:** Core learning objectives remain semantically compatible with the chapter's prior identity; titles and scopes must not misrepresent what dependent books expect.
- **Exercise & Question Versioning:** Retain existing `exercise.id` values only when the underlying competency and assessment meaning remain equivalent; any changed prompt, objective, expected answer, or grading rule requires a `questionVersion` bump (e.g., `"2.0.0"`).
- **Explicit Split/Relocation:** Relocated topics (loops/control flow → `py-15`, sequences/slicing → `py-16`, inheritance/data model → `py-18`, encodings → `py-19`, JSON/CSV → `py-20`) are mapped explicitly in §3 without silently repurposing existing IDs.

| Referring Book & Chapter | Relationship | Referenced Python ID | Knowledge Expected by Dependent Chapter | Where Delivered in Final Python Curriculum | Valid? |
|---|---|---|---|---|---|
| `cs` / `cs-01-arrays-lists` | `prerequisites` | `py-01-variables-types` | Values, types, expressions, operators (`int`, `float`, `bool`, `str`) | `py-01-variables-types` (Order 2) | **Yes** |
| `cs` / `cs-01-arrays-lists` | `relatedChapters` | `py-03-collections` | Python built-in container overview & collection semantics | `py-03-collections` (Order 7) + `py-16-sequences` (Order 6) | **Yes** |
| `cs` / `cs-02-hash-maps-sets` | `prerequisites` & `related` | `py-03-collections` | `dict` & `set` hashing, `O(1)` lookup, hashability | `py-03-collections` (Order 7: *Hash Tables: `dict` and `set`*) | **Yes** |
| `cs` / `cs-03-stacks-queues` | `prerequisites` | `py-02-control-flow-functions` | Functions, LIFO call stack, execution frames | `py-02-control-flow-functions` (Order 5: *Functions and the Call Stack*) | **Yes** |
| `cs` / `cs-04-algorithms-search-sort-recursion` | `relatedChapters` | `py-02-control-flow-functions` | Recursive function calls, base cases, stack frames | `py-02-control-flow-functions` (Order 5) | **Yes** |
| `cs` / `cs-05-big-o-complexity` | `relatedChapters` | `py-03-collections` | Hash-table vs linear lookup cost models | `py-03-collections` (Order 7) | **Yes** |
| `cs` / `cs-06-memory-cpu-storage` | `relatedChapters` | `py-01-variables-types` | Object values, numeric sizes, memory model intro | `py-01-variables-types` (Order 2) + `py-14-names-objects-memory` (Order 3) | **Yes** |
| `cs` / `cs-07-processes-threads-concurrency` | `relatedChapters` | `py-08-http-rest-apis` | Blocking I/O during HTTP client requests | `py-08-http-rest-apis` (Order 21) | **Yes** |
| `linux` / `linux-02-filesystem-navigation` | `relatedChapters` | `py-07-file-handling` | File paths, `pathlib`, text vs binary file I/O | `py-07-file-handling` (Order 15: *Files and the Filesystem*) | **Yes** |
| `linux` / `linux-04-processes-systemd` | `relatedChapters` | `py-10-logging-debugging` | Structured `logging`, `stderr` output, fault diagnosis | `py-10-logging-debugging` (Order 18: *Debugging and Logging*) | **Yes** |
| `linux` / `linux-05-env-packages` | `prerequisites` & `related` | `py-11-venv-dependencies` | `sys.path`, `PATH`, virtual environments (`venv`), package isolation | `py-11-venv-dependencies` (Order 20: *Environments, Dependencies, Project Layout*) | **Yes** |
| `linux` / `linux-06-cli-tools-ssh` | `relatedChapters` | `py-08-http-rest-apis` | HTTP methods, headers, status codes, JSON API responses | `py-08-http-rest-apis` (Order 21) | **Yes** |
| `git` / `git-03-pull-requests-reviews` | `relatedChapters` | `py-12-typing-pytest` | Automated unit tests & static type checks in PR reviews | `py-12-typing-pytest` (Order 17: *Testing and Type Hints*) | **Yes** |
| `git` / `git-04-gitignore-hygiene` | `relatedChapters` | `py-11-venv-dependencies` | `.venv/`, `__pycache__/`, and project layout hygiene | `py-11-venv-dependencies` (Order 20) | **Yes** |
| `git` / `git-05-github-actions` | `prerequisites` & `related` | `py-12-typing-pytest` | Running `unittest`/`pytest` & type checks in CI workflows | `py-12-typing-pytest` (Order 17) | **Yes** |
| `networking` / `net-04-http-methods-status` | `relatedChapters` | `py-08-http-rest-apis` | Application-level HTTP client consumption | `py-08-http-rest-apis` (Order 21) | **Yes** |

---

## 4. Learning Outcomes, Competencies & Dependency Spine `[Frozen Design]`

- **Book Learning Outcomes (`python-outcome-1` .. `python-outcome-8`):** Retained as designed in `book-blueprint.md §3`, updated to bind `assessedBy` to the final chapter mastery IDs (`py13-mastery`, `py01-mastery`, `py14-mastery`, `py15-mastery`, `py02-mastery`, `py16-mastery`, `py03-mastery`, `py17-mastery`, `py09-mastery`, `py04-mastery`, `py06-mastery`, `py18-mastery`, `py05-mastery`, `py19-mastery`, `py07-mastery`, `py20-mastery`, `py12-mastery`, `py10-mastery`, `py21-mastery`, `py11-mastery`, `py08-mastery`).
- **Dependency Hubs:** (1) `py-14-names-objects-memory` (binding/aliasing/mutability), (2) `py-02-control-flow-functions` (call stack/frames), (3) `py-04-strings-comprehensions` & `py-18-inheritance-data-model` (iteration & data-model protocols).
- **Practical Progression:** Preserves the 7-stage ramp (`Observe` → `Trace` → `Write functions` → `Structure & protect` → `Cross the boundary` → `Engineer` → `Integrate`), using `pyodide` virtual FS for Ch. 13–18 and explicitly labelled `wsl-local` / `network-sim` + `localGuide` for Ch. 19–21.

### 4.1 Required HTTP Foundations in `py-08-http-rest-apis` `[Frozen Design]`

`py-08-http-rest-apis` remains accessible without requiring learners to complete the Networking Fundamentals book (`net-04-http-methods-status` moves from `prerequisites` to `relatedChapters`, keeping `python` `externalPrerequisites: []`). To ensure self-contained practical outcomes without duplicating Networking Fundamentals' transport/TLS internals, the `py-08` chapter specification **must** cover:
1. Client-server request/response model.
2. HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and idempotency/safety semantics.
3. Status-code categories (`2xx`, `3xx`, `4xx`, `5xx`) and common codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `429`, `500`, `502`, `503`).
4. Request/response headers and `Content-Type` negotiation.
5. JSON request and response bodies (`json.dumps`/`json.loads`, decode failure handling).
6. URL anatomy (`urllib.parse`) and query parameters.
7. Basic HTTPS/TLS understanding (certificate verification kept enabled; why plain HTTP leaks credentials).
8. Timeouts, network failures, exponential backoff, and response schema validation.
9. REST API interaction and defensive client design (dependency-injected transports for offline/deterministic testing).

---

## 5. Assessment Compatibility Matrix `[Frozen Design]`

The proposed distribution (**approximately 3 practice items + approximately 2 assessment questions + 1 mastery challenge per chapter**) is a **planning guideline, not a rigid quota**. Assessment quantity must follow each chapter's learning outcomes, conceptual difficulty, and mastery evidence:
- Complex or multi-mechanism chapters may use additional experiments, tracing items, or practical challenges.
- Focused chapters may meet their outcomes with fewer, more substantial items — **never** add repetitive filler questions merely to hit a numerical count.
- Every item must map to a clear competency (`C1`–`C7`), use `auto` (`≥85%`) or `rubric-self` (`≤15%`) with `0%` `human-review` inside chapters, and mastery challenges must demonstrate independent capability.

| Classification | Assessment Design / Capability | Implementation Rule |
|---|---|---|
| **A. Supported by Current Platform** | • `multiple-choice`, `multiple-select`, `predict-output`, `ordering`, `matching`, `numerical`, `short-answer` (`rubric-self`), `practical-challenge` (`rubric-self`)<br>• Namespace-binding harnesses (Ch. 1–4) & function/class harnesses (Ch. 5–21)<br>• Operation-counting wrappers, `itertools.count()` laziness probes, mutant-killing `TEST_CASES` harnesses<br>• In-memory `io.StringIO` / `logging.Handler` capture inside `pythonTestHarness`<br>• `fill-code` using `codeTemplate` + `blanks[]`<br>• `BookProjectsFileSchema` & `BookWeeklyProblemsFileSchema` | Ready for immediate chapter-spec authoring. |
| **B. Small, Separately Scoped Platform Improvement** | 1. `fill-code` graded via `pythonTestHarness` (currently `FillCodeBlanksRenderer` only grades `blanks[]`)<br>2. Static `requiredPatterns` enforcement in `CodeQuestionRenderer`<br>3. Preserving `stdout` printed before an uncaught exception in `pyodide-worker.js` | **Workaround now:** use `code-challenge` for harness-graded partial code, `fill-code` only with `blanks[]`, and `ast` checks inside `pythonTestHarness` when syntax structure must be verified. |
| **C. Substantial Evaluator / Runtime Work** | 1. Interactive `input()` / `stdin` streaming (`pyodide.setStdin`)<br>2. Real OS subprocesses, sockets, or interactive `pdb` inside browser<br>3. Cryptographically hidden server-side grading<br>4. Upgrading Pyodide from `v0.27.3` (`3.12.7`) to `3.14`/`3.15` | **Out of scope for M7–M9 curriculum authoring:** pass `io.StringIO`/injected transports and use `localGuide` + `rubric-self` for `pdb`/`venv`/live HTTP. |

---

## 6. Runtime Compatibility Policy & Cross-Version Verification Matrix `[Frozen Design]`

1. **Pinned Sandbox Target:** Browser execution and automated `pythonTestHarness` checks target **Pyodide `v0.27.3` (`Python 3.12.7`, `wasm32`)**.
2. **Mandatory Compatibility:** Every browser-runnable snippet, experiment, `solutionCode`, and `pythonTestHarness` must pass on **Pyodide `3.12.7`** (and on local Python `3.14` / `3.15` wherever cross-version compatibility is claimed).
3. **No False Execution Claims:** Do not claim Engineering Lab executes Python 3.14 or 3.15 in-browser, and never present 3.14/3.15-only syntax (`PEP 758` bracketless `except`, `PEP 750` t-strings, `PEP 810` lazy imports, `frozendict`, `PEP 798` comprehension unpacking) as runnable in the browser sandbox.
4. **Modern Python Coverage:** Teach stable modern Python concepts without unnecessary restriction; document 3.14/3.15-specific behaviors as clearly labelled `[VER]` prose / local-only notes with 3.12-compatible alternatives, and always pass `encoding="utf-8"` in file I/O.
5. **Pyodide Upgrade:** Deferred to a separate platform engineering milestone.

### Mandatory Code Verification Matrix (Enforced Throughout Chapter Production)

Every executable example, experiment, `solutionCode`, and `pythonTestHarness` must record its actual interpreter version and verification result in chapter `quality-report.json` `checks[]`:

| Execution Target | Verification Requirement | Missing-Interpreter Rule |
|---|---|---|
| **Pyodide Python 3.12.7** | **Mandatory** for all browser-executable curriculum code and harnesses | Must execute in Pyodide `v0.27.3`; never assumed without running |
| **Local Python 3.14** | Verify every claimed compatible example & local-mode script | If Python 3.14 is unavailable locally, record explicitly as **`Not verified`** (never mark passed) |
| **Local Python 3.15** | Verify every claimed compatible example & local-mode script | If Python 3.15 is unavailable locally, record explicitly as **`Not verified`** (never mark passed) |

---

## 7. Capstone Integration (`m1`–`m8` Preserved) `[Frozen Design]`

Existing milestone IDs `m1` through `m8` in [capstone-personal-data-collector.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/python-fundamentals/projects/capstone-personal-data-collector.json) are **preserved** (no `M1`–`M5` ID break) and expanded in-place to integrate the 5-module curriculum:

| Milestone ID | Module Focus | Integrated Capabilities | Chapters Exercised |
|---|---|---|---|
| `m1` | M1–M2 | Target schema specification, pure URL/query builder & invariant checks | `py-01`, `py-02`, `py-16` |
| `m2` | M2–M3 | Defensive HTTP fetcher via injected transport + custom exception hierarchy | `py-09`, `py-08` |
| `m3` | M3–M4 | Dataclass record models, lazy generator pipeline & validation rules | `py-04`, `py-06`, `py-18` |
| `m4` | M4 | Multi-module package layout + explicit UTF-8 CSV/JSON/text ingestion | `py-05`, `py-19`, `py-07`, `py-20` |
| `m5` | M4–M5 | Atomic output writer + structured `logging` (`getLogger(__name__)`) | `py-07`, `py-10` |
| `m6` | M5 | Unit test suite (`unittest` / `pytest` local) with boundary & fault-injection tests | `py-12` |
| `m7` | M5 | Testable CLI entry point `main(argv, stdin, stdout, stderr) -> int` + exit codes | `py-21` |
| `m8` | M5 | Virtual environment (`venv`), `pyproject.toml`, reproducible local execution & verification | `py-11` |

---

## 8. Platform Dependencies & Separately Scoped Improvements `[Frozen Design]`

- **No platform blockers** prevent authoring all 21 chapters today using Class A capabilities.
- **Documentation Sync (Pre-Authoring):** Update `CONTENT_FORMAT_SPEC.md` (`fill-code` uses `blanks[]` only; document `BookProjectsFileSchema` & `BookWeeklyProblemsFileSchema`) and `PRACTICAL_LAB_TEMPLATE.md` (note Pyodide `3.12.7` target).
- **Optional Separately Scoped Platform Tasks:** Pyodide `3.14` upgrade; `requiredPatterns` AST/regex check in `CodeQuestionRenderer`; capturing pre-exception `stdout` in `pyodide-worker.js`.

---

## 9. Source Verification & Curriculum Review Gates `[Frozen Design]`

- **Source Verification Rule:** All **`U`** and **`S`** rows in `sources.md` (plus Pyodide `3.12.7` checks for `sys.maxsize`, recursion limit, and virtual-FS imports) must be verified against `/3.14/` (or `/3.12/`) primary docs and executed before drafting each chapter's JSON.
- **Review & Publication Criteria:** All authored/migrated files remain `lifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"`, pass `npm run validate:curriculum` + 3-mutant harness checks, and require human SME sign-off (`CURRICULUM_REVIEW_CHECKLIST.md`) before advancing `draft` → `reviewed` → `verified` → `published`.

---

## 10. Non-Blocking Preferences & Pilot Scope

No unresolved architectural contradictions remain to block pilot chapter specification:
1. **Display Title Preference (Non-blocking):** Default `title` remains `"Course 1 — Python Programming"` (preserving `id: "python"`, `slug: "python-programming"`); maintainer may optionally switch the display string to `"Python Fundamentals"` at metadata time.
2. **5-Chapter Pilot Slice:** `py-14-names-objects-memory`, `py-02-control-flow-functions`, `py-03-collections`, `py-09-exceptions-validation`, and `py-07-file-handling` (calibrating `estimatedMinutes` and `minimumPracticeSolvedRatio` before scaling to all 21 chapters).

---

### Architecture Closure Record

- **Amendments Incorporated:**
  1. Explicit legacy chapter ID & exercise ID semantic compatibility rules plus 16-row cross-book dependency compatibility table (`cs`, `linux`, `git`, `networking` — §3.1).
  2. Self-contained HTTP client foundations required in `py-08-http-rest-apis` with `net-04-http-methods-status` moved to `relatedChapters` (`externalPrerequisites: []` — §4.1).
  3. Assessment distribution (~3 practice + ~2 questions + 1 mastery) reframed strictly as a planning baseline/guideline rather than a quota, preserving Class A/B/C compatibility (§5).
  4. Mandatory cross-version code verification matrix (`Pyodide Python 3.12.7` mandatory; `Local Python 3.14` & `3.15` verified or explicitly recorded `Not verified` — §6).
- **Final Consistency Review Result:** **Passed** — verified internal consistency across all 21 chapter IDs/orders/prerequisites, 8 learning outcomes, cross-book references, assessment rules, runtime policy, capstone milestones `m1`–`m8`, and `draft` / `pending_human_review` lifecycle gates.
- **Remaining Unresolved Items:** None blocking pilot specifications (optional display-title wording only).
- **Readiness Confirmation:** Architecture is frozen and **Approved for Pilot Chapter Specification** (5-chapter vertical slice). This authorizes detailed chapter-spec authoring only and does **not** approve curriculum content for publication.
