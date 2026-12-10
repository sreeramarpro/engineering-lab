# Python Fundamentals — Existing Content Migration Plan

> **Status: DRAFT planning artifact.**
> **Critical limitation — read first.** The supplied project documents describe the platform but **do not contain the legacy Python book's chapter list, chapter IDs, `book.json`, `curriculum-map.json`, or the benchmark chapter's JSON**. They give only: (a) the Phase 1 books include `python` (`PRODUCTION_WORKFLOW.md` §3); (b) a benchmark fixture exists at `content/samples/benchmark-python-memory/` (`CONTENT_FORMAT_SPEC.md` §5); (c) its title is "Variables, Objects, and Memory in Python"; (d) legacy Phase 1 books are `draft` / `pending_human_review`.
> Consequently this plan **cannot honestly say which legacy lesson maps to which new chapter.** It supplies (1) the constraints that any mapping must respect, (2) an inventory procedure, (3) a decision rubric, (4) the target slots each legacy item will be tested against, and (5) the open questions. No legacy content is to be discarded, renamed or overwritten on the basis of this document.

---

## 1. What is known versus unknown

| Item | Status |
|---|---|
| Legacy book exists with `id: "python"` | Known (Phase 1 audit) |
| Legacy lifecycle: `draft`, human verification pending | Known |
| Legacy chapter IDs, order, count, titles, `contentVersion` | **Unknown** |
| Legacy chapter format (legacy string fields only vs `contentBlocks`) | **Unknown** — likely mixed; the platform supports both |
| Benchmark chapter: ID, `bookId`, prerequisites, section structure, assessment mix | **Unknown** (only its title and fixture location) |
| Whether the benchmark is also a chapter *inside* the legacy book | **Unknown** — it lives under `content/samples/`, suggesting a standalone fixture |
| Whether other Phase 1 books reference `python` or its chapter IDs in `prerequisites` / `externalPrerequisites` | **Unknown** |
| Whether learners' stored progress/notes/bookmarks key on legacy chapter IDs | Known: **yes** (`CONTENT_FORMAT_SPEC.md` §2 — progress persists by `chapter.id`) |
| Whether the platform supports removing a chapter ID from a book already installed | **Unknown** |

---

## 2. Inventory procedure (do this before any mapping)

Run against the repository, read-only, and attach the result to the architecture review:

1. List `content/books/python/` (or the actual directory): `book.json`, `curriculum-map.json`, every `chapters/NN-*.json`, `glossary.json`, `references.json`, `quality-report.json`, `assets/`.
2. For **each legacy chapter** record: `id`, `slug`, `order`, `week`, `title`, `estimatedMinutes`, `prerequisites`, `learningObjectives[].id`, practice/question/mastery IDs and kinds, `experiment.runtime`, whether `contentBlocks` exist, asset count, and `lifecycleStatus`.
3. Record all **inbound references**: other books' `prerequisites`, `externalPrerequisites`, `relatedChapters`, glossary `relatedLessonId`, `references[].chapterIds`, pack `pack.json` weekly roadmap entries, and any capstone/projects files.
4. Open `content/samples/benchmark-python-memory/` and record the same fields, plus its prerequisite assumptions and how its quality differs from the average legacy chapter (explanation depth, `contentBlocks` usage, assessment variety, truthfulness of sandbox claims).
5. Run `npm run validate:curriculum` and keep the report as the technical baseline (**structure only**; it grants no pedagogical approval).

---

## 3. Constraints any mapping must respect

1. **Chapter IDs are immutable** and learners' mastery, notes, bookmarks and drafts key on them. *A legacy ID is never reused for a materially different topic.* Where a new chapter inherits a legacy ID, its scope must remain recognisably the same lesson; otherwise give the new chapter a new ID.
2. **Exercise/objective IDs** are unique within the book; reuse of an ID with changed grading requires a `questionVersion` bump (`ASSESSMENT_TEMPLATE.md` §1).
3. **`order` is contiguous 1..N and prerequisites must precede** — inserting new chapters renumbers `order`, which is safe because progress keys on `id`, not `order`.
4. `book.id` stays `python`. Other books may depend on it.
5. **Inbound references must keep resolving.** Any chapter ID named by another book's `externalPrerequisites`/`relatedChapters` must either remain in the book or those references must be updated in the same change set.
6. **Lifecycle:** the migrated book is authored at `draft` / `pending_human_review`, regardless of legacy status. Never inherit `reviewed`/`verified`.
7. **Nothing is silently discarded.** Retired material is recorded in a disposition ledger (§6) and kept in version control history; where possible it is moved into the new chapters' explanations, troubleshooting items or question banks.

---

## 4. Disposition vocabulary and decision rubric

| Disposition | Meaning | When to use |
|---|---|---|
| **Retain** | Keep the chapter ID and content; fix defects only | Content already meets `CURRICULUM_STANDARDS.md` (first principles, internals, truthful sandbox claims, varied verified assessments) and its scope matches a new chapter |
| **Rewrite** | Keep the ID; replace most of the content | Scope matches, depth/accuracy/assessment do not |
| **Expand** | Keep the ID and existing text as the base; add missing mechanisms, experiments, assessments | Content is correct but thin |
| **Merge** | Fold several legacy chapters into one new chapter; keep **one** ID (the best-matching), mark the others per rule below | Legacy split is finer than the new design |
| **Split** | Keep the original ID for the portion that preserves its identity; new IDs for the rest | Legacy chapter spans several new chapters |
| **Replace** | New ID; legacy chapter retained as deprecated until the platform answer on removal (§5) | Legacy lesson teaches a different decomposition or contains misleading models (e.g. "variables are boxes") |
| **Relocate** | Content moves to another book (e.g. Linux) with a pointer | Topic belongs elsewhere |

Decision order for each legacy chapter: (1) Does a new-chapter slot (§7) match its topic? (2) Is the legacy content *technically correct* on 3.14/3.15? Check every code sample by running it. (3) Does it contain misleading mental models (these are rewritten even if the topic matches)? (4) Does it have meaningful assessments? Keep verified items; fix or replace others using `questionVersion` bumps. (5) Record the decision and rationale.

Quality scoring (0–2 each, max 10) to keep decisions consistent: first-principles depth · internal mechanism present · truthful sandbox/local framing · assessment quality (kinds, hints, explanations, harness verified) · technical accuracy on current Python. ≥ 8 → Retain/Expand; 5–7 → Rewrite on same ID; ≤ 4 → Replace (if scope allows) after the removal question is answered.

---

## 5. Strategic options for the book-level change

| Option | Description | Pros | Cons / risks |
|---|---|---|---|
| **A. In-place evolution** (recommended default) | Keep `book.id = python`; reuse legacy chapter IDs where scope matches; add new chapters with new IDs; MAJOR `contentVersion` bump | Preserves progress and inbound references; one canonical Python book | Requires a platform answer if some legacy IDs must disappear; mixed legacy/new quality during transition |
| **B. Parallel new book** | New book ID (e.g. `python-fundamentals`); legacy `python` frozen and deprecated | Clean slate; zero risk to learner data | Duplicate Python books; every dependent book/pack must be re-pointed; violates "`book.id` unique, stable" spirit; confusing catalog |
| **C. Hybrid** | In-place, with a trailing "Legacy lessons" module for IDs that cannot be removed | No orphaned progress | Pollutes completion criteria and the learner experience; needs `requireAll…` semantics confirmed |

**Recommendation:** Option A, subject to confirming that (i) chapter removal or an "archived" state is supported, or (ii) every legacy ID can be given a defensible home in the new design. If neither holds, fall back to C for the unavoidable remainder and record it as technical debt.

**`contentVersion`:** a MAJOR bump over the current value is recommended because the chapter set, order and many assessments change; maintainers decide. IDs of retained chapters do not change.

---

## 6. Disposition ledger (to be filled during inventory)

| Legacy ID | Legacy title | Quality score | New chapter slot(s) | Disposition | Items kept (objective/exercise IDs) | `questionVersion` bumps | Rationale | Inbound refs affected |
|---|---|---|---|---|---|---|---|---|
| *(from inventory)* | | | | | | | | |

The ledger is a required attachment to `architecture-review.md` before any chapter specification is approved.

---

## 7. Target slots each legacy chapter is tested against

| New chapter | Legacy topic area it would normally absorb | Default disposition if a good match exists |
|---|---|---|
| 01 Programs and interpreter | "Introduction", "Getting started", "How Python runs" | Expand or Rewrite |
| 02 Values, types, expressions | Numbers, strings, operators, basic types | Rewrite (floats/Unicode/precedence depth) |
| **03 Names, objects, memory** | **Benchmark chapter "Variables, Objects, and Memory in Python"**, "Variables" | **Retain as the quality baseline**, then Expand (see §8) |
| 04 Control flow | Conditionals, loops | Rewrite/Expand (invariants, tracing) |
| 05 Functions and call stack | Functions | Rewrite/Expand (frames, tracebacks) |
| 06 Sequences | Lists, tuples, strings | Rewrite/Expand (cost model, copies) |
| 07 dict and set | Dictionaries, sets | Rewrite/Expand (hash-table derivation) |
| 08 Scope/closures/first-class | Scope, args, lambda, decorators | Expand |
| 09 Exceptions/context managers | Error handling | Rewrite/Expand |
| 10 Iterators/generators | Iteration, comprehensions, generators | Expand |
| 11–12 Classes/data model | OOP | Rewrite/Split |
| 13 Modules/imports | Modules, packages | Expand |
| 14 Text/bytes/encodings | Strings & Unicode (often partial) | Likely **new** |
| 15 Files | File I/O | Rewrite (layers, encodings, atomic write) |
| 16 JSON/CSV | Data formats | Rewrite/Expand |
| 17 Testing | "Testing", "unittest" | Expand |
| 18 Debugging/logging | Logging | Expand |
| 19 CLI | "Scripts", argparse | Expand |
| 20 Environments/layout | venv/pip | Expand |
| 21 HTTP/APIs | Requests/APIs | Rewrite |

The right-hand column is a *prior*, not a finding. Slots with no legacy match are authored new.

---

## 8. The benchmark chapter

**Role.** The benchmark sets the *quality bar* (depth, internals, honesty about sandbox vs local, rich `contentBlocks`, varied multi-type assessments, diagrams) — it must not dictate the book's shape.

**Proposed handling.**
1. Treat it as the seed for Chapter 3 (`py-03-names-objects-memory`). Confirm its `bookId`, `id`, prerequisites and `order` assumptions from the fixture.
2. **If its ID collides with, or differs from, an ID already in the legacy `python` book**, resolve explicitly: the ID that learners may already have progress on wins.
3. Audit against the new Chapter 3 spec and **expand, don't replace**: add the points the new architecture requires — identity versus equality (`is`/`==`), `+=` semantics, copy semantics, reference counting and the cycle collector, the 3.14.0–3.14.4 incremental-GC revert (3.14.5+), immortal-object caveats, sandbox-versus-local differences in ids/refcounts. Verify every claim in the benchmark against 3.14 and 3.15 first; benchmark content is not exempt from the verification rule.
4. Check its prerequisite assumptions: it may assume knowledge that Chapters 1–2 now supply, or assume list/dict literals (new Ch. 3 contains a registered "just-enough" preview).
5. Extract its *patterns* (diagram style, assessment mixes, misconception framing) into the authoring guide for all chapters.
6. Do **not** edit the benchmark fixture in place as part of this architecture work.

---

## 9. Migration sequence

1. Inventory (§2) → ledger (§6) → approve dispositions with the maintainer.
2. Resolve the platform questions in §10.
3. Author the new chapter specs; for each retained/rewritten legacy chapter, **start from the legacy JSON** and keep its `id`, `slug` (if sound), objective and exercise IDs where still valid.
4. Update `book.json` `modules`, `chapterFiles`, `learningOutcomes`, `curriculum-map.json`, `glossary.json`, `references.json` and `quality-report.json` together; set `lifecycleStatus: "draft"`.
5. Run `npm run validate:curriculum` after each chapter batch; never promote lifecycle states.
6. Update inbound references in other books/packs in the same change set.
7. Install the built ZIP locally, test with an existing learner-progress profile (IndexedDB/localStorage) to confirm progress on retained IDs survives and stale `questionVersion`s are flagged rather than erased.

---

## 10. Open questions for the maintainer

1. Provide the legacy inventory (or confirm the §2 procedure results).
2. Can a chapter ID be removed from an installed book, and what happens to its stored progress/notes?
3. Do other books or packs reference `python` chapter IDs?
4. Is the benchmark chapter already inside the `python` book? What are its IDs and prerequisites?
5. Preferred `contentVersion` after rewrite?
6. Acceptable to allow chapter-level `lifecycleStatus` to differ (retained `draft` legacy chapters vs new `draft` chapters) — they are all `draft` today, so likely moot.
