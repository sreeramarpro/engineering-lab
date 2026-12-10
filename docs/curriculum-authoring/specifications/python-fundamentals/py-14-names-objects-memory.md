# Pilot Specification — `py-14-names-objects-memory` (Order 3, Week 2)

- **Title:** Names, Objects, and Memory
- **Module:** `python-fundamentals` (M1: Programs, Values & Object Model)
- **Position & Prerequisites:** Order 3 (`prerequisites: ["py-01-variables-types"]`). Seeded from `benchmark-python-memory` (`py-mem-01-names-objects-aliasing`), placed after values/types (`py-01`) and before control flow (`py-15`) and functions (`py-02`).
- **Estimated Effort:** 150 min (`estimatedMinutes: 150`).

## Learning Outcomes
1. `py-14-names-objects-memory-obj-1` (*understand*): Explain assignment as binding a name to a heap object (`identity`, `type`, `value`) rather than copying bytes into a named box.
2. `py-14-names-objects-memory-obj-2` (*analyze*): Predict the exact outcome of aliasing, rebinding, and in-place mutation (`+=`, `.append()`) across `list`, `int`, `str`, and `tuple`, distinguishing `is` from `==`.
3. `py-14-names-objects-memory-obj-3` (*apply*): Construct independent shallow and deep copies (`list.copy()`, `copy.deepcopy`) and verify isolation on nested mutable structures.
4. `py-14-names-objects-memory-obj-4` (*understand*): Describe CPython reference counting (`sys.getrefcount`), `del` name unbinding, and cycle collection (`gc`) without relying on GC timing.

## Conceptual Coverage & Internal Mechanisms
- Namespace (`dict`) mapping `str` names → object pointers; PyObject header (`ob_refcnt`, `ob_type`, value).
- `id()`, `is` (pointer/identity equality) vs `==` (value equality); small-int/string interning (`[CPY]` caveat).
- Rebinding (`x = x + 1`, `+=` on immutable) vs in-place mutation (`xs.append()`, `+=` on `list`).
- Shallow vs deep copy (`list.copy()`/`[:]` shares nested objects; `copy.deepcopy()` clones recursively).
- Reference counting, `sys.getrefcount` temporary frame ref, `del` unbinding, reference cycles, and `[VER]` 3.14.0–3.14.4 incremental GC revert in 3.14.5+.
- Registered forward-reference preview: minimal `list`/`dict` literals (`py-16`/`py-03` deepen cost models).

## Lesson Structure, Worked Examples & Visuals
- **Sections:** `A, B, C, D, E, F, T, G, H`.
- **Visuals:** `visualization.id: "python-variables"` + SVGs `assets/names-objects-rebinding.svg` and `assets/shallow-vs-deep-aliasing.svg`.
- **Worked Examples:** (1) Rebinding vs aliasing (`a = [1, 2]; b = a`); (2) `+=` on `list` vs `int` inside shared references; (3) Nested dict shallow copy leak vs `copy.deepcopy`.
- **Misconceptions:** "Variables are boxes"; "`is` is faster `==`"; "`del x` deletes the object immediately"; "`.copy()` isolates nested containers".

## Practical Experiment & Assessments
- **Experiment (`pyodide`):** Object-graph tracer printing `id()`, `is`, and `sys.getrefcount()` across rebinding, `+=`, `del`, and cycle collection.
- **Practice:** `py14-p1` (`multiple-choice`: name binding vs box model), `py14-p2` (`predict-output`: `+=` aliasing vs rebinding), `py14-p3` (`ordering`: lifecycle of object refcounts), `py14-p4` (`matching`: `id()`/`is`/`==`/`copy`), `py14-p5` (`fill-code`: `blanks[]` for independent shallow copy), `py14-p6` (`debugging`: fix shared mutable list leak).
- **Assessment & Mastery:** `py14-a1` (`multiple-select`: `is` vs `==` & interning), `py14-a2` (`numerical`: count remaining names bound to target object), `py14-a3` (`short-answer`, `rubric-self`: explain aliasing bug), `py14-mastery` (`code-challenge`: `clone_isolated_records` ensuring nested isolation).
- **Troubleshooting:** Accidental shared list state across function calls; `sys.getrefcount` off-by-one confusion.
- **Adjacent Links:** `py-01-variables-types`, `py-16-sequences`, `cs-06-memory-cpu-storage`.
- **Verification:** Must execute on Pyodide `3.12.7` and Local Python `3.14` (`3.15` recorded `Not verified`).
