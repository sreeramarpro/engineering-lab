# Python Fundamentals — Practical Progression

> **Status: DRAFT planning artifact.** Describes the progression of practical work and *why each topic sits where it does*. Experiment runtimes follow `CURRICULUM_STANDARDS.md` §3 and `PRACTICAL_LAB_TEMPLATE.md`.

---

## 1. Progression stages

| Stage | Chapters | Learner's role | Artefact produced | Environment |
|---|---|---|---|---|
| **0. Observe** | 1–2 | Run, inspect, predict small snippets | Annotated experiment results | Browser sandbox; first local `python` runs |
| **1. Trace** | 3–4 | Hand-trace state; find aliasing and loop bugs | Trace tables; fixed scripts | Sandbox |
| **2. Write functions** | 5–8 | Implement specified functions; read tracebacks | Tested utility functions | Sandbox + local script |
| **3. Structure & protect** | 9–12 | Handle failures; stream data; design classes | Small stateful classes, generators, protocol-conforming containers | Sandbox |
| **4. Cross the boundary** | 13–16 | Multi-file code; real bytes, files, formats | A module/package; tolerant file and data processors | Sandbox (virtual FS) + local files |
| **5. Engineer** | 17–20 | Test, debug, log, package, run as a tool | Test suites, a CLI with exit codes, a venv-based project | Local (WSL/PowerShell) with sandbox models |
| **6. Integrate** | 21 + capstone | Combine everything against a (faked) network | The capstone project | Local |

The rule throughout: **small experiments first; each realism step adds exactly one source of difficulty** (files add encodings and failures; CLIs add process interfaces; HTTP adds nondeterminism, which tests then remove by injection).

---

## 2. Chapter-by-chapter practical map

| Ch. | Experiment (runtime) | What the learner changes | Real-world scenario | Local counterpart |
|---|---|---|---|---|
| 1 | Pipeline explorer: tokens → AST → bytecode (`pyodide`) | Introduce errors; alter indentation | "My script won't run — what stage failed?" | `python -c`, `python script.py`, `-m dis` |
| 2 | Float bit-layout and integer growth (`pyodide`) | `2**100`, `1e16+1`, `Decimal` | Billing mismatches by one cent | REPL |
| 3 | Object-graph tracer (`pyodide`) | Alias a list; `+=`; `del`; build a cycle | Data-prep step silently corrupts the source table | — |
| 4 | Trace-table runner (`pyodide`) | `<` → `<=`; drop an increment | Retry loop never terminates | Interrupt with Ctrl-C |
| 5 | Call-stack tracer (`pyodide`) | Recursion depth; mutate vs rebind | Reading a production traceback | Provoke a traceback locally |
| 6 | Growth/timing explorer (`pyodide`) | `insert(0)` vs `append`; `deque` | Queue implemented with `list.pop(0)` slows down | `python -m timeit` |
| 7 | Toy hash table (`pyodide`) | Hash function, table size | Why a "set of seen IDs" is fast | `PYTHONHASHSEED` in WSL |
| 8 | Scope/closure inspector (`pyodide`) | Loop capture fix; mutable default | Callback registered in a loop fires with wrong value | `dis` comparison |
| 9 | try/except/else/finally tracer (`pyodide`) | `return` in `try`; raise in `finally` | Resource leak when an error occurs mid-batch | `python -W error`, exit status |
| 10 | Generator state tracer (`pyodide`) | Exhaust twice; bound an infinite source | Process a 10 GB log without loading it | `timeit` |
| 11 | Attribute-lookup tracer (`pyodide`) | Shadow class attr; shared mutable attr | Every instance shares one cache by accident | `vars()`, `dir()` |
| 12 | MRO explorer (`pyodide`) | Reorder bases; drop `super()` | Mixin order changes behaviour | `__mro__` |
| 13 | Import lab on virtual FS (`pyodide`) | Cycle; `from` vs `import`; side effect | App fails on startup with circular import | Multi-file package, `-X importtime` |
| 14 | Encoding lab (`pyodide`) | Flip a byte; switch codec; `errors=` | Customer names turn into `Ã©` | PowerShell vs bash files, `xxd`, `iconv` |
| 15 | File lab on virtual FS (`pyodide`) | Skip `flush`; `'w'` vs `'x'`; atomic replace | Crash leaves a half-written config | `cat -A` for CRLF; `/mnt/c` paths |
| 16 | JSON/CSV round-trip (`pyodide`, `StringIO`) | Tuple keys; `NaN`; embedded quote | Export from a spreadsheet breaks the importer | `python -m json`, `jq` |
| 17 | Mini test runner (`pyodide`) | Seed a bug; fix a flaky test by injection | A refactor ships a regression | `python -m unittest -v` |
| 18 | Logging lab with in-memory handler (`pyodide`) | Levels, propagation, formatter | Reconstruct an incident from logs | Guided `pdb` session |
| 19 | Simulated shell with injected argv/streams (`wsl-local`) | Option parsing; stderr vs stdout; exit code | A tool used in a cron job and a pipeline | WSL pipes, `$?`; PowerShell `$LASTEXITCODE` |
| 20 | Simulated import resolution + `tomllib` (`wsl-local`) | `sys.path` order; shadowing; bad pins | "Works on my machine" | venv in PowerShell and WSL; `pip`; run pytest |
| 21 | Protocol trace vs scripted server (`network-sim`) | Timeouts, retries, backoff | Flaky upstream API | `http.server`, `curl -v`, `urllib`, `requests` |

Sandbox honesty (all rows): the browser runs Python in an isolated WebAssembly runtime; files are virtual and vanish on reload; processes, threads and real sockets are unavailable; `time.sleep` blocks the event loop. Every experiment prompt must say so and must never imply that the learner's OS, disk, network or Git repository changed.

---

## 3. Placement rationale for requested practical topics

| Topic | Where | Why there (and not earlier/later) |
|---|---|---|
| **Debugging** | Threaded: Ch. 1 (errors), 3–5 (`debugging` items), 9 (exceptions), then formalised in 18 | Debugging is a skill practised continuously; the *systematic* method needs tracebacks (5), exceptions (9), modules (13) and tests (17) to be meaningful. |
| **Exception handling** | 9 | Needs the call stack (5); required by iterators (10), classes (11), files (15). Delaying it would leave `FileNotFoundError` unexplained. |
| **File handling** | 15 (after bytes/text 14) | Reading a file *is* decoding bytes; teaching `open` earlier produces `encoding=` cargo-culting. |
| **JSON and CSV** | 16 | Needs dicts (7), encodings (14), files (15). Dates and `match` are bounded here. |
| **HTTP APIs** | 21 | Needs JSON (16), tests/injection (17), environments (20) for `requests`. Placed last because network failure handling is the hardest thing to test. |
| **Testing** | Seed: `assert` (5); formal: 17 | `unittest.TestCase` needs classes and imports; the harness style from Ch. 5 shows learners the idea earlier. |
| **Logging** | 18 | Needs `__name__` (13) and exceptions (9); pairs naturally with debugging. |
| **Virtual environments** | 20 | Meaningful only after the import system (13); needed before third-party HTTP/test tools. |
| **Project organisation** | 13 (packages) and 20 (layout, entry points) | Structure is motivated twice: first by imports, then by distribution. |
| **Command-line programs** | 19 | Needs `__main__` (13) and streams (15); prerequisite for entry points in 20. |

**Topics deliberately not forced in:** regular expressions, `datetime`/time zones, typing in depth, concurrency, packaging for PyPI, `sqlite3` — see blueprint §5 and review §5. They are real engineering needs; the review records the cost of omitting them.

---

## 4. Complexity ramp of programming tasks

| Level | Typical task | Introduced |
|---|---|---|
| L1 | Evaluate/predict an expression or short script | 1–2 |
| L2 | Complete 3–6 lines (named bindings) | 2–4 |
| L3 | Write a single pure function (< 15 lines) | 5–6 |
| L4 | Combine 2–3 functions and a container; choose the structure | 7–8 |
| L5 | Handle failure paths and resources; write a generator | 9–10 |
| L6 | Design a class or protocol-conforming container | 11–12 |
| L7 | Multi-file code; byte-level and file-level correctness | 13–16 |
| L8 | Test, observe, parameterise and package a tool | 17–20 |
| L9 | Integrate with unreliable external systems under test | 21, capstone |

Mastery challenges step up one level per module; weekly problems revisit lower levels in new settings.

---

## 5. Weekly problem set (`weeklyProblemsPath`, optional)

Design: two problems per week (≈ 25 min total), one *revisit* (concept from ≥ 2 chapters earlier in a new setting) and one *stretch* (one level above the current chapter). Examples of intended pairings: Ch. 8 week → revisit aliasing from Ch. 3 inside closures; Ch. 16 week → revisit complexity counting from Ch. 7 on CSV grouping; Ch. 17 week → a second mutant-killing exercise on a Ch. 6 function.
**Blocked:** the JSON schema of `weekly-problems.json` is not in the supplied specification.

---

## 6. Capstone — "Incident Data Toolkit" (`projects/capstone-project.json`, optional)

**Problem statement.** An operations team receives incident exports as CSV (spreadsheet), JSON (API) and plain log files. Build a command-line toolkit that normalises them, validates records, computes summaries and produces a machine-readable report, with tests and logs.

| Milestone | Module | Deliverable | Skills exercised |
|---|---|---|---|
| M1 | 1–2 | Pure functions that parse and normalise one record shape; `assert`-checked | Ch. 2, 5, 6, 7 |
| M2 | 3 | Dataclass records; generator-based streaming reader; error taxonomy | Ch. 9–12 |
| M3 | 4 | Multi-module package; tolerant CSV/JSON/log readers with explicit encodings; atomic report writer | Ch. 13–16 |
| M4 | 5a | `unittest` suite incl. boundary and exception tests; `logging` configured at the entry point | Ch. 17–18 |
| M5 | 5b | `main(argv, stdin, stdout, stderr) -> int` CLI; venv + `pyproject.toml`; optional enrichment via an injected HTTP transport with retries | Ch. 19–21 |

**Evaluation.** Per milestone: auto-checkable functions (where the project schema permits harness tests) plus a rubric-based review. Human review is acceptable *here* because capstone completion is not a chapter-mastery gate — **to be confirmed against the project schema**. Estimated effort ≈ 10 h.

**Constraints.** Runs on 3.14 and 3.15; stdlib only except `pytest`/`requests` as optional extras installed in the venv; no network required for tests.

---

## 7. Authoring checklist for every practical lab

Derived from `PRACTICAL_LAB_TEMPLATE.md`:

- Starter code runs cleanly offline, deterministic, stdlib/pure-Python only (or intentionally fails for `debugging`).
- Prompt states what the sandbox does *not* do. `localGuide` has environment label, filename, exact commands and a `comparisonNote` explaining sandbox/local differences (32-bit pointers → `getsizeof`; virtual FS; no processes).
- Three staged tweaks, each with an expected insight written down *before* authoring the explanation (`whyItHappens`).
- Code is verified on 3.14 and 3.15 and in Pyodide; Pyodide's Python version is confirmed first (review §2, item 4).
