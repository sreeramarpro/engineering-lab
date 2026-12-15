# Batch 3 Corrections: Chapters 14, 15, 16, 19 and 20

**Scope:** `content/samples/python-engineering-fundamentals/`  
**Status:** Technical corrections complete; human pedagogical review remains pending.

## Files modified

- `content/samples/python-engineering-fundamentals/chapters/14-pyf-14-text-bytes-encodings.json`
- `content/samples/python-engineering-fundamentals/chapters/15-pyf-15-files-filesystem.json`
- `content/samples/python-engineering-fundamentals/chapters/16-pyf-16-json-csv.json`
- `content/samples/python-engineering-fundamentals/chapters/19-pyf-19-command-line-programs.json`
- `content/samples/python-engineering-fundamentals/chapters/20-pyf-20-environments-project-layout.json`
- `docs/curriculum-revision/python-engineering-fundamentals/BATCH_3_CHAPTERS_14_15_16_19_20_CORRECTIONS.md`

## Changes

### Chapter 14

- Added a runnable combining-mark/grapheme-cluster example showing that `len()` counts code points and that grapheme segmentation is separate from string length.
- Strengthened encoding detection: successful decoding is not proof that the guessed encoding was correct; Latin-1 accepts every byte value and therefore needs contextual evidence.
- Expanded UTF-8 mastery hints with code-point ranges, byte-continuation construction, sequence-length validation, overlong encoding, and surrogate checks.
- Preserved strict UTF-8 and CP1252/Latin-1 fallback behavior.

### Chapter 15

- Replaced the predictable `path.name + ".tmp"` atomic-write pattern with `NamedTemporaryFile` in the destination directory and a unique suffix.
- Updated the atomic-write example to flush, call `fsync`, replace with `os.replace`, and delete the temporary file on an exception.
- Added explicit distinctions between atomic visibility and crash durability, and between Python buffering, operating-system buffering, and durable storage.
- Made the buffering experiment explicitly prediction-oriented.
- Clarified generator file ownership, early-stop cleanup, and deterministic `close()`/`with` patterns.
- Added a script/project-relative data-path example and continued to explain why process-relative paths can differ by working directory.

### Chapter 16

- Added an explicit bytes → decode → parse → validate → normalize → use pipeline.
- Added a practical JSON Lines example that demonstrates incremental one-record-per-line processing.
- Clarified logical CSV records versus physical lines and the usefulness of logical record numbering for embedded newline fields.
- Explicitly described the email rule as a simplified application-level rule rather than full email-standard validation.
- Preserved existing BOM, quoting, round-trip, and row-validation content.

### Chapter 19

- Added `shlex.split()` clarification: shell-like tokenization only, with no shell execution or variable, pipe, redirection, glob, or substitution processing.
- Added `BrokenPipeError` guidance for a consumer that exits early from a Unix-style pipeline, with platform limitations and clean exit behavior.
- Clarified usage errors, runtime failures, success, and nonzero status conventions without imposing one universal application-specific mapping.

### Chapter 20

- Added realistic VS Code interpreter troubleshooting, including selecting the interpreter, checking `sys.executable`, checking the integrated-terminal interpreter, and comparing pip location.
- Added application-versus-library dependency strategy: complete locked environments for deployed applications, compatible declarations for reusable libraries.
- Added `pyf20-p3`, a project-layout review exercise with clear, predictable acceptance criteria.
- Expanded the capstone with milestone-level work and completed-project acceptance criteria.

## Identifier and asset impact

- Existing chapter, section, exercise, assessment, mastery, and asset identifiers were preserved.
- One new practice exercise ID was added: `pyf20-p3`.
- No asset references or asset files changed.

## Verification

All 21 chapter JSON files were rechecked.

### Executed in bundled Pyodide 0.27.3 / Python 3.12.7

- Chapter 14 grapheme-cluster demonstration and UTF-8 mastery harness.
- Chapter 15 atomic replacement example and Chapter 15 mastery harness.
- Atomic-write success, temporary-write failure cleanup, and replacement-failure destination preservation.
- Chapter 16 bytes pipeline, JSON Lines example, malformed-versus-structural JSON, embedded CSV newline, and Chapter 16 mastery harness.
- Chapter 19 `shlex.split()` shell-expansion boundaries and Chapter 19 mastery harness.
- Chapter 20 project-layout review practice and Chapter 20 mastery harness.

### Project checks

- `npm run validate:curriculum` — passed with 0 errors and 0 warnings; all 8 books passed technical validation and reproducible ZIP checks.
- `npm test` — passed 65 tests, 0 failures.

The package remains `python-engineering-fundamentals`, `draft`, with `pedagogicalVerification: pending_human_review`.

No canonical curriculum, application code, schemas, validators, build scripts, unrelated chapters, or Git operations were changed.
