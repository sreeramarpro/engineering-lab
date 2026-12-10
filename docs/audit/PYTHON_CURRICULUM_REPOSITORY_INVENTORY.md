# Python Curriculum — Repository Reality & Migration Inventory

**Investigation Date:** 2026-12-10  
**Branch:** `feature/public-curriculum-catalog` (strictly read-only inspection; working tree untouched)  
**Planning Documents Status:** **Not present in workspace** — `architecture-review.md`, `assessment-architecture.md`, `practical-progression.md`, `existing-content-migration.md`, and `sources.md` were not found anywhere in `c:\Users\ayith\OneDrive\Desktop\learning`. Per instructions, their contents were not guessed or recreated; this inventory documents all repository facts required for architectural decisions (with **Not verified** noted where comparison against the external 21-chapter draft depends on those missing files).

---

## 1. Existing Python Book Inventory

*Confirmed by source code (`content/books/python-fundamentals/book.json`, `quality-report.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `chapters/*.json`, `projects/capstone-personal-data-collector.json`).*

- **Book ID:** `python` (`slug`: `python-programming`)
- **Title:** `Course 1 — Python Programming`
- **Content Version / Schema Version:** `1.0.0` / `1.0.0`
- **Lifecycle Status:** `draft` (`quality-report.json` `pedagogicalVerification`: `pending_human_review`)
- **Modules:**
  1. `python-fundamentals` (`Module 1: Python Fundamentals`): `py-01` .. `py-06`
  2. `python-real-apps` (`Module 2: Python for Real Applications`): `py-07` .. `py-12`
- **Auxiliary Files:**
  - `glossary.json`: `4` terms
  - `references.json`: `2` references
  - `projects/capstone-personal-data-collector.json`: `8` milestones (`m1`..`m8`, all `pyodide` or `local-cli` runtime)
  - `weeklyProblemsPath`: **not configured** on `python` (weekly CS problems reside in `cs`)

### Chapter-by-Chapter Inventory (12 Chapters)

| Order (Week) | Chapter ID & Slug | Title | Prerequisites | Objectives (`id`) | Practice / Assessment / Mastery IDs | Assets & Visualization (`vizId`) | Experiment (`runtime`) |
|---:|---|---|---|---|---|---|---|
| 1 (W1) | `py-01-variables-types`<br>`variables-data-types-operators` | Variables, Data Types and Operators | `[]` | `py-01-variables-types-obj-1..4` | `py01-p1` (`predict-output`), `py01-p2` (`mcq`), `py01-p3` (`coding`); `py01-a1` (`mcq`), `py01-a2` (`predict-output`); `py01-mastery` (`coding`) | `assets/python-object-model.svg` (`python-overview-diagram`)<br>`vizId`: `python-variables` | `pyodide`: Probe Identity, Reference Counts & Float Precision |
| 2 (W1) | `py-02-control-flow-functions`<br>`conditions-loops-functions` | Conditions, Loops and Functions | `py-01-variables-types` | `py-02-control-flow-functions-obj-1..4` | `py02-p1` (`predict-output`), `py02-p2` (`debug`); `py02-a1` (`mcq`); `py02-mastery` (`coding`) | None<br>`vizId`: `python-control-flow` | `pyodide`: Observe the Mutable Default Trap & Loop Control |
| 3 (W2) | `py-03-collections`<br>`lists-tuples-sets-dictionaries` | Lists, Tuples, Sets and Dictionaries | `py-01-variables-types`, `py-02-control-flow-functions` | `py-03-collections-obj-1..4` | `py03-p1` (`mcq`), `py03-p2` (`coding`); `py03-a1` (`predict-output`); `py03-mastery` (`coding`) | None<br>`vizId`: `python-collections` | `pyodide`: Measure Set vs List Membership Speed & Explore Dict Mutability |
| 4 (W2) | `py-04-strings-comprehensions`<br>`strings-slicing-comprehensions` | Strings, Slicing and Comprehensions | `py-03-collections` | `py-04-strings-comprehensions-obj-1..4` | `py04-p1` (`predict-output`), `py04-p2` (`coding`); `py04-a1` (`mcq`); `py04-mastery` (`coding`) | None<br>`vizId`: `python-strings-slicing` | `pyodide`: Test Slice Clamping, Debug f-strings & Comprehensions |
| 5 (W3) | `py-05-modules-packages`<br>`modules-packages-imports` | Modules, Packages and Imports | `py-02-control-flow-functions` | `py-05-modules-packages-obj-1..4` | `py05-p1` (`mcq`), `py05-p2` (`coding`); `py05-a1` (`mcq`); `py05-mastery` (`coding`) | None<br>`vizId`: `python-modules` | `pyodide`: Inspect `sys.modules`, `sys.path`, and Dynamic Module Creation |
| 6 (W3) | `py-06-oop-basics`<br>`object-oriented-programming-basics` | Object-Oriented Programming Basics | `py-01-variables-types`, `py-05-modules-packages` | `py-06-oop-basics-obj-1..4` | `py06-p1` (`mcq`), `py06-p2` (`coding`); `py06-a1` (`predict-output`); `py06-mastery` (`coding`) | None<br>`vizId`: `python-oop` | `pyodide`: Inspect Instance `__dict__` and Bound Methods |
| 7 (W4) | `py-07-file-handling`<br>`file-handling-csv-json-text` | File Handling: CSV, JSON and Text Files | `py-03-collections`, `py-04-strings-comprehensions` | `py-07-file-handling-obj-1..4` | `py07-p1` (`mcq`), `py07-p2` (`coding`); `py07-a1` (`mcq`); `py07-mastery` (`coding`) | None<br>`vizId`: `python-files` | `pyodide`: Parse CSV & JSON Using Virtual Filesystem in Browser |
| 8 (W5) | `py-08-http-rest-apis`<br>`http-requests-rest-apis` | HTTP Requests and REST API Consumption | `py-07-file-handling`, `net-04-http-methods-status` | `py-08-http-rest-apis-obj-1..4` | `py08-p1` (`mcq`), `py08-p2` (`coding`); `py08-a1` (`mcq`); `py08-mastery` (`coding`) | None<br>`vizId`: `python-http-api` | `pyodide`: Test URL Building, Status Classification & Mocked API Pagination |
| 9 (W6) | `py-09-exceptions-validation`<br>`exception-handling-input-validation` | Exception Handling and Input Validation | `py-06-oop-basics`, `py-07-file-handling` | `py-09-exceptions-validation-obj-1..4` | `py09-p1` (`mcq`), `py09-p2` (`coding`); `py09-a1` (`predict-output`); `py09-mastery` (`coding`) | None<br>`vizId`: `python-exceptions` | `pyodide`: Compare Broad vs Specific `try/except` and Exception Chaining |
| 10 (W6) | `py-10-logging-debugging`<br>`logging-and-debugging` | Logging and Debugging | `py-05-modules-packages`, `py-09-exceptions-validation` | `py-10-logging-debugging-obj-1..3` | `py10-p1` (`mcq`), `py10-p2` (`coding`); `py10-a1` (`mcq`); `py10-mastery` (`coding`) | None<br>`vizId`: `python-logging-debug` | `pyodide`: Test Log Level Filtering & Traceback Capture in Memory |
| 11 (W7) | `py-11-venv-dependencies`<br>`virtual-environments-dependency-management` | Virtual Environments and Dependency Management | `py-05-modules-packages` | `py-11-venv-dependencies-obj-1..4` | `py11-p1` (`mcq`), `py11-p2` (`coding`); `py11-a1` (`mcq`); `py11-mastery` (`coding`) | None<br>`vizId`: `python-venv` | `pyodide`: Verify Runtime Prefix & Package Version Parsing |
| 12 (W7) | `py-12-typing-pytest`<br>`type-hints-and-pytest` | Type Hints and Testing with pytest | `py-06-oop-basics`, `py-09-exceptions-validation` | `py12-typing-pytest-obj-1..3` (`py-12-...`) | `py12-p1` (`mcq`), `py12-p2` (`coding`); `py12-a1` (`mcq`); `py12-mastery` (`coding`) | None<br>`vizId`: `python-typing-pytest` | `pyodide`: Inspect `__annotations__` and Write Mini Assertion Tests |

All 12 chapters currently have `troubleshooting: []` (`0` items) and `contentBlocksCount: 0` (legacy `explanation`/`internals` only).

---

## 2. Benchmark Chapter Findings

*Confirmed by source code (`content/samples/benchmark-python-memory/*`) and automated test (`tests/learning-experience-engine.test.ts`).*

- **Book ID:** `benchmark-python-memory` (`contentVersion`: `1.0.0`, `lifecycleStatus`: `draft`, `pedagogicalVerification`: `pending_human_review`)
- **Chapter:** `py-mem-01-names-objects-aliasing` — *Variables, Objects, and Memory in Python*
- **Content Format:** Uses `contentSchemaVersion: "1.0.0"` with **17** `contentBlocks[]`, **2** `troubleshooting[]` items, and **2** SVG assets (`assets/names-objects-rebinding.svg`, `assets/shallow-vs-deep-aliasing.svg`).
- **Visualization:** `vizId: "python-variables"` (registered in `visualizationRegistry.tsx`).
- **Assessments:** Exercises 8 distinct assessment types: `pyb-p1` (`multiple-choice`), `pyb-p2` (`predict-output`), `pyb-p3` (`ordering`), `pyb-p4` (`matching`), `pyb-p5` (`fill-code`), `pyb-p6` (`debugging`), `pyb-a1` (`multiple-select`), `pyb-a2` (`numerical`), `pyb-a3` (`short-answer`, `rubric-self`), `pyb-mastery` (`code-challenge`).

---

## 3. Cross-Book Dependency Inventory

*Confirmed by source code across `content/books/*` and `content/packs/*`.*

- **Pack Reference (`content/packs/programming-foundations/pack.json`):**
  - References `bookId: "python"`, `slug: "python-programming"`, `path: "../../books/python-fundamentals"`, `versionConstraint: "^1.0.0"`, `required: true`, `order: 1`.
- **Incoming Prerequisites from Other Books (BREAKING IF RENAMED/REMOVED):**
  - `cs` (`curriculum-map.json` `externalPrerequisites` & chapter `prerequisites`):
    - `cs-01-arrays-lists` -> `py-01-variables-types`
    - `cs-02-hash-maps-sets` -> `py-03-collections`
    - `cs-03-stacks-queues` -> `py-02-control-flow-functions`
  - `git` (`curriculum-map.json` `externalPrerequisites` & chapter `prerequisites`):
    - `git-05-github-actions` -> `py-12-typing-pytest`
  - `linux` (`curriculum-map.json` `externalPrerequisites` & chapter `prerequisites`):
    - `linux-05-env-packages` -> `py-11-venv-dependencies`
- **Incoming `relatedChapters` (Soft Links from Other Books):**
  - `cs-01`, `cs-02`, `cs-05` -> `py-03-collections`; `cs-04` -> `py-02-control-flow-functions`; `cs-06` -> `py-01-variables-types`; `cs-07` -> `py-08-http-rest-apis`
  - `git-03` -> `py-12-typing-pytest`; `git-04` -> `py-11-venv-dependencies`; `git-05` -> `py-12-typing-pytest`
  - `linux-02` -> `py-07-file-handling`; `linux-04` -> `py-10-logging-debugging`; `linux-05` -> `py-11-venv-dependencies`; `linux-06` -> `py-08-http-rest-apis`
  - `networking` (`net-04-http-methods-status`) -> `py-08-http-rest-apis`
- **Outgoing Prerequisites from `python`:**
  - `py-08-http-rest-apis` declares `net-04-http-methods-status` as a prerequisite!

---

## 4. Learner-Progress Migration Safety

*Confirmed by source code (`src/types/curriculum.ts`, `src/lib/storage/learnerStore.ts`, `src/lib/library/importPlanner.ts`, `src/lib/assessment/evaluator.ts`, `src/app/notes/page.tsx`) and automated tests (`tests/learning-experience-engine.test.ts`, `tests/m6-hardening.test.ts`).*

1. **Keying (`LearnerState` in `src/types/curriculum.ts`):**
   - `lessonProgress`: keyed by `lessonId` (`chapter.id`, e.g. `py-01-variables-types`).
   - `practiceResults` & `assessmentResults`: keyed by `exercise.id` (e.g. `py01-p1`, `py01-a1`).
   - `notes[]`, `bookmarks[]`, `difficultTopics[]`: keyed by `lessonId`.
   - `capstoneMilestones`: keyed by milestone `id` (`m1`..`m8`).
2. **When an Installed Book Removes/Renames Chapters (`importPlanner.ts` lines 35–43, 76–77):**
   - `analyzeBookImport` detects any `lessonProgress[cid]` missing in the incoming `chapter.id` set and flags `conflictType: "incompatible-content"` (`defaultAction: "skip"`, blocking silent overwrite unless user explicitly forces override).
   - If forced or uninstalled, `learnerStore` records are **retained** (not deleted); `/notes` displays fallback labels `(book currently uninstalled)` (`src/app/notes/page.tsx`), while removed chapter IDs become unreachable from course navigation.
3. **Question Version Changes (`evaluator.ts` `isAttemptCurrentForVersion`):**
   - Legacy records without `recordedQuestionVersion` stay valid **only** when `questionVersion` is omitted / `"1.0.0"`.
   - Bumping `questionVersion` (e.g. `"2.0.0"`) invalidates prior `solved` status for completion/mastery and resets active `maxAttempts`/`allowRetry` locks so learners re-verify against the new question without erasing historical `attempts`/`lastAnswer` (`tests/learning-experience-engine.test.ts`).
4. **In-Place Migration Safety:**
   - Upgrading existing chapters in-place **preserves** learner progress cleanly **iff**: (a) `book.id === "python"` and `slug === "python-programming"`, (b) all 12 existing `chapter.id` values remain present (never removed or renamed, especially the cross-book targets `py-01`, `py-02`, `py-03`, `py-11`, `py-12`), and (c) unchanged questions keep their IDs and `questionVersion: "1.0.0"`, while substantially rewritten questions keep their ID and bump `questionVersion` to `"2.0.0"`.

---

## 5. Actual Content Schema Contract & Doc Discrepancies

*Confirmed by source code (`src/types/package.ts`, `src/types/contentBlocks.ts`, `src/lib/packages/schemas.ts`, `src/lib/packages/contentBlockSchemas.ts`, `src/lib/assessment/schemas.ts`, `docs/curriculum-authoring/CONTENT_FORMAT_SPEC.md`).*

- **Chapter Metadata & Sections (`ChapterSchema`):**
  - Required top-level fields: `schemaVersion` (`1.x.x`), `id`, `slug`, `bookId`, `moduleId`, `moduleTitle`, `order` (contiguous `1..N`), `week` (`>=1`), `title`, `shortDescription`, `estimatedMinutes`, `prerequisites[]`, `prerequisiteConcepts[]`, `relatedChapters[]`, `keywords[]`, `objectives[]` (min 1), `learningObjectives[]` (min 1), `sections[]` (keys `'A'|'B'|'C'|'D'|'E'|'F'|'G'|'H'|'T'`), `lifecycleStatus`.
- **Explanations, Internals, Assets & Visualizations:**
  - **Legacy `explanation` and `internals` remain mandatory even when `contentBlocks[]` is used:** `explanation.overview` (min 1), `explanation.whyItExists`, `explanation.problemItSolves`, `internals.summary`, `internals.mechanismSteps` (min 1), `internals.deepDiveNote`, `practicalApplication.useCases` (min 1), and `practice` (min 1) are all strictly required by `ChapterSchema`.
  - **`contentBlocks[]`** supports 9 block types (`heading`, `paragraph`, `list`, `code`, `table`, `callout`, `diagram`, `visualization`, `math`) and 6 `InlineRun` types (`text`, `bold`, `italic`, `code`, `math`, `link`). `LessonView.tsx` renders `contentBlocks` only for `section: 'B' | 'C' | 'D' | 'G'`.
  - **Visualizations:** `VisualizationHost.tsx` renders interactive React widgets only for IDs registered in `visualizationRegistry.tsx` (`python-variables`..`python-typing-pytest`); any new `visualization.id` falls back safely to the `Declarative Visual Spec` card + local `assets[]` SVGs/images.
- **Confirmed Documentation-vs-Schema Discrepancies:**
  1. `CONTENT_FORMAT_SPEC.md` line 166 states `fill-code` supports `codeTemplate + blanks` **or** `starterCode + pythonTestHarness` (`auto`). In actual code, `AssessmentQuestionHost` routes `fill-code` strictly to `FillCodeBlanksRenderer` (`evaluateFillCodeBlanksSubmission`), which **requires `blanks[]`** and ignores `pythonTestHarness`.
  2. `ExerciseBaseObjectSchema` allows `requiredPatterns: string[]`, and `AssessmentSchema` allows `correctAnswer: string | number`, but `CodeQuestionRenderer` does **not** enforce `requiredPatterns`, and `evaluateChoiceSubmission` requires `correctAnswer` to be a 0-based `number` index (`picked === exercise.correctAnswer`).
  3. `BookProjectsFileSchema` `practicalTask.runtime` allows `'pyodide' | 'local-cli'`, whereas `LabExperimentSchema` `runtime` allows `'pyodide' | 'wsl-local' | 'git-sim' | 'network-sim' | 'declarative'`.

---

## 6. Assessment Harness Capabilities

*Confirmed by source code (`public/workers/pyodide-worker.js`, `src/components/lab/CodeLab.tsx`, `src/components/assessment/CodeQuestionRenderer.tsx`, `src/lib/assessment/evaluator.ts`).*

| Capability | Status | Exact Mechanism / Limitation |
|---|---|---|
| Test learner functions/classes directly | **Yes** (Confirmed by source code) | `code` and `testHarness` execute sequentially inside the same `pyodide.globals.get('dict')()` namespace. |
| Execute multiple test cases | **Yes** (Confirmed by source code & runtime) | `pythonTestHarness` runs arbitrary Python `assert`s, loops, and multi-case test functions. |
| Capture `stdout` and `stderr` | **Yes, with caveat** (Confirmed by source code) | `pyodide.setStdout({ batched })` and `setStderr({ batched })` capture output; however, if `runPythonAsync(code)` raises an uncaught top-level exception, the `catch` block returns `stdout: ''` (discarding earlier prints). |
| Inspect `logging` output | **Indirectly** (Confirmed by source code) | `logging` writes to `stderr` by default (visible in UI), but `pythonTestHarness` can only assert on log records if it explicitly attaches an in-memory `logging.Handler` / `io.StringIO` inside the harness. |
| `stdin` / `input()` support | **No** (Confirmed by source code) | `pyodide.setStdin` is not configured in `pyodide-worker.js`; interactive `input()` calls are unsupported in browser Pyodide. |
| Hidden test inputs | **UI-hidden** (Confirmed by source code) | `CodeLab` only puts `starterCode` in CodeMirror; `pythonTestHarness` is not shown in the editor (only pass/fail + assertion `testError` is displayed). Raw JSON remains inspectable in browser storage. |
| Detect common wrong implementations | **Yes** (Confirmed by source code) | Via behavioral/edge-case `assert`s in `pythonTestHarness` (note: static `requiredPatterns` field is unused). |
| Deterministic auto-graded types | **10 of 11** (Confirmed by source code & test) | `multiple-choice` (`mcq`), `multiple-select`, `predict-output`, `fill-code` (`blanks[]`), `code-challenge` (`coding`), `debugging` (`debug`), `ordering`, `matching`, `numerical`, `short-answer` (with `gradingMode: "auto"` + `expectedKeywords`), and `practical-challenge` (only with `starterCode` + `pythonTestHarness`). |

---

## 7. Runtime & Version Compatibility

*Confirmed by source code (`public/pyodide/v0.27.3/pyodide-lock.json`, `public/workers/pyodide-worker.js`, `public/sw.js`) and runtime execution.*

- **Pinned Pyodide Version:** `v0.27.3` (self-hosted at `/pyodide/v0.27.3/`, lazily cached by `public/sw.js`).
- **Actual Python Version in Browser:** **`3.12.7`** (`arch: "wasm32"`, `platform: "emscripten_3_1_58"` in `pyodide-lock.json`).
- **Local Execution Guides:** Existing chapters reference `"Local Python 3.14"` (`localGuide.environmentLabel`).
- **Incompatibility with Proposed Python 3.14 / 3.15 Policy:**
  - Any browser-executed `starterCode`, `experiment`, or `pythonTestHarness` using **Python 3.13, 3.14, or 3.15-only syntax or stdlib features** (e.g., PEP 750 t-strings, PEP 649/749 annotation semantics, `compression.zstd`, 3.14 `except` syntax without parentheses) **will fail with `SyntaxError`/`ImportError` in Pyodide `3.12.7`**.
  - Emscripten `wasm32` sandbox also restricts real OS networking (`urllib`/`requests` to external APIs requires mocked/injected fetchers or local mode), `subprocess`, raw sockets, and `input()`.

---

## 8. Proposed Architecture Compatibility

- **Plan-Specific Mapping:** **Not verified** — the five draft planning documents (`architecture-review.md`, `assessment-architecture.md`, `practical-progression.md`, `existing-content-migration.md`, `sources.md`) were not present in the workspace, so the proposed 21-chapter list cannot be compared chapter-by-chapter against repository IDs here.
- **Verified Architectural Constraints for Any 21-Chapter Expansion:**
  1. **Must retain all 12 existing IDs (`py-01`..`py-12`)** or update cross-book prerequisites in `cs`, `git`, `linux` and handle `importPlanner` `missingProgressedChapterIds` conflicts.
  2. **New chapters** (e.g., chapters 13–21) can use new stable IDs (`py-13-*`..`py-21-*`) without breaking existing `LearnerState` or cross-book links, and will render cleanly via `CurriculumEngine` + `Declarative Visual Spec` fallback even without adding new React widgets to `visualizationRegistry.tsx`.
  3. **In-browser practicals** requiring real HTTP calls, `venv`/`pip`/`uv` CLI commands, `pytest` CLI execution, or `input()` cannot run natively in Pyodide `3.12.7` and must use either dependency-injected/in-memory browser simulations + `localGuide` (pattern already used in `py-08`, `py-11`, `py-12`, and `capstone-personal-data-collector.json`).

---

## 9. Unresolved Decisions Requiring Maintainer Approval

1. **ID Preservation Strategy:** Should the 21-chapter redesign keep all 12 existing `py-01`..`py-12` IDs (preserving `cs`/`git`/`linux` cross-book links and `LearnerState` backward compatibility) and add 9 new IDs, or perform a breaking `2.0.0` ID migration with cross-book updates?
2. **Python Version Policy:** Should all browser-runnable code be capped at **Python 3.12** compatibility (matching Pyodide `v0.27.3` / `3.12.7`) while teaching Python 3.14 differences conceptually / in `localGuide`, or should Pyodide be upgraded when a 3.13/3.14 release ships?
3. **`questionVersion` Bumping Policy:** When rewriting existing `py01..py12` exercises, which items warrant `questionVersion: "2.0.0"` (requiring learners to re-solve) vs `"1.0.0"`?
4. **`fill-code` & `requiredPatterns` Schema Alignment:** Should authors strictly follow `blanks[]` for `fill-code` (updating `CONTENT_FORMAT_SPEC.md`), or should `CodeQuestionRenderer` be extended in code later?
