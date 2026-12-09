import { Lesson } from '@/types/curriculum';

export const PYTHON_FUNDAMENTALS_LESSONS: Lesson[] = [
  {
    id: 'py-01-variables-types',
    slug: 'variables-data-types-operators',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 1,
    week: 1,
    title: 'Variables, Data Types and Operators',
    shortDescription:
      'Understand Python names, objects, references, built-in types, mutability, and operator semantics.',
    estimatedMinutes: 35,
    prerequisites: [],
    relatedLessons: ['cs-06-memory-cpu-storage', 'py-03-collections'],
    keywords: ['variable', 'object', 'reference', 'int', 'float', 'str', 'bool', 'None', 'is', '==', 'id()'],
    objectives: [
      'Distinguish between a variable name (label) and the Python object living in memory.',
      'Predict aliasing behavior when two names point to the same mutable vs immutable object.',
      'Choose the right numeric, text, and boolean types and understand `/` vs `//` vs `%` and `==` vs `is`.',
      'Inspect object identity and types at runtime using `id()`, `type()`, and `isinstance()`.',
    ],
    explanation: {
      overview: [
        'In many introductory tutorials, a variable is described as a "box that holds a value." That mental model works in C, where a variable is a fixed-size slot in memory. In Python, it is misleading and causes real bugs.',
        'In Python, everything is an object allocated on the heap. A variable is simply a name bound to a reference (a memory pointer) to that object. An object carries its own type tag, its value, and a reference count tracking how many names or containers currently point to it.',
        'Python 3.14 comes with five core scalar/atomic primitives you use constantly: `int` (arbitrary-precision integers), `float` (IEEE-754 64-bit floating-point numbers), `str` (immutable Unicode text), `bool` (`True` or `False`, technically a subclass of `int`), and `None` (the singleton `NoneType` representing absence of a value).',
      ],
      whyItExists:
        'Dynamic name-to-object binding lets Python handle integers of arbitrary size, heterogeneous containers, and rapid prototyping without forcing you to declare byte widths up front.',
      problemItSolves:
        'Separating names from objects eliminates manual memory-width guessing (like `int32` overflow) while giving every value a uniform runtime interface.',
      definitions: [
        {
          term: 'Name Binding',
          definition:
            'Associating an identifier in the current namespace dictionary with a reference to an existing or newly created object.',
          analogy: 'Like attaching a sticky note with a name onto an object on a workbench rather than stuffing the object inside a labeled box.',
        },
        {
          term: 'Dynamic Typing',
          definition:
            'Types belong to objects at runtime, not to variable names. A name can be rebound to a different type of object later (though good engineering avoids gratuitously changing types).',
        },
        {
          term: 'Value Equality (`==`) vs Identity (`is`)',
          definition:
            '`a == b` asks whether two objects represent the same value; `a is b` asks whether `a` and `b` point to the exact same object address in memory (`id(a) == id(b)`).',
        },
      ],
      realWorldExamples: [
        'Financial or telemetry calculations avoid `float` for exact currency cents because `0.1 + 0.2 == 0.30000000000000004` in binary IEEE-754 floating point; engineers use integer cents (`int`) or `decimal.Decimal`.',
        'Checking optional API fields always uses `if record is None:` rather than `if not record:`, because `0` or `""` might be valid data rather than missing data.',
      ],
      codeExamples: [
        {
          title: 'Names, binding, and runtime inspection',
          language: 'python',
          code: `port = 8080          # binds 'port' -> int object 8080
service = "api"      # binds 'service' -> str object "api"
timeout = 2.5        # binds 'timeout' -> float object 2.5
tls_enabled = True   # binds 'tls_enabled' -> bool object True
proxy = None         # binds 'proxy' -> the single None object

print(type(port), id(port))
print("True division:", 7 / 2)    # 3.5 (always float)
print("Floor division:", 7 // 2)  # 3   (integer quotient)
print("Modulo:", 7 % 2)           # 1   (remainder)`,
        },
        {
          title: 'Reassignment rebinds the name; it does not mutate the int',
          language: 'python',
          code: `x = 500
y = x          # y points to the SAME int(500) object as x
print(x is y)  # True

x = x + 1      # creates a NEW int(501) object and rebinds x
print("x:", x, "y:", y)  # x is 501, y is still 500
print(x is y)  # False`,
        },
      ],
      misconceptions: [
        {
          myth: '`x = y` copies the value into a separate box so changing `x` never affects `y`.',
          reality:
            '`x = y` copies the reference. For immutable objects (`int`, `str`, `tuple`), reassigning `x` creates a new object so `y` is untouched. For mutable objects (`list`, `dict`), mutating through `x` mutates the single shared object visible through `y`!',
        },
        {
          myth: 'Use `is` to compare strings or numbers because it looks cleaner.',
          reality:
            'Only use `is` for `None`, `True`, `False`, or intentional identity checks. Small integers (`-5` to `256`) and some strings are interned by CPython, making `is` accidentally return `True` in small tests and fail on larger values.',
        },
      ],
    },
    internals: {
      summary:
        'When Python executes `x = 500`, it evaluates the right-hand side first to obtain a `PyObject*` pointer, then stores `( "x" -> pointer )` in the current scope’s namespace mapping.',
      mechanismSteps: [
        {
          step: 1,
          title: 'Object Allocation (Heap)',
          detail:
            'CPython allocates (or reuses an interned) `PyObject` struct containing a reference count (`ob_refcnt`), a pointer to its type (`ob_type`, e.g., `int`), and the value payload.',
          memoryOrStateNote: 'PyObject(type=int, value=500, refcnt=1) at 0x7f01a0',
        },
        {
          step: 2,
          title: 'Namespace Binding',
          detail:
            'The name `"x"` is recorded in the local frame’s fast locals array (inside functions) or module `__dict__` pointing to `0x7f01a0`.',
          memoryOrStateNote: 'locals["x"] -> 0x7f01a0',
        },
        {
          step: 3,
          title: 'Reference Sharing & Rebinding',
          detail:
            'Executing `y = x` increments `ob_refcnt` to 2 and binds `"y"` -> `0x7f01a0`. Executing `x = 501` creates a new object at `0x7f01d0`, decrements `500`’s refcount to 1, and rebinds `"x"` -> `0x7f01d0`.',
          memoryOrStateNote: 'y -> 0x7f01a0 (refcnt=1), x -> 0x7f01d0 (refcnt=1)',
        },
        {
          step: 4,
          title: 'Garbage Collection via Refcounting',
          detail:
            'When an object’s reference count drops to 0 (e.g., after `del y` or function return), CPython immediately reclaims its memory.',
        },
      ],
      deepDiveNote:
        'In Python 3.14, CPython also uses specialized adaptive bytecode (`LOAD_FAST`, `BINARY_OP`) that observes object types at runtime and caches fast paths for `int` and `float` arithmetic without changing reference semantics.',
    },
    visualization: {
      id: 'python-variables',
      title: 'Names, References & Heap Objects Inspector',
      description:
        'Step through Python assignments and observe how variable names bind, share references, rebind, or mutate shared heap objects.',
      whatYouAreSeeing:
        'Left column shows variable names in the current frame; arrows represent pointers to distinct heap objects with type tags, values, and live reference counts.',
    },
    experiment: {
      title: 'Probe Identity, Reference Counts & Float Precision',
      instructions:
        'Run the code, then modify `a = 1000` vs `a = 10`, test `0.1 + 0.2 == 0.3`, and mutate a shared list vs rebinding an integer.',
      runtime: 'pyodide',
      starterCode: `import sys

a = 1000
b = a
print("Before rebind -> a is b:", a is b, "| id(a):", id(a), "| id(b):", id(b))

a = a + 1
print("After a = a + 1 -> a:", a, "b:", b, "| a is b:", a is b)

# Compare float precision vs integer cents
print("0.1 + 0.2 =", 0.1 + 0.2)
print("0.1 + 0.2 == 0.3 ?", 0.1 + 0.2 == 0.3)

# Shared mutable object demo
nums_1 = [1, 2]
nums_2 = nums_1
nums_1.append(3)
print("nums_1:", nums_1, "| nums_2:", nums_2, "| same object?", nums_1 is nums_2)
print("refcount of nums_1 (includes getrefcount arg):", sys.getrefcount(nums_1))
`,
      suggestedTweaks: [
        'Change `nums_2 = nums_1` to `nums_2 = nums_1.copy()` and observe `nums_2` after `append(3)`.',
        'Test `7 / 2`, `7 // 2`, and `-7 // 2` — notice floor division rounds toward negative infinity, not zero!',
        'Check `isinstance(True, int)` to see why `True + True == 2` in Python.',
      ],
      whyItHappens:
        'Rebinding `a = a + 1` points `a` to a brand-new `int(1001)` object while `b` stays pointed at `1000`. By contrast, `nums_1.append(3)` mutates the single `list` object in place, so every name bound to that object sees `[1, 2, 3]`.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_01_variables.py',
        terminalCommands: [
          'python --version',
          'python exp_01_variables.py',
        ],
        comparisonNote:
          'Pyodide runs Python in WebAssembly; small-integer interning ranges and memory addresses (`id()`) will look slightly different from your 64-bit Windows CPython 3.14.7 process, while reference and mutability semantics are identical.',
      },
    },
    practice: [
      {
        id: 'py01-p1',
        kind: 'predict-output',
        title: 'Predict Aliasing vs Rebinding',
        prompt: 'What exact output will this Python snippet print?',
        codeSnippet: `x = [10, 20]
y = x
x = [30, 40]
print(y)`,
        options: ['[30, 40]', '[10, 20]', 'Error: y is unbound', '[10, 20, 30, 40]'],
        correctAnswer: 1,
        hints: [
          'Ask yourself: does `x = [30, 40]` mutate the existing list, or rebind the name `x` to a brand-new list?',
          '`=` is assignment (rebinding a name), whereas `.append()` or `x[0] = ...` mutates the object.',
        ],
        explanation:
          '`y = x` binds `y` to `[10, 20]`. The line `x = [30, 40]` creates a new list and rebinds `x`, leaving `y` pointing at `[10, 20]`.',
      },
      {
        id: 'py01-p2',
        kind: 'mcq',
        title: 'Floor Division & None Checks',
        prompt: 'Which expression safely checks whether an optional timeout value `timeout` was omitted (`None`), without rejecting `0`?',
        options: [
          'if not timeout:',
          'if timeout == False:',
          'if timeout is None:',
          'if timeout != 0:',
        ],
        correctAnswer: 2,
        hints: [
          'In Python, `0` is falsy! `if not 0:` evaluates to `True`.',
          '`None` is a singleton object, so identity comparison is both safest and idiomatic.',
        ],
        explanation:
          '`if timeout is None:` matches only the `None` singleton. `if not timeout:` would wrongly treat `0` (meaning 0-second timeout) as missing.',
      },
      {
        id: 'py01-p3',
        kind: 'coding',
        title: 'Safe Unit Converter & Exact Billing',
        prompt:
          'Write a function `calculate_total_cents(unit_price_dollars: str, quantity: int) -> int` that avoids float rounding errors by parsing a price string like `"19.99"` into exact integer cents and multiplying by `quantity`. Also handle `"5"` (no decimal point) or `"12.5"` (1 decimal digit).',
        starterCode: `def calculate_total_cents(unit_price_dollars: str, quantity: int) -> int:
    # Avoid float(unit_price_dollars) * 100 because floats lose precision!
    # Parse dollars and cents using string splitting.
    pass

print(calculate_total_cents("19.99", 3))  # Expected: 5997
`,
        pythonTestHarness: `assert calculate_total_cents("19.99", 3) == 5997
assert calculate_total_cents("0.10", 3) == 30
assert calculate_total_cents("5", 2) == 1000
assert calculate_total_cents("12.5", 2) == 2500
print("ALL_TESTS_PASSED")`,
        hints: [
          'Split `unit_price_dollars.strip()` on `"."`. If there is no `"."`, cents are `0`.',
          'If there is a fractional part like `"5"`, pad it on the right with `"0"` to 2 digits (`frac.ljust(2, "0")[:2]`).',
          'Return `(int(dollars) * 100 + int(cents)) * quantity`.',
        ],
        explanation:
          'Financial systems convert decimal strings directly into integer minor units (cents) instead of passing through binary `float`, preventing `0.1 + 0.2 != 0.3` bugs.',
        solutionCode: `def calculate_total_cents(unit_price_dollars: str, quantity: int) -> int:
    parts = unit_price_dollars.strip().split(".")
    dollars = int(parts[0])
    cents_str = parts[1].ljust(2, "0")[:2] if len(parts) > 1 else "00"
    return (dollars * 100 + int(cents_str)) * quantity`,
      },
    ],
    practicalApplication: {
      summary:
        'Understanding Python’s reference model prevents subtle data-corruption bugs in configuration loaders, caching layers, and API payload builders.',
      useCases: [
        {
          role: 'Backend Engineer',
          scenario: 'Uses `is None` guards for optional database filter parameters where `0` or `""` are valid filter values.',
        },
        {
          role: 'Data Engineer',
          scenario: 'Copies nested dictionaries intentionally before transforming records so upstream caches aren’t mutated accidentally.',
        },
      ],
    },
    assessment: {
      passingDescription:
        'Answer both concept questions and complete the independent `classify_value` implementation challenge.',
      questions: [
        {
          id: 'py01-a1',
          kind: 'mcq',
          title: 'Identity vs Equality',
          prompt: 'Which statement about `a == b` and `a is b` in Python is ALWAYS true?',
          options: [
            'If `a == b`, then `a is b` must be True.',
            'If `a is b`, then `a == b` is True for standard built-in types (like int, str, list).',
            '`is` compares contents of two lists element by element.',
            '`==` compares memory addresses.',
          ],
          correctAnswer: 1,
          hints: ['If two names point to the exact same object in memory, its value equals itself (except float `NaN`).'],
          explanation: '`is` tests pointer identity; `==` tests value equality.',
        },
        {
          id: 'py01-a2',
          kind: 'predict-output',
          title: 'Boolean Subclass & Division',
          prompt: 'What does `print(10 // 3, 10 % 3, isinstance(True, int))` output?',
          options: ['3.33 1 False', '3 1 True', '3 0 True', '4 1 False'],
          correctAnswer: 1,
          hints: ['`//` is floor division (integer), `%` is remainder, and `bool` inherits from `int`.'],
          explanation: '`10 // 3` is `3`, `10 % 3` is `1`, and `bool` is a subclass of `int` in Python.',
        },
      ],
      masteryChallenge: {
        id: 'py01-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Type & Reference Diagnostics',
        prompt:
          'Implement `inspect_pair(a, b) -> dict` returning a dictionary with keys: `"same_object"` (`a is b`), `"equal_value"` (`a == b`), `"type_a"` (`type(a).__name__`), and `"type_b"` (`type(b).__name__`). Note: watch out that `bool` is a subclass of `int` — `type(x).__name__` gives exact class name `"bool"` vs `"int"`.',
        starterCode: `def inspect_pair(a, b) -> dict:
    # TODO: Return {"same_object": ..., "equal_value": ..., "type_a": ..., "type_b": ...}
    pass

print(inspect_pair(1, True))
`,
        pythonTestHarness: `r1 = inspect_pair([1, 2], [1, 2])
assert r1 == {"same_object": False, "equal_value": True, "type_a": "list", "type_b": "list"}, r1
shared = [9]
r2 = inspect_pair(shared, shared)
assert r2 == {"same_object": True, "equal_value": True, "type_a": "list", "type_b": "list"}, r2
r3 = inspect_pair(1, True)
assert r3 == {"same_object": False, "equal_value": True, "type_a": "int", "type_b": "bool"}, r3
print("MASTERY_PASSED")`,
        hints: [
          'Use `a is b` for `"same_object"` and `a == b` for `"equal_value"`.',
          '`type(a).__name__` returns strings like `"list"`, `"int"`, or `"bool"`.',
        ],
        explanation:
          'Notice how `[1, 2] == [1, 2]` is True while `[1, 2] is [1, 2]` is False, and `1 == True` is True even though their types are `"int"` and `"bool"`.',
        solutionCode: `def inspect_pair(a, b) -> dict:
    return {
        "same_object": a is b,
        "equal_value": a == b,
        "type_a": type(a).__name__,
        "type_b": type(b).__name__,
    }`,
      },
    },
  },

  {
    id: 'py-02-control-flow-functions',
    slug: 'conditions-loops-functions',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 2,
    week: 1,
    title: 'Conditions, Loops and Functions',
    shortDescription:
      'Master branching, iteration protocols, function stack frames, LEGB scoping, and the mutable default argument trap.',
    estimatedMinutes: 40,
    prerequisites: ['py-01-variables-types'],
    relatedLessons: ['cs-03-stacks-queues', 'py-06-oop-basics'],
    keywords: ['if', 'elif', 'for', 'while', 'range', 'def', 'return', 'LEGB', 'scope', 'default argument'],
    objectives: [
      'Write clean conditional branches with guard clauses and short-circuit boolean logic (`and`, `or`).',
      'Explain how `for` loops use Python’s iterator protocol rather than manual index counters.',
      'Trace function calls, local stack frames, and LEGB name resolution.',
      'Avoid the classic Python mutable default argument bug (`def f(items=[])`).',
    ],
    explanation: {
      overview: [
        'Control flow directs which instructions execute and how many times. In Python, indentation (4 spaces by convention) defines block boundaries rather than curly braces.',
        'Python `for` loops do not work like C’s `for (int i = 0; i < n; i++)`. Instead, `for item in iterable:` asks the iterable for an iterator and pulls items one by one until exhausted. When you need both index and item, use `enumerate()`.',
        'Functions encapsulate reusable logic. Every call pushes a new stack frame holding its own parameters and local variables, completely isolated from other calls unless a mutable object is passed in or mutated.',
      ],
      whyItExists:
        'Without functions and structured iteration, programs become copy-pasted scripts where fixing a single bug requires editing dozens of places and tracking state becomes impossible.',
      problemItSolves:
        'Breaks complex tasks into small, testable units with clear inputs (`parameters`), local isolation (`stack frames`), and explicit outputs (`return`).',
      definitions: [
        {
          term: 'Truthy / Falsy',
          definition:
            'In boolean contexts (`if x:`), `False`, `None`, `0`, `0.0`, `""`, `[]`, `{}`, and `set()` evaluate to False; non-empty containers and non-zero numbers evaluate to True.',
        },
        {
          term: 'LEGB Rule',
          definition:
            'Python resolves a variable name in order: Local (current function) -> Enclosing (outer nested function) -> Global (module) -> Built-in (`len`, `print`).',
        },
        {
          term: 'Guard Clause',
          definition:
            'Returning early from a function when preconditions fail, avoiding deeply nested `if/else` pyramids.',
        },
      ],
      realWorldExamples: [
        'Input validation functions check error conditions first with `if not payload: return None` guard clauses before running business logic.',
        'Retry loops combine `for attempt in range(1, max_attempts + 1):` with `break` on success.',
      ],
      codeExamples: [
        {
          title: 'Clean guard clauses and enumerate()',
          language: 'python',
          code: `def find_first_error(lines: list[str]) -> tuple[int, str] | None:
    if not lines:
        return None  # guard clause
    for line_no, text in enumerate(lines, start=1):
        if "ERROR" in text:
            return (line_no, text)
    return None`,
        },
        {
          title: 'Avoiding the mutable default argument trap',
          language: 'python',
          code: `# BAD: [] is created ONCE when def runs, shared across all calls!
def bad_append(val, bucket=[]):
    bucket.append(val)
    return bucket

# GOOD: use None sentinel and allocate inside the call
def safe_append(val, bucket: list | None = None) -> list:
    if bucket is None:
        bucket = []
    bucket.append(val)
    return bucket`,
        },
      ],
      misconceptions: [
        {
          myth: 'Default parameter values like `bucket=[]` are re-created fresh every time the function is called.',
          reality:
            'Default expressions are evaluated **once** when `def` executes at function definition time. Mutating a default list persists across future calls!',
        },
        {
          myth: 'If a function doesn’t have a `return` statement, it returns the last evaluated expression.',
          reality:
            'In Python, falling off the end of a function always returns `None` (unlike Rust or Ruby).',
        },
      ],
    },
    internals: {
      summary:
        'Each `def` creates a `function` object storing compiled bytecode and any evaluated default arguments. Each call allocates a new Frame object on the call stack.',
      mechanismSteps: [
        {
          step: 1,
          title: 'Function Definition Time (`def`)',
          detail:
            'Python compiles the body to bytecode and evaluates default argument expressions once, storing them on `fn.__defaults__`.',
          memoryOrStateNote: 'fn.__defaults__ = ([],)  <-- persistent tuple!',
        },
        {
          step: 2,
          title: 'Call Frame Allocation',
          detail:
            'Calling `fn(arg)` pushes a new Frame onto CPython’s call stack with slots for parameters and locals.',
        },
        {
          step: 3,
          title: 'Iterator Protocol in `for`',
          detail:
            '`for x in seq:` executes `GET_ITER` once, then `FOR_ITER` repeatedly until `StopIteration` terminates the loop.',
        },
        {
          step: 4,
          title: 'Return & Frame Pop',
          detail:
            '`return val` passes the object reference back to the caller’s stack and destroys the callee’s local frame.',
        },
      ],
      deepDiveNote:
        'Short-circuit operators `A and B` and `A or B` return the deciding operand itself (not necessarily a `bool`). For example, `name = user_input or "anonymous"` works because `or` evaluates and returns the right side only if the left side is falsy.',
    },
    visualization: {
      id: 'python-control-flow',
      title: 'Loop & Call Stack Stepper',
      description:
        'Step line-by-line through a Python function containing a loop and conditional branch to watch stack frames, loop index, and return values evolve.',
      whatYouAreSeeing:
        'Active line highlight, call stack frames, and live variable table updating per bytecode step.',
    },
    experiment: {
      title: 'Observe the Mutable Default Trap & Loop Control',
      instructions:
        'Run the experiment and inspect `fn.__defaults__`. Observe how `bad_log` leaks state across calls while `good_log` stays isolated.',
      runtime: 'pyodide',
      starterCode: `def bad_log(event, history=[]):
    history.append(event)
    return history

def good_log(event, history=None):
    if history is None:
        history = []
    history.append(event)
    return history

print("bad_log 1:", bad_log("start"))
print("bad_log 2:", bad_log("retry"))
print("bad_log.__defaults__:", bad_log.__defaults__)

print("good_log 1:", good_log("start"))
print("good_log 2:", good_log("retry"))
print("good_log.__defaults__:", good_log.__defaults__)
`,
      suggestedTweaks: [
        'Add a `for i in range(5):` loop with `continue` on even numbers and `else:` after the loop to see when `for ... else` triggers.',
        'Test what `"" or "fallback"` and `0 and "ignored"` evaluate to.',
      ],
      whyItHappens:
        '`bad_log.__defaults__` holds a single list object created at `def` time. Every call without an explicit second argument appends to that exact same list.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_02_functions.py',
        terminalCommands: ['python exp_02_functions.py'],
        comparisonNote: 'Identical behavior in Pyodide and local Python 3.14.7.',
      },
    },
    practice: [
      {
        id: 'py02-p1',
        kind: 'predict-output',
        title: 'Short-Circuit & Return None',
        prompt: 'What does this code print?',
        codeSnippet: `def add_positive(a, b):
    if a > 0 and b > 0:
        return a + b

res = add_positive(-1, 5)
print(res, res or "invalid")`,
        options: ['0 invalid', 'None invalid', '-1 -1', 'Error: cannot use or on None'],
        correctAnswer: 1,
        hints: [
          'When `if` is False and there is no other `return`, what does a Python function return?',
          '`None` is falsy, so `None or "invalid"` returns `"invalid"`.',
        ],
        explanation:
          '`add_positive(-1, 5)` falls off the end and returns `None`. `None or "invalid"` short-circuits to `"invalid"`.',
      },
      {
        id: 'py02-p2',
        kind: 'debug',
        title: 'Fix the Broken Retry Accumulator',
        prompt:
          'The function `collect_above(nums, threshold, out=[])` fails when called multiple times because previous results leak into subsequent calls. Fix it so each call without `out` starts clean.',
        starterCode: `def collect_above(nums: list[int], threshold: int, out: list[int] = []) -> list[int]:
    for n in nums:
        if n > threshold:
            out.append(n)
    return out
`,
        pythonTestHarness: `assert collect_above([1, 5, 2], 3) == [5]
assert collect_above([10, 2], 4) == [10], "Previous call leaked into second call!"
existing = [99]
assert collect_above([7], 5, existing) is existing and existing == [99, 7]
print("ALL_TESTS_PASSED")`,
        hints: [
          'Replace `out: list[int] = []` with `out: list[int] | None = None`.',
          'Inside the function, add `if out is None: out = []`.',
        ],
        explanation:
          'Using `None` as the sentinel default ensures a fresh list is allocated per call when the caller omits `out`, while still allowing callers to pass an existing list.',
        solutionCode: `def collect_above(nums: list[int], threshold: int, out: list[int] | None = None) -> list[int]:
    if out is None:
        out = []
    for n in nums:
        if n > threshold:
            out.append(n)
    return out`,
      },
    ],
    practicalApplication: {
      summary:
        'Well-factored functions with guard clauses and clean defaults form the backbone of testable backend services and CLI utilities.',
      useCases: [
        {
          role: 'API Developer',
          scenario: 'Uses guard clauses to validate request headers and tokens early, returning HTTP 401/400 before touching database connections.',
        },
        {
          role: 'Automation Engineer',
          scenario: 'Uses `enumerate()` and `break`/`continue` to scan log streams and stop immediately once a critical threshold is reached.',
        },
      ],
    },
    assessment: {
      passingDescription: 'Pass the concept check and implement the independent `fizz_summary` function.',
      questions: [
        {
          id: 'py02-a1',
          kind: 'mcq',
          title: 'LEGB Scope Resolution',
          prompt: 'Inside a function, Python looks up a variable name in which order?',
          options: [
            'Global -> Local -> Built-in -> Enclosing',
            'Local -> Enclosing -> Global -> Built-in',
            'Built-in -> Global -> Enclosing -> Local',
            'Local -> Global -> Enclosing -> Built-in',
          ],
          correctAnswer: 1,
          hints: ['Think innermost scope outward: Local first, Built-in (`len`) last.'],
          explanation: 'LEGB stands for Local -> Enclosing -> Global -> Built-in.',
        },
      ],
      masteryChallenge: {
        id: 'py02-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Log Level Filter & Counter',
        prompt:
          'Write `summarize_levels(lines: list[str], target: str = "ERROR") -> tuple[int, list[int]]` that scans `lines` with 1-based line numbers and returns `(count, matching_line_numbers)` for lines starting with `target + ":"` (e.g. `"ERROR: disk full"`). Return `(0, [])` if `lines` is empty.',
        starterCode: `def summarize_levels(lines: list[str], target: str = "ERROR") -> tuple[int, list[int]]:
    # TODO: Use enumerate(..., start=1) and return (count, line_numbers)
    pass

sample = ["INFO: boot", "ERROR: timeout", "WARN: slow", "ERROR: retry failed"]
print(summarize_levels(sample))
`,
        pythonTestHarness: `c, nums = summarize_levels(["INFO: ok", "ERROR: a", "WARN: b", "ERROR: c"])
assert c == 2 and nums == [2, 4], (c, nums)
assert summarize_levels([], "WARN") == (0, [])
assert summarize_levels(["WARN: x"], "WARN") == (1, [1])
print("MASTERY_PASSED")`,
        hints: [
          'Initialize `line_numbers: list[int] = []` inside the function.',
          'Loop `for idx, line in enumerate(lines, start=1):` and check `line.startswith(f"{target}:")`.',
        ],
        explanation:
          'Combining `enumerate(..., start=1)` with clean parameter defaults lets you trace exact source line positions without off-by-one index bugs.',
        solutionCode: `def summarize_levels(lines: list[str], target: str = "ERROR") -> tuple[int, list[int]]:
    line_numbers: list[int] = []
    prefix = f"{target}:"
    for idx, line in enumerate(lines, start=1):
        if line.startswith(prefix):
            line_numbers.append(idx)
    return len(line_numbers), line_numbers`,
      },
    },
  },

  {
    id: 'py-03-collections',
    slug: 'lists-tuples-sets-dictionaries',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 3,
    week: 2,
    title: 'Lists, Tuples, Sets and Dictionaries',
    shortDescription:
      'Choose the right Python container by understanding mutability, ordering, hashing, and O(1) vs O(n) performance.',
    estimatedMinutes: 45,
    prerequisites: ['py-01-variables-types', 'py-02-control-flow-functions'],
    relatedLessons: ['cs-01-arrays-lists', 'cs-02-hash-maps-sets'],
    keywords: ['list', 'tuple', 'set', 'dict', 'hashable', 'get()', 'setdefault', 'unpacking'],
    objectives: [
      'Compare `list`, `tuple`, `set`, and `dict` across mutability, ordering, duplicates, and lookup speed.',
      'Explain why dictionary keys and set elements must be hashable.',
      'Use `dict.get()`, `.items()`, tuple unpacking, and set algebra (`|`, `&`, `-`) idiomatically.',
      'Recognize when `x in my_list` causes an O(n) performance bottleneck compared to `x in my_set`.',
    ],
    explanation: {
      overview: [
        'Python ships four foundational collection types that solve 95% of everyday engineering tasks: `list`, `tuple`, `set`, and `dict`.',
        'A `list` is an ordered, mutable dynamic array of object references (`[1, 2, 3]`). A `tuple` is an ordered, immutable sequence (`(1, 2, 3)`), ideal for fixed-shape records like `(lat, lon)` or function return pairs.',
        'A `set` is an unordered collection of unique hashable items (`{"a", "b"}`) built on a hash table for instant membership checks (`x in my_set`). A `dict` maps unique hashable keys to values (`{"host": "localhost", "port": 5432}`) and preserves insertion order in modern Python.',
      ],
      whyItExists:
        'Each container trades memory layout and flexibility for specific guarantees: ordered indexing (`list`/`tuple`), uniqueness & fast membership (`set`), or key-value association (`dict`).',
      problemItSolves:
        'Prevents slow linear scans over millions of items and makes structured data modeling concise and expressive.',
      definitions: [
        {
          term: 'Hashable Object',
          definition:
            'An object with a fixed `__hash__()` value throughout its lifetime and `__eq__()` comparison. Immutable primitives (`int`, `str`, `tuple` of immutables) are hashable; `list`, `dict`, and `set` are unhashable.',
        },
        {
          term: 'Tuple Unpacking',
          definition:
            'Binding multiple names simultaneously from a sequence: `host, port = ("127.0.0.1", 8080)`.',
        },
      ],
      realWorldExamples: [
        'Deduplicating 500,000 user IDs and checking blocklist membership uses a `set` (microseconds) rather than scanning a `list` (seconds).',
        'Counting frequency of HTTP status codes from server logs uses a `dict` mapping `status_code -> count`.',
      ],
      codeExamples: [
        {
          title: 'Idiomatic dict counting and set operations',
          language: 'python',
          code: `codes = [200, 404, 200, 500, 200]
counts: dict[int, int] = {}
for code in codes:
    counts[code] = counts.get(code, 0) + 1

required_scopes = {"read", "write"}
user_scopes = {"read", "profile"}
missing = required_scopes - user_scopes  # {"write"}`,
        },
      ],
      misconceptions: [
        {
          myth: '`tuple` is just a read-only `list` that saves memory, nothing more.',
          reality:
            'Semantically, lists represent homogeneous sequences of arbitrary length, while tuples represent fixed-structure records (like a row or coordinate). Also, tuples of hashable items can be dictionary keys (`grid[(x, y)] = "wall"`), whereas lists cannot.',
        },
        {
          myth: '`(42)` is a 1-element tuple.',
          reality:
            '`(42)` is just parenthesized integer `42`! A single-element tuple requires a trailing comma: `(42,)`.',
        },
      ],
    },
    internals: {
      summary:
        '`list` stores a contiguous array of pointers (`PyObject**`) that over-allocates capacity to make `.append()` amortized O(1). `dict` and `set` store a sparse hash table indexing into compact key/value entries.',
      mechanismSteps: [
        {
          step: 1,
          title: 'List Over-Allocation',
          detail:
            'Appending past capacity allocates a ~1.125x larger pointer array and copies the pointers (not the underlying objects!).',
          memoryOrStateNote: 'list buffer: [ptr0, ptr1, ptr2, <empty>, <empty>]',
        },
        {
          step: 2,
          title: 'Dict Hashing (`hash(key)`)',
          detail:
            'When inserting `d["host"] = "db"`, Python computes `h = hash("host")`, masks the lower bits (`h & mask`) to pick a slot in the indices array, and stores `(hash, key_ptr, val_ptr)` in the compact `entries` table.',
          memoryOrStateNote: 'hash("host") & 0b111 -> slot 5 -> entry[0]',
        },
        {
          step: 3,
          title: 'Collision Probing',
          detail:
            'If slot 5 is occupied by a different key, CPython’s open-addressing probe formula steps deterministically to another slot until it finds the matching key (`==`) or an empty slot.',
        },
      ],
      deepDiveNote:
        'Because `dict` looks up keys by `hash(key)` first, if you ever allowed a mutable `list` as a key and then mutated it, its hash/position would break — which is why Python raises `TypeError: unhashable type: \'list\'`.',
    },
    visualization: {
      id: 'python-collections',
      title: 'Dict Hash Bucket & List Index Explorer',
      description:
        'Insert keys into a simulated Python `dict` to watch `hash(key) % size`, bucket probing, and insertion-order preservation, or compare O(1) dict lookup vs O(n) list scan.',
      whatYouAreSeeing:
        'Compact insertion-ordered entries array paired with the sparse hash index table.',
    },
    experiment: {
      title: 'Measure Set vs List Membership Speed & Explore Dict Mutability',
      instructions:
        'Run the timing comparison between `in list` and `in set`, and observe why a tuple containing a list raises `TypeError` when hashed.',
      runtime: 'pyodide',
      starterCode: `import time

N = 20_000
big_list = list(range(N))
big_set = set(big_list)
target = N - 1  # worst case for list!

t0 = time.perf_counter()
for _ in range(200):
    _ = target in big_list
t1 = time.perf_counter()

for _ in range(200):
    _ = target in big_set
t2 = time.perf_counter()

print(f"List lookup x200: {(t1 - t0)*1000:.2f} ms")
print(f"Set  lookup x200: {(t2 - t1)*1000:.4f} ms")

# Why tuple(list) is unhashable
coord = (10, 20)
grid = {coord: "origin"}
print("Valid tuple key:", grid[(10, 20)])

try:
    bad = ([1, 2], "x")
    hash(bad)
except TypeError as e:
    print("Hash error as expected:", e)
`,
      suggestedTweaks: [
        'Increase `N` to `50_000` and see how list time grows linearly while set time stays flat.',
        'Try creating a single-element tuple `(42)` vs `(42,)` and print `type()` of each.',
      ],
      whyItHappens:
        '`target in big_list` checks elements sequentially from index 0 to `N-1`. `target in big_set` computes `hash(target)` and jumps straight to the bucket in constant O(1) average time.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_03_collections.py',
        terminalCommands: ['python exp_03_collections.py'],
        comparisonNote: 'Native Windows timings will be faster than WebAssembly, while the O(n) vs O(1) ratio remains dramatic.',
      },
    },
    practice: [
      {
        id: 'py03-p1',
        kind: 'mcq',
        title: 'Valid Dictionary Keys',
        prompt: 'Which of the following CANNOT be used as a Python dictionary key?',
        options: ['("us-east", 443)', '42', '[1, 2, 3]', '"api_key"'],
        correctAnswer: 2,
        hints: ['Dictionary keys must be hashable (immutable).'],
        explanation: 'Lists are mutable and unhashable, so `[1, 2, 3]` raises `TypeError: unhashable type: \'list\'`.',
      },
      {
        id: 'py03-p2',
        kind: 'coding',
        title: 'Group Records by Key & Deduplicate',
        prompt:
          'Write `group_tags(events: list[tuple[str, str]]) -> dict[str, set[str]]` that takes `(service, tag)` pairs and returns a dictionary mapping each service name to a `set` of unique tags.',
        starterCode: `def group_tags(events: list[tuple[str, str]]) -> dict[str, set[str]]:
    # TODO: Group tags per service into sets without KeyError
    pass

sample = [("auth", "login"), ("api", "timeout"), ("auth", "login"), ("auth", "mfa")]
print(group_tags(sample))
`,
        pythonTestHarness: `res = group_tags([("auth", "login"), ("api", "timeout"), ("auth", "login"), ("auth", "mfa")])
assert res == {"auth": {"login", "mfa"}, "api": {"timeout"}}, res
assert group_tags([]) == {}
print("ALL_TESTS_PASSED")`,
        hints: [
          'Use `grouped.setdefault(service, set()).add(tag)` or `if service not in grouped: grouped[service] = set()`.',
        ],
        explanation:
          '`setdefault(key, set())` inserts an empty set only if `key` is missing, then returns the set so `.add(tag)` works in one clean line.',
        solutionCode: `def group_tags(events: list[tuple[str, str]]) -> dict[str, set[str]]:
    grouped: dict[str, set[str]] = {}
    for service, tag in events:
        grouped.setdefault(service, set()).add(tag)
    return grouped`,
      },
    ],
    practicalApplication: {
      summary:
        'Selecting the right container transforms sluggish O(n²) scripts into clean O(n) pipelines.',
      useCases: [
        {
          role: 'Data Pipeline Engineer',
          scenario: 'Uses a `set` of processed record IDs to skip duplicates in O(1) per row during ingestion.',
        },
        {
          role: 'Backend Engineer',
          scenario: 'Uses `dict` indexing (`users_by_id = {u["id"]: u for u in users}`) to join two API responses without nested loops.',
        },
      ],
    },
    assessment: {
      passingDescription: 'Complete the concept check and build the `reconcile_inventory` challenge.',
      questions: [
        {
          id: 'py03-a1',
          kind: 'predict-output',
          title: 'Single-Element Tuple & Set Uniqueness',
          prompt: 'What does `print(type((5)), type((5,)), len({1, 1, 2, 2}))` output?',
          options: [
            "<class 'tuple'> <class 'tuple'> 4",
            "<class 'int'> <class 'tuple'> 2",
            "<class 'int'> <class 'int'> 2",
            "<class 'tuple'> <class 'int'> 4",
          ],
          correctAnswer: 1,
          hints: ['A trailing comma makes a 1-element tuple; sets drop duplicates.'],
          explanation: '`(5)` is `int`, `(5,)` is `tuple`, and `{1, 1, 2, 2}` has length 2.',
        },
      ],
      masteryChallenge: {
        id: 'py03-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Word Frequency & Common Vocabulary',
        prompt:
          'Write `compare_docs(words_a: list[str], words_b: list[str]) -> dict` returning `{"common": sorted_common_list, "only_a": sorted_only_a_list, "counts_a": freq_dict}` where `common` are unique words in both lists (sorted), `only_a` are unique words in `words_a` not in `words_b` (sorted), and `counts_a` maps each word in `words_a` to its count.',
        starterCode: `def compare_docs(words_a: list[str], words_b: list[str]) -> dict:
    # TODO: Use sets for common/only_a and dict for counts_a
    pass
`,
        pythonTestHarness: `out = compare_docs(["api", "db", "api", "cache"], ["db", "queue"])
assert out == {
    "common": ["db"],
    "only_a": ["api", "cache"],
    "counts_a": {"api": 2, "db": 1, "cache": 1},
}, out
print("MASTERY_PASSED")`,
        hints: [
          'Convert `words_a` and `words_b` to sets `set_a` and `set_b`.',
          'Use `sorted(set_a & set_b)` for `common` and `sorted(set_a - set_b)` for `only_a`.',
        ],
        explanation:
          'Set intersection (`&`) and difference (`-`) compute overlaps cleanly, while a dictionary accumulates exact counts.',
        solutionCode: `def compare_docs(words_a: list[str], words_b: list[str]) -> dict:
    set_a = set(words_a)
    set_b = set(words_b)
    counts_a: dict[str, int] = {}
    for w in words_a:
        counts_a[w] = counts_a.get(w, 0) + 1
    return {
        "common": sorted(set_a & set_b),
        "only_a": sorted(set_a - set_b),
        "counts_a": counts_a,
    }`,
      },
    },
  },

  {
    id: 'py-04-strings-comprehensions',
    slug: 'strings-slicing-comprehensions',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 4,
    week: 2,
    title: 'Strings, Slicing and Comprehensions',
    shortDescription:
      'Manipulate immutable Unicode strings, master slice indexing (`[start:stop:step]`), f-strings, and list/dict/set comprehensions.',
    estimatedMinutes: 35,
    prerequisites: ['py-03-collections'],
    relatedLessons: ['py-07-file-handling', 'cs-01-arrays-lists'],
    keywords: ['str', 'slice', 'f-string', 'join', 'split', 'strip', 'comprehension', 'Unicode'],
    objectives: [
      'Use slice notation `[start:stop:step]` including negative indices and reversal `[::-1]`.',
      'Clean and format text safely using `.strip()`, `.split()`, `.join()`, and f-strings.',
      'Write readable list, dictionary, and set comprehensions with filtering conditions.',
      'Understand why joining strings with `"".join(parts)` beats repeated `+=` concatenation.',
    ],
    explanation: {
      overview: [
        'Strings (`str`) in Python 3 are immutable sequences of Unicode code points. Because they are immutable, methods like `.strip()` or `.lower()` never modify the original string — they return a new string.',
        'Slicing (`seq[start:stop:step]`) extracts subsequences from strings, lists, and tuples without mutating the original. `start` is inclusive, `stop` is exclusive, and `step` controls stride and direction.',
        'Comprehensions let you express map-and-filter transformations declaratively: `[x * 2 for x in nums if x > 0]`. Keep comprehensions to one or two simple clauses; if logic gets nested or hard to scan, use a regular `for` loop.',
      ],
      whyItExists:
        'Real-world engineering spends enormous time parsing logs, cleaning CSV fields, normalizing URLs, and transforming lists of records.',
      problemItSolves:
        'Provides concise, readable transformations and safe substring extraction without manual index arithmetic.',
      definitions: [
        {
          term: 'Slice `[start:stop:step]`',
          definition:
            'Half-open interval `[start, stop)` returning a shallow copy of the selected elements. Omitting `start` defaults to beginning; omitting `stop` defaults to end.',
        },
        {
          term: 'f-string (`f"..."`)',
          definition:
            'Formatted string literal evaluated at runtime, supporting format specifiers like `f"{latency:.2f}ms"` and debug syntax `f"{user=}"`.',
        },
      ],
      realWorldExamples: [
        'Log parsers strip trailing newlines (`line.strip()`), split on delimiters (`line.split(",")`), and build reports via `"\\n".join(rows)`.',
        'Indexing data with `{u["email"].lower(): u for u in users}` uses a dictionary comprehension to normalize keys in one pass.',
      ],
      codeExamples: [
        {
          title: 'Slicing, f-strings, and comprehensions',
          language: 'python',
          code: `path = "/api/v1/users"
print(path[1:4])       # "api"
print(path[-5:])       # "users"
print("abc"[::-1])     # "cba"

raw_emails = [" Alice@Example.com ", "BOB@test.io", ""]
clean = [e.strip().lower() for e in raw_emails if e.strip()]
by_domain = {e: e.split("@")[1] for e in clean}`,
        },
      ],
      misconceptions: [
        {
          myth: 'Concatenating strings in a loop with `out += chunk` is always cheap.',
          reality:
            'Since `str` is immutable, repeated `+=` across thousands of chunks can allocate new string copies repeatedly. Collecting chunks in a list and calling `"".join(chunks)` allocates the exact final buffer once.',
        },
      ],
    },
    internals: {
      summary:
        'Python 3.14 uses PEP 393 flexible string representation: ASCII strings use 1 byte per character, while strings with emoji or non-Latin characters upgrade to 2 or 4 bytes per code point.',
      mechanismSteps: [
        {
          step: 1,
          title: 'Slice Object Creation',
          detail:
            '`s[1:5:2]` builds `slice(1, 5, 2)` and computes clamped bounds via `slice.indices(len(s))` so out-of-range slice bounds never raise `IndexError`.',
        },
        {
          step: 2,
          title: 'Comprehension Scope',
          detail:
            'Comprehensions execute in their own implicit scope so the loop variable (`for x in ...`) does not leak into or overwrite variables in the surrounding function.',
        },
      ],
      deepDiveNote:
        'Note the difference between `s[99]` (raises `IndexError`) and `s[99:105]` (returns `""` safely). Slicing clamps bounds automatically.',
    },
    visualization: {
      id: 'python-strings-slicing',
      title: 'Interactive String Index & Slice Visualizer',
      description:
        'Adjust `start`, `stop`, and `step` sliders on a string to see positive/negative index rulers and highlighted characters selected by `text[start:stop:step]`.',
      whatYouAreSeeing:
        'Dual positive (0..n-1) and negative (-n..-1) index cells highlighting exact characters included in the slice.',
    },
    experiment: {
      title: 'Test Slice Clamping, Debug f-strings & Comprehensions',
      instructions:
        'Run the experiment and test negative steps, `f"{val=}"` debug f-strings, and dict comprehensions.',
      runtime: 'pyodide',
      starterCode: `token = "eng-lab-2026"
print("First 3:", token[:3])
print("Last 4:", token[-4:])
print("Every 2nd:", token[::2])
print("Out-of-bounds slice is safe:", token[5:999])

latency = 42.3456
print(f"{latency=:.2f}")

lines = ["  PORT=8080 ", "# comment", " HOST=localhost ", ""]
config = {
    k.strip(): v.strip()
    for line in lines
    if line.strip() and not line.strip().startswith("#")
    for k, v in [line.split("=", 1)]
}
print("Parsed config:", config)
`,
      suggestedTweaks: [
        'Try `token[::-1]` and `token[-2:1:-1]` to see how negative `step` reverses slice direction.',
        'Replace `token[5:999]` with `token[999]` to verify single-index access raises `IndexError` while slicing clamps.',
      ],
      whyItHappens:
        'Python’s `slice.indices()` clamps `start` and `stop` to `[0, len]` cleanly, while comprehension filters skip empty lines and `#` comments before splitting `KEY=VALUE`.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_04_strings.py',
        terminalCommands: ['python exp_04_strings.py'],
        comparisonNote: 'Python 3.12+ (including 3.14.7 and Pyodide) even allows reusing the same quote type inside f-string expressions (PEP 701).',
      },
    },
    practice: [
      {
        id: 'py04-p1',
        kind: 'predict-output',
        title: 'Slice Stride & Negatives',
        prompt: 'What does `print("PYTHON"[1:5:2])` output?',
        options: ['YHO', 'YH', 'PT', 'YTO'],
        correctAnswer: 1,
        hints: ['Indices are P=0, Y=1, T=2, H=3, O=4, N=5.', '`1:5:2` takes index 1, then 3; index 5 is excluded because `stop` is exclusive.'],
        explanation: 'Index 1 is `Y`, index 3 is `H`. Index 5 (`N`) is at `stop=5` so it is excluded.',
      },
      {
        id: 'py04-p2',
        kind: 'coding',
        title: 'Normalize CSV Header Names',
        prompt:
          'Write `clean_headers(raw: list[str]) -> list[str]` using a comprehension that strips surrounding whitespace, lowercases each non-empty header, and replaces internal spaces with `"_"`. Skip blank/whitespace-only strings.',
        starterCode: `def clean_headers(raw: list[str]) -> list[str]:
    # TODO: Return cleaned snake_case headers using a list comprehension
    pass
`,
        pythonTestHarness: `assert clean_headers([" First Name ", "", "   ", "Email Address"]) == ["first_name", "email_address"]
assert clean_headers([]) == []
print("ALL_TESTS_PASSED")`,
        hints: ['Use `h.strip().lower().replace(" ", "_")` with `if h.strip()`.'],
        explanation: 'Filtering with `if h.strip()` prevents empty strings from entering the output list.',
        solutionCode: `def clean_headers(raw: list[str]) -> list[str]:
    return [h.strip().lower().replace(" ", "_") for h in raw if h.strip()]`,
      },
    ],
    practicalApplication: {
      summary:
        'Clean string normalization and comprehensions turn messy user input or raw CSV headers into predictable schemas.',
      useCases: [
        {
          role: 'ETL Engineer',
          scenario: 'Normalizes incoming spreadsheet column headers (`" Created At "` -> `"created_at"`) before schema validation.',
        },
      ],
    },
    assessment: {
      passingDescription: 'Answer the concept check and complete the `parse_kv_tags` challenge.',
      questions: [
        {
          id: 'py04-a1',
          kind: 'mcq',
          title: 'Joining Strings Efficiently',
          prompt: 'Which expression joins `words = ["a", "b", "c"]` into `"a,b,c"` cleanly without trailing commas?',
          options: [
            'words.join(",")',
            '",".join(words)',
            'str.join(words, ",")',
            'for w in words: w + ","',
          ],
          correctAnswer: 1,
          hints: ['`.join()` is a method on the separator string!'],
          explanation: '`",".join(words)` calls `str.join` on the separator `","`, placing it strictly between elements.',
        },
      ],
      masteryChallenge: {
        id: 'py04-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Parse Key-Value Tag String',
        prompt:
          'Write `parse_tags(raw: str) -> dict[str, str]` that parses comma-separated `key=value` pairs (like `" env=prod , region = us-east , empty= "` -> `{"env": "prod", "region": "us-east"}`). Trim whitespace around keys and values, lowercase keys, and ignore pairs with empty values or missing `"="`.',
        starterCode: `def parse_tags(raw: str) -> dict[str, str]:
    # TODO: Split on ',', validate '=', strip keys/values, skip empty values
    pass
`,
        pythonTestHarness: `res = parse_tags(" env=prod , region = us-east , badpair , empty= ")
assert res == {"env": "prod", "region": "us-east"}, res
assert parse_tags("") == {}
print("MASTERY_PASSED")`,
        hints: [
          'Iterate over `raw.split(",")` and check `if "=" not in part: continue`.',
          'Use `k, v = part.split("=", 1)`, strip both, and include only if `k and v`.',
        ],
        explanation:
          'Splitting with `maxsplit=1` prevents breaking if a value itself ever contains `"="`, and stripping both sides handles messy user formatting.',
        solutionCode: `def parse_tags(raw: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for part in raw.split(","):
        if "=" not in part:
            continue
        k, v = part.split("=", 1)
        k_clean = k.strip().lower()
        v_clean = v.strip()
        if k_clean and v_clean:
            out[k_clean] = v_clean
    return out`,
      },
    },
  },

  {
    id: 'py-05-modules-packages',
    slug: 'modules-packages-imports',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 5,
    week: 3,
    title: 'Modules, Packages and Imports',
    shortDescription:
      'Organize multi-file Python projects, understand `sys.path`, `sys.modules` caching, `__name__ == "__main__"`, and relative vs absolute imports.',
    estimatedMinutes: 35,
    prerequisites: ['py-02-control-flow-functions'],
    relatedLessons: ['py-11-venv-dependencies', 'linux-02-filesystem-navigation'],
    keywords: ['import', 'module', 'package', '__init__.py', 'sys.path', 'sys.modules', '__name__'],
    objectives: [
      'Explain the difference between a module (`.py` file) and a package (directory of modules).',
      'Trace how Python searches `sys.path` and caches imported modules in `sys.modules`.',
      'Use `if __name__ == "__main__":` so modules can be both imported safely and run as scripts.',
      'Diagnose `ModuleNotFoundError` and circular import issues.',
    ],
    explanation: {
      overview: [
        'Real software does not live in a single 2,000-line script. In Python, every `.py` file is a **module**, and a directory containing modules (usually with an `__init__.py` file) is a **package**.',
        'When you run `import json` or `from collector.parser import parse_rows`, Python locates the file, executes its top-level statements once, stores the resulting module object in `sys.modules`, and binds a local name in your file.',
        'Because importing executes top-level code, running functions or network calls unconditionally at top level causes chaos when another file imports your module for testing. Wrapping CLI entrypoints inside `if __name__ == "__main__":` solves this.',
      ],
      whyItExists:
        'Modularization isolates responsibilities (HTTP fetching, parsing, CSV export, tests) into focused files with explicit interfaces.',
      problemItSolves:
        'Prevents name collisions across large codebases and enables unit testing individual functions without executing the whole application.',
      definitions: [
        {
          term: '`sys.modules`',
          definition:
            'A dictionary caching already-loaded modules by name. Subsequent imports of the same module reuse the cached object instead of re-executing the file.',
        },
        {
          term: '`__name__`',
          definition:
            'A built-in string attribute set to `"__main__"` for the script you executed directly, or to the module’s dotted import path (e.g. `"collector.parser"`) when imported.',
        },
      ],
      realWorldExamples: [
        'In your Personal Data Collector capstone, `pytest` imports `collector/cleaner.py`. Because the CLI runner sits inside `if __name__ == "__main__":`, `pytest` can test `clean_records()` without triggering live HTTP calls.',
      ],
      codeExamples: [
        {
          title: 'Clean package layout and __main__ guard',
          language: 'python',
          code: `# collector/cleaner.py
def normalize_city(name: str) -> str:
    return name.strip().title()

def main() -> None:
    print(normalize_city("  berlin "))

if __name__ == "__main__":
    # Runs ONLY when executed directly: python -m collector.cleaner
    main()`,
        },
      ],
      misconceptions: [
        {
          myth: 'Importing the same module in 5 different files runs that module’s top-level code 5 times.',
          reality:
            'Python caches the module in `sys.modules` on the first import. All subsequent imports just grab a reference to that cached module.',
        },
        {
          myth: 'Avoid `from x import *` only because it looks messy.',
          reality:
            '`import *` pollutes your namespace, breaks static type/linter analysis, and can silently overwrite local names or functions if two modules define the same name.',
        },
      ],
    },
    internals: {
      summary:
        'Python’s import system (`importlib`) resolves module specs through `sys.meta_path` finders, checks `sys.modules` first, executes the module code object once, and binds names in the importer’s scope.',
      mechanismSteps: [
        {
          step: 1,
          title: 'Cache Lookup (`sys.modules`)',
          detail:
            'If `"math"` is already a key in `sys.modules`, Python skips disk I/O and binds `math` immediately.',
        },
        {
          step: 2,
          title: 'Search `sys.path`',
          detail:
            'If not cached, Python searches the script’s directory (or CWD for `-m`), `PYTHONPATH`, standard library, and `.venv/Lib/site-packages`.',
        },
        {
          step: 3,
          title: 'Create & Execute Module Object',
          detail:
            'Python inserts an empty module object into `sys.modules` BEFORE executing the file (which explains why circular imports see partially initialized modules!).',
        },
      ],
      deepDiveNote:
        'On Windows + VS Code, running `python src/app.py` sets `sys.path[0]` to `src/`, whereas `python -m src.app` sets `sys.path[0]` to the project root. Always prefer `python -m package.module` for package-structured projects.',
    },
    visualization: {
      id: 'python-modules',
      title: 'Import Resolver & `sys.modules` Simulator',
      description:
        'Trace how `import` checks `sys.modules`, scans `sys.path` entries in order, sets `__name__`, and resolves circular vs clean dependency graphs.',
      whatYouAreSeeing:
        'The search path pipeline and live `sys.modules` cache table during script execution vs module import.',
    },
    experiment: {
      title: 'Inspect `sys.modules`, `sys.path`, and Dynamic Module Creation',
      instructions:
        'Run the script to inspect `sys.path`, `sys.modules`, and create an in-memory module with `types.ModuleType` to see how `sys.modules` caching behaves.',
      runtime: 'pyodide',
      starterCode: `import sys
import types
import math

print("__name__ in this runner:", __name__)
print("First 3 sys.path entries:", sys.path[:3])
print("Is 'math' cached in sys.modules?", "math" in sys.modules)

# Demonstrate how sys.modules caching works
demo_mod = types.ModuleType("demo_config")
demo_mod.ENV = "staging"
sys.modules["demo_config"] = demo_mod

import demo_config as cfg1
import demo_config as cfg2
print("cfg1 is cfg2:", cfg1 is cfg2, "| ENV:", cfg1.ENV)
`,
      suggestedTweaks: [
        'Mutate `cfg1.ENV = "prod"` and print `cfg2.ENV` — because modules are singleton objects in `sys.modules`, both see `"prod"`.',
        'Print `len(sys.modules)` to see how many modules Python loads just at startup.',
      ],
      whyItHappens:
        '`import demo_config` finds `"demo_config"` already present in `sys.modules` and returns the exact same module object reference to both `cfg1` and `cfg2`.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_05_modules.py',
        terminalCommands: ['python exp_05_modules.py'],
        comparisonNote: 'In local Python 3.14.7, `sys.path` will contain your Windows folder paths and `.venv\\Lib\\site-packages` when activated.',
      },
    },
    practice: [
      {
        id: 'py05-p1',
        kind: 'mcq',
        title: 'Understanding __name__',
        prompt: 'Suppose `helper.py` is imported by `main.py` via `import helper`. Inside `helper.py`, what is `__name__`?',
        options: ['"__main__"', '"helper"', '"main.py"', 'None'],
        correctAnswer: 1,
        hints: ['Only the directly executed entry file gets `"__main__"`.'],
        explanation: 'When imported, `__name__` equals the module’s name (`"helper"`), so `if __name__ == "__main__":` is skipped.',
      },
      {
        id: 'py05-p2',
        kind: 'coding',
        title: 'Safe Module Cache Lookup Helper',
        prompt:
          'Write `loaded_stdlib_subset(names: list[str]) -> dict[str, bool]` that checks `sys.modules` (without importing anything new) and returns `{name: (name in sys.modules) for name in names}`.',
        starterCode: `import sys

def loaded_stdlib_subset(names: list[str]) -> dict[str, bool]:
    # TODO: Return a dict mapping each name to whether it is currently in sys.modules
    pass
`,
        pythonTestHarness: `import json
res = loaded_stdlib_subset(["sys", "json", "definitely_not_loaded_xyz"])
assert res == {"sys": True, "json": True, "definitely_not_loaded_xyz": False}, res
print("ALL_TESTS_PASSED")`,
        hints: ['Check membership directly with `name in sys.modules`.'],
        explanation: 'Checking `sys.modules` lets diagnostic tools inspect loaded dependencies without side effects.',
        solutionCode: `import sys

def loaded_stdlib_subset(names: list[str]) -> dict[str, bool]:
    return {name: (name in sys.modules) for name in names}`,
      },
    ],
    practicalApplication: {
      summary:
        'Clean package boundaries keep projects maintainable as they grow from one script to a full CLI + test suite.',
      useCases: [
        {
          role: 'Software Engineer',
          scenario: 'Uses `python -m my_pkg.cli` and `src/` layout so `pytest` imports the exact same package structure as production.',
        },
      ],
    },
    assessment: {
      passingDescription: 'Verify import mechanics and solve the module dependency cycle check.',
      questions: [
        {
          id: 'py05-a1',
          kind: 'mcq',
          title: 'Fixing ModuleNotFoundError in Packages',
          prompt: 'You have `project/collector/cli.py` which imports `from collector.parser import parse`. Running `python collector/cli.py` fails with `ModuleNotFoundError: No module named \'collector\'`. What is the cleanest fix?',
          options: [
            'Copy `parser.py` into `collector/collector/parser.py`.',
            'Run from `project/` using `python -m collector.cli`.',
            'Delete `__init__.py` and put everything in one file.',
            'Hardcode `C:\\Users\\...` into `sys.path` inside `cli.py`.',
          ],
          correctAnswer: 1,
          hints: ['`python -m` puts the current working directory (`project/`) on `sys.path[0]`.'],
          explanation: 'Running `python -m collector.cli` from the project root resolves top-level package `collector` cleanly.',
        },
      ],
      masteryChallenge: {
        id: 'py05-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Detect Circular Import Dependencies',
        prompt:
          'Write `has_circular_import(deps: dict[str, list[str]]) -> bool` where `deps` maps each module name to the list of modules it imports. Return `True` if any import cycle exists (e.g., `a -> b -> a`), else `False`.',
        starterCode: `def has_circular_import(deps: dict[str, list[str]]) -> bool:
    # TODO: Use DFS with visiting/visited sets to detect a cycle
    pass
`,
        pythonTestHarness: `assert has_circular_import({"a": ["b"], "b": ["c"], "c": []}) is False
assert has_circular_import({"a": ["b"], "b": ["a"]}) is True
assert has_circular_import({"main": ["auth", "db"], "auth": ["db"], "db": []}) is False
assert has_circular_import({"x": ["y"], "y": ["z"], "z": ["x"]}) is True
print("MASTERY_PASSED")`,
        hints: [
          'Track two sets: `visiting` (currently on the recursion stack) and `visited` (completely explored and safe).',
          'If DFS encounters a neighbor already in `visiting`, there is a cycle -> return `True`.',
        ],
        explanation:
          'Dependency graphs in packages must form a DAG (directed acyclic graph). Detecting cycles with 3-state DFS prevents circular `ImportError` bugs.',
        solutionCode: `def has_circular_import(deps: dict[str, list[str]]) -> bool:
    visiting: set[str] = set()
    visited: set[str] = set()

    def dfs(node: str) -> bool:
        if node in visiting:
            return True
        if node in visited:
            return False
        visiting.add(node)
        for nxt in deps.get(node, []):
            if dfs(nxt):
                return True
        visiting.remove(node)
        visited.add(node)
        return False

    return any(dfs(mod) for mod in deps)`,
      },
    },
  },

  {
    id: 'py-06-oop-basics',
    slug: 'object-oriented-programming-basics',
    courseId: 'python',
    moduleId: 'python-fundamentals',
    moduleTitle: 'Module 1: Python Fundamentals',
    order: 6,
    week: 3,
    title: 'Object-Oriented Programming Basics',
    shortDescription:
      'Model domain entities with classes, `__init__`, `self`, instance vs class attributes, dataclasses, and composition.',
    estimatedMinutes: 40,
    prerequisites: ['py-01-variables-types', 'py-05-modules-packages'],
    relatedLessons: ['py-09-exceptions-validation', 'py-12-typing-pytest'],
    keywords: ['class', '__init__', 'self', 'dataclass', 'method', 'instance', '__repr__', 'inheritance'],
    objectives: [
      'Define classes with `__init__`, typed attributes, methods, and clean `__repr__` output.',
      'Explain what `self` is and how `obj.method(x)` translates to `Class.method(obj, x)`.',
      'Distinguish instance attributes (`self.items`) from shared class attributes.',
      'Use `@dataclass` for clean data containers instead of boilerplate `__init__`/`__repr__`.',
    ],
    explanation: {
      overview: [
        'Object-Oriented Programming (OOP) bundles **data** (attributes) and the **behavior** that operates on that data (methods) into cohesive blueprints called **classes**.',
        'When you call `Metric("cpu", 78.5)`, Python allocates a new instance object and passes it as the first parameter `self` to `__init__`. Each instance gets its own `__dict__` storing its personal attributes.',
        'For pure data records (like parsed API rows or configuration settings), Python’s `@dataclass` decorator automatically generates `__init__`, `__repr__`, and `__eq__` cleanly.',
      ],
      whyItExists:
        'Passing raw nested dictionaries everywhere forces every function to remember exact key spellings (`rec["temp_c"]` vs `rec["tempC"]`). Classes enforce structure and invariant checks at construction time.',
      problemItSolves:
        'Keeps state and validation rules together, making large codebases easier to reason about and refactor.',
      definitions: [
        {
          term: '`self`',
          definition:
            'By convention, the first parameter of an instance method, automatically bound by Python to the specific instance on which the method was called.',
        },
        {
          term: '`@dataclass`',
          definition:
            'A standard-library decorator (`from dataclasses import dataclass`) that auto-generates `__init__`, `__repr__`, and `__eq__` from type-annotated class fields.',
        },
      ],
      realWorldExamples: [
        'HTTP client libraries use a `Client` class holding base URL, timeout, and a reusable TCP connection pool across `.get()` calls.',
        'Data collectors define a `@dataclass class WeatherRecord:` so downstream CSV/JSON exporters always receive validated, typed attributes.',
      ],
      codeExamples: [
        {
          title: 'Standard class with invariant check vs @dataclass',
          language: 'python',
          code: `from dataclasses import dataclass

@dataclass(frozen=True)
class Endpoint:
    name: str
    url: str
    timeout_s: float = 10.0

class RateLimiter:
    def __init__(self, max_calls: int) -> None:
        if max_calls <= 0:
            raise ValueError("max_calls must be positive")
        self.max_calls = max_calls
        self.used = 0

    def allow(self) -> bool:
        if self.used >= self.max_calls:
            return False
        self.used += 1
        return True`,
        },
      ],
      misconceptions: [
        {
          myth: 'Putting a list directly inside the `class` body gives every object its own empty list.',
          reality:
            'Attributes defined directly in the `class` body are **class attributes** shared by ALL instances! Always initialize per-instance mutable containers inside `__init__` (`self.logs = []`) or use `field(default_factory=list)` in dataclasses.',
        },
      ],
    },
    internals: {
      summary:
        'Attribute lookup `obj.attr` checks `obj.__dict__` first, then `type(obj).__dict__` and its parent classes (MRO). Finding a function on the class returns a bound method wrapper that prepends `obj` as `self`.',
      mechanismSteps: [
        {
          step: 1,
          title: 'Allocation & `__init__`',
          detail:
            '`ClassName(args)` creates an empty instance via `__new__`, then runs `ClassName.__init__(instance, args)`.',
        },
        {
          step: 2,
          title: 'Attribute Lookup Chain',
          detail:
            '`obj.x` searches `obj.__dict__`, then `Class.__dict__`, then base classes along `Class.__mro__`.',
        },
        {
          step: 3,
          title: 'Method Binding',
          detail:
            'Accessing `limiter.allow` detects a function descriptor on `RateLimiter` and creates a bound method pairing `RateLimiter.allow` with `limiter` as `self`.',
        },
      ],
      deepDiveNote:
        'Favor composition ("a Collector *has an* HttpClient") over deep inheritance chains ("a Collector *is an* HttpClient"). Composition keeps components easy to mock in `pytest`.',
    },
    visualization: {
      id: 'python-oop',
      title: 'Class Blueprint vs Instance `__dict__` Explorer',
      description:
        'Create two instances of a class and watch how instance attributes live in separate `__dict__` namespaces while methods and class attributes live on the shared class object.',
      whatYouAreSeeing:
        'Two separate instance boxes pointing back to their shared Class blueprint and MRO lookup chain.',
    },
    experiment: {
      title: 'Inspect Instance `__dict__` and Bound Methods',
      instructions:
        'Run the experiment to see how `c1.__dict__` differs from `Counter.__dict__`, and observe what happens when a mutable list is wrongly placed as a class attribute.',
      runtime: 'pyodide',
      starterCode: `class BrokenBox:
    items = []  # Shared across ALL instances!

b1 = BrokenBox()
b2 = BrokenBox()
b1.items.append("secret")
print("b2.items leaked from b1:", b2.items)

class SafeBox:
    def __init__(self, label: str) -> None:
        self.label = label
        self.items: list[str] = []

    def add(self, item: str) -> None:
        self.items.append(item)

    def __repr__(self) -> str:
        return f"SafeBox(label={self.label!r}, items={self.items!r})"

s1 = SafeBox("A")
s2 = SafeBox("B")
s1.add("bolt")
print("s1.__dict__:", s1.__dict__)
print("s2.__dict__:", s2.__dict__)
# Proof that s1.add(x) == SafeBox.add(s1, x)
SafeBox.add(s2, "nut")
print("s2 after explicit class call:", s2)
`,
      suggestedTweaks: [
        'Add `@dataclass` with `items: list[str] = field(default_factory=list)` and verify two instances do not share `items`.',
      ],
      whyItHappens:
        'Because `b1` has no `"items"` in `b1.__dict__`, `b1.items` resolves to `BrokenBox.items`. Calling `.append()` mutates that single class-level list.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_06_oop.py',
        terminalCommands: ['python exp_06_oop.py'],
        comparisonNote: 'Works identically in Pyodide and Python 3.14.7.',
      },
    },
    practice: [
      {
        id: 'py06-p1',
        kind: 'mcq',
        title: 'Class vs Instance Attributes',
        prompt: 'Where should a per-object list `self.history = []` be initialized?',
        options: [
          'Directly inside the `class` block above `def __init__`',
          'Inside `__init__(self)` on `self`',
          'As a default argument `def __init__(self, history=[])`',
          'In a global variable outside the class',
        ],
        correctAnswer: 1,
        hints: ['Putting it on the class shares it across instances; putting `[]` as a default argument shares it across calls.'],
        explanation: 'Initializing `self.history = []` inside `__init__` guarantees each instance gets its own fresh list.',
      },
      {
        id: 'py06-p2',
        kind: 'coding',
        title: 'Build a Bounded Ring Buffer / Counter',
        prompt:
          'Implement a `BatchBuffer` class initialized with `capacity: int` (`ValueError` if `<= 0`). Provide `.add(item)` which appends `item` and returns `True` if `len(items) < capacity` before adding, or returns `False` without adding when full. Provide `.flush() -> list` which returns all items and clears the buffer.',
        starterCode: `class BatchBuffer:
    def __init__(self, capacity: int) -> None:
        # TODO: Validate capacity > 0 and store items list
        pass

    def add(self, item) -> bool:
        pass

    def flush(self) -> list:
        pass
`,
        pythonTestHarness: `buf = BatchBuffer(2)
assert buf.add("a") is True
assert buf.add("b") is True
assert buf.add("c") is False
assert buf.flush() == ["a", "b"]
assert buf.add("c") is True
assert buf.flush() == ["c"]
try:
    BatchBuffer(0)
    assert False
except ValueError:
    pass
print("ALL_TESTS_PASSED")`,
        hints: [
          'Store `self.capacity = capacity` and `self._items = []` in `__init__`.',
          'In `flush()`, copy `out = list(self._items)`, clear `self._items.clear()`, and return `out`.',
        ],
        explanation:
          'Encapsulating capacity checks and flushing inside `BatchBuffer` guarantees callers can never accidentally exceed `capacity`.',
        solutionCode: `class BatchBuffer:
    def __init__(self, capacity: int) -> None:
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self._items: list = []

    def add(self, item) -> bool:
        if len(self._items) >= self.capacity:
            return False
        self._items.append(item)
        return True

    def flush(self) -> list:
        out = list(self._items)
        self._items.clear()
        return out`,
      },
    ],
    practicalApplication: {
      summary:
        'Classes and dataclasses give structure to API clients, domain models, and stateful buffers.',
      useCases: [
        {
          role: 'Backend / Data Engineer',
          scenario: 'Uses `BatchBuffer` to flush records in fixed-size chunks to a database or CSV writer.',
        },
      ],
    },
    assessment: {
      passingDescription: 'Complete the OOP question and implement the `MetricTracker` class.',
      questions: [
        {
          id: 'py06-a1',
          kind: 'predict-output',
          title: 'Method Lookup & Self',
          prompt: 'What does `Point(3, 4).sum()` return given `class Point: def __init__(self, x, y): self.x, self.y = x, y; def sum(self): return self.x + self.y`?',
          options: ['7', 'TypeError: sum() missing 1 required positional argument', 'None', '(3, 4)'],
          correctAnswer: 0,
          hints: ['Calling `p.sum()` automatically passes `p` as `self`.'],
          explanation: 'Python binds `self` to the `Point(3, 4)` instance, returning `3 + 4 = 7`.',
        },
      ],
      masteryChallenge: {
        id: 'py06-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: `MetricTracker` Class',
        prompt:
          'Build `MetricTracker(name: str)` with `.record(value: float)` (raises `ValueError` if `value < 0`), `.count() -> int`, `.average() -> float` (returns `0.0` if empty), and `.summary() -> dict` returning `{"name": name, "count": ..., "average": ...}`.',
        starterCode: `class MetricTracker:
    # TODO: Implement __init__, record, count, average, summary
    pass
`,
        pythonTestHarness: `mt = MetricTracker("api_latency")
assert mt.count() == 0 and mt.average() == 0.0
mt.record(10.0)
mt.record(20.0)
assert mt.count() == 2
assert mt.average() == 15.0
assert mt.summary() == {"name": "api_latency", "count": 2, "average": 15.0}
try:
    mt.record(-5.0)
    assert False
except ValueError:
    pass
print("MASTERY_PASSED")`,
        hints: [
          'Keep `self._values: list[float] = []` in `__init__`.',
          'Guard `if value < 0: raise ValueError(...)` inside `record()`.',
        ],
        explanation: 'Combining invariant validation (`record`) with derived metrics (`average`, `summary`) creates a self-contained domain component.',
        solutionCode: `class MetricTracker:
    def __init__(self, name: str) -> None:
        self.name = name
        self._values: list[float] = []

    def record(self, value: float) -> None:
        if value < 0:
            raise ValueError("Metric value cannot be negative")
        self._values.append(float(value))

    def count(self) -> int:
        return len(self._values)

    def average(self) -> float:
        if not self._values:
            return 0.0
        return sum(self._values) / len(self._values)

    def summary(self) -> dict:
        return {
            "name": self.name,
            "count": self.count(),
            "average": self.average(),
        }`,
      },
    },
  },
];
