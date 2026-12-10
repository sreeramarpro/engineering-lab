# Engineering Lab — Assessment Design Template

Assessments in Engineering Lab measure **demonstrated technical understanding and implementation ability**, never passive reading or trivia memorization.

---

## 1. Supported Exercise & Assessment Formats & Grading Modes

Every item in `practice[]`, `assessment.questions[]`, and `assessment.masteryChallenge` is validated by [`ValidatedExerciseSchema`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/assessment/schemas.ts) and rendered by [`AssessmentQuestionHost.tsx`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/assessment/AssessmentQuestionHost.tsx).

### Grading Modes (`gradingMode`)

| Mode | Behavior in Engineering Lab | Mastery Eligibility |
|---|---|---|
| `"auto"` | Deterministic evaluation of options, numerical values (± `tolerance`), sequences, pairs, blanks, or Python `pythonTestHarness` `assert`s in Pyodide. | Eligible for automatic `"mastered"` calculation. |
| `"rubric-self"` | Learner writes an open-ended response or verifies practical steps and explicitly confirms every required `rubricCriteria` / `checklistCriteria` item before seeing the `sampleResponse`. | Eligible when learner completes required rubric self-checks. |
| `"human-review"` | Learner saves work marked **Pending Human Review**. Never auto-completed or falsely credited as verified by the browser. | Stays at `"practiced"` until external review resolves it. |

### All 11 Supported Assessment Types (`kind`)

| Canonical `kind` (Legacy Alias) | Default Grading | Required JSON Contract |
|---|---|---|
| `"multiple-choice"` (`"mcq"`) | `auto` | `options[]` (≥ 2) + 0-based integer `correctAnswer` |
| `"multiple-select"` | `auto` | `options[]` (≥ 2) + `correctIndices: number[]` |
| `"predict-output"` | `auto` | `codeSnippet` + `options[]` (≥ 2) + integer `correctAnswer` |
| `"fill-code"` | `auto` | `codeTemplate` + `blanks[]` (`acceptedAnswers[]`), OR `starterCode` + `pythonTestHarness` |
| `"code-challenge"` (`"coding"`) | `auto` | `starterCode` + `pythonTestHarness` + `solutionCode` |
| `"debugging"` (`"debug"`) | `auto` | Buggy `starterCode` + `pythonTestHarness` + `solutionCode` |
| `"ordering"` | `auto` | `orderingItems: { id, text }[]` + `correctOrder: string[]` |
| `"matching"` | `auto` | `matchingPairs: { id, left, right }[]` |
| `"numerical"` | `auto` | `correctNumber` (finite) + optional `tolerance` & `unit` |
| `"short-answer"` | `rubric-self` | `rubricCriteria[]` + `sampleResponse` (or `human-review` / `auto` `expectedKeywords[]`) |
| `"practical-challenge"` | `rubric-self` / `auto` | `checklistCriteria[]` + `localCommands[]` OR `starterCode` + `pythonTestHarness` |

Always set `questionVersion` (default `"1.0.0"`). When modifying a published question's prompt or grading target later, bump `questionVersion` (e.g. `"1.1.0"`) so learners' prior history stays preserved while they re-verify under the updated version.

---

## 2. Assessment Architecture Per Chapter

Every chapter should include:
1. **Guided Practice (`practice[]`, typically 2–3 exercises)**:
   - Bridge from concept comprehension (`mcq` or `predict-output`) to applied implementation or debugging (`coding`, `debug`, or `fill-code`).
   - Map each `learningObjectives[]` ID to at least one item in `practice[]` or `assessment` via `assessedBy`.
2. **Assessment Check Questions (`assessment.questions[]`, 1–3 items)**:
   - Focus on transfer and reasoning—do not copy verbatim examples from Section B.
   - All distractors in `mcq` / `predict-output` must represent plausible learner mistakes, not joke answers.
3. **Mastery Implementation Challenge (`assessment.masteryChallenge`)**:
   - An independent synthesis task requiring multiple concepts from the chapter (and edge-case handling).
   - For non-Python subjects (Linux, Git, Networking, CS architecture), design deterministic Python diagnostic helpers, parsers, schedulers, or configuration validators that simulate/verify the domain concept in `pyodide` AND accompany them with real local CLI checks where applicable.
   - Always include clean `solutionCode` and an `explanation` of why edge cases behave as tested.

---

## 3. Standard Authoring Worksheet (Per Assessment Item)

Copy and fill out this worksheet during chapter specification:

- **Item ID (`id`, unique across the entire book, e.g. `<chPrefix>-m1` or `<chPrefix>-mastery`)**:
- **Placement (`practice[]` | `assessment.questions[]` | `assessment.masteryChallenge`)**:
- **Kind (`mcq` | `predict-output` | `fill-code` | `debug` | `coding`)**:
- **Targeted `LearningObjective` IDs (`assessedBy`)**:
- **Prompt (`prompt` — unambiguous inputs, types, edge cases, constraints)**:
- **Distractor Rationale (for `mcq`/`predict-output`) or Edge-Case Test Matrix (for `pythonTestHarness`)**:
  - Case 1 (normal input):
  - Case 2 (boundary / empty / `0` / `None`):
  - Case 3 (common misconception trap):
- **Staged Hints (`hints[]`)**:
  - Hint 1 (nudge on underlying mechanism):
  - Hint 2 (specific constraint or API detail):
- **Post-Answer Explanation (`explanation` — why the answer works and why alternatives fail)**:
- **Verified `solutionCode` (must pass `pythonTestHarness` cleanly with zero warnings)**:
