# Stage 3 Pedagogical Revision: Python Engineering Fundamentals

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Reports read:** Stage 1 technical audit and Stage 2 technical corrections  
**Revision date:** 2026-12-13

## Summary

Stage 3 revised the curriculum's teaching depth rather than expanding it indiscriminately. The highest-priority chapters were strengthened with worked execution traces, consequences, mistakes, debugging paths, and realistic engineering decisions.

Revised chapters:

- Chapter 8: Scope, Closures and Functions
- Chapter 11: Classes and Instances
- Chapter 12: Inheritance and Data Model
- Chapter 17: Testing
- Chapter 18: Debugging and Logging
- Chapter 21: HTTP and Web APIs

The remaining chapters were intentionally left unchanged in this stage unless a later Stage 2 technical correction already affected them.

## Chapters revised

### Chapter 8 - Scope, Closures and Functions

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/08-pyf-08-scope-closures-first-class.json`

**What improved**

- Added a worked trace of Local -> Enclosing -> Global -> Built-in lookup.
- Added a separate `global`/`nonlocal` worked example that makes their binding targets explicit.
- Existing closure, late-binding, mutable-default, decorator, and `functools.wraps` material remains in place and now follows a clearer name-resolution progression.
- Updated the memoization mastery hints to describe signature binding and canonical effective arguments.

**New worked examples**

- A nested `total` lookup that proves the nearest enclosing binding is used before the module binding.
- A module `global` rebinding example and an enclosing `nonlocal` counter.

**Exercise changes**

- Preserved exercise IDs.
- Updated `pyf08-mastery` hints:
  - Use `inspect.signature(...).bind(...)`.
  - Apply defaults before constructing the canonical key.
  - Store parameter names and values in a hashable representation.
  - Preserve metadata and compose decorators in either order.

**Acceptance criteria**

The existing `pyf08-mastery` harness remains the acceptance test. It now has clearer hints aligned with canonical argument binding.

**Remaining limitation**

Custom mutable argument types may require explicit equality and hashing semantics that go beyond this introductory chapter.

---

### Chapter 11 - Classes and Instances

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/11-pyf-11-classes-instances.json`

**What improved**

- Added a step-by-step bound-method and attribute-lookup example.
- Distinguished instance state from class state explicitly.
- Added a concrete trace showing separate instance dictionaries and a shared class attribute.
- Existing construction, properties, invariant, and classmethod content remains intact.

**New worked examples**

- `Counter.bump()` demonstrates that `self` binds to the particular instance and that instance assignments shadow class attributes.
- The example shows `left.__dict__`, `right.__dict__`, and `Counter.step` as separate views of state.

**Exercise changes**

No existing exercise or assessment ID changed. The Chapter 11 Account assessment and Inventory mastery continue to test validation and invariant preservation.

**Remaining limitation**

Multiple inheritance and descriptors are deliberately deferred so this chapter remains centered on ordinary class construction and attribute lookup.

---

### Chapter 12 - Inheritance and Data Model

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/12-pyf-12-inheritance-data-model.json`

**What improved**

- Added a direct MRO execution trace for D(B,C).
- Added a composition-versus-inheritance decision explanation before special methods.
- Strengthened the distinction between substitutable inheritance and replaceable collaborators.
- Existing super(), diamond inheritance, duck typing, container protocols, context managers, dataclasses, and hash content are preserved.

**New worked examples**

- D/B/C/A cooperative `super().describe()` execution.
- A `Writer` injected into `Service` as a composition example.

**Exercise changes**

No exercise or assessment ID changed. Existing `pyf12-p3`, `pyf12-q1`, `pyf12-q2`, and `pyf12-mastery` now appear after a clearer MRO-to-special-method progression.

**Remaining limitation**

Metaclass internals and advanced C3 edge cases remain intentionally outside this introductory chapter.

---

### Chapter 17 - Testing

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/17-pyf-17-testing.json`

**What improved**

- Added an explicit unit-test, module-boundary-test, and integration-test distinction.
- Added a worked `io.StringIO` module-boundary test.
- Added guidance for fixtures, dependency injection, mocks, and output/state assertions.
- Existing unittest, boundary, I/O, coverage, mutation, and test-driven loop material remains intact.

**New worked examples**

- `FileParser.parse(stream)` tested through an in-memory text stream.
- A callout distinguishes fixtures, dependency injection, mocks, and test doubles.

**Exercise changes**

- Preserved `pyf17-p1`, `pyf17-p2`, `pyf17-p3`, all assessment IDs, and mastery ID.
- Updated `pyf17-p2` hints to emphasize the clock as an input and boundary values at exactly TTL and TTL+1.

**Acceptance criteria**

Existing `pyf17-mastery` acceptance criteria remain unchanged:

- At least six test cases,
- correct implementation cases pass,
- each supplied mutant fails,
- boundary and equivalence classes are represented.

**Remaining limitation**

The chapter introduces mocking but does not cover every framework-specific mock feature.

---

### Chapter 18 - Debugging and Logging

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/18-pyf-18-debugging-logging.json`

**What improved**

- Added a realistic intermittent-failure investigation workflow.
- Made the distinction between a local reproducible debugger investigation and durable production logging explicit.
- Preserved traceback, pdb, logging levels, logger hierarchy, and exception logging.

**New worked examples**

- A deterministic third-attempt `TimeoutError` reproduction with chronological output.
- A callout explaining what to remove or retain after debugging:
  - remove ad-hoc prints and breakpoints from production patches,
  - retain structured event evidence,
  - avoid secrets and whole payloads,
  - use correlation ids across module boundaries.

**Exercise changes**

- Preserved all Chapter 18 exercise and assessment IDs.
- Updated `pyf18-mastery` hints to start with the smallest failing input, isolate the first state mismatch, and use logger level/name/exception records consistently.

**Remaining limitation**

Real distributed tracing and production observability platforms are outside this chapter.

---

### Chapter 21 - HTTP and Web APIs

**Files changed**

- `content/samples/python-engineering-fundamentals/chapters/21-pyf-21-http-web-apis.json`

**What improved**

- Added authentication and authorization concepts:
  - 401 for missing or invalid credentials,
  - 403 for insufficient scope,
  - 429 for rate limiting,
  - never place bearer credentials in URLs or logs.
- Added response validation as a separate engineering responsibility.
- Strengthened pagination as a state machine and distinguished server pagination from client retry state.
- Preserved URL, status, timeout, retry, idempotency, and transport-injection concepts.

**New worked examples**

- `validate_items(response)` classifies authentication, authorization, rate-limit, success, and malformed-body cases.
- Existing HTTP retry code now follows all 2xx and no-body rules.

**Exercise changes**

- Preserved all Chapter 21 exercise, assessment, and mastery IDs.
- Updated `pyf21-q1` hints to emphasize uncertain server state after a timeout and method/server-contract idempotency.
- Existing `pyf21-mastery` prompt already includes all 2xx, delta-seconds and HTTP-date, retry bounds, and no-sleep-after-final-failure rules.

**Changed acceptance criteria**

- 201 JSON success is accepted.
- 204/205 and empty bodies return `None`.
- Invalid JSON on a successful status raises `BadResponse` without retry.
- A past HTTP-date `Retry-After` is clamped to a zero-second wait.
- These rules are covered by the Chapter 21 mastery harness.

**Remaining limitation**

The chapter demonstrates HTTP semantics and injected transport behavior. It does not attempt to teach every OAuth2/OpenID Connect flow or vendor-specific SDK.

## Other chapters

The following chapters were intentionally left unchanged in Stage 3 because they already provided an appropriate level for this pass:

- Chapter 1: Programs and the Interpreter
- Chapter 2: Values, Types and Expressions
- Chapter 3: Names, Objects and Memory
- Chapter 4: Decisions and Loops
- Chapter 5: Functions and the Call Stack
- Chapter 6: Sequences
- Chapter 7: Dicts and Sets
- Chapter 9: Exceptions and Context Managers
- Chapter 10: Iterators and Generators
- Chapter 13: Modules, Imports and Packages
- Chapter 14: Text, Bytes and Encodings
- Chapter 15: Files and the Filesystem
- Chapter 16: JSON and CSV
- Chapter 19: Command-Line Programs
- Chapter 20: Environments, Dependencies and Project Layout

These chapters were inspected for placement and consistency, but no broader rewrite was added merely to increase length.

## Estimated study time

Estimated study time was increased for the six revised chapters:

- Chapter 8: 150 -> 165 minutes
- Chapter 11: 150 -> 165 minutes
- Chapter 12: 150 -> 165 minutes
- Chapter 17: 150 -> 165 minutes
- Chapter 18: 120 -> 135 minutes
- Chapter 21: 150 -> 165 minutes

The additional 15 minutes in Chapters 8, 11, 12, 17, and 21, and 15 minutes in Chapter 18, account for one or more worked traces and an extra learner reflection step. It does not imply a new assessment section or wholesale chapter expansion.

## Verification

- All 21 revised-source chapters parsed as JSON.
- New worked examples executed in bundled Pyodide 0.27.3 / Python 3.12.7:
  - Chapter 8 scope trace,
  - Chapter 11 bound-method lookup,
  - Chapter 12 MRO and composition,
  - Chapter 17 module-boundary test,
  - Chapter 18 intermittent-failure reproduction,
  - six priority-chapter mastery solutions.
- `npm run validate:curriculum` passed with 0 errors and 0 warnings.
- `npm test` passed 65 tests, 0 failures.
- Assets and chapter IDs remain unchanged.
- The book remains `draft` with `pedagogicalVerification=pending_human_review`.

## Remaining depth limitations

- Human pedagogical review is still required.
- Chapters 8 and 12 introduce advanced ideas but do not attempt full language-runtime internals.
- Chapter 17 stops before framework-specific fixtures and integration infrastructure.
- Chapter 18 does not teach a vendor-specific production observability stack.
- Chapter 21 does not teach a complete OAuth/OpenID provider integration or HTTP/2 and HTTP/3 client implementation details.
