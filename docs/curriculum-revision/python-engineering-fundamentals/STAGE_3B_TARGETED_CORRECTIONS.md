# Stage 3B Targeted Corrections: Python Engineering Fundamentals

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Reports read:** Stage 1 Technical Audit, Stage 2 Technical Corrections, and Stage 3 Pedagogical Revision  
**Correction date:** 2026-12-13

## Summary

This pass addressed the six targeted review areas without changing the 21-chapter structure or package identity. The canonical Python book, schemas, validators, application code, and learner progress were not modified.

Changed curriculum files:

- `chapters/08-pyf-08-scope-closures-first-class.json`
- `chapters/11-pyf-11-classes-instances.json`
- `chapters/12-pyf-12-inheritance-data-model.json`
- `chapters/18-pyf-18-debugging-logging.json`
- `chapters/21-pyf-21-http-web-apis.json`

The report itself is `STAGE_3B_TARGETED_CORRECTIONS.md`. No chapter, section, exercise, assessment, learning-objective, or package identity fields were edited. `npm run validate:curriculum` also refreshed its generated outputs under `dist/reports/`.

## Corrections

### Chapter 8 - Memoization with `**kwargs`

**Original problem**

The canonical key contained each bound parameter value directly. For a `**kwargs` parameter, that value is a dictionary, making the key unhashable even when every keyword value is hashable.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/08-pyf-08-scope-closures-first-class.json`

**Correction**

- The solution still binds calls with `inspect.signature(...).bind(...)` and applies defaults.
- It now detects the `VAR_KEYWORD` parameter and converts its dictionary entries to a sorted tuple before constructing the key.
- The explanation states that all effective values must be hashable and that their equality and hash must remain stable; the decorator does not recursively freeze values or create identity-based keys.
- Added regression calls to a `configure(name, **options)` function using different keyword order and positional-versus-keyword binding. The harness asserts the function executes once for equivalent effective arguments.

**Why it is correct**

The sorted tuple makes keyword order irrelevant, while parameter binding and defaults preserve equivalence across call syntax. Other unhashable effective values still produce `TypeError` at dictionary lookup.

**Verification**

The mastery solution and full harness passed in bundled Pyodide 0.27.3 / Python 3.12.7, including the repeated `**kwargs` calls and positional/keyword equivalence checks.

**Limitation**

Mutable custom objects with unstable equality/hash behavior remain unsuitable cache-key values even if they happen to be hashable.

### Chapter 11 - Account invariants

**Original problem**

The introductory Account example stored a publicly writable balance, accepted invalid initial balances, and did not reject negative or non-finite monetary inputs.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/11-pyf-11-classes-instances.json`

**Correction**

- Reworked the introductory example, not only the assessment solution.
- Uses `math.isfinite` for floating-point inputs and rejects booleans and non-numeric inputs.
- Rejects negative initial balances and zero/negative, NaN, or infinite deposits and withdrawals.
- Computes and validates a deposit's resulting balance before assigning it, rejecting overflow to infinity without changing state.
- Rejects withdrawals larger than the current balance and exposes the stored balance through a read-only `balance` property.
- Expanded the assessment prompt, explanation, and harness to cover non-finite inputs, failed-operation state preservation, read-only assignment, and an overflowing deposit.
- Clarified that `_balance` is stored in the instance while `balance` is read through the class property. The text also notes that the underscore is a Python convention, not a hard security boundary, and that real financial applications should choose an exact representation such as integer minor units or `Decimal`.

**Why it is correct**

Inputs and resulting state are validated before mutation. Failed operations preserve the previous balance, and ordinary assignment to the public `balance` property cannot replace it.

**Verification**

The introductory example and the `pyf11-q1` solution/harness passed in bundled Pyodide 0.27.3 / Python 3.12.7. Regression cases covered negative values, zero, NaN, positive and negative infinity, overdraw, read-only assignment, and a non-finite resulting balance.

**Limitation**

The exercise intentionally accepts `int` and finite `float` values for teaching; it is not a production accounting implementation.

### Chapter 12 - MRO trace, frozen dataclasses, and hashing

**Original problem**

Two separate diamond-inheritance code examples repeated the MRO demonstration. Frozen dataclass coverage did not make generated-hash requirements and nested mutability sufficiently explicit.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/12-pyf-12-inheritance-data-model.json`

**Correction**

- Removed the duplicate diamond demonstration and retained one detailed execution trace.
- The retained trace prints the MRO, entry into each method, return from each `super()` call, and the final result.
- The explanation states that each participating method must call `super()` for the chain to continue, and cooperative mixins must accept and forward compatible arguments.
- Clarified that `frozen=True` blocks field reassignment but is shallow; nested lists and dictionaries remain mutable.
- Clarified that a generated hash can still fail when a compared field is unhashable, and equality/hash-relevant state must remain stable while used as a key.
- Extended the dataclass example to mutate a list held by a frozen dataclass and show the expected `TypeError` when hashing it.

**Why it is correct**

`super()` proceeds to the next class in the runtime type's MRO rather than jumping to a source-level parent. A dataclass's generated hash hashes its fields; it cannot hash unhashable fields, and changing equality/hash state after insertion into a set or dict violates the key contract.

**Verification**

The MRO trace, dataclass example, `pyf12-q2` Tag assessment, and `pyf12-mastery` solution/harness passed in bundled Pyodide 0.27.3 / Python 3.12.7.

**Limitation**

The example's terminal `A.describe` intentionally does not call `super()` because `object` has no `describe` method. More advanced C3 edge cases remain outside this chapter.

### Chapter 18 - Python logging levels

**Original problem**

The text described the five commonly used severity levels as all standard logging levels.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/18-pyf-18-debugging-logging.json`

**Correction**

The text now distinguishes the five commonly used severity levels (`DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`) from the standard `NOTSET` constant. It also names `WARN` and `FATAL` as compatibility aliases for `WARNING` and `CRITICAL`; the glossary definition reflects this distinction.

**Why it is correct**

`NOTSET` is a standard Python logging level constant (value 0), commonly used in logger-level inheritance/configuration rather than as one of the five familiar severity categories.

**Verification**

A regression check executed in bundled Pyodide 0.27.3 / Python 3.12.7 confirmed the constants and aliases exist and `logging.NOTSET == 0`.

### Chapter 21 - Byte-oriented HTTP response validation and failure categories

**Original problem**

`validate_items(response)` treated the byte-oriented `response.body` as if it were already a parsed list and raised `TimeoutError` for HTTP 429.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/21-pyf-21-http-web-apis.json`

**Correction**

- The example now uses the documented `Response` shape (`status`, `headers`, `body: bytes`).
- For JSON-bearing success responses, it decodes UTF-8 bytes and parses JSON before checking that the resulting value is a list.
- A 204/205 response returns `None`; an unexpected empty 200 body raises `EmptyResponseError`.
- Invalid UTF-8 or JSON raises `MalformedJSONError`; valid JSON with the wrong structure raises `InvalidResponseData`.
- Authentication, authorization, rate-limit, and other HTTP-status failures use distinct exception types. `RateLimitError` is not a `TimeoutError` and retains the response's `Retry-After` header value.
- The accompanying regression checks cover a valid JSON list in bytes, an empty JSON list, 204, an unexpected empty body, malformed JSON, invalid UTF-8, structurally invalid JSON, and 401/403/429/404 classification.
- The explanation distinguishes transport failures, which occur before a `Response` exists, from HTTP response and body-validation failures.

**Why it is correct**

The code validates the decoded JSON value rather than its original byte representation. It does not confuse an empty body with a valid empty JSON list, and it keeps rate limiting separate from transport timeouts and other HTTP errors.

**Verification**

The updated response-validation example and regression checks passed in bundled Pyodide 0.27.3 / Python 3.12.7. The existing Chapter 21 retry mastery solution and full harness also passed.

**Limitation**

The validator retains the raw `Retry-After` header for retry policy; parsing delta-seconds and HTTP-date values remains the responsibility of the retry logic demonstrated separately.

### Chapter 21 - HTTP version-specific wire framing

**Original problem**

Request-line and status-line descriptions could be read as applying to all HTTP versions, and the `urlopen` mechanics description generalized textual framing.

**File changed**

`content/samples/python-engineering-fundamentals/chapters/21-pyf-21-http-web-apis.json`

**Correction**

- Scoped request-line and status-line descriptions and the displayed exchange explicitly to HTTP/1.x and HTTP/1.1.
- Stated that HTTP/2 and HTTP/3 preserve HTTP semantics but use different binary framing; HTTP/3 maps HTTP over QUIC.
- Reworded the `urlopen` explanation to say that the library handles protocol framing, identify the standard-library example as an HTTP/1.x path, and explicitly warn that `urlopen` does not imply support for every HTTP version.

**Why it is correct**

Methods, status codes, headers, and body semantics are distinct from their version-specific wire encoding. HTTP/1.x textual lines are not a universal representation.

**Verification**

The HTTP text was inspected after editing, and curriculum validation passed. No network request was used to claim live HTTP/2 or HTTP/3 interoperability; the curriculum example is an explanation of framing, not a protocol negotiation test.

## Compatibility, identifiers, and lifecycle

- All 21 chapter JSON files parsed successfully.
- The package ID and slug remain `python-engineering-fundamentals`; schema/content versions were not changed.
- The chapter sequence still matches the package manifest and module assignments.
- A package-wide check found 420 chapter, section, learning-objective, practice, and assessment identifiers with no duplicates. No identifier fields were edited in this pass.
- `npm run validate:curriculum` passed with 0 errors and 0 warnings; the validator also reported the sample package's reproducible ZIP check as passed.
- The package remains `draft`; `pedagogicalVerification` remains `pending_human_review`.
- No canonical book, unrelated chapter, application code, schema, validator, or asset was edited.
- No Git operations were performed.

## Verification results

Executed:

1. Targeted changed examples and affected exercise/mastery harnesses using bundled Pyodide 0.27.3 / Python 3.12.7:
   - Chapter 8 memoization mastery solution and regression harness.
   - Chapter 11 introductory Account example and `pyf11-q1` solution/harness.
   - Chapter 12 MRO trace, frozen-dataclass example, `pyf12-q2`, and mastery harness.
   - Chapter 18 logging-constant regression.
   - Chapter 21 response-validation regression and retry mastery harness.
2. Package parsing, identity/lifecycle, chapter order/module mapping, and ID uniqueness checks.
3. `npm run validate:curriculum`: passed, 0 errors and 0 warnings.
4. `npm test`: passed, 65 tests and 0 failures.

The curriculum validator refreshed these generated outputs:

- `dist/reports/curriculum-quality-audit.md`
- `dist/reports/curriculum-quality-report.json`

## Remaining review requirements

- Human pedagogical review remains pending; this correction pass does not promote or approve the draft.
- The Account exercise is instructional, not an accounting library; exact decimal/currency handling is deliberately left to a production-design lesson.
- The HTTP retry mastery covers retry decisions in a scripted transport. The content does not claim live HTTP/2 or HTTP/3 support or interoperability.
