# Engineering Lab — Book Blueprint Template

Complete this blueprint **before** writing `book.json`, `curriculum-map.json`, or any chapters. Save completed blueprints during planning so architectural scope and prerequisites are reviewed early.

---

## 1. Book Identity & Purpose

- **Book ID (`id`, immutable kebab-case, e.g. `sql-foundations`)**:
- **Slug (`slug`, URL/ZIP identifier)**:
- **Full Title (`title`)**:
- **Short Title (`shortTitle`, sidebar label ≤ 16 chars)**:
- **Subject Category (`subject`)**:
- **Accent Tag (`accentLabel`, short uppercase tag ≤ 10 chars, e.g. `SQL / PG`)**:
- **Difficulty Tier (`foundational` | `intermediate` | `advanced`)**:
- **Target `contentVersion`**: `1.0.0`
- **Target `schemaVersion`**: `1.0.0`
- **Core Purpose (2–3 sentences explaining why this book exists and what gap it fills)**:

---

## 2. Target Learner & Prerequisites

- **Target Learner Profile**:
- **Operating Environment Assumptions** (e.g., Windows + VS Code + WSL2 Ubuntu + Python 3.14):
- **Required Prior Book IDs (`manifest.prerequisites`, e.g. `["python"]` or `[]`)**:
- **External Chapter Prerequisites (`curriculumMap.externalPrerequisites`, if building on specific chapters in another book)**:
- **Assumed Concepts Not Re-taught From Scratch**:

---

## 3. Book Learning Outcomes (`manifest.learningOutcomes`)

List 4–8 observable engineering capabilities expressed with Bloom verbs (`remember`, `understand`, `apply`, `analyze`, `evaluate`, `create`) and map each to specific mastery/assessment IDs (`assessedBy`):

| Outcome ID | Bloom Level | Statement (Measurable) | `assessedBy` Chapter / Mastery IDs |
|---|---|---|---|
| `<book>-outcome-1` | `apply` | | |
| `<book>-outcome-2` | `analyze` | | |

---

## 4. Required Practical Competencies (`curriculumMap.practicalCompetencies`)

List 3–6 end-to-end tasks a graduate of this book can perform without copying solutions:
1.
2.
3.

---

## 5. Module & Chapter Sequence (`modules` & `chapterFiles`)

Chapters must maintain strict contiguous ordering (`1..N`) and topological prerequisite ordering (a prerequisite chapter must always appear at an earlier `week` or earlier `order` in the same week).

### Module 1: `<Module Title>` (`moduleId`)
- **Module Description**:
- **Chapters**:
  1. `order: 1`, `week: 1`, `id: "<prefix>-01-<slug>"` — Title, est. minutes, prerequisite IDs
  2. `order: 2`, `week: 1`, `id: "<prefix>-02-<slug>"` — Title, est. minutes, prerequisite IDs

*(Repeat for additional modules.)*

---

## 6. Concept Dependency Graph (`curriculumMap.conceptDependencies`)

Map key dependencies (`prerequisite` | `builds-on` | `contrasts-with`) so gaps become obvious before authoring prose:

| `fromConcept` | `relation` | `toConcept` | Chapter ID |
|---|---|---|---|
| | `prerequisite` | | |

---

## 7. Practical Projects & Drills (Optional `projectsPath` / `weeklyProblemsPath`)

- **Capstone / Milestone Project Scope (if included)**:
- **Weekly Problem Set Scope (if included)**:
- **Total Estimated Learning Time (`estimatedHours`, sum of chapter minutes / 60 rounded cleanly)**:

---

## 8. Assessment & Completion Strategy (`curriculumMap.completionCriteria`)

- **Practice Pass Ratio (`minimumPracticeSolvedRatio`, default `1.0`)**:
- **Require All Assessment Questions (`requireAllAssessmentQuestions`)**: `true`
- **Require Mastery Challenge (`requireMasteryChallenge`)**: `true`
- **Require Interactive Experiment Run (`requireExperimentRun`)**: `true`
- **Assessment Strategy Notes** (how MCQ, output prediction, debugging, and coding tasks balance across chapters):

---

## 9. Authoritative References (`references.json`)

Cite official specifications, language documentation, RFCs, or canonical texts that ground technical accuracy:

| Reference ID | Kind (`official-docs` / `specification` / `book` / `article` / `tool`) | Title & URL | Relevance Notes |
|---|---|---|---|
| | | | |
