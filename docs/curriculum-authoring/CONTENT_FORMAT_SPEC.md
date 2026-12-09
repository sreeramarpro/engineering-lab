# Engineering Lab — Canonical Content Format Specification (Schema v1.0.0)

This specification reflects the **exact** TypeScript interfaces ([`src/types/package.ts`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/types/package.ts)), Zod runtime schemas ([`src/lib/packages/schemas.ts`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/schemas.ts)), package validators ([`src/lib/packages/validator.ts`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/validator.ts)), and reader components ([`LessonView.tsx`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/LessonView.tsx), [`AssessmentEngine.tsx`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/AssessmentEngine.tsx)).

Do not invent undocumented fields—JSON packages violating Zod schemas or referential rules are rejected by `loadBookFromDirectory` and `extractAndValidateCurriculumZip`.

---

## 1. Directory Layout Inside a Book Package

```text
<book-dir>/                     # e.g. content/books/distributed-systems/
  book.json                     # Required BookManifest
  curriculum-map.json           # Required CurriculumMap
  glossary.json                 # Required BookGlossaryFile
  references.json               # Required BookReferencesFile
  quality-report.json           # Required QualityReport
  chapters/
    01-<chapter-id>.json        # Contiguous order 1..N
    02-<chapter-id>.json
  assets/                       # Safe relative static files (.svg, .png, .webp, .jpg, .gif)
    <diagram-name>.svg
  projects/                     # Optional: referenced by book.json -> projectsPath / weeklyProblemsPath
    capstone-project.json
    weekly-problems.json
```

When referenced from a Pack (`content/packs/<pack-slug>/pack.json`), shared workspace books use `"path": "../../books/<book-dir>"` (and the pack ZIP builder copies each book cleanly into `books/<book-dir>/` inside the `.zip`).

---

## 2. Core Versioning & Stable ID Rules

- `schemaVersion`: SemVer matching major `1.x.x` (currently `"1.0.0"`). Legacy `0.9.x` manifests migrate via `migratePackageSchema()`, while unsupported majors like `2.0.0` are rejected.
- `contentVersion` (books) / `packageVersion` (packs): SemVer string (`MAJOR.MINOR.PATCH`). Bump content version on curriculum revisions while **keeping all IDs unchanged**.
- **Stable Unique IDs**:
  - `book.id`: Unique across all packs/books (e.g. `"python"`, `"sql-foundations"`).
  - `chapter.id`: Globally unique across the pack and immutable across updates (learner mastery, notes, bookmarks, and drafts persist by `chapter.id`).
  - `exercise.id` (`practice[]`, `assessment.questions[]`, `assessment.masteryChallenge`) and `learningObjective.id`: Globally unique within the book.
- **Safe Relative POSIX Paths (`SafeBookRelativePathSchema`)**:
  - All `book.json` internal paths and `assets[].relativePath` must NOT start with `/`, `\`, `~`, Windows drive letters (`C:\`), URL schemes (`http://`, `https://`, `file://`, `javascript:`, `data:`), or contain `..`, `\`, or NUL bytes.

---

## 3. Book Files Specification

### A. `book.json` (`BookManifestSchema`)

Required keys:
- `schemaVersion`: `"1.0.0"`
- `id`, `slug`, `title`, `shortTitle`, `description`, `accentLabel`, `iconKey` (`"code" | "terminal" | "git" | "globe" | "cpu"` or icon key string)
- `contentVersion`: SemVer string (e.g. `"1.0.0"`)
- `subject`: Subject display label
- `difficulty`: `"foundational" | "intermediate" | "advanced"`
- `estimatedHours`: Positive number
- `prerequisites`: `string[]` of prerequisite `book.id` strings (`[]` if none)
- `learningOutcomes`: `LearningObjective[]` (min 1) — `{ id, statement, bloomLevel, assessedBy }`
  - `bloomLevel`: `"remember" | "understand" | "apply" | "analyze" | "evaluate" | "create"`
- `modules`: Non-empty array of `{ id, title, description, chapterIds[] }` — **every chapter in `chapterFiles` must appear in exactly one module**.
- `chapterFiles`: Non-empty array of relative POSIX paths (e.g. `"chapters/01-intro.json"`).
- `curriculumMapPath`: `"curriculum-map.json"`
- `glossaryPath`: `"glossary.json"`
- `referencesPath`: `"references.json"`
- `qualityReportPath`: `"quality-report.json"`
- `projectsPath` *(optional)*, `weeklyProblemsPath` *(optional)*
- `assetsDir`: `"assets"`
- `lifecycleStatus`: `"draft" | "reviewed" | "verified" | "published"` (must match `quality-report.json`; authors MUST set `"draft"`).

### B. `curriculum-map.json` (`CurriculumMapSchema`)

Required keys:
- `schemaVersion`, `bookId` (must match `book.json` `id`), `contentVersion`
- `subjectObjectives`: Non-empty `LearningObjective[]`
- `bookPrerequisites`: `string[]` (align with `book.json` `prerequisites`)
- `externalPrerequisites` *(optional)*: `string[]` of specific chapter IDs in *other* books when validated standalone
- `conceptDependencies`: `{ fromConcept, toConcept, relation: "prerequisite" | "builds-on" | "contrasts-with", chapterId? }[]`
- `chapterOutcomes`: Entry for **every chapter** — `{ chapterId, order, objectiveIds[], prerequisites[] }` (IDs must match chapter `learningObjectives` and `order`)
- `assessmentCoverage`: Entry for **every chapter** — `{ chapterId, practiceCount, assessmentQuestionCount, hasMasteryChallenge, coveredObjectiveIds[] }`
- `practicalCompetencies`: Non-empty `string[]`
- `completionCriteria`: `{ minimumPracticeSolvedRatio (0..1), requireAllAssessmentQuestions (boolean), requireMasteryChallenge (boolean), requireExperimentRun (boolean), description }`

### C. `glossary.json` (`BookGlossaryFileSchema`)

- `schemaVersion`, `bookId`, `contentVersion`
- `terms`: `{ id, term, courseId (same as bookId), shortDef, engineeringContext, relatedLessonId? }[]`
  - Every `id` must be unique and `relatedLessonId` (when set) must resolve to an existing chapter.

### D. `references.json` (`BookReferencesFileSchema`)

- `schemaVersion`, `bookId`, `contentVersion`
- `references`: `{ id, title, url? (must start with http:// or https://), kind: "official-docs" | "specification" | "book" | "article" | "tool", notes, chapterIds? }[]`

### E. `quality-report.json` (`QualityReportSchema`)

- `schemaVersion`, `bookId`, `contentVersion`
- `lifecycleStatus`: Author at `"draft"`
- `lastUpdatedAt`: ISO-8601 timestamp string
- `reviewedBy` *(optional string)*: Omit until human review occurs; required for `reviewed`, `verified`, `published`.
- `pedagogicalVerification`: `"pending_human_review" | "verified"` (**always `"pending_human_review"` at authoring time**)
- `checks`: `{ name, status: "passed" | "pending" | "failed", notes }[]`
- `notes`: Summary string

---

## 4. Chapter File Specification (`ChapterSchema`)

### Ordering & Prerequisites Rules
- `order`: Positive integer, strictly contiguous `1..N` across all chapters in the book (no gaps or duplicates).
- `week`: Positive integer.
- If chapter `B` lists `A` in `B.prerequisites`, chapter `A` MUST precede `B` (`A.week < B.week` or `(A.week === B.week && A.order < B.order)`).

### Top-Level Fields
- `schemaVersion`, `id`, `slug`, `bookId`, `moduleId`, `moduleTitle`, `order`, `week`, `title`, `shortDescription`, `estimatedMinutes`
- `prerequisites`: `string[]` (chapter IDs)
- `prerequisiteConcepts`: `string[]` (concept names expected from prior material)
- `relatedChapters`: `string[]` (chapter IDs)
- `keywords`: `string[]`
- `commands` *(optional)*: `string[]`
- `objectives`: Non-empty `string[]` rendered in Section A
- `learningObjectives`: Non-empty `LearningObjective[]` where each `assessedBy` references valid exercise/assessment IDs in this chapter
- `sections`: Array of Section descriptors (`A`, `B`, `C`, `D`, `E`, `F`, `G`, `H`, optional `T`):
  - Allowed `type`: `"introduction" | "explanation" | "internals" | "visualization" | "experiment" | "practice" | "troubleshooting" | "application" | "assessment"`
  - Allowed `key`: `"A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "T"`

### Rich Structured Content Blocks (`contentSchemaVersion: "1.0.0"` — Preferred)
Chapters may provide `contentSchemaVersion?: "1.0.0"` and `contentBlocks?: ContentBlock[]` alongside legacy `explanation` (keeping both guarantees backward compatibility while unlocking rich structured textbook rendering in [`RichContentRenderer.tsx`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/content/RichContentRenderer.tsx) for sections `"B"`, `"C"`, `"D"`, `"G"`).

**Inline Runs (`InlineRun[]`)** — structured spans (no raw HTML):
- `{ "type": "text", "text": "..." }`
- `{ "type": "bold", "text": "..." }`
- `{ "type": "italic", "text": "..." }`
- `{ "type": "code", "text": "..." }`
- `{ "type": "math", "tex": "..." }` (rendered deterministically offline via [`mathRenderer.ts`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/content/mathRenderer.ts))
- `{ "type": "link", "text": "...", "href": "/catalog/..." | "https://..." }` (`javascript:` and `data:` are rejected)

**Supported `ContentBlock` Types** (each accepts optional `id?: string` and `section?: "B" | "C" | "D" | "G"`):
1. `heading`: `{ "type": "heading", "level": 2 | 3 | 4, "text": "..." }`
2. `paragraph`: `{ "type": "paragraph", "runs": InlineRun[] }`
3. `list`: `{ "type": "list", "ordered": boolean, "items": InlineRun[][] }`
4. `code`: `{ "type": "code", "language": "python" | "bash" | "json" | "yaml" | "text" | "ini", "code": "...", "title?": "...", "caption?": "...", "expectedOutput?": "...", "highlightLines?": [1, 3] }`
5. `table`: `{ "type": "table", "headers": string[], "rows": InlineRun[][][], "caption?": "..." }` (every row length must match `headers.length`; renders horizontally scrollable on narrow screens)
6. `callout`: `{ "type": "callout", "variant": "note" | "warning" | "important-concept" | "tip", "title": "...", "runs": InlineRun[], "items?": string[] }`
7. `diagram`: `{ "type": "diagram", "assetId?": "...", "relativePath?": "assets/...", "title": "...", "altText": "...", "caption?": "...", "textFallback?": "..." }`
8. `visualization`: `{ "type": "visualization", "visualizationId": "...", "title": "...", "description": "...", "whatYouAreSeeing": "..." }`
9. `math`: `{ "type": "math", "tex": "...", "display?": true, "caption?": "..." }`

**Legacy Compatibility**: Chapters without `contentBlocks` continue rendering Sections B, C, and G natively via legacy fields (`explanation.overview[]`, `definitions[]`, `codeExamples[]`, `misconceptions[]`) and can also be adapted via [`adaptLegacyExplanationToContentBlocks`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/content/legacyAdapter.ts). Note that legacy prose string fields (`overview`, `prompt`, `explanation`) render as plain JSX text without Markdown AST parsing.

### Visuals & Registered Visualization IDs
`visualization`: `{ id, title, description, whatYouAreSeeing }`:
- Interactive UI widgets exist only for registered IDs in [`src/components/visualizations/visualizationRegistry.tsx`](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/visualizationRegistry.tsx) (`python-*`, `linux-*`, `git-*`, `net-*`, `cs-*`).
- **Any custom `visualization.id` in a new book renders safely using the built-in `Declarative Visual Spec` interactive confirmation host**, paired cleanly with any local diagrams declared in `assets[]` (`image/svg+xml`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`).

### Experiment (`LabExperimentSchema`)
`{ title, instructions, runtime, starterCode, suggestedTweaks[], whyItHappens, localGuide }`:
- `runtime`: `"pyodide" | "wsl-local" | "git-sim" | "network-sim" | "declarative"`
- `localGuide`: `{ environmentLabel, filename, terminalCommands[], comparisonNote }`

### Exercises & Assessment (`ValidatedExerciseSchema`, `AssessmentSchema`)
Every item in `practice[]`, `assessment.questions[]`, and `assessment.masteryChallenge` supports optional `questionVersion` (default `"1.0.0"`), `gradingMode` (`"auto" | "rubric-self" | "human-review"`), `allowRetry`, `maxAttempts`, and `timeoutMs` (`500..30000`). If `questionVersion` is bumped in a package update, prior solved progress for an older version is flagged as stale without erasing attempt history.

**11 Canonical Assessment Types (+ Legacy Aliases)**:
- `"multiple-choice"` *(legacy `"mcq"`)*: `options[]` (>= 2) + 0-based `correctAnswer` integer index (`auto`).
- `"multiple-select"`: `options[]` (>= 2) + `correctIndices: number[]` (`auto`).
- `"predict-output"`: optional `codeSnippet` + `options[]` (>= 2) + 0-based `correctAnswer` integer index (`auto`).
- `"fill-code"`: `codeTemplate` + `blanks: { id, label?, acceptedAnswers[], caseSensitive? }[]` OR `starterCode` + `pythonTestHarness` (`auto`).
- `"code-challenge"` *(legacy `"coding"`)* & `"debugging"` *(legacy `"debug"`)*: `starterCode` + `pythonTestHarness` + `solutionCode` (`auto` in Pyodide).
- `"ordering"`: `orderingItems: { id, text }[]` + `correctOrder: string[]` (`auto`).
- `"matching"`: `matchingPairs: { id, left, right }[]` (`auto`).
- `"numerical"`: `correctNumber` + optional `tolerance` (default `0`) + optional `unit` (`auto`).
- `"short-answer"`: `rubricCriteria: { id, label, required? }[]` + `sampleResponse` (`rubric-self`), `expectedKeywords[]` (`auto`), OR `humanReviewPrompt` (`human-review`).
- `"practical-challenge"`: `checklistCriteria[]` + `localCommands[]` (`rubric-self` or `human-review`) OR `starterCode` + `pythonTestHarness` (`auto`).

- `assessment`: `{ passingDescription, questions: Exercise[], masteryChallenge: Exercise }`
- `troubleshooting`: `{ symptom, cause, fix }[]`
- `practicalApplication`: `{ summary, useCases: { role, scenario }[] }`
- `lifecycleStatus`: `"draft" | "reviewed" | "verified" | "published"`

---

## 5. Complete Minimal References

- Canonical starter fixture: `content/samples/authoring-sample-book/`
- Full Milestone 5.1 benchmark chapter (rich `contentBlocks` + multi-type assessments + diagrams): `content/samples/benchmark-python-memory/`.
