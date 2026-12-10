# Benchmark Chapter Review Report — `benchmark-python-memory`

**Subject**: Variables, Objects, and Memory in Python (`py-bench-variables-objects-memory`)
**Current Lifecycle Status**: `draft`
**Human Pedagogical Verification**: `pending_human_review`

> **Policy Notice**: This benchmark chapter was authored strictly in `draft` state to exercise Engineering Lab's Milestone 5.1 rich content renderer and multi-type assessment engine. Technical checks have passed; human pedagogical sign-off is required before promoting beyond `draft`.

---

## 1. Technical Verification Completed

- **Schema & Package Validation**: Validates against `BookManifestSchema`, `ChapterSchema` (`contentSchemaVersion: "1.0.0"`), `ContentBlockSchema` (all 9 content block variants), and `ValidatedExerciseSchema` (`multiple-choice`, `predict-output`, `ordering`, `matching`, `fill-code`, `debugging`, `multiple-select`, `numerical`, `short-answer`, `code-challenge`).
- **Offline Diagram Assets Verified**:
  - `assets/names-objects-rebinding.svg` present and valid via `existingAssetPaths`.
  - `assets/shallow-vs-deep-aliasing.svg` present and valid via `existingAssetPaths`.
- **Reproducible Packaging**: Builds cleanly into a standalone ZIP archive extractable via `extractAndValidateCurriculumZip`.
- **Code Execution Verified**: Starter experiments, demonstration examples, debugging harness (`pyb-p6`), and mastery code challenge (`pyb-mastery`) execute cleanly against Python 3.14.

---

## 2. Educational Quality Questions Requiring Human Judgment

1. **Scope Density**: Does combining pointer binding, `id()`/`is`/`==`, CPython interning caveats, shallow vs. deep copying, and call-by-sharing into one 55-minute lesson overload foundational learners, or should *Shallow vs. Deep Copying* be split into its own subsequent chapter in production books?
2. **Mathematical Notation Level**: Is displaying `ob_refcnt` and `shallow_copy(N) = O(N_top)` helpful in Chapter 1, or better introduced gently after collections?
3. **Rubric Strictness on `pyb-a3`**: Should `short-answer` (`pyb-a3`) remain `rubric-self` for independent learners, or convert certain explanatory assessments to `human-review` when used in instructor-led cohorts?
4. **Diagram Visual Polish**: Do the monochrome SVGs clearly separate frame pointers from heap objects on narrow mobile screens (`390px`), or should box font sizes increase slightly during the visual design milestone?

---

## 3. Known Limitations

- **Pyodide vs Local Address Internals**: Browser Pyodide runs in WebAssembly (`32-bit` object IDs) while Windows CPython 3.14 runs 64-bit native pointers, and `pyodide-worker.js` fetches Pyodide runtime WASM from CDN on first execution if uncached (whereas curriculum rendering itself is 100% offline).
- **Non-Pyodide Runtime Gap**: Browser execution supports Python 3.14 (`pyodide`); bash/C/OS commands remain simulated or local-CLI verified rather than executed in a live Linux kernel container.

---

## 4. Items Flagged for Future Revision Before Any Promotion

- Evaluate splitting Exercise `pyb-p5` / Section 4 if human reviewers recommend shorter 35-minute chapters.
- Re-review `[[-5, 256]]` integer interning note phrasing against Python 3.14 minor release specifics during formal subject-matter review.
