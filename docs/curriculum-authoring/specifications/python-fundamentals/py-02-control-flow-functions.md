# Pilot Specification — `py-02-control-flow-functions` (Order 5, Week 3)

- **Title:** Functions and the Call Stack
- **Module:** `python-fundamentals` (M2: Functions & Core Data Structures)
- **Position & Prerequisites:** Order 5 (`prerequisites: ["py-14-names-objects-memory", "py-15-control-flow"]`). Preserves legacy `py-02-control-flow-functions` ID for `cs-03-stacks-queues` and `cs-04-algorithms-search-sort-recursion` (loop/if foundations split to `py-15-control-flow`).
- **Estimated Effort:** 150 min (`estimatedMinutes: 150`).

## Learning Outcomes
1. `py-02-control-flow-functions-obj-1` (*understand*): Explain what `def` does at runtime (creating a function object) and how each call allocates a fresh LIFO stack frame with parameter bindings.
2. `py-02-control-flow-functions-obj-2` (*apply*): Write functions using positional/keyword parameters, immutable defaults, explicit `return` values, and base-case recursion.
3. `py-02-control-flow-functions-obj-3` (*analyze*): Read a multi-frame Python traceback as a call-stack snapshot and trace call-by-assignment (rebinding vs mutating arguments).
4. `py-02-control-flow-functions-obj-4` (*evaluate*): Distinguish pure functions from side-effecting functions and write `assert`-based unit checks.

## Conceptual Coverage & Internal Mechanisms
- `def` executes at runtime to bind a function object; call allocates a new frame on the CPython call stack (`f_locals`, return address).
- Call-by-assignment (object-reference passing): rebinding parameter names is local to the frame; mutating a passed mutable object affects the caller's object.
- Recursion: base case, recursive step, stack growth, `RecursionError`, `sys.getrecursionlimit()`.
- `return` vs implicit `None`; docstrings; type annotations as documentation (`[VER]` PEP 649 lazy evaluation in 3.14).

## Lesson Structure, Worked Examples & Visuals
- **Sections:** `A, B, C, D, E, F, T, G, H`.
- **Visuals:** `visualization.id: "python-control-flow"` + SVG `assets/call-stack-frames.svg`.
- **Worked Examples:** (1) Frame isolation during `swap` attempt vs list mutation; (2) Recursive countdown & `RecursionError` stack trace; (3) Pure helper with `assert` checks.
- **Misconceptions:** "Python is pass-by-value/pass-by-reference"; "Printing a value is the same as returning it"; "Recursion shares one local variable across calls".

## Practical Experiment & Assessments
- **Experiment (`pyodide`):** Call-stack tracer using `inspect.stack()` / recursion depth, mutating vs rebinding a parameter.
- **Practice:** `py02-p1` (`predict-output`: frame rebinding vs list mutation, preserving `py02-p1` semantic slot with `questionVersion: "2.0.0"`), `py02-p2` (`debugging`: fix missing base case / accidental mutation, preserving `py02-p2` with `2.0.0`), `py02-p3` (`ordering`: LIFO call/return frame sequence).
- **Assessment & Mastery:** `py02-a1` (`mcq`: traceback frame order, `questionVersion: "2.0.0"`), `py02-a2` (`multiple-select`: pure vs side-effecting calls), `py02-mastery` (`coding`: implement pure recursive + iterative helpers `normalize_scores` and `sum_nested_ints` without mutating inputs).
- **Troubleshooting:** Function returning `None` (`print` instead of `return`); `RecursionError` from missing base case.
- **Adjacent Links:** `py-15-control-flow`, `py-16-sequences`, `cs-03-stacks-queues`, `cs-04-algorithms-search-sort-recursion`.
- **Verification:** Pyodide `3.12.7` + Local Python `3.14` (`3.15` `Not verified`).
