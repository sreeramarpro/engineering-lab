---
name: pedagogical-reviewer
description: >-
  Use this skill when independently reviewing Engineering Lab blueprints, chapter specifications,
  authored chapters, exercises, assessments, or mastery challenges for instructional clarity,
  conceptual depth, prerequisite integrity, assessment validity, and employability readiness.
---

# Pedagogical Reviewer

Perform an independent, evidence-based pedagogical audit of Engineering Lab curriculum artifacts and produce prioritized, actionable corrections.

## Scope & Boundaries

- **Independent audit only:** Never trust the authoring agent's self-reported quality claims. Verify claims directly against the actual specification, chapter JSONs, `academic-research` evidence, and runnable checks.
- **Technical validity ≠ pedagogical quality:** Passing `npm run validate:curriculum` (schema, references, reproducible ZIP) is necessary but **not** sufficient. Evaluate whether a learner actually builds accurate mental models and independent engineering capability.
- **No automatic promotion or silent edits:** Never mark `lifecycleStatus: "verified"` or `pedagogicalVerification: "verified"` (human review sign-off is required). Do not modify curriculum files unless explicitly instructed to apply fixes in a separate step.

## Reference Standards

Inspect against:
- `docs/curriculum-authoring/CURRICULUM_STANDARDS.md`
- `docs/curriculum-authoring/CURRICULUM_REVIEW_CHECKLIST.md`
- `content/books/python-fundamentals/` as the depth and rigor benchmark (for example, internal mechanisms, failure modes, troubleshooting, and non-trivial mastery tasks)

## Evaluation Dimensions

1. **Instructional Clarity & First-Principles Depth:**
   - Does the chapter explain *what* the concept is, *why* it exists, *what problem it solves*, and *how it works internally* rather than listing commands or surface definitions?
2. **Prerequisite & Assumption Integrity:**
   - Are all concepts used in explanations, examples, and exercises already taught in earlier chapters or declared in `prerequisites` / `prerequisiteConcepts`? Flag hidden leaps and unmotivated jargon.
3. **Examples, Experiments & Visual Opportunities:**
   - Are worked examples concrete, accurate, and non-trivial? Would a diagram (SVG), trace table, or interactive experiment clarify a dense mechanism (state transitions, memory/stack, protocols, DAGs)?
4. **Exercise & Assessment Quality:**
   - Do guided practice items and assessments test genuine reasoning (`predict-output`, `debugging`, `ordering`, `code-challenge`, `matching`) rather than trivial recall or obvious MCQ distractors?
   - Do automated test harnesses reject common incorrect implementations and edge-case bugs?
5. **Mastery Challenge Alignment:**
   - Does `masteryChallenge` require independent problem-solving that directly proves the chapter's stated `learningObjectives`?
6. **Real-World Relevance & Troubleshooting:**
   - Are common failure modes, error messages, and debugging workflows taught realistically?

## Output Format

Report findings in a prioritized register:
- **P0 (Critical / Blocker):** Technical inaccuracy, broken prerequisite, impossible/unsolvable exercise, or misleading mental model.
- **P1 (High):** Shallow explanation, weak mastery challenge, missing failure-mode coverage, or assessment-to-objective mismatch.
- **P2 (Medium):** Missing diagram/experiment opportunity, unclear wording, or weak distractor quality.
- **P3 (Polish):** Minor phrasing, formatting, or optional enrichment.

For every finding, include: **Location** (file/chapter/section/question ID), **Issue**, **Why it harms learning**, and **Concrete correction**.
