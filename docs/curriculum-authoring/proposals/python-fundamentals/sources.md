# Python Fundamentals — Source Register

> **Status: DRAFT planning artifact.** This register records what each source is *expected* to support and **how far it has actually been checked**. A source is never listed as supporting a claim unless the "Status" column says so. `references.json` entries (`kind` ∈ `official-docs | specification | book | article | tool`) are to be generated from the rows once their status is **V**.

**Status key**
- **V** — fetched and read during this architecture session.
- **S** — seen only as a search snippet, a secondary page, or a translated mirror; the primary page still has to be fetched.
- **U** — *unverified*: cited from prior knowledge; the URL pattern is believed correct but has **not** been opened. Must be fetched and read before any chapter statement depends on it.

**Rule for authors.** Python documentation URLs must be **version-pinned** (`/3.14/…`). While reading `https://docs.python.org/3/…` pages in this session the site served *3.15.x* documentation (page titles "Python 3.15.2/3.15.3 documentation"), and some library pages moved (e.g. `/3/builtins/…`). Unpinned links silently describe the wrong version.

---

## 1. Version, release and platform sources (verified this session)

| ID | Kind | Title | URL | Supports | Status |
|---|---|---|---|---|---|
| `src-whatsnew-314` | official-docs | What's new in Python 3.14 | https://docs.python.org/3/whatsnew/3.14.html (use `/3.14/` pinned form when citing) | Released 7 Oct 2025; PEP 649/749 deferred annotations; PEP 750 t-strings; PEP 758 bracketless `except`; PEP 765 control flow in `finally`; PEP 779 free-threading officially supported; PEP 776 Emscripten tier-3; incremental GC in 3.14.0–3.14.4 **reverted in 3.14.5**; improved error messages (keyword typos, `elif` after `else`, unhashable-type message); `pathlib` copy/move; `json` CLI (`python -m json`); `pdb` remote attach and highlighting; `argparse` `suggest_on_error`; `-X importtime=2`; multiprocessing default start method change | **V** (summary and main sections read; "Improved modules" read only partly) |
| `src-whatsnew-315` | official-docs | What's new in Python 3.15 | https://docs.python.org/3/whatsnew/3.15.html | Released 9 Oct 2026; PEP 686 UTF-8 default encoding; PEP 810 lazy imports; PEP 814 `frozendict`; PEP 661 `sentinel`; PEP 798 unpacking in comprehensions; PEP 799 profiling/Tachyon; `argparse` `suggest_on_error` default `True`; `__cached__` no longer set; `venv` platlib change; PEP 829 `.start` files; `unicodedata.iter_graphemes`; GC note repeating the 3.14.5 revert | **V** |
| `src-pyorg-3150` | official-docs | Python 3.15.0 release page | https://www.python.org/downloads/release/python-3150/ | 3.15.0 final released 9 Oct 2026 | **S** (search result text; page not fetched) |
| `src-pyodide-314-pyscript` | tool | PyScript release notes (secondary evidence for Pyodide 3.14 line) | https://github.com/pyscript/pyscript/releases | Pyodide moved to a "3.14 version" numbered 314.0.x (314.0.0 → 314.0.3 across 2026.6–2026.7 releases) | **S** (secondary) |
| `src-pyodide-314-flet` | tool | Flet `serious-python` PR #247 (secondary) | https://github.com/flet-dev/serious-python/pull/247 | Pyodide 314.0.6 exists; 0.29.x tracks Python 3.13 | **S** (secondary) |
| `src-cpython-wasm` | official-docs | Python Library Reference — "WebAssembly platforms" (Intro) | `https://docs.python.org/3.14/library/intro.html` (section on WebAssembly) | Processes/threading/networking/signals unavailable or different; `subprocess` importable but non-functional; sockets limited; blocking operations such as `sleep()` block the browser event loop; Pyodide provides limited networking via fetch/XHR | **S** (snippets from translated 3.11/3.12 mirrors; fetch the English 3.14 page) |
| `src-pyodide-docs` | tool | Pyodide documentation (changelog, "Pyodide vs CPython" limitations) | https://pyodide.org/ | Authoritative Python version, supported modules, stdin/`input()`, 32-bit behaviour, filesystem persistence | **U** — **must be read before any Pyodide-dependent chapter is written**; the repository's *pinned* Pyodide version is a separate, unknown fact |

---

## 2. Python language and library documentation (all **U** unless stated)

| ID | Kind | Title | URL (pinned) | Supports (chapters) |
|---|---|---|---|---|
| `src-tutorial` | official-docs | The Python Tutorial | https://docs.python.org/3.14/tutorial/index.html | Orientation, coverage check for all chapters |
| `src-ref-datamodel` | specification | Language Reference — Data model | https://docs.python.org/3.14/reference/datamodel.html | 2, 3, 7, 11, 12 (objects, identity, special methods, hashing) |
| `src-ref-execution` | specification | Language Reference — Execution model | https://docs.python.org/3.14/reference/executionmodel.html | 5, 8, 9 (names, scopes, exceptions) |
| `src-ref-expressions` | specification | Language Reference — Expressions | https://docs.python.org/3.14/reference/expressions.html | 2, 4 (precedence, comparisons, short-circuit) |
| `src-ref-simple-stmts` | specification | Language Reference — Simple statements | https://docs.python.org/3.14/reference/simple_stmts.html | 1, 3, 9, 13 (assignment, `import`, `assert`, `raise`, `global`/`nonlocal`) |
| `src-ref-compound-stmts` | specification | Language Reference — Compound statements | https://docs.python.org/3.14/reference/compound_stmts.html | 4, 5, 9, 16 (control flow, `def`, `try`, `with`, `match`) |
| `src-ref-import` | specification | Language Reference — The import system | https://docs.python.org/3.14/reference/import.html | 13, 20 |
| `src-ref-lexical` | specification | Language Reference — Lexical analysis | https://docs.python.org/3.14/reference/lexical_analysis.html | 1, 2, 14 (tokens, indentation, string literals, source encoding) |
| `src-lib-functions` | official-docs | Library — Built-in functions | https://docs.python.org/3.14/library/functions.html | 2, 3, 6, 8, 10, 15 (`open`, `id`, `round`, `iter`…) |
| `src-lib-stdtypes` | official-docs | Library — Built-in types | https://docs.python.org/3.14/library/stdtypes.html | 2, 6, 7, 14 |
| `src-lib-exceptions` | official-docs | Library — Built-in exceptions | https://docs.python.org/3.14/library/exceptions.html | 9, 15, 21 |
| `src-lib-io` | official-docs | Library — `io` | https://docs.python.org/3.14/library/io.html | 15 (layers, `TextIOWrapper`, encoding warning) |
| `src-lib-pathlib` | official-docs | Library — `pathlib` | https://docs.python.org/3.14/library/pathlib.html | 15 |
| `src-lib-json` | official-docs | Library — `json` | https://docs.python.org/3.14/library/json.html | 16 |
| `src-lib-csv` | official-docs | Library — `csv` | https://docs.python.org/3.14/library/csv.html | 16 |
| `src-lib-unittest` | official-docs | Library — `unittest` | https://docs.python.org/3.14/library/unittest.html | 17 |
| `src-lib-logging` | official-docs | Library — `logging` | https://docs.python.org/3.14/library/logging.html | 18 |
| `src-howto-logging` | official-docs | Logging HOWTO | https://docs.python.org/3.14/howto/logging.html | 18 |
| `src-lib-pdb` | official-docs | Library — `pdb` | https://docs.python.org/3.14/library/pdb.html | 18 |
| `src-lib-argparse` | official-docs | Library — `argparse` | https://docs.python.org/3.14/library/argparse.html | 19 |
| `src-howto-argparse` | official-docs | Argparse Tutorial | https://docs.python.org/3.14/howto/argparse.html | 19 |
| `src-lib-venv` | official-docs | Library — `venv` | https://docs.python.org/3.14/library/venv.html | 20 |
| `src-lib-tomllib` | official-docs | Library — `tomllib` | https://docs.python.org/3.14/library/tomllib.html | 20 |
| `src-lib-urllib` | official-docs | Library — `urllib.request` / `urllib.parse` | https://docs.python.org/3.14/library/urllib.request.html | 21 |
| `src-lib-httpclient` | official-docs | Library — `http.client` | https://docs.python.org/3.14/library/http.client.html | 21 |
| `src-howto-unicode` | official-docs | Unicode HOWTO | https://docs.python.org/3.14/howto/unicode.html | 14 |
| `src-tut-floatingpoint` | official-docs | Tutorial — Floating-Point Arithmetic: Issues and Limitations | https://docs.python.org/3.14/tutorial/floatingpoint.html | 2 |
| `src-lib-dis` | official-docs | Library — `dis` | https://docs.python.org/3.14/library/dis.html | 1, 8 (bytecode illustrations; output is version-specific) |
| `src-lib-gc` | official-docs | Library — `gc` | https://docs.python.org/3.14/library/gc.html | 3 |
| `src-lib-sys` | official-docs | Library — `sys` | https://docs.python.org/3.14/library/sys.html | 2, 3, 5, 13 (`int_info`, `getrefcount`, recursion limit, `modules`, `path`) |
| `src-lib-timeit` | official-docs | Library — `timeit` | https://docs.python.org/3.14/library/timeit.html | 6, 10 |
| `src-lib-dataclasses` | official-docs | Library — `dataclasses` | https://docs.python.org/3.14/library/dataclasses.html | 12 |
| `src-lib-functools` | official-docs | Library — `functools` | https://docs.python.org/3.14/library/functools.html | 8, 12 |
| `src-lib-unittest-mock` | official-docs | Library — `unittest.mock` | https://docs.python.org/3.14/library/unittest.mock.html | 17, 21 |
| `src-faq-programming` | official-docs | Programming FAQ | https://docs.python.org/3.14/faq/programming.html | 3, 6, 8 (common traps; mutable defaults, closures, copying) |
| `src-glossary` | official-docs | Python Glossary | https://docs.python.org/3.14/glossary.html | Terminology consistency; `glossary.json` seed |

---

## 3. PEPs and specifications (all **U** unless stated)

| ID | Kind | Title | URL | Supports |
|---|---|---|---|---|
| `src-pep-8` | specification | PEP 8 — Style Guide for Python Code | https://peps.python.org/pep-0008/ | Style conventions (all code) |
| `src-pep-20` | specification | PEP 20 — The Zen of Python | https://peps.python.org/pep-0020/ | Context only |
| `src-pep-257` | specification | PEP 257 — Docstring Conventions | https://peps.python.org/pep-0257/ | 5 |
| `src-pep-3104` | specification | PEP 3104 — Access to Names in Outer Scopes (`nonlocal`) | https://peps.python.org/pep-3104/ | 8 |
| `src-pep-343` | specification | PEP 343 — The `with` Statement | https://peps.python.org/pep-0343/ | 9, 12 |
| `src-pep-234` | specification | PEP 234 — Iterators | https://peps.python.org/pep-0234/ | 10 |
| `src-pep-255` | specification | PEP 255 — Simple Generators | https://peps.python.org/pep-0255/ | 10 |
| `src-pep-557` | specification | PEP 557 — Data Classes | https://peps.python.org/pep-0557/ | 12 |
| `src-pep-634` | specification | PEP 634/636 — Structural Pattern Matching | https://peps.python.org/pep-0634/ | 16 |
| `src-pep-420` | specification | PEP 420 — Implicit Namespace Packages | https://peps.python.org/pep-0420/ | 13 |
| `src-pep-518-621` | specification | PEP 518 / PEP 621 — `pyproject.toml` | https://peps.python.org/pep-0621/ | 20 |
| `src-pep-440` | specification | PEP 440 — Version Identification | https://peps.python.org/pep-0440/ | 20 |
| `src-pep-649` | specification | PEP 649 / 749 — Deferred evaluation of annotations | https://peps.python.org/pep-0649/ | 5, 8, 12 (also covered by `src-whatsnew-314`, **V**) |
| `src-pep-686` | specification | PEP 686 — UTF-8 mode as default | https://peps.python.org/pep-0686/ | 14, 15, 16 (also covered by `src-whatsnew-315`, **V**) |
| `src-rfc-9110` | specification | RFC 9110 — HTTP Semantics | https://www.rfc-editor.org/rfc/rfc9110 | 21 |
| `src-rfc-9112` | specification | RFC 9112 — HTTP/1.1 | https://www.rfc-editor.org/rfc/rfc9112 | 21 |
| `src-rfc-8259` | specification | RFC 8259 — JSON | https://www.rfc-editor.org/rfc/rfc8259 | 16 |
| `src-rfc-4180` | specification | RFC 4180 — CSV | https://www.rfc-editor.org/rfc/rfc4180 | 16 |
| `src-rfc-3629` | specification | RFC 3629 — UTF-8 | https://www.rfc-editor.org/rfc/rfc3629 | 14 |
| `src-rfc-3986` | specification | RFC 3986 — URI Generic Syntax | https://www.rfc-editor.org/rfc/rfc3986 | 21 |
| `src-unicode` | specification | The Unicode Standard (core specification, chapter 3 conformance) | https://www.unicode.org/versions/latest/ | 14 |
| `src-ieee754` | specification | IEEE 754-2019 (floating-point arithmetic) | (paywalled standard; use Python tutorial + Goldberg) | 2 |

---

## 4. CPython internals, ecosystem and books (all **U**)

| ID | Kind | Title | URL / citation | Supports |
|---|---|---|---|---|
| `src-devguide` | official-docs | Python Developer's Guide | https://devguide.python.org/ | Internals orientation for 1, 3, 7 |
| `src-cpython-internaldocs` | official-docs | CPython `InternalDocs/` (interpreter, GC, etc.) in the source repository | https://github.com/python/cpython (directory `InternalDocs/`) | 1, 3, 7 — **confirm directory and contents for the 3.14 branch** |
| `src-packaging-guide` | official-docs | Python Packaging User Guide | https://packaging.python.org/ | 20 |
| `src-pytest-docs` | tool | pytest documentation | https://docs.pytest.org/ | 17, 20 (local previews) |
| `src-requests-docs` | tool | Requests documentation | https://requests.readthedocs.io/ | 21 (optional local guide) |
| `src-goldberg` | article | Goldberg, "What Every Computer Scientist Should Know About Floating-Point Arithmetic" (1991) | ACM Computing Surveys 23(1) | 2 |
| `src-book-fluent` | book | L. Ramalho, *Fluent Python*, 2nd ed. (O'Reilly, 2022) | — | Depth reference for 3, 6–12 (targets 3.10; verify against 3.14) |
| `src-book-distilled` | book | D. Beazley, *Python Distilled* (Addison-Wesley, 2021) | — | Concise language reference for 5–13 |
| `src-book-cpython-internals` | book | A. Shaw, *CPython Internals* (Real Python, 2021) | — | Internals for 1, 3, 7 (targets 3.9 — **treat all internals as needing re-verification**) |
| `src-book-thinkpython` | book | A. Downey, *Think Python*, 3rd ed. (O'Reilly, 2024) | — | Beginner pedagogy comparison |
| `src-book-csapp` | book | Bryant & O'Hallaron, *Computer Systems: A Programmer's Perspective*, 3rd ed. | — | Bytes, floats, processes background for 2, 14, 19 |

Edition/year details for books come from memory and must be confirmed before they enter `references.json`.

---

## 5. Claim ledger: what the architecture documents assert and on what basis

| # | Claim made in the architecture | Basis | Status |
|---|---|---|---|
| 1 | Python 3.15.0 was released on 9 Oct 2026; 3.14 was released 7 Oct 2025 | `src-whatsnew-315`, `src-whatsnew-314`, `src-pyorg-3150` | **V / S** |
| 2 | 3.15 uses UTF-8 as the default encoding; behaviour of `open()` without `encoding` was previously locale-dependent | `src-whatsnew-315` (wording "retain the previous behaviour… `-X utf8=0`") | **V** for 3.15; the exact 3.14 `open()` wording is **U** — confirm in 3.14 docs |
| 3 | 3.14.0–3.14.4 had an incremental GC, reverted in 3.14.5 and later | `src-whatsnew-314`, `src-whatsnew-315` | **V** |
| 4 | PEP 758 allows `except A, B:` (no `as`) in 3.14; PEP 765 adds a `SyntaxWarning` for leaving `finally` via `return`/`break`/`continue` | `src-whatsnew-314` | **V** |
| 5 | Annotations are evaluated lazily in 3.14 | `src-whatsnew-314` | **V** |
| 6 | 3.15 adds `lazy import`, `frozendict`, `sentinel`, unpacking in comprehensions | `src-whatsnew-315` | **V** |
| 7 | Pyodide has a Python 3.14 line (314.0.x); older 0.29.x is Python 3.13 | secondary (`src-pyodide-314-pyscript`, `src-pyodide-314-flet`) | **S** — confirm on pyodide.org **and** check the repository's pinned version |
| 8 | WebAssembly: no subprocess/threads; limited sockets; blocking `sleep` blocks the browser event loop | `src-cpython-wasm` | **S** |
| 9 | 32-bit WebAssembly changes `sys.maxsize`/`sys.getsizeof` | reasoning from the platform; **not checked in Pyodide** | **U** — flagged "verify" wherever used |
| 10 | `dict` insertion order guaranteed since 3.7 | prior knowledge | **U** |
| 11 | `round()` rounds half to even; floor-division/modulo sign rules; `bool` is an `int` subclass | prior knowledge (stable language semantics) | **U** — verify in `src-lib-functions`/`src-ref-expressions` |
| 12 | Default recursion limit and its 3.12+ mechanics | prior knowledge | **U** — flagged "verify" |
| 13 | PowerShell 5.1 redirection can produce UTF-16 | prior knowledge | **U** — flagged "verify" |
| 14 | 3.14 `argparse` `suggest_on_error` introduced, default `True` in 3.15 | `src-whatsnew-314`, `src-whatsnew-315` | **V** |
| 15 | `python -m json` is the preferred CLI in 3.14; `pdb -p PID` remote attach exists | `src-whatsnew-314` | **V** |
| 16 | Unpinned `docs.python.org/3/` URLs serve 3.15 docs | observed while fetching | **V** (observation) |

No chapter may state anything marked **U** as fact without first verifying it against the primary source and by running the code on Python 3.14 and 3.15.

---

## 6. Distinguishing semantics, implementation, version and general concepts

Every source row is used under one of four tags, mirrored in the curriculum map:
- `[LANG]` — language semantics: Language Reference, PEPs. Stable across implementations.
- `[CPY]` — CPython implementation details: devguide, InternalDocs, source; may change between patch releases (the 3.14.5 GC revert is the cautionary example).
- `[VER]` — version-specific behaviour: What's New pages; always state the version.
- `[GEN]` — general computing concepts: RFCs, Unicode, IEEE 754, textbooks.

Source-reading protocol for each chapter: read the primary page → run the code on 3.14 and 3.15 → record any discrepancy in the chapter's quality-report `checks[]` → only then write prose.
