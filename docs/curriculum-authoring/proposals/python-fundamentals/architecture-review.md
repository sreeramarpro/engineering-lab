# Python Fundamentals — Architecture Review

> **Status: DRAFT self-review by the architecture author. This is not the human pedagogical review** required by `CURRICULUM_REVIEW_CHECKLIST.md` Part 2, and it promotes nothing. Nothing in this package is `reviewed`, `verified` or `published`; the eventual book starts at `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`.
> **What was and was not checked.** Prerequisite ordering, the week rule and the 49-hour total were checked mechanically with a script. Version/platform facts were checked against the 3.14 and 3.15 *What's New* pages (see `sources.md`). **No code sample was executed on Python 3.14/3.15 or in Pyodide** — no samples exist yet, and the working sandbox had only Python 3.12.

---

## 1. Summary

The architecture is **implementable in the supplied content format**, with 21 chapters in 5 modules (49 h of chapter time; ~126 assessment items). Three things must be settled before chapter specs can be trusted: (1) the legacy inventory and the benchmark chapter were not supplied, so the migration is a procedure rather than a mapping; (2) several schema/harness details the chapters depend on are undocumented (§2); (3) Python 3.15 became stable on 9 Oct 2026, so "target 3.14" needs an explicit portability policy (§3).

---

## 2. Missing or contradictory information (resolve before Phase 3)

| # | Issue | Evidence | Impact | Needed from |
|---|---|---|---|---|
| 1 | **Legacy Python book and benchmark chapter not supplied** (IDs, structure, content) | Task §5F refers to them; only the benchmark title and fixture path appear in the docs | Migration mapping impossible; ID-preservation risk | Maintainer: inventory per `existing-content-migration.md` §2 |
| 2 | **Chapter field-level schema incomplete.** `CONTENT_FORMAT_SPEC.md` calls itself "exact" yet never defines `explanation` (`overview`, `definitions`, `codeExamples`, `commandExamples`, `misconceptions`, `whyItExists`, `problemItSolves`), `internals` (`mechanismSteps`, `deepDiveNote`, `memoryOrStateNote`), `visualization`, `assets[]` entries (`id`, `relativePath`, `altText`, `mimeType`), `sections[]` descriptor shape, or `practice[]` hint/`explanation` field names. They are inferred from other documents. Also unstated: **which section key (A–H, T) maps to which section type**. | `CONTENT_FORMAT_SPEC.md` §4 vs `CHAPTER_SPEC_TEMPLATE.md`, `CURRICULUM_STANDARDS.md` | Risk of inventing unsupported fields — forbidden | Maintainer: `src/lib/packages/schemas.ts` and the benchmark fixture |
| 3 | **Test-harness contract undocumented**: does learner code run in a namespace the harness can assert on (needed for Ch. 1–4)? Can the harness capture stdout/stderr and `logging` output (Ch. 9, 18, 19)? Can it call learner functions repeatedly with generated inputs? Is `input()`/stdin available? | `ASSESSMENT_TEMPLATE.md` mentions `pythonTestHarness` `assert`s only | Assessment designs for Ch. 1–4, 9, 18, 19 depend on these | Maintainer / `AssessmentQuestionHost` source |
| 4 | **Which Python does the in-browser Pyodide run?** Platform docs promise "Python 3.14"; Pyodide's 3.14 line (314.0.x) exists but older 0.29.x runs 3.13 (secondary sources only). The repository's *pinned* version is unknown. | `PRACTICAL_LAB_TEMPLATE.md`; `sources.md` rows `src-pyodide-*` | If < 3.14, no 3.14-only syntax may appear in graded code, and "verified on 3.14" ≠ "verified in the sandbox" | Repo: Pyodide version in `package.json`/worker config |
| 5 | **Schemas for `projects/*.json` and `weekly-problems.json` are not documented** (only that `book.json` may point to them) | `CONTENT_FORMAT_SPEC.md` §1 | Capstone and weekly problems are designed semantically only | Maintainer |
| 6 | **Registered visualization IDs not supplied** (`python-*`, `linux-*`, …) | `CONTENT_FORMAT_SPEC.md` §4 | Cannot say which existing widgets to reuse; every chapter spec must list candidates | Maintainer: `visualizationRegistry.tsx` |
| 7 | **Exercise-ID conventions conflict**: `<chPrefix>-m1` vs `<prefix>01-p1` vs `<ch-id>-obj-1` | `ASSESSMENT_TEMPLATE.md`, `CLAUDE_PROJECT_INSTRUCTIONS.md`, `CHAPTER_SPEC_TEMPLATE.md` | Proposed convention in `assessment-architecture.md` §7; legacy IDs unknown | Maintainer |
| 8 | **`contentVersion` for a rewrite**: template says target `1.0.0` for a (new) book; this is a rewrite of an existing book | `BOOK_BLUEPRINT_TEMPLATE.md` §1 | Version semantics for progress/stale-question flags | Maintainer |
| 9 | **Removal/archival of chapter IDs** is unspecified, while IDs are "immutable" and progress keys on them | `CONTENT_FORMAT_SPEC.md` §2 | Determines Option A vs C in the migration plan | Maintainer |
| 10 | **Meaning of `week`** (pacing hint vs ordering key) and whether `estimatedHours` includes projects | spec, template | Cosmetic; schedule communication | Maintainer |
| 11 | **Tension:** completion criteria default to `requireExperimentRun: true` and `requireMasteryChallenge: true` for *every* chapter, yet some topics (venv, `pdb`, processes, sockets) cannot run in a browser | `BOOK_BLUEPRINT_TEMPLATE.md` §8 vs `CURRICULUM_STANDARDS.md` §3 | Resolved here by labelled simulations (`wsl-local`, `network-sim`) plus local guides and `rubric-self` checklists; maintainer should confirm that is an acceptable reading of "experiment run" | Maintainer |
| 12 | **`human-review` items can never reach `mastered`** | `ASSESSMENT_TEMPLATE.md` §1 | Chapters must not contain them; capstone only | — (design decision made) |
| 13 | **`short-answer` with `expectedKeywords` auto-grades by keywords** | `ASSESSMENT_TEMPLATE.md` | Rewards vocabulary; discouraged here | — (design decision made) |
| 14 | **Stale example version** — docs use "Python 3.14.7"; the 3.14 What's New lists notes through 3.14.11 | `PRACTICAL_LAB_TEMPLATE.md`; `src-whatsnew-314` | Informational; examples in specs must not hard-code patch versions | — |
| 15 | **Inbound dependencies unknown**: other Phase 1 books and the `programming-foundations` pack may reference `python` chapters | `PRODUCTION_WORKFLOW.md` §3 | Constrains ID changes; pack roadmaps may need updating | Maintainer |

Not contradictory but worth noting: the task statement asks for "Python 3.14 unless platform docs specify otherwise"; the platform docs also specify 3.14, so no conflict — the drift is external (§3).

---

## 3. Version policy: 3.14 target, 3.15 reality

- 3.14 (released 7 Oct 2025) is the documented target. **3.15.0 was released 9 Oct 2026**, so new installs and `winget`/`uv` defaults are likely to deliver 3.15 to Windows learners.
- **Policy:** all code and graded harnesses must run unchanged on 3.14 and 3.15 (and on the Pyodide version once §2 item 4 is resolved). Anything that differs is taught as `[VER]` with both behaviours stated.
- **Known differences that will affect chapters** (from the *What's New* pages): default text encoding (3.15: UTF-8; earlier: locale) → Ch. 14–16 pass `encoding="utf-8"` always; GC implementation (incremental in 3.14.0–.4, reverted in 3.14.5) → Ch. 3 teaches no collector timing; `except A, B:` valid only in 3.14+ → book teaches `except (A, B):`; `finally` control-flow warnings (3.14); deferred annotations (3.14); `lazy import`, `frozendict`, comprehension unpacking (3.15) → forward notes only; `argparse` suggestions default (3.15).
- **Cost:** every verified item doubles its verification (3.14 and 3.15), and doc links must be version-pinned (`sources.md`).
- **Decision needed:** keep "3.14" as the documented target through 2027, or move the target to 3.15 now and note 3.14 differences. This architecture does not depend on the choice but chapter prose will.

---

## 4. Self-review against the required questions

| Question | Assessment | Evidence / residual risk |
|---|---|---|
| **Are the prerequisites correct?** | Mechanically sound: acyclic, every prerequisite precedes its dependent in `order` and `week` (script-checked). Semantically: the deliberate exceptions are registered (`concept-dependency-map.md` §4). | Judgement items: Ch. 9 does not require Ch. 8, so `contextlib.contextmanager` is deferred to Ch. 12; Ch. 13 does not require classes, which is true but means modules-as-objects is explained without the class chapter. Needs reviewer confirmation. |
| **Is the sequence pedagogically sound?** | Strong on the object model → call stack → containers → protocols spine. Weaker on **motivation**: learners do not touch a real file until Ch. 15 (week 10) and do not write a test class until Ch. 17. | Mitigations: concrete scenarios in every chapter's practical map; `assert` habit from Ch. 5; the capstone's early milestones. Consider whether a short "read a text file" preview belongs in Ch. 6 (see §5). |
| **Are essential concepts missing?** | Several, by design: typing, regular expressions, `datetime`/time zones, concurrency, packaging/publishing, `sqlite3`. | §5 below. The two that most hurt backend/data-engineering readiness are **typing** and **datetime**. |
| **Premature introductions?** | Registered: list/tuple/dict literals in Ch. 3; `import` in Ch. 1; annotations in Ch. 5; `assert` in Ch. 5; `for` before the iteration protocol; `__hash__` contract in Ch. 7. | The Ch. 3 container preview is the riskiest (it carries the most new vocabulary); consider a one-page "lists in 5 minutes" primer if the pilot shows overload. |
| **Does the practical progression build competence?** | Yes in structure (observe → trace → write → structure → cross boundary → engineer → integrate), each step adding one difficulty. | Real local competence (venv, `pdb`, shell pipes) is checked only by `rubric-self` checklists and the capstone — the weakest part of the verification story. |
| **Can the assessments detect shallow understanding?** | Better than typical quizzes (counting harness, isolation asserts, mutant-killing tests, derived-value numerics). | Visible harnesses can be reverse-engineered; rubric-self is self-attested; `explain-in-words` ability is lightly measured. See `assessment-architecture.md` §6, §9. |
| **Prepare for later subjects?** | Linux (files, streams, exit status, PATH), Git (layout, text discipline), networking (HTTP client view), databases (hashing, context managers, data shapes), backend/data (protocols, streaming, testing). | Gaps: concurrency vocabulary (needed for backend/distributed), typing (needed for modern backend frameworks), SQL-adjacent `sqlite3`. |
| **Implementable with the supplied content format?** | Yes, subject to §2 items 2–6 and 11. | All experiments map to the five supported runtimes; no new platform capability is assumed beyond the harness contract in §2 item 3 (stated as an assumption, not a fact). |

---

## 5. Honest weaknesses and gaps

1. **Chapter count may still be too high in places.** Defensible separations: Ch. 14 (text/bytes) and 15 (files) have distinct mechanisms and failure modes; Ch. 19 (CLI) and 20 (environments) have distinct runtimes and assessments. **Candidates for merging after the pilot:** 19 + 20 (if each proves thin), 8 → fold parts into 5 (if Ch. 8 proves redundant). **Candidates for splitting:** Ch. 12 (inheritance + data model + dataclasses + context-manager authoring) and Ch. 13 (imports are conceptually dense) are the two heaviest at 150 min. The architecture deliberately does *not* inflate the count; it also does not claim 21 is optimal.
2. **Estimated minutes are targets, not measurements.** A real beginner will likely need 1.5–2.5× for Ch. 3, 8, 10, 12, 13. Total learner time may approach 75–120 h. Communicate "chapter time ≈ 49 h; plan for roughly double" until piloted.
3. **Typing omitted.** Annotations are explained as documentation (Ch. 5) and used in dataclasses (Ch. 12). A modern backend learner will meet `list[int]`, `X | None`, `Protocol`, mypy/pyright immediately. Options: (a) accept and add to the next book; (b) add optional Ch. 22 "Type hints and static analysis" (~120 min, needs Ch. 12; `curriculumMap` supports it without restructuring). **Recommendation: (b), after the pilot** — it is the single most valuable omission to address.
4. **`datetime`/time zones and `re` omitted.** Dates appear only as ISO-8601 strings (Ch. 16); log parsing uses `str` methods. Time handling is a top cause of production bugs; plan a section in the next data/text-processing book or a short Ch. 16 extension.
5. **No concurrency.** Learners will see `threading`/`asyncio` in later books without the prerequisites for GIL/free-threading nuance. Intentional.
6. **Sandbox-limited verification of Ch. 13, 15, 19–21.** Auto-graded items test models and helpers (cycle finder, config checker, scripted transports); real-world behaviour relies on local guides.
7. **Uneven early harness style.** Ch. 1–4 assert on named bindings; this is awkward and depends on §2 item 3. If unsupported, consider moving a minimal "function" lesson into Ch. 2 or giving Ch. 1–4 `predict-output`/`fill-code`-weighted assessment.
8. **Ch. 1 mastery (three planted errors) may be too hard as a first mastery task.** Consider two errors; decide at chapter-spec time.
9. **Reliance on counting harnesses and wrapper objects** (classes in a harness before learners know classes) is invisible to learners but increases harness-author complexity; every such harness needs mutation verification (assessment §7).
10. **Source quality:** most documentation rows in `sources.md` are status **U**; internals-oriented claims (compact dict layout, list over-allocation, recursion mechanics) must be re-verified against 3.14/3.15 and not taken from books written for ≤ 3.10.
11. **Capstone not covered by `assessedBy`** and blocked on the project schema.
12. **No platform feature for spaced review** (interleaving is by authoring practice only).

---

## 6. Calibration and pilot plan

Before scaling production, author a **vertical slice** and run it with 5–8 target learners (including at least two on Windows with Python 3.15 installed):

- Slice chapters: **3** (benchmark-derived), **5**, **7**, **9**, **15** — one per major kind (reference semantics, functions, data structure, errors, I/O).
- Measure: time per chapter; items failed first time; hint usage; which distractors are chosen; whether the namespace-style harness (if available) is understood; sandbox-versus-local confusion points.
- Revisit: `estimatedMinutes`, completion ratio (`minimumPracticeSolvedRatio` 1.0 vs e.g. 0.85), module boundaries, whether Ch. 3's container preview overloads.

---

## 7. Production plan and cost

| Phase | Deliverable | Notes |
|---|---|---|
| P0 | Resolve §2 items 1–6, 9; read Pyodide docs | Gate for everything else |
| P1 | `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json` (draft) | From `curriculum-map.md` and `sources.md` |
| P2 | Chapter specs (`CHAPTER_SPEC_TEMPLATE.md`) for the pilot slice, then in module batches | Each spec lists registered visualization candidates and distractor worksheets |
| P3 | Chapter JSON one at a time with SVG assets | Never placeholders; verify every sample on 3.14, 3.15, Pyodide |
| P4 | Validation: `npm run validate:curriculum`, mutation-check every harness | Structural only |
| P5 | Human pedagogical review, then lifecycle promotion by maintainers | Not performed or implied here |

**Effort drivers:** 126 items (≈ 63 harnesses + 21 mutation-checked mastery harnesses), 21 experiments, ~40–60 SVG diagrams, 78-row concept map, glossary of ~150 terms. Items and experiments are the dominant cost; the item count is a lever (e.g. 3 + 1 + 1 per chapter would save ~21 items) but weakens the objective-coverage rule, so it is not recommended.

---

## 8. Compliance check against the rules of this task

| Rule | Status |
|---|---|
| Do not write chapter lessons | Complied — only architectures |
| Do not invent unsupported schema fields | Complied — fields used are those in the spec; gaps listed in §2 rather than filled |
| Do not mark anything reviewed/verified/published | Complied |
| Do not sacrifice depth for brevity / do not equate more chapters with quality | Chapter count justified and challenged (§5.1) |
| Source register without fabrication | Complied — statuses V/S/U per row; unfetched URLs flagged |
| Distinguish language semantics, CPython details, version behaviour, general concepts | Tagged `[LANG]/[CPY]/[VER]/[GEN]`; `sources.md` §6 |
| Existing content not silently discarded | Complied — no mapping asserted; ledger and constraints defined |
| Use supplied templates | Blueprint follows `BOOK_BLUEPRINT_TEMPLATE.md` sections 1–9; chapter fields align with `CHAPTER_SPEC_TEMPLATE.md`; assessments with `ASSESSMENT_TEMPLATE.md` |

---

## 9. Decisions requested from the maintainer

1. Provide the legacy inventory and benchmark fixture (§2.1) and confirm the migration option (A recommended).
2. Confirm the harness contract (§2.3) and the pinned Pyodide version (§2.4).
3. Provide `projects/*.json` and `weekly-problems.json` schemas (§2.5), or accept that the capstone stays outside the automated structure.
4. Confirm the version policy: remain on 3.14 as documented target with 3.14+3.15 portability, or move the target to 3.15.
5. Decide on optional Ch. 22 (typing) and on a datetime/regex home.
6. Confirm acceptability of simulation-plus-local-guide for Ch. 19–21 under `requireExperimentRun`.
7. Approve `contentVersion` strategy and exercise-ID convention.
8. Approve the pilot slice (§6) before full production.
