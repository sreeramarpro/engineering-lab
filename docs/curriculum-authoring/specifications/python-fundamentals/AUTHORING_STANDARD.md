# Chapter Authoring Standard — Python Fundamentals (`python`, v2.0.0)

**Status:** `draft` (`pedagogicalVerification: "pending_human_review"`)  
**Scope:** Reusable authoring contract for all 21 chapters of `content/books/python-fundamentals/`, aligned strictly with `src/lib/packages/schemas.ts`, `src/lib/packages/contentBlockSchemas.ts`, `src/lib/assessment/schemas.ts`, and `FINAL_ARCHITECTURE.md`.

---

## 1. Required Chapter Structure & Dual Compatibility
Every chapter JSON (`chapters/NN-<chapter-id>.json`) must include:
- **Metadata:** `schemaVersion: "1.0.0"`, `id`, `slug`, `bookId: "python"`, `moduleId`, `moduleTitle`, `order` (contiguous `1..21`), `week`, `title`, `shortDescription`, `estimatedMinutes`, `prerequisites[]`, `prerequisiteConcepts[]`, `relatedChapters[]`, `keywords[]`, `objectives[]` (min 1), `learningObjectives[]` (`id`, `statement`, `bloomLevel`, `assessedBy[]`), `lifecycleStatus: "draft"`.
- **Sections (`sections[]`):** Standard `A` (`introduction`), `B` (`explanation`), `C` (`internals`), `D` (`visualization`), `E` (`experiment`), `F` (`practice`), `T` (`troubleshooting`), `G` (`application`), `H` (`assessment`).
- **Mandatory Legacy Fields + `contentBlocks[]`:** `ChapterSchema` requires `explanation` (`overview` min 1, `whyItExists`, `problemItSolves`, `definitions`, `realWorldExamples`, `codeExamples`, `misconceptions`), `internals` (`summary`, `mechanismSteps` min 1, `deepDiveNote`), `practice` (min 1), `troubleshooting[]`, `practicalApplication` (`summary`, `useCases` min 1), and `assessment` (`passingDescription`, `questions[]`, `masteryChallenge`). Chapters also include `contentSchemaVersion: "1.0.0"` and `contentBlocks[]` (`heading`, `paragraph`, `list`, `code`, `table`, `callout`, `diagram`, `visualization`, `math`) for sections `B`, `C`, `D`, `G`. Never use raw HTML or `javascript:`/`data:` links.

## 2. Pedagogical Depth & Worked Examples
- Explain **what** the concept is, **why** it exists, **how it works internally** (CPython object/frame/container/protocol mechanics), **what happens when used**, and **misconceptions**.
- Distinguish `[LANG]` (language semantics), `[CPY]` (CPython implementation detail), `[VER]` (version-specific behavior), and `[GEN]` (general CS/engineering).
- Worked examples progress from minimal concrete illustrations to realistic engineering snippets with explicit `expectedOutput` and explanations.

## 3. Practical Labs, Visualizations & Assets
- **Visualizations:** Reuse registered `visualization.id` values (`python-variables`..`python-typing-pytest`) or declare custom IDs for `Declarative Visual Spec` fallback.
- **SVG Assets:** Stored under `content/books/python-fundamentals/assets/*.svg`, referenced via safe relative POSIX paths (`assets/<name>.svg`) in `assets[]` and `diagram` blocks. Must be valid UTF-8 `<svg>` without `<script>`, `<foreignObject>`, SMIL `<animate>`/`<set>`, `on*=` handlers, or external URLs.
- **Experiments:** Must specify accurate `runtime` (`pyodide`, `wsl-local`, or `network-sim`), deterministic `starterCode`, 2–3 `suggestedTweaks`, `whyItHappens`, and `localGuide` (`environmentLabel`, `filename`, `terminalCommands`, `comparisonNote`). Never claim browser Pyodide mutates host OS/disk/network or supports `input()`.

## 4. Exercises, Assessments & Troubleshooting
- Quantities (~3 practice + ~2 questions + 1 mastery) are **guidelines, not quotas**. Every item must map to a chapter `learningObjective` (`assessedBy`).
- **Supported Kinds:** `multiple-choice` (`mcq`), `multiple-select`, `predict-output`, `fill-code` (`codeTemplate` + `blanks[]` only), `code-challenge` (`coding`), `debugging` (`debug`), `ordering`, `matching`, `numerical`, `short-answer` (`rubric-self`), `practical-challenge` (`rubric-self` + `localCommands`). Never use `human-review` inside chapters.
- **Legacy ID Rule:** Retain existing `exercise.id` values when competency/meaning is equivalent; bump `questionVersion` (`"2.0.0"`) when prompts/answers/harnesses change materially; mint new IDs (`py{NN}-*`) for new items.
- **Troubleshooting:** Every chapter includes `troubleshooting[]` (`symptom`, `cause`, `fix`) targeting real failure modes.

## 5. Sources, Runtime Verification & Lifecycle
- Cite pinned official documentation (`/3.14/` or `/3.12/`), PEPs, and RFCs in `references.json`.
- **Runtime Matrix:** All browser-executable code and `pythonTestHarness` checks **must pass on Pyodide Python 3.12.7**. Verify compatible examples on **Local Python 3.14**; record missing local interpreters (e.g., **Local Python 3.15**) explicitly as `Not verified`.
- **Lifecycle:** Keep all authored/migrated files at `lifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"`. Never auto-promote.
