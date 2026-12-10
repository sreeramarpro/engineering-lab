# Python Fundamentals — Curriculum Map

> **Status: DRAFT planning artifact — not reviewed, verified or published.** These are chapter *architectures*, not chapter specifications and not lessons. Each chapter still needs a full `CHAPTER_SPEC_TEMPLATE.md` spec (Phase 3) before JSON is written.
> Tags: `[LANG]` language semantics · `[CPY]` CPython implementation · `[VER]` version-specific · `[GEN]` general concept · `[LIB]` standard-library behaviour.
> Objective IDs are written `obj-N` and expand to `<chapter-id>-obj-N`. Bloom verbs follow `CONTENT_FORMAT_SPEC.md` (`remember`, `understand`, `apply`, `analyze`, `evaluate`, `create`).

---

## A. Sequencing rationale (why this order)

1. **Execution model before syntax detail (Ch. 1–3).** A beginner who learns `x = 5` as "a box holding 5" has to unlearn it later. Ch. 1 shows what a program *is* to the machine; Ch. 2 establishes that values are objects with types; Ch. 3 makes name-binding, identity, mutability and lifetime explicit. Everything later (parameters, closures, dict keys, context managers, imports) is a consequence of this model.
2. **Control flow before functions (Ch. 4 → 5)**, but **functions before containers (Ch. 5 → 6–7)**. From Ch. 5 on, learners write *testable functions*, so assessments can use deterministic harnesses instead of top-level-name assertions. Container chapters then use functions in their exercises. Function content is split: Ch. 5 is the call mechanism; Ch. 8 (arguments, scope, closures) comes *after* sequences and dicts because `*args`/`**kwargs`, mutable defaults and closure capture need lists, tuples and dicts to be meaningful.
3. **Hash tables right after sequences (Ch. 7).** Dicts/sets reuse aliasing (Ch. 3) and the sequence cost vocabulary (Ch. 6), and are the substrate of instance attributes (Ch. 11), namespaces (Ch. 13) and JSON (Ch. 16).
4. **Exceptions before iterators (Ch. 9 → 10).** `StopIteration` is how `for` terminates; generators and context managers both depend on exception semantics.
5. **Classes after exceptions and dicts (Ch. 11–12).** Validation uses exceptions; instance state is a dict; the data model protocols (Ch. 12) are the formal version of ideas already met (`__iter__`, `__enter__`, `__hash__`).
6. **Modules before I/O (Ch. 13).** `__name__`, the import cache and namespaces are needed by `pathlib`/`json` usage, logging, `argparse` and testing.
7. **Bytes/encodings before files and JSON (Ch. 14 → 15–16)**, because reading a file *is* decoding bytes. This is also where Windows learners meet the locale-encoding trap.
8. **Testing after classes and modules (Ch. 17)**, because `unittest.TestCase` is a class and tests import the code under test. Earlier chapters seed the habit: `assert` appears in Ch. 5, `assertRaises`-style thinking in Ch. 9, and learners *read* assert-based harnesses from Ch. 1.
9. **Debugging/logging, CLI, environments, HTTP last (Ch. 18–21).** Each integrates earlier material. Environments (Ch. 20) precede HTTP (Ch. 21) so third-party clients such as `requests` can be installed properly, and follow CLI (Ch. 19) so entry points can be packaged.

> **Considered and rejected.** (a) *Classes before data structures* — makes mutability and hashing harder to motivate. (b) *Virtual environments in week 1* — the import system (Ch. 13) is the prerequisite for understanding why they exist; learners in week 1 use the system Python and the browser sandbox. (c) *Testing as an early chapter* — `unittest` needs classes and imports; the habit is seeded earlier without the framework.

---

## B. Schema-mapping summary (for `curriculum-map.json` and `book.json`)

| # | Chapter ID | Module | order | week | min | `prerequisites` | practice | questions | mastery | Experiment runtime |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `py-01-programs-and-interpreter` | m1 | 1 | 1 | 120 | — | 3 | 2 | yes | `pyodide` |
| 2 | `py-02-values-types-expressions` | m1 | 2 | 1 | 150 | 01 | 3 | 2 | yes | `pyodide` |
| 3 | `py-03-names-objects-memory` | m1 | 3 | 2 | 150 | 02 | 3 | 2 | yes | `pyodide` |
| 4 | `py-04-control-flow` | m1 | 4 | 3 | 150 | 02, 03 | 3 | 2 | yes | `pyodide` |
| 5 | `py-05-functions-call-stack` | m2 | 5 | 3 | 150 | 03, 04 | 3 | 2 | yes | `pyodide` |
| 6 | `py-06-sequences` | m2 | 6 | 4 | 150 | 03, 04, 05 | 3 | 2 | yes | `pyodide` |
| 7 | `py-07-dicts-and-sets` | m2 | 7 | 5 | 150 | 03, 06 | 3 | 2 | yes | `pyodide` |
| 8 | `py-08-scope-closures-first-class` | m2 | 8 | 5 | 150 | 05, 06, 07 | 3 | 2 | yes | `pyodide` |
| 9 | `py-09-exceptions-context-managers` | m3 | 9 | 6 | 150 | 04, 05 | 3 | 2 | yes | `pyodide` |
| 10 | `py-10-iterators-generators` | m3 | 10 | 7 | 150 | 04, 05, 06, 09 | 3 | 2 | yes | `pyodide` |
| 11 | `py-11-classes-instances` | m3 | 11 | 8 | 150 | 05, 07, 09 | 3 | 2 | yes | `pyodide` |
| 12 | `py-12-inheritance-data-model` | m3 | 12 | 9 | 150 | 09, 10, 11 | 3 | 2 | yes | `pyodide` |
| 13 | `py-13-modules-imports-packages` | m4 | 13 | 9 | 150 | 03, 05, 09 | 3 | 2 | yes | `pyodide` (+ local guide) |
| 14 | `py-14-text-bytes-encodings` | m4 | 14 | 10 | 120 | 02, 06, 09 | 3 | 2 | yes | `pyodide` |
| 15 | `py-15-files-filesystem` | m4 | 15 | 10 | 120 | 09, 10, 14 | 3 | 2 | yes | `pyodide` (virtual FS) |
| 16 | `py-16-json-csv` | m4 | 16 | 11 | 120 | 07, 14, 15 | 3 | 2 | yes | `pyodide` |
| 17 | `py-17-testing` | m5 | 17 | 12 | 150 | 09, 12, 13 | 3 | 2 | yes | `pyodide` |
| 18 | `py-18-debugging-logging` | m5 | 18 | 12 | 120 | 09, 13, 17 | 3 | 2 | yes | `pyodide` (+ local-only `pdb`) |
| 19 | `py-19-command-line-programs` | m5 | 19 | 13 | 120 | 13, 15 | 3 | 2 | yes | `wsl-local` |
| 20 | `py-20-environments-project-layout` | m5 | 20 | 13 | 120 | 13, 19 | 3 | 2 | yes | `wsl-local` |
| 21 | `py-21-http-web-apis` | m5 | 21 | 14 | 150 | 09, 16, 17, 20 | 3 | 2 | yes | `network-sim` |

(Prerequisite numbers abbreviate chapter IDs.) Totals: 63 practice items, 42 assessment questions, 21 mastery challenges. `curriculumMap.chapterOutcomes[].prerequisites` must equal the chapter `prerequisites` above; `assessmentCoverage` entries take the counts above (final counts come from the chapter specs).

---

## C. Chapter architectures

### Chapter 1 — Programs and the Python Interpreter
`py-01-programs-and-interpreter` · Module 1 · order 1 · week 1 · 120 min · prerequisites: none

**Purpose.** Give the learner a correct picture of what happens between "run" and output, and establish the edit → run → read-the-error loop used for the rest of the book.

**Objectives.**
- `obj-1` *understand* — distinguish the Python language, the CPython implementation and an interpreter session (REPL, script, `-m`).
- `obj-2` *understand* — describe the pipeline source → tokens → AST → code object → evaluation and say what is observable from Python.
- `obj-3` *apply* — run a one-liner and a script from a terminal and in the sandbox and interpret the output.
- `obj-4` *analyze* — classify a failure as compile-time (`SyntaxError`, `IndentationError`) or run-time, and locate it from a traceback.

**Major concepts.** Program as instructions plus data; why high-level languages exist; the "interpreted versus compiled" myth; tokenising and parsing; AST; bytecode and code objects; `__pycache__`; REPL; statements versus expressions; indentation as syntax; comments; `print` (`sep`, `end`); first reading of a traceback.

**Expected depth.** `[LANG]` statements, expressions, blocks. `[CPY]` bytecode, code objects, the evaluation loop, `.pyc` caching; alternative interpreters exist (PyPy). `[VER]` 3.14 adds "Did you mean…?" suggestions for mistyped keywords and a syntax-highlighting REPL (both in What's New 3.14). `dis` output varies across versions — **show it, never assert it**. `[GEN]` compile versus interpret.

**Practical work.** *Experiment* (`pyodide`): pipeline explorer running `tokenize`, `ast.parse`/`ast.dump`, `compile`, `dis` on a learner-editable snippet; tweaks: introduce an error, change indentation, change an operator. *Local guide*: `python --version`, `python -c`, `python script.py`, `python -m dis script.py`, locating `__pycache__`.

**Assessment approach.** Practice: `predict-output` (print order and `sep`/`end`), `ordering` (pipeline stages), `debugging` (three planted errors). Questions: `multiple-select` ("Python is interpreted" claims), `matching` (error type ↔ cause). Mastery: `debugging` — repair a short report-generating script containing a syntax error, an indentation error and a runtime error; harness asserts the final bindings.

**Notes.** Functions are not yet taught, so Ch. 1–4 graded items assert on **named bindings** after the learner's code runs (needs platform confirmation, see review §2). `import ast` etc. appear as a forward reference ("loads a module — Ch. 13").

---

### Chapter 2 — Values, Types, and Expressions
`py-02-values-types-expressions` · Module 1 · order 2 · week 1 · 150 min · prerequisites: 01

**Purpose.** Treat every value as an object with a type; build dependable intuition for numbers and strings, including where machine representation leaks through.

**Objectives.**
- `obj-1` *understand* — explain that a value's type determines its valid operations and describe `int`, `float`, `bool`, `None`, `str`.
- `obj-2` *apply* — evaluate and write expressions with correct precedence, floor division/modulo, comparisons and boolean operators.
- `obj-3` *analyze* — explain float-rounding and integer results from the binary representation; use `math.isclose`/`Decimal` appropriately.
- `obj-4` *evaluate* — choose int-cents, float, `Decimal` or `str` for money, identifiers and measurements and justify the choice.

**Major concepts.** Literals; arbitrary-precision `int`; `//`, `%`, `divmod` (floor semantics); bitwise operators and binary/hex literals; IEEE-754 binary64 layout; representation error (`0.1 + 0.2`); `inf`/`nan`; `round` (half to even); `Decimal`/`Fraction` (brief); `bool` as an `int` subclass; `None`; `str` as an immutable sequence of Unicode code points (encoding deferred to Ch. 14); escapes; f-strings; `repr` versus `str`; precedence and associativity; `type()`/`isinstance()`; conversion errors (`ValueError`, `TypeError`, `ZeroDivisionError`).

**Expected depth.** `[LANG]` numeric semantics, floor-division/modulo sign rule, half-even rounding. `[CPY]` `int` as an array of digits (observe via `sys.int_info`); `float` is a C double. `[GEN]` IEEE-754. Sandbox note: Pyodide is a 32-bit WebAssembly build, so `sys.maxsize` and `sys.getsizeof` values are expected to differ from a 64-bit local Python (**verify**); never compare absolute sizes across environments.

**Practical work.** *Experiment* (`pyodide`): float bit-layout explorer using `struct`; integer growth; tweaks `2**100`, `1e16 + 1`, `Decimal('0.1')`. *Local guide*: `python -q` REPL, `python -c "print(0.1 + 0.2)"`.

**Assessment approach.** Practice: `predict-output` (`7 // -2`, `-7 % 3`, `True + True`), `numerical` (derived values), `code-challenge` (integer-cents invoice arithmetic). Questions: `multiple-choice` (representation choice; distractors include float-for-money and str-for-arithmetic), `multiple-select` (which comparisons are true). Mastery: price strings and quantities → total cents under a stated rounding/tax rule; values chosen to break float-based solutions.

**Notes.** Minimal sequence preview (list literal, indexing, `len`) is deferred to Ch. 3 where mutability needs it.

---

### Chapter 3 — Names, Objects, and Memory
`py-03-names-objects-memory` · Module 1 · order 3 · week 2 · 150 min · prerequisites: 02
*(Legacy counterpart: the benchmark chapter "Variables, Objects, and Memory in Python" — see migration plan.)*

**Purpose.** Replace "variables are boxes" with name → object binding; establish identity, mutability, aliasing and lifetime — the foundation for parameter passing, closures, dict keys and context managers.

**Objectives.**
- `obj-1` *understand* — explain assignment as binding a name to an object; distinguish identity, equality and type.
- `obj-2` *analyze* — predict the outcome of aliasing and in-place mutation versus rebinding on `list`, `tuple`, `str`, `int`.
- `obj-3` *apply* — produce independent copies (shallow/deep) and verify independence.
- `obj-4` *understand* — describe reference counting and the cycle collector, and why `del` removes a name, not an object.

**Major concepts.** Object = identity + type + value; namespace as a name → object mapping (preview); `id()`, `is` versus `==`; mutable versus immutable; `+=` (in-place for lists, rebinding for ints/strs); `del`; reference counting; `sys.getrefcount` (includes a temporary reference); cycles and `gc`; weak references (mention); call-by-assignment preview. *Just-enough* container preview: list/tuple/dict literals, indexing, `append`, `len` (deepened in Ch. 6–7) — a deliberate, registered forward reference.

**Expected depth.** `[LANG]` binding, identity, mutability. `[CPY]` reference counting, immortal objects, small-int cache and string interning (observable but **never** to be relied on). `[VER]` CPython 3.14.0–3.14.4 shipped an incremental cycle collector that was **reverted in 3.14.5** (What's New 3.14); teach "the cycle collector's policy is an implementation detail that has changed between patch releases; never depend on collection timing". Free-threading: deep-dive note only.

**Practical work.** *Experiment* (`pyodide`): object-graph tracer printing id/type/reference-count relationships after each statement; tweaks: alias a list, `+=` on list versus int, `del` a name, build a cycle and observe `gc.collect()`/`weakref`. *Comparison note*: ids and counts differ across sandbox/local — compare relationships, not numbers.

**Assessment approach.** Practice: `predict-output` (aliasing), `matching` (statement ↔ described name/object picture), `code-challenge` (independent copy of a nested structure). Questions: `multiple-select` (`is` claims), `numerical` (number of names bound to one object after a sequence of statements). Mastery: `debugging` — "aliasing audit": a 15-line data-preparation snippet with three leaks; fix so the original data is unchanged; harness mutates and compares.

---

### Chapter 4 — Decisions and Loops
`py-04-control-flow` · Module 1 · order 4 · week 3 · 150 min · prerequisites: 02, 03

**Purpose.** Teach program execution as a sequence of state changes and give the learner tools — trace tables, invariants, termination arguments — to reason about loops.

**Objectives.**
- `obj-1` *apply* — write correct `if`/`elif`/`else` logic using comparison chaining and boolean operators.
- `obj-2` *analyze* — hand-trace a loop and identify off-by-one and non-termination bugs.
- `obj-3` *apply* — use `while`, `for`, `break`, `continue` and loop-`else` appropriately.
- `obj-4` *evaluate* — state an informal loop invariant and termination argument for a loop.

**Major concepts.** Truthiness and falsy values (`__bool__`/`__len__` previewed); comparison chaining; `and`/`or` short-circuiting and operand return; conditional expressions; `while`; `for` over `range` and `str` (protocol deferred to Ch. 10); loop-`else`; nested loops; accumulators; trace tables; off-by-one; guarding against infinite loops (`timeoutMs`); `pass`. Walrus operator: exposure only. `match`: deferred to Ch. 16 where it has natural data to dispatch on.

**Expected depth.** `[LANG]` truthiness and short-circuit semantics. `[GEN]` invariants, termination. `[VER]` 3.14 gives a dedicated syntax error for `elif` after `else` (What's New 3.14).

**Practical work.** *Experiment* (`pyodide`): trace-table runner that prints state per iteration; tweaks: `<` → `<=`, remove an increment (iteration-capped). *Local guide*: `python -i`, running with a deliberate infinite loop and interrupting (Ctrl-C → `KeyboardInterrupt`, forward link to Ch. 9).

**Assessment approach.** Practice: `predict-output` (short-circuit return values), `numerical` (iteration count/final value), `code-challenge` (integer square root by loop). Questions: `ordering` (execution order with `break`/`else`), `multiple-choice` (off-by-one). Mastery: a loop-based numerical algorithm (e.g. bisection integer root or interest-until-target in integer cents) with boundary cases (0, 1, perfect/non-perfect, large); `timeoutMs` guards non-termination.

---

### Chapter 5 — Functions and the Call Stack
`py-05-functions-call-stack` · Module 2 · order 5 · week 3 · 150 min · prerequisites: 03, 04

**Purpose.** Introduce functions as parameterised, reusable abstractions and explain the runtime mechanism — frames and the call stack — that makes calls, recursion and tracebacks intelligible.

**Objectives.**
- `obj-1` *understand* — explain what a call does (frame creation, argument binding, return) and what `def` does at run time.
- `obj-2` *apply* — write functions with positional, keyword and immutable-default parameters and explicit returns.
- `obj-3` *analyze* — read a traceback as a call-stack snapshot and locate the failing frame.
- `obj-4` *evaluate* — decide whether a function should be pure and write `assert` checks for it.

**Major concepts.** Decomposition/abstraction; `def` binds a function object; parameters versus arguments; defaults (immutable only here); `return` and implicit `None`; local names; frames and the LIFO call stack; recursion, base case, `RecursionError`, `sys.getrecursionlimit()`; call-by-assignment (links Ch. 3); side effects versus purity; docstrings; annotations as *documentation* (not enforced); `assert`; traceback anatomy in depth.

**Expected depth.** `[LANG]` call semantics. `[CPY]` frame objects; recursion-limit mechanics (**verify the 3.12+ behaviour before drafting**). `[VER]` 3.14 evaluates annotations lazily rather than at definition time (What's New 3.14) — mention, don't dwell. Sandbox: stack depth may differ in WebAssembly; confirm that a `RecursionError` (not a crash) occurs before using deep recursion in graded items.

**Practical work.** *Experiment* (`pyodide`): call-stack tracer using `inspect`/`sys._getframe`; tweaks: change recursion depth; mutate versus rebind a parameter. *Local guide*: provoke and read a real traceback with `python script.py`.

**Assessment approach.** Practice: `predict-output` (mutation inside a function), `ordering` (call/return sequence), `code-challenge`. Questions: `debugging` (function mutates its input), `multiple-choice` (frame order in a traceback). Mastery: `code-challenge` — statistics/normalisation helpers returning *new* values; harness asserts inputs are unchanged and covers empty/single/negative cases. From this chapter on, harnesses are function-based.

---

### Chapter 6 — Sequences: str, list, tuple
`py-06-sequences` · Module 2 · order 6 · week 4 · 150 min · prerequisites: 03, 04, 05

**Purpose.** Explain the sequence protocol and the cost model of dynamic arrays, and make copy semantics routine.

**Objectives.**
- `obj-1` *apply* — index and slice (half-open, negative, step) correctly.
- `obj-2` *analyze* — predict the cost class of common operations (append amortised O(1); `insert(0)`, `in`, slicing O(n)).
- `obj-3` *apply* — copy (shallow/deep) and unpack sequences correctly.
- `obj-4` *evaluate* — choose among list, tuple and `join` for a task, citing cost and mutability.

**Major concepts.** `len`/index/iterate/`in`; slicing and slice objects; list methods; in-place versus new-object results; list as a dynamic array (over-allocation, amortised growth); shallow immutability of tuples; packing/unpacking and star-unpacking; sorting (stability, `sorted` versus `.sort()`); `enumerate`, `zip`, `reversed`; shallow versus deep copy; the `[[0]*3]*3` trap; mutation during iteration; `str` immutability and `join` versus `+=`; counting operations as a reasoning tool; `collections.deque` (mention).

**Expected depth.** `[LANG]` sequence semantics. `[CPY]` array-of-pointers layout; the growth policy is **observed, not memorised**. `[GEN]` amortised analysis. Sandbox: 32-bit pointers change absolute `getsizeof` numbers but not the growth *pattern*.

**Practical work.** *Experiment* (`pyodide`): `sys.getsizeof` versus `len` growth; `timeit` ratios (scaling, never absolutes); tweaks: `insert(0)` versus `append`, `deque`. *Local guide*: `python -m timeit`.

**Assessment approach.** Practice: `predict-output` (slices), `matching` (operation ↔ cost class), `debugging` (`[[0]*3]*3`). Questions: `multiple-select` (tuple immutability claims), `code-challenge` (rotate/chunk). Mastery: `code-challenge` — `chunk`, `rotate`, `dedupe_preserve_order` with explicit in-place/new semantics; harness uses operation-counting wrapper objects to reject accidental O(n²) solutions deterministically.

---

### Chapter 7 — Hash Tables: dict and set
`py-07-dicts-and-sets` · Module 2 · order 7 · week 5 · 150 min · prerequisites: 03, 06

**Purpose.** Derive hash tables from the lookup problem, then teach `dict`/`set` semantics and costs from that foundation.

**Objectives.**
- `obj-1` *understand* — explain how hashing yields expected O(1) lookup, and what collisions and resizing are.
- `obj-2` *apply* — use `get`/`setdefault`/`pop`/`update`, merging, set algebra and `Counter`/`defaultdict`.
- `obj-3` *analyze* — predict failures: unhashable keys, mutation during iteration, order surprises.
- `obj-4` *evaluate* — choose between list, dict and set for membership, counting and grouping.

**Major concepts.** The O(n) lookup problem; hash functions; buckets, collision strategies (conceptual); load factor and resizing; `hash()`; hashability ↔ immutability and the `__hash__`/`__eq__` contract (preview; formal in Ch. 12); insertion-ordered dicts; views; `frozenset`; average versus worst case; string-hash randomisation; "dictionary changed size during iteration".

**Expected depth.** `[LANG]` dict insertion order is part of the language (since 3.7 — **verify wording**). `[CPY]` compact layout (indices array + entries array), probing and resize thresholds — observed, not memorised. `[VER]` 3.14's clearer unhashable-type message (What's New 3.14); 3.15 adds a built-in `frozendict` (What's New 3.15) — forward note, not used in graded code. `[GEN]` hash tables.

**Practical work.** *Experiment* (`pyodide`): toy open-addressing table with a visible probe sequence; learner changes hash function and table size; compare with real `dict` ordering. *Local guide* (WSL): `PYTHONHASHSEED=0 python …` versus default to observe string-hash randomisation.

**Assessment approach.** Practice: `predict-output` (order after delete/insert), `matching` (task ↔ structure), `code-challenge` (group-by/counting). Questions: `multiple-choice` (why a list cannot be a key), `numerical` (probe count in a given toy table). Mastery: a transfer problem on unfamiliar data (inverted index or first-unique-element style) with a counting harness that distinguishes O(n) from O(n²) lookups.

---

### Chapter 8 — Arguments, Scope, Closures, First-Class Functions
`py-08-scope-closures-first-class` · Module 2 · order 8 · week 5 · 150 min · prerequisites: 05, 06, 07

**Purpose.** Complete the function model and treat functions as values.

**Objectives.**
- `obj-1` *apply* — use `*args`, `**kwargs`, keyword-only and positional-only parameters correctly.
- `obj-2` *analyze* — resolve names with LEGB and diagnose late-binding and mutable-default traps.
- `obj-3` *apply* — build closures, higher-order functions and simple decorators (`functools.wraps`).
- `obj-4` *understand* — distinguish a function object from its code object and inspect `__defaults__`/`__closure__`.

**Major concepts.** LEGB; `global`/`nonlocal`; closures and cells; late binding in loops; defaults evaluated once; packing/unpacking arguments; `*` and `/` markers; first-class functions; `sorted(key=)`, `map`, `filter`, `functools.partial`; `lambda`; decorators as closures; function attributes; introspection.

**Expected depth.** `[LANG]` scoping rules. `[CPY]` cell objects, code versus function objects. `[VER]` deferred annotations (3.14) change how `__annotations__` is introspected (`annotationlib`) — mention only.

**Practical work.** *Experiment* (`pyodide`): scope/closure inspector; tweaks: fix loop-closure capture via default argument or `partial`; demonstrate the mutable default. *Local guide*: `python -m dis` to compare `LOAD_FAST` and `LOAD_DEREF` (illustrative only).

**Assessment approach.** Practice: `predict-output` (late binding), `debugging` (mutable default), `code-challenge` (`make_counter`). Questions: `multiple-select` (LEGB claims), `ordering` (resolution order). Mastery: `memoize` (hashable arguments, keyword handling, `wraps`) and a `retry`-style decorator with a call-counting harness; unhashable arguments must fail in a specified way.

---

### Chapter 9 — Exceptions and Context Managers
`py-09-exceptions-context-managers` · Module 3 · order 9 · week 6 · 150 min · prerequisites: 04, 05

**Purpose.** Teach errors as control flow, show how they propagate along the call stack, and introduce deterministic cleanup.

**Objectives.**
- `obj-1` *apply* — write `try`/`except`/`else`/`finally` with correct execution order.
- `obj-2` *analyze* — trace propagation and chaining (`__cause__`, `__context__`).
- `obj-3` *apply* — define and raise custom exceptions; use `assert` appropriately.
- `obj-4` *evaluate* — choose between EAFP and LBYL and decide what to catch (and what not to).

**Major concepts.** Exception objects and hierarchy (`BaseException`/`Exception`); unwinding frames; handler selection; bare `except` and over-broad catching; `raise`, re-raise, `raise … from`; custom hierarchies; `assert` and `-O`; `add_note`; the resource-cleanup problem → `with` and the context-manager protocol (`__enter__`/`__exit__`); `with open(...)` as preview; the `warnings` module (brief). `contextlib.contextmanager` is *named* here and *taught* in Ch. 12 (it needs decorators and generators).

**Expected depth.** `[LANG]` exception semantics. `[CPY]` low-cost `try` in recent versions (**verify before stating**). `[VER]` PEP 758 (3.14) allows `except A, B:` without brackets only when there is no `as` clause; the book teaches `except (A, B):`, valid in every version. PEP 765 (3.14): `return`/`break`/`continue` that leaves a `finally` block now raises `SyntaxWarning`. Both from What's New 3.14.

**Practical work.** *Experiment* (`pyodide`): event-order tracer for try/except/else/finally; tweaks: raise inside `finally`, `return` inside `try`, nested handlers. *Local guide*: `python -W error script.py`; observe exit status 1 for an uncaught exception (`echo $?`, forward link to Ch. 19).

**Assessment approach.** Practice: `predict-output` (print order), `ordering` (control flow with `finally`), `code-challenge` (`parse_int` with specific handling). Questions: `multiple-select` (bare `except`), `debugging` (swallowed exception). Mastery: `safe_batch`/`run_with_cleanup` that records event order in a list, chains exceptions, and guarantees cleanup; harness inspects the event list and exception attributes.

---

### Chapter 10 — Iterators, Comprehensions, Generators
`py-10-iterators-generators` · Module 3 · order 10 · week 7 · 150 min · prerequisites: 04, 05, 06, 09

**Purpose.** Explain the iteration protocol and laziness, and treat generators as suspended frames.

**Objectives.**
- `obj-1` *understand* — explain iterable versus iterator and how `for` desugars to `iter()`/`next()`/`StopIteration`.
- `obj-2` *apply* — write list/set/dict comprehensions and generator expressions.
- `obj-3` *apply* — build lazy pipelines with generator functions and selected `itertools` tools.
- `obj-4` *analyze* — diagnose exhaustion bugs and reason about memory/time trade-offs.

**Major concepts.** Iterator protocol; exhaustion; `for` desugaring; comprehension forms and their own scope; generator expressions; `yield` and suspended state; infinite generators; `islice`, `chain`, `count`, `groupby` (caveat: sorted input); `yield from` (brief); `sum`/`any`/`all` over generators; walrus in filters (exposure).

**Expected depth.** `[LANG]` protocol and generator semantics. `[CPY]` a generator holds a frame. `[VER]` 3.15 allows unpacking inside comprehensions (PEP 798, What's New 3.15) — note only; graded code must run on 3.14.

**Practical work.** *Experiment* (`pyodide`): generator state tracer; list-versus-generator memory comparison (relative); tweaks: exhaust twice; bound an infinite generator with `islice`. *Local guide*: `python -m timeit`.

**Assessment approach.** Practice: `predict-output` (exhaustion), `ordering` (interleaved `next` calls), `code-challenge` (`take`/`window`). Questions: `multiple-choice` (comprehension scope), `multiple-select`. Mastery: streaming pipeline functions on an unfamiliar/infinite source; harness verifies laziness by counting pulls from `itertools.count()`.

---

### Chapter 11 — Classes and Instances
`py-11-classes-instances` · Module 3 · order 11 · week 8 · 150 min · prerequisites: 05, 07, 09

**Purpose.** Bundle state and behaviour; explain attribute lookup and bound methods.

**Objectives.**
- `obj-1` *understand* — explain class versus instance and how instances store state.
- `obj-2` *apply* — write `__init__`, methods, properties, `@classmethod`, `@staticmethod`.
- `obj-3` *analyze* — predict attribute lookup, shadowing and shared-class-attribute behaviour.
- `obj-4` *evaluate* — decide when a class is warranted compared with a function, dict or named tuple, and enforce invariants with exceptions.

**Major concepts.** `class` creates a class object; instances; `__init__`; explicit `self`; bound methods (functions as descriptors — sketched, not formalised); instance `__dict__` versus class attributes; lookup order (instance → class → bases; full MRO in Ch. 12); mutable class-attribute trap; `@property`; naming conventions and name mangling; `__repr__`/`__str__`; invariants.

**Expected depth.** `[LANG]` attribute-access semantics. `[CPY]` the instance `__dict__` is a dict (links Ch. 7); `__slots__` (mention).

**Practical work.** *Experiment* (`pyodide`): attribute-lookup tracer printing `__dict__`s at each step; tweaks: shadow a class attribute; add a mutable class attribute. *Local guide*: `dir()`, `vars()`, `python -i`.

**Assessment approach.** Practice: `predict-output` (shared class attribute), `matching`, `code-challenge` (class with invariant). Questions: `debugging` (missing `self`), `multiple-choice` (property). Mastery: a small stateful class (inventory/stack-like) with validation, a property setter and `__repr__`; harness checks independence between instances, exceptions and representation.

---

### Chapter 12 — Inheritance, Composition, and the Data Model
`py-12-inheritance-data-model` · Module 3 · order 12 · week 9 · 150 min · prerequisites: 09, 10, 11

**Purpose.** Teach inheritance and composition, and the special-method protocols that make objects behave like built-ins; introduce dataclasses.

**Objectives.**
- `obj-1` *apply* — use inheritance and `super()` correctly.
- `obj-2` *analyze* — predict method resolution (MRO) and explain duck typing.
- `obj-3` *apply* — implement container, iterator, ordering and context-manager protocols with special methods; use `dataclasses`.
- `obj-4` *evaluate* — choose composition or inheritance for a scenario.

**Major concepts.** Inheritance, `super()`, MRO (observe `__mro__`; C3 conceptually), diamonds; polymorphism and duck typing; ABCs and Protocols (mention); composition versus inheritance; the `__eq__`/`__hash__` contract; `functools.total_ordering`; `__len__`/`__getitem__`/`__iter__`/`__contains__`/`__bool__`; `__enter__`/`__exit__` and `contextlib.contextmanager`; operator overloading with restraint; dataclasses (`frozen`, `order`, `field(default_factory)`); `enum` and `__slots__` (mention).

**Expected depth.** `[LANG]` data model. `[CPY]` special methods are looked up on the type. `[VER]` 3.14 deferred annotations also apply to dataclass field annotations (note).

**Practical work.** *Experiment* (`pyodide`): MRO explorer with a diamond; tweaks: drop a `super()` call, reorder bases. *Local guide*: `python -c "print(C.__mro__)"`.

**Assessment approach.** Practice: `predict-output` (MRO call order), `multiple-select`, `code-challenge` (container protocols). Questions: `multiple-choice` (inheritance versus composition scenario), `debugging` (`__eq__` without `__hash__`). Mastery: a small collection class (e.g. sorted bag) supporting `len`, `in`, iteration, indexing/slicing, equality/hash consistency, plus a frozen dataclass used as a dict key; harness checks the protocols and invariants.

---

### Chapter 13 — Modules, Imports, and Packages
`py-13-modules-imports-packages` · Module 4 · order 13 · week 9 · 150 min · prerequisites: 03, 05, 09

**Purpose.** Treat modules as objects and namespaces and explain the import machinery well enough to debug it.

**Objectives.**
- `obj-1` *understand* — describe import as find → load → cache (`sys.modules`) → bind.
- `obj-2` *analyze* — diagnose `from x import y` staleness, circular imports and stdlib shadowing.
- `obj-3` *apply* — build a package with relative imports and a correct `__main__` guard.
- `obj-4` *evaluate* — compare project structures for coupling and import hazards.

**Major concepts.** A module is an object created by executing a file once; `sys.modules`; `sys.path`, finders and loaders (conceptual); `import`, `from … import`, `as`; names bound, not live links; `__name__`/`__main__`; `python script.py` versus `python -m pkg.mod` and `sys.path[0]`; packages and `__init__.py`; relative imports; namespace packages (brief); circular imports and fixes; import-time side effects; naming a file `json.py`; `__pycache__`; `importlib.reload` caveats.

**Expected depth.** `[LANG]` import semantics. `[CPY]` bytecode caching. `[VER]` 3.15 adds explicit lazy imports (`lazy import`, PEP 810) and stops setting `__cached__` (What's New 3.15) — forward notes, not used in graded code. Sandbox: importing from the in-memory filesystem should work (**verify**); the realistic multi-file layout is a local activity.

**Practical work.** *Experiment* (`pyodide`): write modules into the virtual filesystem, import them, inspect `sys.modules`, create a cycle; tweaks: change import style; add an import-time side effect. *Local guide*: a multi-file package in VS Code/WSL, `python -m`, `python -X importtime`.

**Assessment approach.** Practice: `predict-output` (module body runs once), `debugging` (circular import), `code-challenge` (`import` versus `from` staleness). Questions: `multiple-choice` (`__name__`), `ordering` (import steps). Mastery: `find_import_cycles(modules: dict[str, str]) -> list[list[str]]` using `ast`; deterministic output; edge cases (self-import, relative imports, imports inside functions).

---

### Chapter 14 — Text, Bytes, and Encodings
`py-14-text-bytes-encodings` · Module 4 · order 14 · week 10 · 120 min · prerequisites: 02, 06, 09

**Purpose.** Separate abstract text from stored bytes, so that files, JSON and HTTP stop producing mysterious character errors.

**Objectives.**
- `obj-1` *understand* — distinguish code points, bytes and encodings.
- `obj-2` *apply* — encode/decode explicitly with an appropriate `errors` policy.
- `obj-3` *analyze* — diagnose mojibake and decode errors.
- `obj-4` *apply* — derive UTF-8 byte layouts from code points by hand (bit-level).

**Major concepts.** Bytes as numbers; character sets versus encodings; Unicode code points; `str` versus `bytes`/`bytearray`; UTF-8 (1–4 bytes, continuation bytes), ASCII, Latin-1, cp1252, UTF-16; BOM; `errors=` policies; normalisation (NFC/NFD) and `len('é')`; code points versus grapheme clusters; newline conventions; locale encoding versus UTF-8; `casefold`; `bytes.hex()`.

**Expected depth.** `[LANG]` the `str`/`bytes` model. `[GEN]` Unicode and UTF-8 (RFC 3629). `[VER]` **`open()` without an `encoding` argument uses the locale encoding in 3.14 but UTF-8 in 3.15 (PEP 686)** — verified for 3.15 in What's New 3.15; confirm the 3.14 wording in the `open()` docs before drafting. Therefore: **always pass `encoding="utf-8"`**. 3.15's `unicodedata.iter_graphemes` is a forward note.

**Practical work.** *Experiment* (`pyodide`): encoding lab across codecs with injected invalid bytes and each `errors` policy; tweaks: flip a byte, change codec. *Local guide* (WSL): create the same file from PowerShell and from bash; inspect with `xxd`/`hexdump -C`, `file`, `iconv` (Linux link).

**Assessment approach.** Practice: `predict-output` (`len` of encoded forms), `matching` (symptom ↔ cause), `code-challenge` (decode with fallback). Questions: `numerical` (UTF-8 byte length of a given string), `multiple-select`. Mastery: implement `utf8_encode(cp)` and `utf8_decode(b)` from the bit layout, raising `ValueError` for invalid input; harness compares with built-ins at boundaries (0x7F, 0x80, 0x7FF, 0x800, 0xFFFF, 0x10000, 0x10FFFF, surrogates).

---

### Chapter 15 — Files and the Filesystem
`py-15-files-filesystem` · Module 4 · order 15 · week 10 · 120 min · prerequisites: 09, 10, 14

**Purpose.** Explain persistence through the layered file model, paths and safe writes.

**Objectives.**
- `obj-1` *understand* — describe the layers (text wrapper → buffer → raw file → OS file descriptor).
- `obj-2` *apply* — use `open`, `with` and `pathlib` for reading/writing text and bytes.
- `obj-3` *analyze* — diagnose buffering/flush, newline, encoding and path problems.
- `obj-4` *apply* — implement atomic replacement and lazy line processing.

**Major concepts.** File descriptors (preview); modes `r/w/a/x` and `b`/`t`; mandatory `encoding`; `newline` translation; buffering, `flush`, `close`, `fsync`; line iteration; `seek`/`tell`; `pathlib` (`/`, `read_text`, `write_text`, `iterdir`, `glob`, `suffix`); Windows versus POSIX path rules (`PureWindowsPath`); current working directory; `FileNotFoundError`/`PermissionError`/`IsADirectoryError`; temp-file + `os.replace`; `tempfile`.

**Expected depth.** `[LANG/LIB]` file API. `[CPY]` the `io` stack. `[GEN]` descriptors, buffering, durability. `[VER]` 3.14 adds `Path.copy`/`move` (What's New 3.14); 3.15's UTF-8 default repeats the Ch. 14 note. **Sandbox honesty:** files live in a virtual in-memory filesystem and disappear on reload; nothing touches the learner's disk.

**Practical work.** *Experiment* (`pyodide`): write without `flush` and inspect through a second handle; observe newline translation; atomic replace; tweaks: `'w'` truncation, `'x'` failing on an existing file. *Local guide*: PowerShell versus WSL paths (`C:\…` versus `/mnt/c/…`), `ls -l`, `cat -A` to reveal CRLF.

**Assessment approach.** Practice: `predict-output` (modes), `debugging` (missing close/encoding), `code-challenge` (lazy line reader). Questions: `multiple-select`, `ordering` (atomic-write steps). Mastery: tolerant log processor — lazy parse, skip malformed lines with counts, write the summary atomically; harness injects CRLF, non-UTF-8 bytes and empty files into a temp directory.

---

### Chapter 16 — Structured Data: JSON and CSV
`py-16-json-csv` · Module 4 · order 16 · week 11 · 120 min · prerequisites: 07, 14, 15

**Purpose.** Exchange structured data safely and understand the lossy edges of each format.

**Objectives.**
- `obj-1` *understand* — state JSON and CSV grammars and the Python ↔ JSON type mapping.
- `obj-2` *apply* — use `json` and `csv` correctly (including `newline=""` and `utf-8-sig`).
- `obj-3` *analyze* — predict round-trip losses (tuples, key types, `NaN`, big integers elsewhere).
- `obj-4` *apply* — validate decoded data defensively and dispatch on its shape with `match`.

**Major concepts.** Serialisation; JSON (RFC 8259); Python mapping; `loads`/`dumps`/`load`/`dump`, `indent`, `sort_keys`, `ensure_ascii`; `default=`/`object_hook`; `JSONDecodeError`; CSV (RFC 4180 and real dialects), quoting, embedded newlines, `reader`/`DictReader`/`DictWriter`; all CSV fields are strings; dates as ISO-8601 strings (`fromisoformat` basics); structural pattern matching on mappings/sequences (verify against PEP 634/636 before drafting); streaming versus loading.

**Expected depth.** `[LIB]` json/csv semantics. `[GEN]` schema validation. `[VER]` `python -m json` is the preferred CLI in 3.14 (What's New 3.14).

**Practical work.** *Experiment* (`pyodide`): round-trip lab using `io.StringIO`; tweaks: tuple keys, `NaN`, embedded quote. *Local guide*: `python -m json < data.json`; compare with `jq` in WSL.

**Assessment approach.** Practice: `predict-output` (round trip), `debugging` (CSV `newline`/quoting), `code-challenge` (typed row conversion). Questions: `multiple-choice` (what survives), `multiple-select`. Mastery: `validate_records(csv_text) -> (records, errors)` plus a JSON report; cases: quoted commas, blank lines, missing/extra fields, bad types, duplicate IDs, BOM.

---

### Chapter 17 — Testing
`py-17-testing` · Module 5 · order 17 · week 12 · 150 min · prerequisites: 09, 12, 13

**Purpose.** Teach tests as executable specifications, design for testability, and how to judge a test suite.

**Objectives.**
- `obj-1` *apply* — write `unittest` cases with fixtures, `assertRaises` and `subTest`.
- `obj-2` *apply* — derive boundary and equivalence-class cases from a specification.
- `obj-3` *analyze* — diagnose order dependence, shared state and time/randomness flakiness.
- `obj-4` *evaluate* — judge a suite by its ability to detect seeded bugs.

**Major concepts.** `assert` versus `unittest`; arrange–act–assert; determinism and isolation; fixtures; testing exception paths; boundaries and equivalence classes; seeded randomness; test doubles (`unittest.mock` basics) and dependency injection; testing file code (`tempfile`, `StringIO`); the TDD loop; coverage and its limits; how Engineering Lab's own `pythonTestHarness` works; discovery via `python -m unittest`; `pytest` previewed after Ch. 20.

**Expected depth.** `[LANG]` `assert` is stripped by `-O`. `[GEN]` test design. `[VER]` 3.15 `assertLogs` formatter (note only).

**Practical work.** *Experiment* (`pyodide`): a mini test runner reporting per-case results; tweaks: introduce a bug and see which tests fail; fix a time-dependent test by injection. *Local guide*: `python -m unittest -v` and discovery layout.

**Assessment approach.** Practice: `predict-output` (test result), `debugging` (order-dependent test), `code-challenge` (tests for a spec). Questions: `multiple-choice` (what a passing test proves), `multiple-select`. Mastery (**signature pattern**): *mutant-killing* — the learner submits `TEST_CASES`; the harness requires all to pass against the correct implementation **and** to fail against each of 6–8 seeded buggy variants.

---

### Chapter 18 — Debugging and Logging
`py-18-debugging-logging` · Module 5 · order 18 · week 12 · 120 min · prerequisites: 09, 13, 17

**Purpose.** Teach systematic, hypothesis-driven debugging and basic observability.

**Objectives.**
- `obj-1` *apply* — follow reproduce → minimise → hypothesise → observe → fix → regression-test.
- `obj-2` *apply* — configure and use `logging` (loggers, levels, handlers, formatters).
- `obj-3` *analyze* — localise a fault from a traceback and logs.
- `obj-4` *evaluate* — decide what to log and what never to log (secrets/PII); compare logging with `print`.

**Major concepts.** Minimal reproducible example; `print` limits; logger hierarchy and propagation; `getLogger(__name__)`; libraries do not configure logging; lazy `%s` formatting; `logger.exception`/`exc_info`; `basicConfig`; structured-log idea; `pdb`/`breakpoint()` commands; `traceback`, `warnings`, `faulthandler`.

**Expected depth.** `[LIB]` logging architecture. `[VER]` 3.14's `pdb` gains syntax highlighting and remote attach (`python -m pdb -p PID`) — local only; 3.15 adds `profiling`/Tachyon — mention only (both What's New). **`pdb` is interactive and local-only**; it cannot be exercised in the sandbox.

**Practical work.** *Experiment* (`pyodide`): logging lab with an in-memory handler; tweaks: levels, propagation, formatters. *Local guide*: guided `pdb` session on a prepared script.

**Assessment approach.** Practice: `predict-output` (which records are emitted), `debugging` (multi-bug), `practical-challenge` (`rubric-self` checklist for the `pdb` session — **not** `human-review`). Questions: `multiple-choice`, `multiple-select`. Mastery: `debugging` — fix a multi-bug program *and* add specified logging; the harness captures `LogRecord`s (levels, messages, `exc_info`) and checks results.

---

### Chapter 19 — Command-Line Programs
`py-19-command-line-programs` · Module 5 · order 19 · week 13 · 120 min · prerequisites: 13, 15

**Purpose.** Show programs as composable tools in a shell ecosystem, and design them for testability.

**Objectives.**
- `obj-1` *understand* — describe the process interface (argv, environment, streams, exit status).
- `obj-2` *apply* — build an `argparse` interface with validation and `--help`.
- `obj-3` *apply* — use stdin/stdout/stderr and exit codes correctly.
- `obj-4` *create* — structure a tool as `main(argv, stdin, stdout, stderr) -> int` so it is unit-testable.

**Major concepts.** `sys.argv`; `argparse` (positionals, options, types, `choices`, mutually exclusive groups, brief subparsers; usage errors exit 2); streams as file objects; stdout versus stderr discipline; lazy stdin; `sys.exit`/`SystemExit`; exit-status convention; environment variables; `__main__` guard; `python -m`; PowerShell versus bash quoting and redirection (PowerShell 5.1 redirection may write UTF-16 — **verify**).

**Expected depth.** `[GEN]` Unix process model. `[LIB]` argparse. `[VER]` `suggest_on_error` arrived in 3.14 and defaults to `True` in 3.15 (What's New 3.14/3.15) — tests must not depend on it.

**Practical work.** *Experiment* (`wsl-local`): a browser-**simulated** shell injecting argv and streams into the learner's `main`; it does not spawn processes. *Mandatory local guide*: WSL pipes and `$?`; PowerShell `$LASTEXITCODE`.

**Assessment approach.** Practice: `predict-output` (exit codes), `debugging` (errors printed to stdout), `code-challenge` (parser configuration). Questions: `multiple-choice`, `ordering` (pipeline). Mastery: `main(argv, stdin, stdout, stderr) -> int` for a filter tool; harness checks stdout, stderr, exit codes, `--help` and bad arguments.

---

### Chapter 20 — Environments, Dependencies, and Project Layout
`py-20-environments-project-layout` · Module 5 · order 20 · week 13 · 120 min · prerequisites: 13, 19

**Purpose.** Explain dependency isolation and reproducibility, and organise a project that others can run.

**Objectives.**
- `obj-1` *understand* — explain how Python finds packages (`sys.path`, `site-packages`) and what a virtual environment physically is.
- `obj-2` *apply* — create and use venvs and `pip` on Windows and WSL.
- `obj-3` *analyze* — diagnose `ModuleNotFoundError` and version conflicts.
- `obj-4` *evaluate* — judge a `pyproject.toml` for correctness and reproducibility.

**Major concepts.** Why global installs collide; `sys.prefix`/`site-packages`; `python -m venv`; `pyvenv.cfg`; activation as a PATH edit; `python -m pip`; install/freeze/list; requirements files versus `pyproject.toml` (PEPs 518/621 — verify); version specifiers (PEP 440 — verify); the lock-file idea; editable installs; `[project.scripts]` entry points (links Ch. 19); `src` versus flat layout; `.gitignore`; installing `pytest`; `uv` as an ecosystem tool (verify).

**Expected depth.** `[CPY/ecosystem]` venv mechanism and packaging conventions. `[VER]` 3.15 changes venv `lib64` handling and adds `.start` files (PEP 829) — forward notes only.

**Practical work.** *Experiment* (`wsl-local`): browser-simulated import resolution across virtual directories plus `tomllib` parsing of a sample `pyproject.toml`. *Mandatory local guide*: create a venv in PowerShell and WSL, `pip install pytest`, run the Ch. 17 tests under pytest.

**Assessment approach.** Practice: `predict-output` (which module wins on `sys.path`), `matching` (symptom ↔ cause), `practical-challenge` (`rubric-self` with `localCommands`). Questions: `multiple-choice`, `ordering` (resolution steps). Mastery: `check_project_config(pyproject_text) -> list[str]` using `tomllib` — missing fields, duplicate/unpinned dependencies, malformed specifiers (simplified grammar), conflicting pins.

---

### Chapter 21 — HTTP and Web APIs
`py-21-http-web-apis` · Module 5 · order 21 · week 14 · 150 min · prerequisites: 09, 16, 17, 20

**Purpose.** Teach client-side HTTP, resilient integration and network-free testing; leave TCP/TLS/DNS to the networking book.

**Objectives.**
- `obj-1` *understand* — describe the request/response model, status classes and idempotency.
- `obj-2` *apply* — build URLs and call an API with `urllib` (and `requests` after Ch. 20), always with a timeout.
- `obj-3` *analyze* — classify failures (network, HTTP status, decode, schema) and choose a response.
- `obj-4` *apply* — implement retries with backoff for idempotent operations and test them via an injected transport and fake `sleep`.

**Major concepts.** HTTP (RFC 9110/9112): request line, headers, body, status classes, methods and idempotency; URL anatomy (`urllib.parse`) and percent-encoding; JSON bodies; timeouts; failure taxonomy; retries, exponential backoff, jitter, `Retry-After`, 429; pagination; credentials via environment variables, never in code; TLS verification stays on; dependency injection of the transport.

**Expected depth.** `[GEN]` HTTP. `[LIB]` `urllib`, `http.client`. Sandbox: sockets are limited in WebAssembly and `time.sleep` blocks the browser event loop (CPython "WebAssembly platforms" documentation), so the sandbox experiment is a **simulation** (`network-sim`) and `sleep` is always injected.

**Practical work.** *Experiment* (`network-sim`): a protocol trace against a scripted fake server; learner changes timeouts/retries. *Mandatory local guide*: `python -m http.server`, `curl -v`, `urllib.request`, then `requests` inside a Ch. 20 venv.

**Assessment approach.** Practice: `predict-output` (status → action), `ordering` (retry sequence), `code-challenge` (URL build/parse). Questions: `multiple-choice` (idempotency), `multiple-select`. Mastery: `fetch_json(transport, url, *, retries, sleep)` against a deterministic scripted transport (timeout, 500, 429 + `Retry-After`, malformed JSON, success); harness asserts call sequence, sleep durations and raised exceptions.

---

## D. Objective-to-assessment coverage rule

Every `learningObjectives[].assessedBy` must reference at least one item in the same chapter. Default allocation: `obj-1` ← a question; `obj-2`/`obj-3` ← practice + mastery; `obj-4` ← mastery or the second question. Final allocation is fixed in each chapter spec; `assessmentCoverage.coveredObjectiveIds` must list all four.

## E. Open items this map depends on

(Details in `architecture-review.md` §2.) Exact `explanation`/`internals`/`visualization`/`sections` field shapes; the section-key ↔ section-type mapping; the namespace-binding harness contract used in Ch. 1–4; stdout/stdin capture in the harness; the Pyodide version pinned by the repository; the schemas for `projects/*.json`; and the legacy chapter inventory.
