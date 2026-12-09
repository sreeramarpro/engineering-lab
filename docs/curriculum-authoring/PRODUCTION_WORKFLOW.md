# Engineering Lab — End-to-End Curriculum Production Workflow

This guide explains how new books and packs go from initial planning in Claude Projects to validated, tested, installable ZIP packages in Engineering Lab—without modifying the Next.js learning engine.

---

## 1. End-to-End Pipeline

```text
1. Claude Authoring (Blueprint -> Map -> Chapter Spec -> JSON + SVG Assets)
        |
        v
2. Structured Source Files (content/books/<slug>/ + optional content/packs/<slug>/)
        |   lifecycleStatus: "draft", pedagogicalVerification: "pending_human_review"
        v
3. Automated Validation (npm run validate:curriculum)
        |   Checks schemas, IDs, chapter order, objective mapping, exercises, assets,
        |   cross-book deps, lifecycle consistency, and reproducible ZIP round-trips
        v
4. Human Review & Lifecycle Progression (CURRICULUM_REVIEW_CHECKLIST.md)
        |   draft -> reviewed -> verified (requires technical PASS + human sign-off)
        v
5. Reproducible ZIP Packaging (npm run build:packages)
        |   Produces dist/packages/<slug>-<version>.zip validated offline
        v
6. Local Browser Installation & Learner QA (/library)
        |   Drag-and-drop ZIP into My Bookshelf -> test experiments, hints, Python, notes
        v
7. Catalog Publication (npm run build:catalog -- --strict)
        |   Only verified packages publish to content/catalog/ & public/downloads/*.zip
```

---

## 2. Step-by-Step Guide for Authors & Maintainers

### Step 1: Author in Claude Using the Kit (`docs/curriculum-authoring/`)
1. Create a Claude Project and paste [`CLAUDE_PROJECT_INSTRUCTIONS.md`](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CLAUDE_PROJECT_INSTRUCTIONS.md) into Project Instructions.
2. Upload [`ENGINEERING_LAB_OVERVIEW.md`](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/ENGINEERING_LAB_OVERVIEW.md), [`CURRICULUM_STANDARDS.md`](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CURRICULUM_STANDARDS.md), [`CONTENT_FORMAT_SPEC.md`](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CONTENT_FORMAT_SPEC.md), and the templates (`BOOK_BLUEPRINT_TEMPLATE.md`, `CHAPTER_SPEC_TEMPLATE.md`, `PRACTICAL_LAB_TEMPLATE.md`, `ASSESSMENT_TEMPLATE.md`).
3. Work sequentially:
   - Approve the **Book Blueprint**.
   - Generate `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and initial `quality-report.json` (`"lifecycleStatus": "draft"`, `"pedagogicalVerification": "pending_human_review"`).
   - Draft **Chapter Specs** before generating chapter JSONs one at a time.
4. Place completed files under `content/books/<book-dir>/` (use `content/samples/authoring-sample-book/` as a working schema example).

### Step 2: Run Automated Curriculum Validation & Quality Audit
```bash
npm run validate:curriculum
```
What this command checks ([`scripts/validate-curriculum.ts`](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/validate-curriculum.ts)):
- Parses every manifest, chapter, glossary, references, curriculum map, and quality report against Zod schemas.
- Detects missing objectives, dangling `assessedBy` links, missing `curriculumMap` coverage, duplicate IDs, chapter ordering gaps, broken prerequisites, incomplete exercises/assessments (`options`/`correctAnswer` bounds or `pythonTestHarness`), missing asset files, unresolved cross-book dependencies, and invalid lifecycle transitions.
- Reproducibly zips and validates every book in memory (`verifyBookDirectoryReproducibility`).
- Emits both:
  - Machine-readable JSON: `dist/reports/curriculum-quality-report.json`
  - Human-readable Markdown: `dist/reports/curriculum-quality-audit.md`

To also enforce strict publishing readiness (exits non-zero if any book lacks human verification):
```bash
npm run validate:curriculum -- --strict-publish
```

### Step 3: Execute Human Review & Promote Lifecycle States
Follow [`CURRICULUM_REVIEW_CHECKLIST.md`](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CURRICULUM_REVIEW_CHECKLIST.md):

| Lifecycle State | Required Conditions (`src/lib/packages/lifecycle.ts`) |
|---|---|
| `draft` | Initial authoring state (`pedagogicalVerification: "pending_human_review"`). |
| `reviewed` | Human reviewer completed editorial/pedagogical pass and recorded `qualityReport.reviewedBy`. |
| `verified` | Passed technical checks **AND** human `pedagogicalVerification: "verified"` **AND** `reviewedBy` set; all chapters also ≥ `verified`. |
| `published` | Previously `verified`, reproducible ZIP validated, and published into static distribution catalog (`npm run build:catalog -- --strict`). |

Lifecycle transitions are guarded programmatically (`validateLifecycleTransition` and `auditBookLifecycle`): skipping states (`draft → published`, `draft → verified`, `reviewed → published`) or marking `verified`/`published` while `pedagogicalVerification !== "verified"` is rejected with actionable errors.

### Step 4: Test Python Code, Packaging & Local Installation
1. Verify all unit/package tests & runtime checks:
   ```bash
   npm test
   npm run typecheck
   npm run lint
   ```
2. Build `.zip` archives into `dist/packages/`:
   ```bash
   npm run build:packages
   ```
3. Launch Engineering Lab locally (`npm run dev` or `npm run build && npm run start`), open `/library` (**My Bookshelf → Import Pack**), drop the `.zip`, confirm installation preview, and manually test chapters, visualizations, Pyodide experiments, staged hints, and mastery challenges.

### Step 5: Publish Verified Packages
```bash
npm run build:catalog -- --strict
```
Any book or pack not in `"verified"`/`"published"` state with `"pedagogicalVerification": "verified"` is blocked from becoming `"published"` in strict catalog builds.

---

## 3. Current Phase 1 Curriculum Lifecycle Audit

The five existing Phase 1 books (`python`, `linux`, `git`, `networking`, `cs`) and `programming-foundations` pack:
- Pass **5/5** technical schema, referential integrity, exercise completeness, and reproducible ZIP validation checks (`npm run validate:curriculum`).
- Remain truthfully in **`lifecycleStatus: "draft"`** with **`pedagogicalVerification: "pending_human_review"`** (`0/5` human-verified) and are **NOT** auto-promoted.
- Under `build-catalog.ts`, newly authored packages outside the grandfathered Milestone 4 migrated Phase 1 preview list (and all builds with `--strict`) are strictly prevented from entering `published` until human verification is completed and recorded.
