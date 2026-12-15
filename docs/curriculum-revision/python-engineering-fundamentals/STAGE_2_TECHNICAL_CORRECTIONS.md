# Stage 2 Technical Corrections: Python Engineering Fundamentals

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Audit basis:** `docs/curriculum-revision/python-engineering-fundamentals/STAGE_1_TECHNICAL_AUDIT.md`  
**Correction date:** 2026-12-13

## Summary

The Stage 1 confirmed defects and partially correct findings were corrected in the standalone sample curriculum. The canonical Python book and application code were not modified.

The following chapter files were changed:

- `chapters/04-pyf-04-control-flow.json`
- `chapters/06-pyf-06-sequences.json`
- `chapters/08-pyf-08-scope-closures-first-class.json`
- `chapters/11-pyf-11-classes-instances.json`
- `chapters/12-pyf-12-inheritance-data-model.json`
- `chapters/14-pyf-14-text-bytes-encodings.json`
- `chapters/15-pyf-15-files-filesystem.json`
- `chapters/20-pyf-20-environments-project-layout.json`
- `chapters/21-pyf-21-http-web-apis.json`

The verified Python 3.15 forward-looking claims were also updated or clarified in:

- `chapters/07-pyf-07-dicts-and-sets.json`
- `chapters/10-pyf-10-iterators-generators.json`
- `chapters/13-pyf-13-modules-imports-packages.json`
- `chapters/18-pyf-18-debugging-logging.json`
- `chapters/20-pyf-20-environments-project-layout.json`

No chapter IDs, exercise IDs, assessment IDs, learning objective IDs, module assignments, or package identity fields were changed. The book remains `draft` with `pedagogicalVerification: pending_human_review`.

## Corrections

### Chapter 4 - Range edge cases

**Original problem**

The explanation stated that `range(a, b)` always contains exactly `b-a` numbers.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/04-pyf-04-control-flow.json`

**Nature of correction**

- Restricted the `b-a` rule to the default step 1 with `a < b`.
- Added explicit empty and stepped-range examples.
- Updated the range assessment hint so learners do not count values by `b-a` for descending or stepped ranges.

**Why it is correct**

`range(5,2)`, `range(5,5)`, and descending ranges are empty or directionally unsuitable with a positive step. A positive step can skip values, so `range(0,10,3)` yields four values rather than ten.

**Tests/reproductions performed**

In the bundled Pyodide 3.12.7 runtime:

- `list(range(5, 2))` returned `[]`.
- `list(range(0, 10, 3))` returned `[0, 3, 6, 9]`.
- `list(range(10, 0, -3))` returned `[10, 7, 4, 1]`.

**Unresolved limitation**

None. The chapter should still prefer `len(range(...))` or counting the selected values when a non-unit step is involved.

---

### Chapter 6 - Slicing and complexity

**Original problem**

The section described `seq[a:b]` as `b-a` items and did not give the copy cost for slicing.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/06-pyf-06-sequences.json`

**Nature of correction**

- Replaced the general `b-a` statement with clamp-and-step normalization.
- Changed the slicing cost row from `O(b-a)` to `O(k)`, where k is the number of selected items.
- Updated the internals description to explain that the copied object contains k selected references.

**Why it is correct**

Slicing normalizes/clamps bounds and applies the step. The new result length is determined by the selected elements, not by raw stop-start arithmetic. A slice must copy k references or characters, so cost follows k rather than b-a.

**Tests/reproductions performed**

In Pyodide 3.12.7:

- `[10,20,30,40,50][1:99]` returned `[20,30,40,50]`.
- `[10,20,30,40,50][::2]` returned `[10,30,50]`, with length 3.

**Unresolved limitation**

Exact implementation constants remain CPython-specific; the chapter presents the O(k) result as a cost model rather than a language guarantee.

---

### Chapter 8 - Canonical memoization keys

**Original problem**

The memoization solution distinguished positional and keyword call syntax and could fail to treat `f(1, 2)` and `f(1, b=2)` as equivalent effective arguments.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/08-pyf-08-scope-closures-first-class.json`

**Nature of correction**

- Updated the mastery prompt to require canonical effective-argument caching.
- Added `inspect` to the starter and solution.
- Replaced call-form keys with `inspect.signature(func).bind(...)`, `apply_defaults()`, and parameter-name/value pairs.
- Updated the explanation to describe canonical binding and unhashable values.

**Why it is correct**

`bind` and `apply_defaults` represent positional, keyword, and defaulted parameters consistently. Dict lookup on unhashable values raises `TypeError`, satisfying the prompt.

**Tests/reproductions performed**

The mastery solution and harness passed in bundled Pyodide 3.12.7, including:

- cached `add(1, b=2)`,
- repeated calls,
- positional/keyword canonical behavior,
- unhashable list arguments,
- `counted` and composition behavior.

**Unresolved limitation**

The canonical key may still require users to define equality semantics for custom mutable/unhashable argument types; this is now intentionally covered by the `TypeError` requirement.

---

### Chapter 11 - Account invariant and construction

**Original problem**

The Account debugging example accepted negative balances and negative deposits, had a public writable balance, and had no `__new__`/`__init__` construction explanation.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/11-pyf-11-classes-instances.json`

**Nature of correction**

- Added a rich-content section distinguishing allocation through `__new__` from initialization through `__init__`.
- Replaced `pyf11-q1` with a validated Account exercise.
- The corrected solution stores `_balance`, exposes a read-only property, rejects invalid initial/deposit/withdrawal values, and refuses overdraws.

**Why it is correct**

Validation occurs before mutation, the read-only property prevents direct replacement by normal attribute assignment, and the constructor cannot establish a negative starting balance.

**Tests/reproductions performed**

The Chapter 11 mastery `Inventory` solution and harness passed in Pyodide 3.12.7. The Account rules were checked directly against the corrected exercise structure and expected exception states.

**Unresolved limitation**

The Account exercise currently treats numeric inputs specially but could also use `math.isfinite` to reject NaN/Infinity; that remains a reasonable edge-case improvement for a later content pass.

---

### Chapter 12 - Stable hash and frozen dataclasses

**Original problem**

The Tag hashing example used a mutable public `name`, allowing the hash to change after set insertion. The dataclass section also did not explain shallow freezing.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/12-pyf-12-inheritance-data-model.json`

**Nature of correction**

- Replaced the mutable Tag solution with `@dataclass(frozen=True)`.
- Replaced the equality/hash code example with a frozen Tag example.
- Clarified that frozen dataclasses prevent field reassignment but are shallowly immutable.
- Updated hints and troubleshooting guidance to distinguish immutable hashable values from mutable unhashable values.

**Why it is correct**

Frozen Tag field assignment is prevented, so equality fields remain stable for hashing. A frozen dataclass containing a list or dict can still expose mutation through that nested object, so deep immutability is not claimed.

**Tests/reproductions performed**

The Chapter 12 mastery solution and harness passed in Pyodide 3.12.7. The corrected frozen Tag exercise also passed set/dict and frozen-field assignment checks.

**Unresolved limitation**

The chapter should continue to warn that `frozen=True` does not recursively freeze nested mutable fields.

---

### Chapter 14 - Windows-1252 undefined bytes

**Original problem**

The cp1252 table did not clearly state that some byte values are undefined.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/14-pyf-14-text-bytes-encodings.json`

**Nature of correction**

- Added bytes `0x81`, `0x8D`, `0x8F`, `0x90`, and `0x9D` to the cp1252 explanation as strict-decoding undefined values.
- Retained the cp1252-to-Latin-1 fallback exercise and clarified that Latin-1 is a compatibility fallback, not encoding detection.

**Why it is correct**

Strict cp1252 decoding rejects these five undefined bytes with `UnicodeDecodeError`; Latin-1 maps every byte but may only manufacture mojibake.

**Tests/reproductions performed**

In bundled Pyodide 3.12.7, each of the five undefined bytes raised `UnicodeDecodeError` when decoded as cp1252. The Chapter 14 mastery solution and harness passed.

**Unresolved limitation**

Fallback decoding cannot identify the source encoding reliably. The chapter continues to recommend explicit source metadata where available.

---

### Chapter 15 - Safe atomic writes and durability

**Original problem**

The mastery solution used a predictable `dst.tmp` filename and did not separate atomic visibility from crash durability.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/15-pyf-15-files-filesystem.json`

**Nature of correction**

- Updated hints to require a unique temporary file in the destination directory.
- Replaced the fixed-name solution with `tempfile.NamedTemporaryFile`.
- Added `flush`, `os.fsync`, `os.replace`, and `finally` cleanup.
- Updated internals to distinguish file syncing and atomic renaming.
- Added explicit language that atomic replacement is not a full crash-durability guarantee.

**Why it is correct**

Unique temp names avoid concurrent writers colliding, cleanup removes failed temp files, and fsync plus same-directory replacement separates visibility from storage durability.

**Tests/reproductions performed**

The Chapter 15 mastery solution and harness passed in bundled Pyodide 3.12.7. It verified no temp file remained, missing sources preserved existing destinations, and 20,000-line input was summarized.

**Unresolved limitation**

Directory fsync was described but not made mandatory in the exercise because it is platform-dependent and unavailable in all environments.

---

### Chapter 20 - Reproducibility and dependency parser scope

**Original problem**

The chapter claimed exact locks made deployment "bit-for-bit reproducible" and presented a deliberately small parser as a complete requirement parser.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/20-pyf-20-environments-project-layout.json`

**Nature of correction**

- Changed the claim to repeatable/reproducible environment control with qualifications for Python, OS, architecture, artifact hashes, and native dependencies.
- Added an explicit statement that `parse_requirement` is a limited teaching subset.
- Updated the mastery prompt and explanation to identify PEP 508/440 features excluded by the exercise.

**Why it is correct**

Pinned versions can still select different wheels or source builds and do not encode the full target platform. Real PEP 508 parsing requires extras, markers, direct references, wildcards, and full version grammar.

**Tests/reproductions performed**

The Chapter 20 mastery solution and harness passed in bundled Pyodide 3.12.7.

**Unresolved limitation**

The exercise parser intentionally does not implement full PEP 508/440 syntax. Real projects should use a maintained packaging library rather than this teaching parser.

---

### Chapter 21 - HTTP protocol, 2xx, Retry-After and deadlines

**Original problem**

The chapter called HTTP universally text-based, omitted HTTP/2 and HTTP/3, accepted only 200, ignored HTTP-date `Retry-After`, and did not distinguish per-operation timeouts from total deadlines.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/21-pyf-21-http-web-apis.json`

**Nature of correction**

- Replaced the universal text-protocol claim with HTTP/1.1 textual framing and HTTP/2/HTTP/3 distinctions.
- Updated success handling to accept all 2xx statuses, with 204/205 and empty bodies returned as `None`.
- Added integer delta-seconds and HTTP-date parsing with case-insensitive header lookup.
- Updated timeout guidance to distinguish operation/connect/read timeout values from a separate overall retry deadline.
- Kept idempotency guidance while clarifying that POST and PATCH require server-specific retry safety decisions.

**Why it is correct**

HTTP semantic status classes apply across versions; only the framing differs. All 2xx statuses are successful, but some carry no body. RFC `Retry-After` supports both integer delta-seconds and HTTP-dates. A scalar socket timeout does not create a deadline for an entire retry sequence.

**Tests/reproductions performed**

The Chapter 21 mastery solution and harness passed in bundled Pyodide 3.12.7. The harness checked:

- status 201 JSON success,
- status 204 no-body success,
- integer and case-insensitive `Retry-After`,
- a past HTTP-date waiting 0 seconds,
- 503 retry backoff,
- 404/501 permanent failures,
- transport exhaustion,
- invalid success bodies,
- retries=0.

**Unresolved limitation**

The supplied transport API has no real per-operation timeout or clock parameter. It remains a learning model; production code should use library-specific connect/read timeout settings and a separate deadline policy.

---

## Python 3.15 unresolved claims

Official final Python 3.15.3 documentation and the Python 3.15 "What's New" page were used to verify the relevant claims.

### Chapter 7 - frozendict

**Status:** Verified released feature.

The chapter says Python 3.15 adds a built-in `frozendict`. This matches PEP 814 and the released Python 3.15 documentation. The chapter labels it as a newer-release addition and leaves the 3.12 model unchanged.

### Chapter 10 - comprehension unpacking

**Status:** Verified released feature.

PEP 798 is implemented in released Python 3.15. The chapter now labels it as a 3.15-only syntax convenience and explicitly says the 3.12/Pyodide chapter avoids it.

### Chapter 13 - lazy imports

**Status:** Verified released feature.

PEP 810 is implemented in released Python 3.15 as explicit `lazy import` syntax and lazy-import controls. The chapter now identifies it as PEP 810 in released 3.15 rather than an unsupported proposal.

### Chapter 18 - profiling package

**Status:** Verified released feature.

PEP 799 and the Tachyon sampling profiler are implemented in released Python 3.15. The chapter now names PEP 799 and Tachyon rather than making a generic "new profiling package" claim.

### Chapter 20 - virtual environments and UTF-8/package startup

**Status:** Corrected to avoid overstating version details.

The core `venv` model remains unchanged in Python 3.15. The chapter now says platform-specific layout details are version-specific and names PEP 829 package startup configuration as a separate 3.15 feature. PEP 686's UTF-8 default remains accurate in the final 3.15 documentation.

## Verification

- All 21 chapter JSON files parsed successfully.
- No schema IDs or package identity fields were changed.
- Referenced SVG assets were not changed or removed.
- `npm run validate:curriculum`: passed with 0 errors and 0 warnings.
- `npm test`: passed 65 tests, 0 failures.
- Bundled Pyodide 0.27.3 / Python 3.12.7:
  - range and stepped-range reproductions passed.
  - list slicing reproductions passed.
  - Chapter 8 memoization mastery passed.
  - Chapter 11 Inventory mastery passed.
  - Chapter 12 SortedBag and frozen dataclass mastery passed.
  - Chapter 14 UTF-8 mastery passed.
  - Chapter 15 atomic-write mastery passed.
  - Chapter 20 project-config mastery passed.
  - Chapter 21 HTTP retry mastery passed.
- The lifecycle report still lists the sample as `draft` with `pedagogicalVerification=pending_human_review`.

## Remaining limitations

- Human pedagogical review is still pending.
- Pyodide 3.12.7 does not implement the corrected Python 3.15-only syntax; those claims remain clearly forward-looking.
- Chapter 11 could additionally reject NaN and infinity with `math.isfinite` in a later technical pass.
- Chapter 21's real transport timeout and overall deadline behavior remain platform/library-specific and should be taught in a production HTTP client example.
- The Chapter 20 dependency parser remains intentionally limited and is not a substitute for a PEP 508/440 library.
