# Engineering Lab — Competency & Evidence Specification

## 1. Competency Registry (`content/competencies/competencies.json`)

Each `CompetencyDefinition` (`CompetencyDefinitionSchema`) declares:
- Stable `id`, `name`, `description`, `domain`
- `observableOutcomes[]`
- `prerequisites[]` (validated for cycles and missing refs by `validateDependencyGraph`)
- `evidenceExpectations[]` (`kind`: `'chapter-assessment' | 'exercise' | 'project-milestone' | 'project-submission'`, `description`, `minCount?`)
- Optional `proficiencyLevels` and `lifecycleStatus`

---

## 2. Evidence Provenance & Non-Inference Rules

Implemented in `src/lib/packages/competencyEngine.ts`:

- **Verified Evidence Sources Only:**
  - `chapter-assessment`: Recorded only when `learnerState.lessonProgress[ch.id]?.status === 'mastered'`.
  - `exercise`: Recorded only when `practiceResults` or `assessmentResults` has `solved === true && !pendingHumanReview`.
  - `project-milestone`: Recorded only when `learnerState.capstoneMilestones[scopedKey]?.completed === true`.
  - `project-submission`: Recorded only when `SubmissionRecord` for `project:<id>` has `passed === true`.
- **Prohibited Inference:** Time spent, chapter visits, book installation, or unverified pending-review submissions **never** award competency achievement.
- **Provenance & Explanation:** Every `CompetencyAttainment` includes `evidence[]` (with `sourceId`, `provenanceLabel`, `verifiedAt`), `missingExpectations[]`, and a human-readable `explanation`.

---

## 3. Pack-Level Progression (`buildPackProgressionSummary`)

- Aggregates `installedBookIds`, `availableReleasedBookIds`, `upcomingProposedBookIds`, per-book chapter mastery counts, `competencies[]`, and `recommendedNextSteps[]`.
- Explicitly tracks `isExpanding` when a Pack includes `proposed` books or is not yet `published`, avoiding fabricated overall completion percentages across unreleased subjects.
