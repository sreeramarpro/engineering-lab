# Batch 2 Corrections: Chapters 6, 7, 9, 10 and 13

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Status:** Technical corrections complete; human pedagogical review remains pending.

## Files changed

- `content/samples/python-engineering-fundamentals/chapters/06-pyf-06-sequences.json`
- `content/samples/python-engineering-fundamentals/chapters/07-pyf-07-dicts-and-sets.json`
- `content/samples/python-engineering-fundamentals/chapters/09-pyf-09-exceptions-context-managers.json`
- `content/samples/python-engineering-fundamentals/chapters/10-pyf-10-iterators-generators.json`
- `content/samples/python-engineering-fundamentals/chapters/13-pyf-13-modules-imports-packages.json`
- `docs/curriculum-revision/python-engineering-fundamentals/BATCH_2_CHAPTERS_6_7_9_10_13_CORRECTIONS.md`

No canonical curriculum, application code, schemas, validators, package-building logic, shared assets, Chapters 1–5, Chapter 8, Chapters 11–12, or Chapters 14–21 were changed.

## Corrections made

### Chapter 6 — Sequences

- The `sys.getsizeof()` experiment now explicitly says that it measures the list object itself, not recursively referenced element contents.
- The `deque` explanation now identifies efficient operations at both ends while warning that arbitrary indexing and list-like middle operations are not equivalent.
- Repeated string concatenation is qualified: it can copy growing string data, CPython may optimize some patterns, and the optimization is not a general guarantee. `join()` remains the reliable general-purpose recommendation.

### Chapter 7 — Hash Tables

- Hashability is now explained by stable lifetime hash values and equal-hash-for-equal-objects rather than as strict immutability.
- The toy hash table and its experiment now detect a full table. Insertion raises `OverflowError` after every slot is checked, while lookup finishes false when all slots are occupied or an empty slot is reached.
- Lookup and membership descriptions consistently distinguish average-case `O(1)` from worst-case behavior.
- `PYTHONHASHSEED` now explains hash-randomization protection and controls for supported types without claiming portable set iteration order.
- Existing practice and assessment explanations were aligned with the hash/equality contract.

### Chapter 9 — Exceptions and Context Managers

- `finally` is described as running on every normal Python control-flow exit, including normal completion, `return`, `break`, `continue`, exception propagation, and matching handler exit.
- The explanation now excludes abrupt process termination, interpreter crashes, and power loss from cleanup guarantees.
- Context-manager exit cleanup is similarly qualified as ordinary control-flow cleanup, not protection against failures that prevent Python from executing `__exit__`.
- Matching handlers are described as continuing after the `try` statement only when the handler completes normally. Raising a new exception or bare `raise` re-raises and can propagate.
- The `try` block cost text now identifies the observation as modern-CPython behavior rather than a Python language guarantee.

### Chapter 10 — Iterators and Generators

- Lazy iteration is no longer described as guaranteeing constant memory. The text distinguishes the small generator object and incremental processing from implementation state and buffering consumers.
- The pipeline explanation now notes suspended stage state and possible consumer buffering.
- The conceptual `for` loop expansion is explicitly simplified and not a literal implementation expansion.
- `groupby()` now clearly means consecutive equal keys; sorting is presented as one possible global-grouping strategy with order and memory trade-offs.
- Generator cleanup now explains `close()`, `GeneratorExit`, opportunity for `finally`, the `RuntimeError` yielded while handling `GeneratorExit`, and the lack of a portable garbage-collection resource-management strategy.
- Normal finite generator consumption remains distinct from explicit cleanup for resource-owning generators.

### Chapter 13 — Modules, Imports and Packages

- The opening sequence and internals now agree: check `sys.modules`, find on a miss, create and insert the module object, execute it, then bind.
- The circular-import explanation now makes the partially initialized module visible in `sys.modules` before execution explicit.
- `from m import name` now says it binds a local name to the currently referenced object, not copies the object or creates a live link.
- Package terminology now distinguishes regular packages, which commonly use `__init__.py`, from namespace packages that can exist without it.
- The circular-import expected output no longer contains a hardcoded temporary directory.
- The import lab tracks and removes its own temporary `sys.path` entry, clears relevant lab modules, and cleans up the temporary directory after demonstration. Repeated execution was checked with a fresh run.

## Verification performed

All 21 chapter JSON files parsed successfully.

Structural identity and content baselines for the five edited chapter files remain unchanged for:

- schema and chapter metadata,
- chapter and section IDs,
- ordering,
- learning objectives,
- practice and assessment IDs.

The structural hash check passed for Chapters 6, 7, 9, 10, and 13.

### Pyodide runtime checks

Executed with bundled Pyodide 0.27.3 / Python 3.12.7:

- Chapter 6 mastery harness passed.
- Chapter 7 toy full-table insertion raised `OverflowError`, and absent/full-table lookup terminated correctly.
- Chapter 7 mastery harness passed.
- Chapter 9 `finally` examples and return/cleanup behavior passed.
- Chapter 9 mastery harness passed.
- Chapter 10 `GeneratorExit` and `close()` cleanup passed; yielding during `GeneratorExit` raised `RuntimeError` as expected.
- Chapter 10 `groupby()` consecutive-run example passed.
- Chapter 10 mastery harness passed.
- Chapter 13 import lab produced the expected cache behavior on two consecutive executions and cleaned temporary state.
- Chapter 13 circular import produced `ImportError` with stable partially-initialized/circular-import classification.
- Chapter 13 mastery harness passed.

No network requests or live HTTP/2 tests were used.

### Project checks

- `npm run validate:curriculum` — passed with 0 errors and 0 warnings; all 8 books passed technical validation and reproducible ZIP checks.
- `npm test` — passed: 65 tests passed, 0 failed.

The package remains `python-engineering-fundamentals`, `draft`, with `pedagogicalVerification: pending_human_review`. No Git operations were performed.

## Remaining limitations

- Hash table and lazy-iteration explanations remain introductory; implementation-specific internals are not presented as Python language guarantees.
- Generator cleanup is still dependent on ordinary Python execution; external resource ownership must be designed into the generator or context manager.
- Import cleanup in short-lived educational examples cannot cover every custom finder, loader, or process-level import side effect.
- Human pedagogical review remains pending.
