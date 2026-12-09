# Engineering Lab — Curriculum Review Checklists

Use these separated review gates before promoting any book or pack across lifecycle states (`draft` → `reviewed` → `verified` → `published`).

> **Critical Policy**: Passing automated schema/integrity tooling verifies **only technical structure**. It NEVER substitutes for human review or grants pedagogical approval.

---

## Part 1 — Technical Verification (Automated + Engineer Check)

- [ ] **1. Technical Manifest & Schema Validity**
  - `npm run validate:curriculum` completes with **0 errors**.
  - `schemaVersion` matches supported major (`1.x.x`), `contentVersion` follows SemVer, and all required fields exist.
- [ ] **2. Reference, Ordering & Dependency Integrity**
  - Chapter `order` is contiguous `1..N`; all prerequisites precede dependent chapters.
  - All `learningObjectives[].assessedBy` IDs, `curriculumMap` entries, `glossary.relatedLessonId`, `references[].chapterIds`, and cross-book prerequisites resolve cleanly.
- [ ] **3. Code & Command Verification**
  - Every `codeExamples[]` snippet executes as written on Python 3.14 / target environment without syntax errors or deprecated idioms.
  - Every `commandExamples[]` CLI flag matches real command syntax and truthful sample output.
  - Every `experiment.starterCode` runs cleanly in browser Pyodide (or simulation label explicitly matches `runtime`) and suggested tweaks work.
  - Every `solutionCode` passes its own `pythonTestHarness` `assert` checks.
- [ ] **4. Practical Reproducibility & Asset Hygiene**
  - Every `assets[].relativePath` uses a safe POSIX path, resolves inside `assets/`, renders cleanly with meaningful `altText`, and makes zero external network requests.
  - Book and pack build reproducibly into ZIP archives (`npm run build:packages`) and extract cleanly through `extractAndValidateCurriculumZip`.
  - No arbitrary JS, React injection, or disallowed HTML scripts exist anywhere in JSON fields.

---

## Part 2 — Human Pedagogical Review (Mandatory Before `"reviewed"` / `"verified"`)

- [ ] **5. Pedagogical Quality & Clarity**
  - Follows Engineering Lab progression: problem/motivation → first principles → internal mechanism → cause-and-effect → worked demo → experiment → practice → real-world context.
  - Technical terms are defined before relying on them; analogies illuminate rather than distort real internals.
  - Browser sandbox vs. local machine differences are stated honestly; simulations never claim to mutate the learner's real filesystem or Git remote.
  - Tone matches a serious technical textbook (zero marketing hype or filler prose).
- [ ] **6. Learning Objective Alignment**
  - Objectives use concrete, measurable Bloom action verbs and map accurately to chapter explanations and assessments (`assessedBy`).
  - Troubleshooting section covers real-world errors learners actually hit when implementing the concept.
- [ ] **7. Assessment Quality**
  - Practice and mastery challenges test reasoning, debugging, and synthesis—not word-matching trivia.
  - MCQ distractors represent realistic misconceptions; `correctAnswer` indices match intended choices accurately.
  - Staged hints guide thinking progressively without giving away the answer on Hint 1.
  - Post-attempt explanations clarify *why* the correct answer works and why incorrect choices fail.
- [ ] **8. Editorial Consistency & Lifecycle Discipline**
  - Prose contains no stray raw Markdown formatting (`##`, tables) inside plain-text JSX fields.
  - Book `lifecycleStatus` matches `quality-report.json` (`reviewed` / `verified`), `reviewedBy` records the human reviewer, and `pedagogicalVerification` is marked `"verified"` **only** after every pedagogical item above passes human inspection.

---

## Lifecycle Sign-Off Record

| Stage | Required Sign-Off | Who Promotes |
|---|---|---|
| `draft` | Authoring in progress or newly generated | Curriculum Author (Claude / Writer) |
| `reviewed` | Human pedagogical review completed; `reviewedBy` populated; editorial notes resolved | Human Reviewer |
| `verified` | All Technical Checks (0 errors + reproducible ZIP) **AND** Human Pedagogical Review (`pedagogicalVerification: "verified"`) complete | Maintainer + Automated Gate |
| `published` | Verified package distributed via Public Catalog build (`npm run build:catalog -- --strict`) with SHA-256 verified archive | Release Maintainer |
