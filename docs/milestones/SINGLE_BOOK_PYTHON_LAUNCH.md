# Engineering Lab — Single-Book Python Launch Baseline

**Date:** 2026-12-15  
**Status:** Verified single-book baseline (`Python Fundamentals: Engineering Edition`)

---

## 1. Canonical Active Python Book

- **Book ID:** `python`
- **Slug:** `python-programming`
- **Title:** `Python Fundamentals: Engineering Edition`
- **Version:** `1.0.0` (`schemaVersion: "1.0.0"`)
- **Location:** `content/books/python-fundamentals/`
- **Estimated Study Time:** `49` hours (`3,030` chapter minutes across 21 chapters)
- **Lifecycle Status:** `draft` (`pedagogicalVerification: "pending_human_review"`)
- **Chapters:** 21 chapters in exact sequence `pyf-01` through `pyf-21` (`01-pyf-01-programs-and-interpreter.json` through `21-pyf-21-http-web-apis.json`).
- **Assets:** 21 chapter SVG diagrams in `content/books/python-fundamentals/assets/` (`pyf-01-...svg` through `pyf-21-...svg`), all verified present and referenced.
- **Capstone:** `content/books/python-fundamentals/projects/capstone-personal-data-collector.json` (`8` milestones `m1`–`m8`), with zero dependencies on offline books.
- **Metadata Consistency:** `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json` all use `"bookId": "python"` (or `"id": "python"`).

### Replacement Verification

- Inspected all 21 chapters in `content/books/python-fundamentals/chapters/`: zero `py-*` chapter IDs or legacy Python content remain.
- Previous Python book (`Python Fundamentals`, `2.0.0`, 21 `py-*` chapters) remains preserved in `content/archive/python-fundamentals-backup/`.

---

## 2. Offline Books (Preserved for Future Redevelopment)

The following four books were removed from active discovery, pack registration, generated bundles, catalog output, and ZIP distribution while preserving all source files, chapters, assets, exercises, assessments, mastery challenges, and cross-book prerequisite metadata:

1. **Computer Science** (`cs`) → `content/archive/computer-science-fundamentals/`
2. **Linux** (`linux`) → `content/archive/linux-fundamentals/`
3. **Git & GitHub** (`git`) → `content/archive/git-and-github/`
4. **Networking** (`networking`) → `content/archive/networking-fundamentals/`

---

## 3. Pack, Catalog, Bundle, and Sample Updates

- **`content/packs/programming-foundations/pack.json`:** Updated `books` to contain only `python` (`order: 1`, `^1.0.0`) and updated `learningPath` to cover Weeks 1–5 (`pyf-01`–`pyf-21`) plus Week 6 (Personal Data Collector capstone).
- **`content/generated/bundle.ts` & `content/generated/assets.ts`:** Rebuilt so `BUILTIN_PACK_BUNDLES_RAW` and `BUILTIN_BOOK_ASSETS_RAW` bundle only `python` and its 21 SVG assets.
- **`scripts/build-catalog.ts`:** Restricted `SUBJECT_DEFS` to `programming` (`['python']`) and cleaned stale catalog/download artifacts for `linux`, `git`, `networking`, and `cs`.
- **`content/catalog/` & `public/downloads/`:** Now expose only `programming-foundations` (pack), `python` (book), `programming` (subject), `programming-foundations-1.0.0.zip`, and `python-programming-1.0.0.zip`.
- **`content/samples/authoring-sample-book/`:** Removed unresolved `networking` / `net-04-http-methods-status` references so sample validation passes cleanly against the active single-book workspace.
- **Cross-Book Relationships:** None of `pyf-01`–`pyf-21` or the capstone depend on `linux`, `git`, `networking`, or `cs`. The archived four books retain their `pyf-*` prerequisite/related-chapter links intact for future redevelopment.

---

## 4. Verification Results

- `npm run validate:curriculum`: **Passed** (`3/3` active/sample books passed technical validation; `0 error(s), 1 warning(s)` — the 1 warning is the pre-existing `INVALID_CHAPTER_REF` for `py-01-variables-types` in the unmodified `content/samples/benchmark-python-memory/` fixture).
- `npm run typecheck`: **Passed** (`tsc --noEmit`, 0 errors).
- `npm run lint`: **Passed** (`eslint .`, 0 errors, 0 warnings).
- `npm test`: **Passed** (`65/65` tests passed, 0 failed, 0 skipped).
- `npm run build:packages` & `npm run build:catalog`: **Passed** (1 standalone book ZIP + 1 pack ZIP verified with SHA-256 checksums).
- `npm run build`: **Passed** (Next.js 16.5.1 production build; 34/34 static pages including 21 `/lessons/pyf-*` routes).

---

## 5. Remaining Limitations

- **Lifecycle / Human Review:** `python` and `programming-foundations` remain `draft` with `pedagogicalVerification: "pending_human_review"` and are intentionally blocked from strict public catalog publishing until human sign-off.
- **Returning Browser IndexedDB:** Existing browser IndexedDB records from prior sessions are not destructively wiped; newly initialized browsers and rebuilt catalog/bookshelf views expose only `python`.
- **Benchmark Fixture Warning:** `content/samples/benchmark-python-memory/` retains 1 pre-existing warning (`py-01-variables-types` in `relatedChapters`) because the benchmark fixture was left unmodified.
