# Pilot Specification — `py-09-exceptions-validation` (Order 9, Week 6)

- **Title:** Exceptions and Context Managers
- **Module:** `python-fundamentals` (M3: Errors, Iteration & Objects)
- **Position & Prerequisites:** Order 9 (`prerequisites: ["py-15-control-flow", "py-02-control-flow-functions"]`). Retains legacy `py-09-exceptions-validation` ID.
- **Estimated Effort:** 150 min (`estimatedMinutes: 150`).

## Learning Outcomes
1. `py-09-exceptions-validation-obj-1` (*apply*): Write `try`/`except`/`else`/`finally` blocks with precise handler ordering and guaranteed cleanup.
2. `py-09-exceptions-validation-obj-2` (*analyze*): Trace exception propagation up the call stack and distinguish explicit chaining (`raise ... from err` / `__cause__`) from implicit chaining (`__context__`).
3. `py-09-exceptions-validation-obj-3` (*apply*): Define custom domain exception hierarchies (`Exception` subclasses) and enforce input validation invariants.
4. `py-09-exceptions-validation-obj-4` (*evaluate*): Choose between EAFP and LBYL and explain why bare `except:` / swallowing exceptions masks bugs.

## Conceptual Coverage & Internal Mechanisms
- `BaseException` vs `Exception` (why catching `BaseException` swallows `KeyboardInterrupt`/`SystemExit`).
- Frame unwinding along the call stack; `else` runs only when `try` raises nothing; `finally` runs on return, normal exit, or exception.
- `[VER]` PEP 758 (3.14) bracketless `except A, B:` (teach `except (A, B):` for 3.12–3.15 portability); PEP 765 (3.14) `SyntaxWarning` on `return`/`break` inside `finally`.
- Resource cleanup problem → `with` statement & `__enter__`/`__exit__` protocol (`contextlib.contextmanager` previewed, taught in `py-18`).

## Lesson Structure, Worked Examples & Visuals
- **Sections:** `A, B, C, D, E, F, T, G, H`.
- **Visuals:** `visualization.id: "python-exceptions"` + SVG `assets/exception-unwinding-with.svg`.
- **Worked Examples:** (1) `try`/`except`/`else`/`finally` event log; (2) Custom `ValidationError` + `raise ... from exc`; (3) Context manager `__enter__`/`__exit__` guaranteeing cleanup even on error.
- **Misconceptions:** "Catch `Exception` everywhere so the app never crashes"; "`else` runs if `except` ran"; "`finally` doesn't run if `try` returns".

## Practical Experiment & Assessments
- **Experiment (`pyodide`):** Event-order tracer recording `try`/`except`/`else`/`finally` execution steps across normal return, caught error, and uncaught error.
- **Practice:** `py09-p1` (`mcq`: `BaseException` vs `Exception` & `else` clause, `questionVersion: "2.0.0"`), `py09-p2` (`coding`: `parse_positive_int` with specific exceptions, `questionVersion: "2.0.0"`), `py09-p3` (`ordering`: execution sequence of nested `try`/`finally`).
- **Assessment & Mastery:** `py09-a1` (`predict-output`: `try`/`else`/`finally` event trace, `questionVersion: "2.0.0"`), `py09-a2` (`debugging`: fix swallowed exception hiding `ValueError`), `py09-mastery` (`coding`: `run_with_cleanup(resource, work)` recording lifecycle events, chaining errors via `raise ... from`, and guaranteeing cleanup).
- **Troubleshooting:** Silent bare `except:`; masking root cause without `from err`.
- **Adjacent Links:** `py-02-control-flow-functions`, `py-04-strings-comprehensions`, `py-07-file-handling`.
- **Verification:** Pyodide `3.12.7` + Local Python `3.14` (`3.15` `Not verified`).
