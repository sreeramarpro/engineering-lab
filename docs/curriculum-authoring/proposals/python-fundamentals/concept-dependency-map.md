# Python Fundamentals — Concept Dependency Map

> **Status: DRAFT planning artifact.** Rows map directly onto `curriculumMap.conceptDependencies` (`fromConcept`, `relation`, `toConcept`, `chapterId`). Chapter IDs are abbreviated to their number (`01` = `py-01-programs-and-interpreter`, etc.; full IDs in `curriculum-map.md` §B). `relation` ∈ {`prerequisite`, `builds-on`, `contrasts-with`} exactly as in `CONTENT_FORMAT_SPEC.md`.
> Reading rule: `chapterId` is the chapter that **teaches the dependent concept** (`toConcept`).

---

## 1. Layered view

```text
L0  Execution model        01 program execution ─────────────────────────────┐
                                                                             │
L1  Values & references    02 values/types ──► 03 names, objects, memory ◄───┘   ◄── HUB 1
                                    │                  │
L2  Control & calls        04 control flow ──► 05 call stack/frames           ◄── HUB 2
                                                       │
L3  Containers             06 sequences ──► 07 hash tables ──► 08 scope/closures
                                                       │
L4  Errors & protocols     09 exceptions/with ──► 10 iterators/generators      ◄── HUB 3 (protocols)
                                      │                    │
L5  Objects                11 classes ──► 12 inheritance + data model ◄───────┘
                                      │
L6  Code organisation      13 modules/imports ─────────────────────────────┐
                                                                           │
L7  Data & I/O             14 text/bytes ──► 15 files ──► 16 JSON/CSV      │
                                                                           │
L8  Practice & integration 17 testing ──► 18 debugging/logging             │
                           19 CLI ──► 20 environments ──► 21 HTTP ◄────────┘
```

**Hubs** (concepts whose misunderstanding corrupts many later chapters — highest assessment weight):
1. **Name → object binding, identity, mutability** (Ch. 3). Consumed by 5, 6, 7, 8, 10, 11, 12, 13, 15.
2. **Call stack / frames** (Ch. 5). Consumed by 9 (propagation), 10 (generator frames), 13 (module execution), 18 (tracebacks).
3. **Protocols** (iteration Ch. 10, data model Ch. 12). Consumed by 15 (file iteration, `with`), 16, 17, 19.

**Critical path (longest prerequisite chain, computed from the declared chapter prerequisites):** 01 → 02 → 03 → 04 → 05 → 06 → 07 → 11 → 12 → 17 → 21 (11 chapters deep). Ch. 18 is also depth 11 (via 17). Ch. 20 is depth 10 via 19 → 15 → 14/10. Practical consequence: Ch. 3, 5, 9 and 13 cannot be skipped or thinned without breaking something downstream, and any slippage in Ch. 17 delays both Ch. 18 and Ch. 21.

---

## 2. Dependency table (`conceptDependencies`)

| # | `fromConcept` | `relation` | `toConcept` | `chapterId` |
|---|---|---|---|---|
| 1 | program execution (instructions + data in a process) | `prerequisite` | CPython compile/evaluate pipeline | 01 |
| 2 | statement versus expression | `prerequisite` | assignment as name binding | 03 |
| 3 | object (type, value, identity) | `prerequisite` | name binding / references | 03 |
| 4 | `int`/`float`/`str`/`bool` value semantics | `prerequisite` | identity and mutability | 03 |
| 5 | bitwise operators and binary notation | `prerequisite` | float bit-layout (IEEE 754) | 02 |
| 6 | IEEE 754 binary64 | `builds-on` | float representation error | 02 |
| 7 | name binding | `prerequisite` | aliasing and in-place mutation | 03 |
| 8 | identity | `contrasts-with` | equality (`is` vs `==`) | 03 |
| 9 | reference counting | `builds-on` | object lifetime and cycle collection | 03 |
| 10 | truthiness | `prerequisite` | conditionals and loop conditions | 04 |
| 11 | boolean short-circuit | `builds-on` | `and`/`or` return operand values | 04 |
| 12 | trace tables / state reasoning | `prerequisite` | loop invariants and termination | 04 |
| 13 | function object and frame | `prerequisite` | call stack and recursion | 05 |
| 14 | mutability | `prerequisite` | parameter passing (call by assignment) | 05 |
| 15 | call stack | `prerequisite` | traceback reading | 05 |
| 16 | `assert` | `builds-on` | executable checks of function behaviour | 05 |
| 17 | aliasing | `prerequisite` | shallow versus deep copy | 06 |
| 18 | dynamic array model | `builds-on` | list operation costs (append vs insert(0)) | 06 |
| 19 | immutability | `contrasts-with` | mutability (tuple vs list) | 06 |
| 20 | sequence protocol | `prerequisite` | slicing and unpacking | 06 |
| 21 | string immutability | `prerequisite` | `join` versus repeated `+=` | 06 |
| 22 | lookup-cost reasoning (sequences) | `prerequisite` | hash-table motivation | 07 |
| 23 | hash function | `prerequisite` | hash table (buckets, collisions, resize) | 07 |
| 24 | immutability | `prerequisite` | hashability | 07 |
| 25 | hash table | `prerequisite` | `dict` and `set` behaviour and costs | 07 |
| 26 | dict iteration | `prerequisite` | "changed size during iteration" error | 07 |
| 27 | defaults evaluated at definition time | `prerequisite` | mutable-default trap | 08 |
| 28 | scope rules (LEGB) | `prerequisite` | closures | 08 |
| 29 | closure | `prerequisite` | decorators | 08 |
| 30 | first-class functions | `prerequisite` | higher-order functions (`sorted(key=)`) | 08 |
| 31 | tuple / dict | `prerequisite` | `*args` / `**kwargs` packing | 08 |
| 32 | call stack | `prerequisite` | exception propagation (unwinding) | 09 |
| 33 | `try`/`finally` | `prerequisite` | context managers and `with` | 09 |
| 34 | exceptions (as objects) | `builds-on` | chaining (`__cause__`, `__context__`) | 09 |
| 35 | EAFP | `contrasts-with` | LBYL | 09 |
| 36 | exceptions | `prerequisite` | `StopIteration` and `for` termination | 10 |
| 37 | iterable | `contrasts-with` | iterator | 10 |
| 38 | iterator protocol | `prerequisite` | generators | 10 |
| 39 | frame (call stack) | `builds-on` | generator suspension/resumption | 10 |
| 40 | `for` loop + scope | `builds-on` | comprehensions | 10 |
| 41 | lazy evaluation | `contrasts-with` | eager list construction | 10 |
| 42 | function + namespace | `prerequisite` | methods and bound `self` | 11 |
| 43 | dict | `prerequisite` | instance attribute storage (`__dict__`) | 11 |
| 44 | attribute lookup | `prerequisite` | class versus instance attributes | 11 |
| 45 | exceptions | `prerequisite` | invariants enforced by validation | 11 |
| 46 | class | `prerequisite` | inheritance and MRO | 12 |
| 47 | special methods | `prerequisite` | container/iteration/`with` protocols | 12 |
| 48 | hashing + equality | `prerequisite` | `__eq__`/`__hash__` contract | 12 |
| 49 | composition | `contrasts-with` | inheritance | 12 |
| 50 | module object and namespace | `prerequisite` | import system (find, load, cache, bind) | 13 |
| 51 | `sys.modules` cache | `prerequisite` | circular-import behaviour | 13 |
| 52 | `__name__` | `prerequisite` | `if __name__ == "__main__"` | 13 |
| 53 | `import x` | `contrasts-with` | `from x import y` (binding vs live link) | 13 |
| 54 | `str` (code points) | `contrasts-with` | `bytes` | 14 |
| 55 | bitwise operators | `prerequisite` | UTF-8 encoding scheme | 14 |
| 56 | encoding / decoding | `prerequisite` | text-mode file I/O | 15 |
| 57 | file object layers and buffers | `prerequisite` | flush/durability behaviour | 15 |
| 58 | context manager | `prerequisite` | safe file handling | 15 |
| 59 | lazy iteration | `prerequisite` | reading large files line by line | 15 |
| 60 | POSIX versus Windows path model | `prerequisite` | portable `pathlib` use | 15 |
| 61 | `dict`/`list`/`str`/number types | `prerequisite` | JSON ↔ Python mapping | 16 |
| 62 | text encoding | `prerequisite` | CSV newline/encoding handling | 16 |
| 63 | validation via exceptions | `builds-on` | schema checking of decoded data | 16 |
| 64 | function purity and isolation | `prerequisite` | unit testing | 17 |
| 65 | exceptions | `prerequisite` | testing error paths (`assertRaises`) | 17 |
| 66 | functions as values + classes | `prerequisite` | test doubles / dependency injection | 17 |
| 67 | traceback reading | `prerequisite` | hypothesis-driven debugging | 18 |
| 68 | `__name__` | `prerequisite` | per-module loggers (`getLogger(__name__)`) | 18 |
| 69 | standard streams (file objects) | `prerequisite` | command-line I/O | 19 |
| 70 | `__main__` pattern | `prerequisite` | testable `main(argv, …) -> int` | 19 |
| 71 | exit status | `prerequisite` | shell composition and error signalling | 19 |
| 72 | import resolution (`sys.path`) | `prerequisite` | virtual environments | 20 |
| 73 | virtual environment | `prerequisite` | reproducible dependencies | 20 |
| 74 | packages | `builds-on` | project layout (`src`, tests, entry points) | 20 |
| 75 | bytes/text + JSON | `prerequisite` | HTTP request and response bodies | 21 |
| 76 | exception taxonomy | `prerequisite` | network-failure handling | 21 |
| 77 | dependency injection | `prerequisite` | testing HTTP code without a network | 21 |
| 78 | idempotency | `prerequisite` | safe retries | 21 |

---

## 3. Concepts that must be understood before more advanced concepts

| Advanced concept | Must already be solid | Failure mode if skipped |
|---|---|---|
| Closures (8) | name binding (3), scope/frames (5) | learner treats captured variables as copies; late-binding bug is "random" |
| Mutable-default trap (8) | mutability (3), lists/dicts (6, 7) | learner memorises a rule instead of seeing evaluation-at-`def` |
| Exception propagation (9) | call stack (5) | `try` seen as magic; wrong placement of handlers |
| Generators (10) | frames (5), exceptions (9) | `yield` read as a fancy `return`; exhaustion bugs |
| `__hash__`/`__eq__` (12) | hash tables (7), identity vs equality (3) | objects that silently vanish from sets/dicts |
| Circular imports (13) | module-as-executed-object (13), call stack (5) | treated as a Python bug rather than an ordering problem |
| Mojibake (14) | `str` vs `bytes` (14) | trial-and-error `.encode()/.decode()` |
| Atomic writes (15) | buffering/flush (15), exceptions (9) | half-written files after a crash |
| Mutant-killing tests (17) | functions, exceptions, classes (5, 9, 11) | tests that only mirror the implementation |
| Virtual environments (20) | import resolution (13) | activation seen as ritual |
| Retries (21) | idempotency, exceptions (9), injection (17) | retry storms; retrying non-idempotent calls |

---

## 4. Forward-reference register (concepts used before they are taught)

Every item is a deliberate, bounded exception. The first mention must define the term minimally and point forward; the register is checked during chapter specs and review.

| Used in | Concept | Taught in | How it is contained |
|---|---|---|---|
| 01 | `import` (e.g. `import dis`) | 13 | "loads a module object and binds a name"; no further explanation |
| 01 | traceback anatomy | 05, 18 | name the parts only; reading practice is first-pass |
| 02 | `list`/`tuple` literals | 03, 06 | not used until Ch. 3 |
| 02 | `ValueError`/`TypeError` | 09 | shown as messages; no `try` |
| 03 | list/tuple/dict literals, indexing, `append`, `len` | 06, 07 | "just-enough" preview; deepened later |
| 03 | `gc`, `weakref` | 3 (self) | introduced in-chapter |
| 04 | `for … in range/str` iteration | 10 | `for` used operationally; protocol deferred |
| 04 | `__bool__`/`__len__` (truthiness) | 12 | named only |
| 05 | annotations | 8, 12 | documentation only; not enforced |
| 05 | `assert` | 9 | used as a check; semantics in Ch. 9 |
| 06 | key functions for sorting | 08 | `sorted(key=len)` shown as a pattern |
| 07 | `__hash__`/`__eq__` | 12 | contract stated, implementation deferred |
| 09 | `with` / `with open(...)` | 9 (protocol), 15 (files) | taught as cleanup syntax; protocol in-chapter |
| 09 | `contextlib.contextmanager` | 12 | named only (needs decorators + generators) |
| 11 | descriptors | — | sketched as "functions become bound methods"; not formalised in this book |
| 16 | `match` | 16 (self) | introduced in-chapter |
| 17 | `pytest` | 20 | previewed after the venv chapter |
| 21 | `requests` | 20 (installation) | local-guide only, inside a venv |

**Terms that need a glossary entry on first use** (non-exhaustive seed for `glossary.json`): byte, process, bytecode, interpreter, namespace, binding, identity, mutable, alias, frame, call stack, closure, hash, collision, iterator, generator, exception, context manager, descriptor, MRO, module, package, code point, encoding, buffer, file descriptor, exit status, virtual environment, idempotent.

---

## 5. Contrast pairs to be taught explicitly (each is a misconception generator)

| Pair | Chapter | Typical misconception |
|---|---|---|
| identity (`is`) vs equality (`==`) | 03 | "`is` is a faster `==`" |
| rebinding vs mutation | 03, 05 | "functions can't change my list" / "functions always change it" |
| list vs tuple | 06 | "tuples are always immutable all the way down" |
| shallow vs deep copy | 06 | "`.copy()` makes it independent" |
| iterable vs iterator | 10 | "a list is an iterator" |
| eager vs lazy | 10 | "generator expression is just a faster list comprehension" |
| class attribute vs instance attribute | 11 | "a class attribute is per instance" |
| composition vs inheritance | 12 | "inherit to reuse" |
| `import x` vs `from x import y` | 13 | "`from` imports a live variable" |
| module vs package | 13 | "a package is a folder with Python files" (namespace packages) |
| `str` vs `bytes` | 14 | "a string is just bytes" |
| text mode vs binary mode | 15 | "binary mode is for images only" |
| stdout vs stderr | 19 | "errors are just printed text" |
| global vs virtual environment | 20 | "`pip install` installs for the project" |
| network error vs HTTP error | 21 | "a 500 is an exception" |

---

## 6. Cross-book dependency hooks

| This book | Feeds | Hook |
|---|---|---|
| 03, 06, 07 | `cs` | concrete memory and cost-model anchors |
| 14, 15, 19, 20 | `linux` | files, encodings, streams, exit status, PATH |
| 20 | `git` | project layout, `.gitignore` |
| 21 | `networking` | HTTP semantics; networking owns TCP/TLS/DNS |
| 7, 9, 16 | databases | hashing/index intuition, transactional `with`, data shapes |
| 10, 15, 16 | data engineering | streaming, file formats |
| 17–21 | backend / cloud / distributed | testing, observability, CLIs, retries and idempotency |

`curriculumMap.externalPrerequisites` is empty for this book. Whether other Phase 1 books already name `python` chapter IDs as prerequisites is unknown and constrains ID changes (see `existing-content-migration.md` §3).
