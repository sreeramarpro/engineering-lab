# Pilot Specification — `py-03-collections` (Order 7, Week 5)

- **Title:** Hash Tables: `dict` and `set`
- **Module:** `python-fundamentals` (M2: Functions & Core Data Structures)
- **Position & Prerequisites:** Order 7 (`prerequisites: ["py-14-names-objects-memory", "py-16-sequences"]`). Preserves legacy `py-03-collections` ID for `cs-02-hash-maps-sets` (sequences `str`/`list`/`tuple` split to `py-16-sequences`).
- **Estimated Effort:** 150 min (`estimatedMinutes: 150`).

## Learning Outcomes
1. `py-03-collections-obj-1` (*understand*): Explain how `hash()` and open-addressing hash tables give expected O(1) lookup, and what collisions and resizing mean.
2. `py-03-collections-obj-2` (*apply*): Use `dict` (`get`, `setdefault`, `pop`, `|` merge, `collections.Counter`, `defaultdict`) and `set` algebra (`|`, `&`, `-`, `^`) idioms safely.
3. `py-03-collections-obj-3` (*analyze*): Diagnose `TypeError: unhashable type` and `RuntimeError: dictionary changed size during iteration`.
4. `py-03-collections-obj-4` (*evaluate*): Choose `dict`/`set` over `list` for membership, counting, and indexing, justifying with operation counts.

## Conceptual Coverage & Internal Mechanisms
- Linear O(n) scan vs hash-table O(1) expected lookup; `hash()` contract and why mutable built-ins (`list`, `dict`, `set`) are unhashable.
- `[CPY]` Compact `dict` layout (sparse indices array + dense entries table preserving insertion order `[LANG]` since 3.7); resizing on load factor.
- String hash randomization (`PYTHONHASHSEED`) and `frozenset`; `[VER]` 3.14 clearer unhashable-type error message; 3.15 `frozendict` forward note.

## Lesson Structure, Worked Examples & Visuals
- **Sections:** `A, B, C, D, E, F, T, G, H`.
- **Visuals:** `visualization.id: "python-collections"` + SVG `assets/hash-table-compact-dict.svg`.
- **Worked Examples:** (1) Safe `dict.get` / `Counter` grouping; (2) Set deduplication & intersection; (3) Fixing `RuntimeError` during dict deletion.
- **Misconceptions:** "`{}` creates an empty set"; "Any tuple is hashable (even `(1, [2])`)"; "Dict lookup is O(1) only for small dicts".

## Practical Experiment & Assessments
- **Experiment (`pyodide`):** Toy open-addressing probe counter + `set` vs `list` membership operation count comparison.
- **Practice:** `py03-p1` (`mcq`: unhashable key / `{}` trap, `questionVersion: "2.0.0"`), `py03-p2` (`coding`: frequency counter & inverted index, `questionVersion: "2.0.0"`), `py03-p3` (`matching`: container operation ↔ Big-O cost).
- **Assessment & Mastery:** `py03-a1` (`predict-output`: dict insertion order after delete + reinsert, `questionVersion: "2.0.0"`), `py03-a2` (`numerical`: probe count in toy 8-slot table), `py03-mastery` (`coding`: `build_inverted_index` & `find_common_tags` verified with operation-counting wrapper so O(n²) list scans fail).
- **Troubleshooting:** `KeyError` on missing keys; `TypeError: unhashable type: 'list'`; `RuntimeError: dictionary changed size during iteration`.
- **Adjacent Links:** `py-16-sequences`, `py-17-scope-closures-first-class`, `cs-02-hash-maps-sets`, `cs-05-big-o-complexity`.
- **Verification:** Pyodide `3.12.7` + Local Python `3.14` (`3.15` `Not verified`).
