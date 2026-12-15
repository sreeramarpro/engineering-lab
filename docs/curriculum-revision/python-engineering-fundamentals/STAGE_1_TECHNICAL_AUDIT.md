# Stage 1 Technical Audit: Python Engineering Fundamentals

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Audit date:** 2026-12-13  
**Book:** Python Fundamentals: Engineering Edition (`python-engineering-fundamentals`, 21 chapters)

## Executive summary

I inspected the standalone sample package rather than the canonical Python book. The review covered all 21 chapter JSON files, chapter metadata and sections, rich content blocks, diagrams, experiments, practice items, assessments, mastery challenges, and the 21 referenced SVG assets.

The curriculum is generally technically coherent and intentionally distinguishes language guarantees from CPython implementation details. However, there are several confirmed defects or important omissions:

- The range and slicing explanations need explicit step and empty-range formulas.
- Chapter 11's object-invariant example does not protect a balance, and the chapter does not explain `__new__`/`__init__` allocation versus initialization.
- Chapter 12's `Tag` example is mutable even though it is made hashable, and frozen dataclasses are not explained in terms of shallow versus deep immutability.
- Chapter 14 is mostly accurate but the Windows-1252 discussion is incomplete about Python's undefined byte values.
- Chapter 15's fixed temporary filename is collision-prone, and its treatment of atomic replacement omits file/directory syncing and crash durability.
- Chapter 20 says exact dependency locks provide "bit-for-bit reproducible" deployments, and the exercise parser is only a small subset of PEP 508/440 dependency syntax.
- Chapter 21 incorrectly calls HTTP universally text-based, omits HTTP/2 and HTTP/3, retries only status 200 rather than all successful 2xx responses, omits HTTP-date `Retry-After`, and does not distinguish per-operation socket timeouts from a total deadline.

No finding below relies on executing the Python snippets in a local interpreter. No suitable local Python executable was available in the audit environment, so all runtime counterexamples are stated from the checked source and authoritative language/library specifications.

## Inspection method

- Read the 21 files under `content/samples/python-engineering-fundamentals/chapters/`.
- Read `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json`.
- Checked chapter-to-asset references against `assets/`.
- Reviewed all 21 chapter code examples and assessment/mastery implementations that contained executable code.
- Used official Python 3.12/3.15 documentation, PEP 440, PEP 508, PEP 686, and RFC 9110/9113/9114 as authoritative evidence.

## Confirmed defects

### 1. Chapter 4 - Decisions and Loops

**Chapter ID and title:** `pyf-04-control-flow` - "Control Flow, Decisions, and Loops"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/04-pyf-04-control-flow.json`  
**Relevant section/block/exercise:**
- Section B, heading "Repetition with for, and range"
- Section B assessment: `pyf04-p1`, `pyf04-p2`, `pyf04-p3`, `pyf04-q1`, `pyf04-q2`

**Existing claim**

The range paragraph says:

> `range(a, b)` has exactly `b - a` numbers.

**Why it is wrong or incomplete**

The claim is true only for `step == 1` and `a < b`. It is false for descending starts, empty ranges, and explicit non-unit steps:

- `list(range(5, 2)) == []`, but `b - a == -3`.
- `list(range(5, 5)) == []`, but `b - a == 0`.
- `list(range(0, 10, 3)) == [0, 3, 6, 9]`, but `b - a == 10`.
- `list(range(10, 0, -3)) == [10, 7, 4, 1]`.

The chapter later gives a descending example, and it correctly treats the upper bound as excluded, but it does not provide a general length rule. It also does not explicitly warn that a range can be empty before introducing formulas or reasoning about iteration counts.

**Authoritative references**

- Python `range` documentation: https://docs.python.org/3/library/stdtypes.html#ranges

**Recommended correction**

Replace the absolute claim with:

- The default step is `1`, so `range(a, b)` with `b > a` yields `b-a` values.
- If `a >= b`, the range is empty when no step reverses the direction.
- For a positive step `s`, the length is `max(0, ceil((b-a)/s))`.
- For a negative step `s`, use the equivalent formula in the negative direction.
- Add short examples for `range(5,2)`, `range(5,5)`, `range(0,10,3)`, and `range(10,0,-3)`.

**Severity:** Medium  
**Classification:** Confirmed defect

---

### 2. Chapter 6 - Sequences

**Chapter ID and title:** `pyf-06-sequences` - "Sequences: str, list, tuple"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/06-pyf-06-sequences.json`  
**Relevant section/block/exercise:**
- Section B, "How a list is stored, and what operations cost"
- Section B slicing paragraph
- `pyf06-p1`, `pyf06-p2`, `pyf06-mastery`

**Existing claim**

The slicing paragraph says `seq[a:b]` has `b-a` items "when in range". The operation-cost table explains several list costs but does not state the cost of slicing. It also gives no formula for stepped slices.

**Why it is wrong or incomplete**

- `b-a` is not the resulting length whenever bounds are outside the sequence, when bounds are reversed for the slice direction, or for slices with `step != 1`.
- Example: `nums[1:99]` is not 98 items; it is the three values that exist after clamping.
- Example: `[10,20,30,40,50][::2]` has 3 items, not `len - 1` or `b-a`.
- Slicing creates a new object and must copy the references or characters for the produced items. It is therefore normally O(k), where k is the number of returned items, not always O(1) and not O(n) for the original sequence unless k is proportional to n.
- The table omission leaves the cost of slicing and copy semantics insufficiently clear.

**Authoritative references**

- Python common sequence operations: https://docs.python.org/3/library/stdtypes.html#common-sequence-operations
- Python time-complexity guidance is CPython-specific. The language guarantees the copy semantics; number of returned elements determines the cost in a simple dynamic-array implementation.

**Recommended correction**

- Replace `b-a` with an explanation that slicing normalizes/clamps bounds and then applies the step.
- State `len(xs[start:stop:step])` is the number of elements selected, not `stop-start`.
- Add a cost table row: full or large slices O(k), with k the number of copied elements.
- Clarify that an empty or small slice is O(k), and a step can make k much smaller than the source length.

**Severity:** Medium  
**Classification:** Confirmed defect / partially correct

---

### 3. Chapter 8 - Scope, Closures and Functions

**Chapter ID and title:** `pyf-08-scope-closures-first-class` - "Arguments, Scope, Closures, First-Class Functions"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/08-pyf-08-scope-closures-first-class.json`  
**Relevant section/block/exercise:**
- Section B, LEGB, closure, late-binding, mutable-default, decorator content
- `pyf08-mastery`

**Existing claim**

The chapter's LEGB, `global`, `nonlocal`, closure-cell, late-binding, and mutable-default explanations are fundamentally correct. `global` is accurately described as needed for rebinding, and the chapter correctly says defaults are evaluated once.

**Finding**

The supplied memoization implementation builds keys as `(args, tuple(sorted(kwargs.items())))`. It caches repeated calls with the same exact positional/keyword layout, but it does not canonicalize calls such as `f(1, 2)` and `f(1, b=2)` according to parameter binding. Whether such calls count as "equal arguments" is ambiguous in the prompt, but a learner may reasonably expect them to bind identically and to share a cache entry. The implementation can still be correct under the narrower "positional and keyword call form" interpretation.

The decorators are otherwise correctly explained: `functools.wraps` preserves metadata, closures share private state, and composition has deterministic behavior.

**Recommended correction**

- If canonical memoization is intended, use `inspect.signature(func).bind(*args, **kwargs)`, then normalize via `.apply_defaults()` and a hashable representation.
- Alternatively, clarify in the prompt and explanation that memoization distinguishes call syntax rather than canonical parameter bindings.
- Add late-binding and decorator tests for keyword/default argument combinations.

**Severity:** Low  
**Classification:** Partially correct / requires clarification

---

### 4. Chapter 11 - Classes and Instances

**Chapter ID and title:** `pyf-11-classes-instances` - "Classes and Instances"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/11-pyf-11-classes-instances.json`  
**Relevant section/block/exercise:**
- Section B content about `__init__`, properties, and invariants
- `pyf11-q1`, `pyf11-mastery`

**Existing claim / implementation**

The chapter claims to teach invariants and says a class can own and protect them. The Account example in `pyf11-q1` is only:

```python
class Account:
    def __init__(self, balance):
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
```

The chapter also gives no withdrawal method, and no invariant is enforced.

**Why it is wrong or incomplete**

- `Account(-100)` is accepted.
- `deposit(-20)` reduces the balance and is accepted as an ordinary negative deposit.
- `a.balance = -1000` bypasses methods and validation because `balance` is publicly writable.
- Chapter 12 contains a separate Account/Savings example, but it has the same public balance and accepts negative initial balances.
- The chapter does not explain `__new__`, object allocation, or the fact that `__init__` initializes an object already created by `type.__call__`.

**Concrete reproduction**

```python
a = Account(-100)
a.deposit(-20)
a.balance = -1000
print(a.balance)  # -1000
```

There is no validation preventing any of these operations.

**Authoritative references**

- Python object creation and initialization: https://docs.python.org/3/reference/datamodel.html#object.__new__
- Python `__init__`: https://docs.python.org/3/reference/datamodel.html#object.__init__

**Recommended correction**

- Replace or supplement the Account example with a private `_balance`, a read-only property, and validated initial/deposit/withdraw operations.
- Explicitly reject negative initial balances and non-positive or excessive withdrawals according to the chosen invariant.
- Explain `__new__` as allocation/instance creation and `__init__` as initialization of that instance.
- Add tests for negative initial balances, negative deposits/withdrawals, direct attribute access, and failed-state preservation.

**Severity:** High  
**Classification:** Confirmed defect

---

### 5. Chapter 12 - Inheritance and Data Model

**Chapter ID and title:** `pyf-12-inheritance-data-model` - "Inheritance, Composition, and the Data Model"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/12-pyf-12-inheritance-data-model.json`  
**Relevant section/block/exercise:**
- `pyf12-q2`
- `pyf12-mastery`
- Section B MRO, super(), dataclass, and hashing content

**Existing claim / implementation**

The MRO, `super()`, composition, dataclass, and container-protocol explanations are mostly accurate. `Tag` defines equality from `name` and hashes `name`, but `Tag.name` remains publicly mutable:

```python
class Tag:
    def __init__(self, name):
        self.name = name
    def __eq__(...):
        ...
    def __hash__(self):
        return hash(self.name)
```

The mastery challenge correctly freezes `Entry` and makes mutable `SortedBag` unhashable.

**Why it is wrong or incomplete**

- If `tag = Tag("a")` is placed in a set and `tag.name = "b"` follows, the object's hash can change while it remains in the set.
- That violates the hash stability requirement and can make lookup/removal behave incorrectly.
- The chapter states that mutable objects must not be hashable, which is correct, but `Tag` is mutable yet its lesson solution makes it hashable.
- Frozen dataclasses are not explicitly explained as shallowly immutable. A frozen dataclass may still contain a mutable list or dict, and mutating that contained object changes the dataclass's reachable state. This is not deep immutability.
- Equality and hashing are otherwise presented correctly: equal objects must have equal hashes, and mutable objects should not be hashable unless a stable identity/contents contract is maintained.

**Concrete reproduction**

```python
s = {Tag("a")}
tag = next(iter(s))
tag.name = "b"
print(Tag("b") in s)  # may be False
```

The exact result can depend on table layout, but the hash-changing-key scenario demonstrates the contract violation.

**Authoritative references**

- Python data model hash/equality rules: https://docs.python.org/3/reference/datamodel.html#object.__hash__
- Frozen dataclass behavior: https://docs.python.org/3/library/dataclasses.html#frozen-instances

**Recommended correction**

- Make `Tag` immutable in practice, such as by using `__slots__`, a private read-only property, or `@dataclass(frozen=True)`.
- If mutability is taught intentionally, mark the class unhashable with `__hash__ = None`.
- Explain that `frozen=True` prevents field rebinding, not mutations through a mutable nested object.
- Keep the existing `SortedBag` guidance and add a demonstration of hash changes after mutation.

**Severity:** High  
**Classification:** Confirmed defect / partial clarification

---

### 6. Chapter 14 - Text, Bytes and Encodings

**Chapter ID and title:** `pyf-14-text-bytes-encodings` - "Text, Bytes, and Encodings"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/14-pyf-14-text-bytes-encodings.json`  
**Relevant section/block/exercise:**
- Section B encoding table
- `pyf14-p3`
- `pyf14-mastery`

**Existing claim**

The table says cp1252 is "like Latin-1" and maps 0x80-0x9F to currency and punctuation. `pyf14-p3` correctly expects byte `0x81` to be rejected by cp1252 and then decoded as Latin-1.

**Why it is incomplete or potentially misleading**

- CP1252 has five undefined byte values: `0x81`, `0x8D`, `0x8F`, `0x90`, and `0x9D`; decoding them strictly raises `UnicodeDecodeError`.
- It is therefore not appropriate to describe cp1252 as another codec that always substitutes or maps all bytes in 0x80-0x9F.
- The fallback exercise is internally consistent, but the table should state the undefined-byte exception explicitly.
- The UTF-8 implementation in `pyf14-mastery` correctly rejects overlong sequences, surrogates, wrong continuation bytes, and values above U+10FFFF.
- The encoding/decoding examples using Latin-1, cp1252, UTF-8, UTF-16, and BOM handling are correct.

**Authoritative references**

- Python codec documentation: https://docs.python.org/3/library/codecs.html
- Unicode CP1252 mapping and undefined positions: https://www.unicode.org/Public/MAPPINGS/VENDORS/MICSFT/WINDOWS/CP1252.TXT

**Recommended correction**

Add an explicit cp1252 sentence: bytes `0x81`, `0x8D`, `0x8F`, `0x90`, and `0x9D` are undefined and raise `UnicodeDecodeError` in strict decoding. Preserve the Latin-1 fallback explanation, but identify it as compatibility decoding rather than reliable legacy detection.

**Severity:** Medium  
**Classification:** Partially correct / requires clarification

---

### 7. Chapter 15 - Files and Filesystem

**Chapter ID and title:** `pyf-15-files-filesystem` - "Files and the Filesystem"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/15-pyf-15-files-filesystem.json`  
**Relevant section/block/exercise:**
- Section B atomic-write content
- `pyf15-mastery`
- Internals step "Flush" and "Replace"

**Existing implementation**

The mastery solution uses:

```python
tmp = str(dst) + ".tmp"
with open(tmp, "w", encoding="utf-8", newline="\n") as out:
    out.write(text)
os.replace(tmp, dst)
```

**Why it is defective or incomplete**

1. **Predictable temporary filename:** Every call for the same destination uses the same `dst.tmp` path. Two processes or threads may open/truncate the same file concurrently, and one `os.replace` can replace the other writer's state or fail from a race.
2. **No cleanup on failure:** If `write` or `os.replace` raises, the temporary file can remain, contrary to the prompt that no temporary file remain.
3. **Atomic replacement is not crash durability:** Closing and `os.replace` make readers see old or new complete content, but they do not prove that the temp file or destination survives an OS crash/power loss.
4. **Missing sync guidance:** The chapter has a flush step and says `fsync` commits to storage, but the atomic-write example and internals do not show `os.fsync` on the temporary file, and do not show a directory `fsync` for rename durability.
5. **Atomicity scope:** `os.replace` is atomic for supported same-filesystem rename operations, not universally across network filesystems or separate devices.

**Concrete reproduction**

Two concurrent calls to `summarize_log(srcA, dst)` and `summarize_log(srcB, dst)` use the same `dst.tmp`. Each opens it with `"w"` and may truncate or overwrite the other's bytes before the race to `os.replace`.

**Authoritative references**

- `os.replace`: https://docs.python.org/3/library/os.html#os.replace
- `os.fsync`: https://docs.python.org/3/library/os.html#os.fsync
- Secure unique temporary files: https://docs.python.org/3/library/tempfile.html

**Recommended correction**

- Use `tempfile.NamedTemporaryFile(mode="w", dir=destination.parent, delete=False, prefix=".name-", suffix=".tmp")` or `mkstemp`.
- Keep the destination and temp in the same directory.
- Flush and `os.fsync(out.fileno())` before close when crash durability is required.
- Replace, then `fsync` the containing directory on platforms that support directory descriptors.
- Use `try/finally` or unlink-to-clean to remove any temp left after a failed write.
- Label "atomic visibility" separately from "durable across crash/power loss".

**Severity:** High  
**Classification:** Confirmed defect

---

### 8. Chapter 20 - Environments, Dependencies and Project Layout

**Chapter ID and title:** `pyf-20-environments-project-layout` - "Environments, Dependencies, and Project Layout"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/20-pyf-20-environments-project-layout.json`  
**Relevant section/block/exercise:**
- Section B, "pip and version specifiers"
- `pyf20-mastery`

**Existing claim**

The chapter says a lock set "lists exact versions of everything installed" and "deployment is bit-for-bit reproducible."

**Why it is wrong or incomplete**

- Exact package version numbers do not guarantee identical artifact bytes. Builds can come from different wheels or source distributions, and platform/ABI/Python version differences can produce different artifacts or behavior.
- Environment reproducibility also requires matching Python build, OS, architecture, hashes/digests, package index/artifact availability, build options, and native-library versions where applicable.
- A `pip freeze` list may omit direct artifact provenance and can omit some transitive build/tooling details.

**Dependency parser defect**

`parse_requirement` is presented as a package requirement parser, but it is a deliberately custom subset:

```python
SPEC = re.compile(r"(==|>=|<=|~=|!=|>|<)(\d+(?:\.\d+)*)")
NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]*")
```

This correctly handles the exercise's intentionally limited examples, but it is not PEP 508 or PEP 440 compatible. It does not handle:

- Extras: `requests[socks]>=2.31`
- Environment markers: `colorama>=0.4; platform_system == "Windows"`
- Pre/post/dev/local versions: `pkg==1.0rc1`, `pkg==1.0.post1`, `pkg==1.0+local`
- Epochs: `pkg==1!2.0`
- Wildcards: `pkg==1.4.*`
- Direct references: `pkg @ https://example.invalid/pkg.whl`
- Arbitrary equality `===`.

The parser can therefore report valid dependency declarations as malformed or miss them entirely. It removes spaces globally, and the chapter does not explain that this is a teaching subset.

**Authoritative references**

- PEP 440: https://peps.python.org/pep-0440/
- PEP 508: https://peps.python.org/pep-0508/
- PyPA dependency specifiers: https://packaging.python.org/en/latest/specifications/dependency-specifiers/

**Recommended correction**

- Replace "bit-for-bit reproducible" with "repeatable or highly reproducible only when interpreter/platform/native dependencies and artifact hashes are also controlled."
- State that exact-version locks improve reproducibility but do not prove identical bytes.
- Add locked-hash and provenance recommendations where true reproducibility is required.
- Label `parse_requirement` explicitly as a deliberately limited educational parser.
- Recommend `packaging.requirements.Requirement` for real PEP 508 parsing in a 3.12-compatible project.

**Severity:** High  
**Classification:** Confirmed defect

---

### 9. Chapter 21 - HTTP and Web APIs

**Chapter ID and title:** `pyf-21-http-web-apis` - "HTTP and Web APIs"  
**Exact file:** `content/samples/python-engineering-fundamentals/chapters/21-pyf-21-http-web-apis.json`  
**Relevant section/block/exercise:**
- Section B/Section C text-protocol claims
- `pyf21-mastery`
- `pyf21-p1`, `pyf21-p2`, `pyf21-q1`

**Existing claim**

The chapter repeatedly describes HTTP as a text protocol and defines HTTP as text headers followed by a body. It shows an HTTP/1.1 exchange only. The mastery implementation retries only status 200 and integer `Retry-After` values.

**Why it is wrong or incomplete**

1. **HTTP is not universally text-based:** HTTP/1.x exposes a textual start line and textual header fields, but HTTP header values and message bodies are bytes, and HTTP/2 and HTTP/3 use binary framing. The semantic model is shared across versions, while the wire representation differs.
2. **HTTP versions are not distinguished:** HTTP/1.1 is not explained alongside HTTP/2 binary headers/framing and HTTP/3's mapping over QUIC.
3. **Only 200 is accepted as success:** Any other 2xx status, including 201, 204, and 206, is not 200 and is currently incorrectly raised as `HttpError(status)` unless the learner adds behavior outside the supplied challenge.
4. **Retry-After is incomplete:** RFC `Retry-After` supports both non-negative decimal delta-seconds and an HTTP-date. The supplied `_retry_after`/`retry-after` implementation only accepts decimal integer strings and explicitly ignores HTTP-dates.
5. **Timeout semantics are incomplete:** The exercise uses one scalar delay/sleep. In real Python clients, `urllib.request.urlopen(timeout=...)` is a timeout for blocking operations rather than a guaranteed deadline covering DNS, connect, redirects, transfer, and the complete retry loop. `requests` also separates connect/read concepts and a retry budget can add several independent operation deadlines.
6. **Idempotency is mostly accurate:** GET, PUT, and DELETE are described correctly as idempotent according to HTTP semantics; POST is not inherently idempotent. The chapter correctly warns that timeouts can leave uncertain server state and that idempotency keys or method semantics are required for safe retries. PATCH is not used in the mastery and is not inherently safe to retry unless the server contract or patch operation makes it so.

**Concrete reproductions**

- `Response(status=204, body=b"")` is a successful 2xx response. A mastery implementation that rejects every status except 200 is not handling all 2xx responses.
- `Retry-After: Wed, 21 Oct 2015 07:28:00 GMT` is valid under the HTTP-date form, but the provided implementation falls back to exponential backoff.
- A 3-second urllib timeout may bound blocking socket operations rather than the entire elapsed lifecycle of a request/retry sequence.

**Authoritative references**

- HTTP semantics and idempotency: https://www.rfc-editor.org/rfc/rfc9110.html
- Retry-After: https://www.rfc-editor.org/rfc/rfc9110.html#field.retry-after
- HTTP/2: https://www.rfc-editor.org/rfc/rfc9113.html
- HTTP/3: https://www.rfc-editor.org/rfc/rfc9114.html
- Python urllib timeout: https://docs.python.org/3/library/urllib.request.html

**Recommended correction**

- Describe HTTP/1.1, HTTP/2, and HTTP/3 separately: common semantics versus textual vs binary framing and transport.
- Accept all `200 <= status < 300` where a body is expected, while treating 204/HEAD-style no-body responses appropriately.
- Add HTTP-date parsing for `Retry-After` and define behavior for past/future dates.
- Clarify that delta-seconds and HTTP-date values are parsed relative to the response's date/time context, and reject malformed values.
- Define a request timeout as per-connect/per-read or other operation-specific timeout and add a separate total deadline/budget if required.
- Clarify that a scalar timeout is not a total deadline across DNS, redirects, response transfer, and retries.
- Preserve the idempotency-key caveat and explain that retry safety is method-plus-server-contract dependent.

**Severity:** High  
**Classification:** Confirmed defect

## Findings rejected or downgraded

### 10. Windows-1252 undefined bytes

This was confirmed as requiring clarification, not a fully broken encoding example. The fallback practice already returns `0x81` as Latin-1 after cp1252 fails. The defect is the table's lack of explicit undefined-byte values.

### 11. Chapter 12 frozen dataclasses

The mastery code is sound for `Entry(key, weight)`. `frozen=True` and `order=True` correctly prevent field assignment and generate ordering methods for this simple immutable value.

The chapter was downgraded from "frozen dataclass is deeply immutable" because it does not make that unsupported claim. The missing clarification is that frozen dataclasses only prevent assignment to fields and do not recursively freeze nested mutable objects.

### 12. Chapter 8 scope progression

LEGB, `global`, `nonlocal`, closures, mutable defaults, late binding, higher-order functions, and decorators are covered at the right conceptual level for the stated learning objectives. No core false statement was found.

### 13. Chapter 11 `__new__` omission

The lack of `__new__` coverage is not a contradiction in the chapter's existing statements; it is an incomplete topic relative to a statement of object creation and initialization. The short-term correction is to add a brief allocation-versus-initialization note, not to imply that normal classes need to override `__new__`.

### 14. Chapter 20 version specifier examples

The examples of `>=`, `<`, `~=`, `!=`, and comma-combined constraints are broadly accurate PEP 440 forms. The issue is scope and reproducibility claims, not the basic operator semantics.

### 15. Future Python-version claims

The curriculum includes statements about Python 3.14 and 3.15 features such as lazy annotations, bracket-free `except`, PEP 798, PEP 810, `frozendict`, profiling additions, and 3.15 UTF-8 defaults.

These statements do not affect the 3.12/Pyodide 3.12.7 core examples, and the chapters generally label them as newer-version information. This audit did not independently verify every proposal/proposed feature against a 3.15 release, because the local runtime available to this audit did not include 3.14 or 3.15. They remain outside a confirmed defect until release documentation is checked explicitly.

## Findings requiring more investigation

- **Chapter 7:** The statement that "Newer Python releases add ... Python 3.15 adds a built-in `frozendict`" requires verification against the final 3.15 release documentation before being retained.
- **Chapter 10:** PEP 798 unpacking in comprehensions in Python 3.15 requires release-specific verification.
- **Chapter 13:** Python 3.15 explicit lazy imports (PEP 810) require release-specific verification.
- **Chapter 18:** The 3.15 profiling-package statement is descriptive and may become stale; verify the final standard-library module name/API.
- **Chapter 20:** The statement that Python 3.15 makes small venv/path changes requires a final 3.15 release comparison.
- **Chapters 1-19:** The package's many 3.14/3.15 notes may become stale if proposal status changes. Core examples should continue to be tested separately in Pyodide 0.27.3/Python 3.12.7.

## Broader technical inspection

I found no evidence of a broken core explanation in the following areas:

- Chapter 1: source -> parser -> bytecode -> evaluation pipeline and compile-time versus runtime failures.
- Chapter 2: most numeric and truth-value explanations, including floor division and float/decimal distinctions.
- Chapter 3: shallow/deep copy, aliasing, reference counting, and cyclic garbage-collection scope.
- Chapter 5: call frames, parameter binding, return, and recursion-limit caveats.
- Chapter 7: dict/set hash-table concepts and dict insertion-order guarantees.
- Chapter 9: exception propagation and context-manager cleanup, with newer 3.14 notes clearly separated.
- Chapter 10: iterator protocol and generator suspension semantics.
- Chapter 13: import/cache/sys.path concepts and namespace packages.
- Chapter 16: JSON/CSV separation and explicit JSON encoding limitations.
- Chapter 17: test coverage versus assertions and mutant test design.
- Chapter 18: logging levels, handlers, propagation, and debugger methodology.
- Chapter 19: injected CLI streams, argparse usage, exit status, and CSV handling.

This is not a guarantee that every code block or proposed solution was executed. The sample package has no local Python runtime available in this environment, and there are no stored audit logs proving execution of every harness.

## Recommended correction priorities

### Critical

No confirmed critical data-loss or security defect was found in this audit.

### High

1. Chapter 15: replace fixed temp names and document fsync/crash durability.
2. Chapter 20: remove the bit-for-bit guarantee and label/replace the dependency parser.
3. Chapter 21: implement all 2xx handling, HTTP-date `Retry-After`, and operation/total timeout clarity.
4. Chapter 12: correct the mutable `Tag` hash example.
5. Chapter 11: add a real invariant and explain `__new__`/`__init__`.

### Medium

1. Chapter 4: clarify range formulas and empty/descending ranges.
2. Chapter 6: clarify slice formulas and O(k) copy cost.
3. Chapter 14: document cp1252 undefined bytes.
4. Chapter 21: add HTTP/1.1/2/3 framing and protocol comparison.
5. Verify 3.15-only claims in Chapters 7, 10, 13, 18, and 20.

### Low

1. Chapter 8: canonicalize memoization keys or clarify call-layout semantics.

## Overall assessment

The sample curriculum has strong coverage of language fundamentals, practical exercises, and CPython-versus-language distinctions. The 21-chapter structure and central examples are largely usable, but several chapters need targeted technical correction before it should be promoted from a draft.

The highest-risk issues are the HTTP 2xx/retry implementation, atomic-file durability guidance, dependency reproducibility claims, and mutable-hash/account invariant examples. Range and slicing formulas need explicit edge-case coverage, but they are less dangerous because the surrounding chapter concepts are otherwise sound.

The report should be considered a technical audit, not a human pedagogical review or a claim that every executable harness passes.

## Inspected inventory

Exact chapter files inspected:

- `01-pyf-01-programs-and-interpreter.json`
- `02-pyf-02-values-types-expressions.json`
- `03-pyf-03-names-objects-memory.json`
- `04-pyf-04-control-flow.json`
- `05-pyf-05-functions-call-stack.json`
- `06-pyf-06-sequences.json`
- `07-pyf-07-dicts-and-sets.json`
- `08-pyf-08-scope-closures-first-class.json`
- `09-pyf-09-exceptions-context-managers.json`
- `10-pyf-10-iterators-generators.json`
- `11-pyf-11-classes-instances.json`
- `12-pyf-12-inheritance-data-model.json`
- `13-pyf-13-modules-imports-packages.json`
- `14-pyf-14-text-bytes-encodings.json`
- `15-pyf-15-files-filesystem.json`
- `16-pyf-16-json-csv.json`
- `17-pyf-17-testing.json`
- `18-pyf-18-debugging-logging.json`
- `19-pyf-19-command-line-programs.json`
- `20-pyf-20-environments-project-layout.json`
- `21-pyf-21-http-web-apis.json`
