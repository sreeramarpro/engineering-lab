# Engineering Lab — Chapter Specification Template

Produce and approve this specification **before** generating the chapter JSON file (`chapters/NN-<chapter-id>.json`). Every chapter must satisfy this spec cleanly.

---

## 1. Chapter Identity & Curriculum Placement

- **Book ID (`bookId`)**:
- **Module ID & Title (`moduleId`, `moduleTitle`)**:
- **Chapter ID (`id`, immutable, e.g. `sql-01-relational-model`)**:
- **Slug (`slug`)**:
- **Order & Week (`order`, `week`)**:
- **Estimated Minutes (`estimatedMinutes`)**:
- **Chapter Prerequisites (`prerequisites`, exact chapter IDs within book or `curriculumMap.externalPrerequisites`)**:
- **Prerequisite Concepts (`prerequisiteConcepts`, terminology assumed known)**:
- **Related Chapters (`relatedChapters`)**:

---

## 2. Chapter Purpose & Learning Objectives

- **One-Sentence Chapter Purpose (`shortDescription`)**:
- **Learner Objectives (`objectives[]` + structured `learningObjectives[]`)**:

| Objective ID | Bloom Level | Measurable Statement | Mapped `assessedBy` ID |
|---|---|---|---|
| `<chapter-id>-obj-1` | `understand` | | |
| `<chapter-id>-obj-2` | `apply` | | |

---

## 3. Concepts, Required Depth & Internal Mechanisms

- **Core Concepts & Definitions (`explanation.definitions`)** (term + precise definition + optional honest analogy):
- **Why It Exists & Problem It Solves**:
- **Internal Mechanisms to Explain Step-by-Step (`internals.mechanismSteps`)**:
  - Step 1:
  - Step 2:
  - Step 3:
  - `deepDiveNote` (runtime/OS/spec nuance):
- **Common Misconceptions (`explanation.misconceptions`)**:
  - Myth → Reality #1:
  - Myth → Reality #2:

---

## 4. Demonstrations & Visual Requirements

- **Code Examples (`explanation.codeExamples[]`)**: List exact code snippets + language (`python` | `bash` | `json` | `yaml` | `text` | `ini`).
- **Command Breakdowns (`explanation.commandExamples[]`, if CLI-focused)**: List command, flagged token meanings, and authentic sample output.
- **Visual Exploration (`visualization`)**:
  - Either reuse an existing registered widget ID from `src/components/visualizations/visualizationRegistry.tsx` OR specify a unique descriptive `id` + rich `whatYouAreSeeing` for the declarative visual host.
- **Static Diagram Assets (`assets[]`)**:
  - List any local diagrams under `assets/` (e.g. `assets/diagrams/topic-flow.svg`) + `altText` + `mimeType`.

---

## 5. Experiment Requirements (`experiment`)

- **Runtime (`pyodide` | `wsl-local` | `git-sim` | `network-sim` | `declarative`)**:
- **Experiment Goal**:
- **Interactive Starter Code Behavior**:
- **Suggested Tweaks (2–3 concrete modifications & expected insight)**:
- **Cause-and-Effect Explanation (`whyItHappens`)**:
- **Local Verification Guide (`localGuide`: environment label, filename, terminal commands, sandbox comparison note)**:

---

## 6. Guided Practice & Troubleshooting

- **Practice Exercises (`practice[]`, minimum 2–3 items with staged `hints[]`)**:
  1. Concept/prediction check (`mcq` or `predict-output`)
  2. Applied implementation or debugging task (`coding`, `debug`, or `fill-code`)
- **Troubleshooting Scenarios (`troubleshooting[]`)**:
  - Concrete symptom → root cause → exact fix (2+ items strongly recommended for CLI/runtime/network chapters).

---

## 7. Real-World Applications & Completion Assessment

- **Practical Application Use Cases (`practicalApplication.useCases[]`, role + concrete engineering scenario)**:
- **Assessment Questions (`assessment.questions[]`)**:
- **Mastery Challenge (`assessment.masteryChallenge`)** — independent coding/diagnostic synthesis task with deterministic grading (`pythonTestHarness` or exact check) + solution code + explanation.
- **Authoritative Chapter References (`references.json` linked by `chapterIds`)**:
