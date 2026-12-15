# Batch 1 Corrections: Chapters 1–5

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Status:** Technical corrections complete; human pedagogical review remains pending.

## Files changed

- `content/samples/python-engineering-fundamentals/chapters/01-pyf-01-programs-and-interpreter.json`
- `content/samples/python-engineering-fundamentals/chapters/02-pyf-02-values-types-expressions.json`
- `content/samples/python-engineering-fundamentals/chapters/03-pyf-03-names-objects-memory.json`
- `content/samples/python-engineering-fundamentals/chapters/04-pyf-04-control-flow.json`
- `content/samples/python-engineering-fundamentals/chapters/05-pyf-05-functions-call-stack.json`
- `docs/curriculum-revision/python-engineering-fundamentals/BATCH_1_CHAPTERS_1-5_CORRECTIONS.md`

No canonical curriculum, application code, schemas, validators, Chapters 6–21, or shared assets were changed. The 21-chapter structure and package identity were preserved.
No Git operations were performed.

## Corrections made

### Chapter 1 — Programs and the Python Interpreter

- Replaced the blanket bytecode-cache claim with the usual distinction between `python script.py`, imported source modules, and `python -m package.module`.
- Clarified that `__pycache__` reuse depends on the source loader and cache conditions; a directly run script's top-level code is normally compiled for that run.
- Updated the related internals step, summary, memory note, and assessment explanation without changing their IDs.

### Chapter 2 — Values, Types and Expressions

- Limited the binary64 description to the course target, CPython 3.12.7 in Pyodide 0.27.3. The glossary and implementation note now state that other Python implementations are not universally required to use that representation or precision.
- Replaced the claim that float arithmetic never overflows with operation-specific behavior and a runnable example: large-float multiplication produces `inf`, while a large integer-to-float conversion and float exponentiation raise `OverflowError` in the target runtime.
- Added the nonzero-divisor precondition to the floor-division/modulo identity and stated that `//` and `%` by zero raise `ZeroDivisionError`. Clarified the related practice hint.
- Completed the precedence table with unary bitwise inversion, shifts, bitwise AND, XOR, and OR in their correct relative positions.

### Chapter 3 — Names, Objects and Memory

- Clarified that CPython may reclaim an object promptly when its reference count reaches zero, while its storage can be reused or retained by Python's allocator rather than immediately returned to the operating system.
- Kept cyclic garbage collection in the explanation and clarified that reclaiming unreachable cycles does not imply an immediate drop in operating-system memory reports.
- Added limits on `copy.deepcopy()`: objects may not be meaningfully copyable; custom classes can control copying; external resources and intentional sharing need care; and deep copies can be costly or change sharing relationships.
- Updated the glossary, misconception, and internals wording consistently. Existing nested-list examples remain intact.

### Chapter 4 — Decisions and Loops

- Removed the unsupported “costs nothing extra” performance claim. The text now describes loop `else` as control flow that runs after normal completion and is skipped after `break`.
- Made the Collatz experiment's positive-integer starting domain explicit, added type/positive-value checks, and clarified that selected bounded runs do not prove the conjecture for all positive integers.
- Updated the `/` suggested tweak to note that it leaves the positive-integer experiment.
- Preserved the earlier `range()` count correction; the default-step, `a < b` condition and non-unit/descending caveat remain present.

### Chapter 5 — Functions and the Call Stack

- Made the factorial example reject booleans and non-integers with `TypeError` and negative integers with `ValueError`; the explanation now states its non-negative-integer domain.
- Clarified that assertions are useful for development, debugging, and internal assumptions, but may be removed by `python -O`. Essential runtime validation must use explicit checks and exceptions; tests and production validation have different purposes.
- Left assessment IDs and harness criteria unchanged.

## Content and identity preservation

- No instructional sections, examples, exercises, assessments, or mastery challenges were removed or replaced wholesale.
- Existing chapter IDs, nested IDs (including section/content/exercise/assessment/objective IDs), chapter metadata, ordering, and section structure in Chapters 1–5 matched pre-edit structural baselines.
- No exercise acceptance criteria or IDs changed. The Chapter 2 practice hint was clarified; no study-time estimates were changed.
- Chapter 4's earlier `range()` correction remains intact.
- The package remains `python-engineering-fundamentals`, lifecycle `draft`, with `pedagogicalVerification: pending_human_review`.

## Verification performed

- Parsed all 21 chapter JSON files successfully.
- Executed the changed and related examples in the bundled Pyodide 0.27.3 / Python 3.12.7 runtime:
  - Chapter 2 overflow example produced `inf`; conversion and exponentiation raised `OverflowError`. Separate `// 0` and `% 0` cases raised `ZeroDivisionError`.
  - Chapter 2 negative floor-division/modulo example matched its expected output.
  - Chapter 3 shallow/deep list-copy example matched its expected output.
  - Chapter 4 Collatz experiment reached 1 after 8 steps for `n = 6`; boolean and zero starts raised the expected `TypeError` and `ValueError`. The loop-`else` prime example matched its expected output.
  - Chapter 5 factorial returned the expected values for 0, 1, and 5, and rejected `True`, `2.5`, and `-1` with the expected exceptions. The assertion example matched its expected output. Separate optimized/non-optimized checks confirmed that `optimize=1` removes an `assert`, while `optimize=0` raises `AssertionError`.
- These runtime checks were executed directly against the bundled runtime; no test source files were added.
- `npm run validate:curriculum` — passed; 0 errors, 0 warnings, all 8 books technically valid, and reproducible ZIP checks passed.
- `npm test` — passed; 65 tests passed, 0 failed.
- The validator writes generated reports under `dist/reports`; their pre-validation contents were restored after the checks to keep this correction pass scoped to the listed files.
- The package-generation command `npm run build:packages` was not run in this pass. The validator's reproducible ZIP check passed.

## Remaining review

No technical issues were reported by curriculum validation. Human review is still required to assess the teaching changes; this work does not mark the book pedagogically verified or published.
