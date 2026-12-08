# Phase 1A — Python: What Does What (In Sequence)

Read and run each section in order. Don't skip ahead until you understand what each piece actually does in memory and execution flow.

---

## Step 1: Virtual Environments & Running Python

| Command / Construct | What It Does | Why You Care |
| :--- | :--- | :--- |
| `python --version` | Prints the active Python interpreter version. | Verifies which Python binary runs. |
| `python -m venv .venv` | Creates an isolated folder `.venv/` with its own Python + `pip`. | Keeps project packages separate so projects don't break each other. |
| `.venv\Scripts\Activate.ps1` (PowerShell) / `source .venv/bin/activate` (WSL) | Updates `PATH` in your current terminal to use `.venv`'s `python` and `pip`. | Ensures `pip install` installs into `.venv`, not globally. |
| `python script.py` | Executes `script.py` top-to-bottom. | Standard way to run a script. |
| `python -m unittest -v test_file.py` | Runs Python's built-in `unittest` module as a script (`-m` = run module). | Runs your automated tests and shows verbose (`-v`) pass/fail per test. |

---

## Step 2: Core Data Structures (What Each One Is For)

| Type | Syntax | What It Does & How It Behaves | When To Use |
| :--- | :--- | :--- | :--- |
| `list` | `[1, 2, 3]` | Ordered, mutable sequence. Fast append (`O(1)`), slow membership check (`x in my_list` is `O(n)`). | Ordered items you iterate over or append to. |
| `tuple` | `("a", 200)` | Ordered, **immutable** sequence (cannot add/change items after creation). | Fixed records or returning multiple values from a function. |
| `set` | `{"a", "b"}` | Unordered collection of **unique** items. Membership check (`x in my_set`) is `O(1)` (instant hash lookup). | Deduplicating items or fast "have I seen this ID before?" checks. |
| `dict` | `{"auth": 200}` | Key -> Value hash map. Lookup/insert by key is `O(1)`. Preserves insertion order. | Counting, grouping, indexing records by ID. |
| `dataclass` | `@dataclass(frozen=True)` | Auto-generates `__init__`, `__repr__`, `__eq__` for structured objects. `frozen=True` makes it immutable. | Representing clean records (like `LogRecord`) instead of messy raw dicts. |

### Helpful `collections` Tools
- `defaultdict(list)` — Automatically creates an empty `list` when accessing a missing key (avoids `if key not in d: d[key] = []`).
- `Counter(items)` — Counts occurrences of each item automatically (`Counter(["a", "b", "a"])` -> `{"a": 2, "b": 1}`).

---

## Step 3: Functions, Type Hints & Scope

```python
def add(a: int, b: int = 0) -> int:
    return a + b
```

| Part | What It Does |
| :--- | :--- |
| `def add(...)` | Defines a function named `add` (does NOT run it yet). |
| `a: int` | Type hint: documents that `a` is expected to be an `int` (not enforced at runtime by Python, checked by tools/humans). |
| `b: int = 0` | Default parameter: if caller omits `b`, it defaults to `0`. |
| `-> int` | Return type hint: documents that the function returns an `int`. |
| `return a + b` | Exits the function immediately and hands the result back to the caller. |

---

## Step 4: Iteration vs Generators (`return` vs `yield`)

This is one of the most important concepts for **data engineering** (handling files bigger than RAM):

| Keyword | What It Does | Memory Usage |
| :--- | :--- | :--- |
| `return [x for x in lines]` | Processes **every** line upfront, builds a full `list` in RAM, and returns all of it at once. | High (`O(N)` — crashes on huge files). |
| `yield record` | Turns the function into a **generator**. Pauses after producing 1 item, resumes only when the caller asks for the next item (`for r in parse(...)` or `next(...)`). | Constant (`O(1)` — streams 10GB files smoothly). |

Key rule: A generator is **single-use**. Once you loop over it once, it is exhausted (empty).

---

## Step 5: Files & Paths (`pathlib` + `with`)

| Construct | What It Does |
| :--- | :--- |
| `from pathlib import Path` | Imports OS-independent path handling (works cleanly on Windows & Linux). |
| `p = Path("data") / "app.log"` | Joins path segments safely using `/`. |
| `p.exists()` / `p.is_file()` | Checks whether the path exists / is a regular file. |
| `with open(p, encoding="utf-8") as f:` | Context manager: opens the file and **guarantees** `f.close()` runs when the block exits (even if an error happens). |
| `for line in f:` | Reads the file **one line at a time** instead of loading the entire file into memory. |
| `line.strip()` | Removes leading/trailing whitespace and `\n`. |
| `line.split()` | Splits a string by whitespace into a `list` of tokens (`"a=1 b=2".split()` -> `["a=1", "b=2"]`). |
| `token.split("=", 1)` | Splits on the **first** `=` only (`maxsplit=1`), returning `[key, value]`. Safe even if the value itself contains `=`. |

---

## Step 6: Errors & Exceptions (`try / except / raise`)

| Statement | What It Does |
| :--- | :--- |
| `raise ValueError("msg")` | Deliberately stops normal execution and signals invalid input/state. |
| `try:` | Marks a block of code where an error might occur. |
| `except TimeoutError as e:` | Catches *only* `TimeoutError` (and subclasses), binds the error object to `e`, and handles it instead of crashing. |
| `raise` (bare inside `except`) | Re-raises the exact original exception with its original stack trace preserved. |
| `finally:` | Always runs whether `try` succeeded or failed (used for cleanup). |

Rule of thumb: Never write bare `except:` or `except Exception: pass` — always catch specific exceptions and either handle, log, or re-raise them.

---

## Step 7: Practice Now

Once you have read Steps 1–6:
1. Open [python-drills/exercises.py](./python-drills/exercises.py).
2. Read the docstring of the first function (`parse_log_lines`).
3. Implement it, then run `python -m unittest -v 01-programming-linux-git/python-drills/test_exercises.py`.
4. Move to the next function only after its tests pass.
