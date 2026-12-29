# Certification Lab — Product & Architecture Specification

**Status:** Product Announcement & Architectural Proposal (`Coming Soon`)  
**Pilot Track:** AWS Certified Cloud Practitioner (`aws-clf-c02` / `CLF-C02`)  
**Scope:** Architectural blueprint for future implementation; the certification engine, content packages, and mock exam runner are **not** built yet.

---

## 1. Product Vision & Independence

**Certification Lab** is an independent learning pathway within Engineering Lab dedicated to structured preparation for professional technology certifications. Unlike open-ended engineering textbooks or multi-course role packs, certifications are anchored to **external vendor exam guides**, **official domain weightings**, **objective checklists**, and **timed mock examinations**.

### Planned Capabilities
- Exam-aligned learning material organized strictly around official exam domains and task statements.
- Structured certification objectives with clear exam-weighting context.
- Detailed conceptual explanations of cloud/platform mechanisms (not memorize-and-dump trivia).
- Side-by-side service and technology comparisons (e.g., selecting the right AWS compute, storage, or database service under scenario constraints).
- Scenario-based practice exercises mapping real requirements to platform decisions.
- Original, scenario-grounded assessment question banks (strictly avoiding copyrighted exam dumps).
- Timed mock examinations matching official exam timing and domain weighting proportions.
- Domain-level performance analytics.
- Local-first revision and exam-readiness tracking.

### Strict Independence from Books, Packs, and Projects
Certification Lab must remain independent of Engineering Lab's **Books**, **Packs**, and **Projects**:
- A **Book** teaches durable engineering foundations from first principles (`content/books/`, `BookManifest`).
- A **Pack** bundles role-oriented Books, Competencies, and Projects (`content/packs/`, `PackManifest`).
- A **Project** evaluates multi-milestone applied implementation (`content/projects/`).
- A **Certification Track** teaches toward a vendor-governed examination blueprint, scored mock simulations, and domain-weighted readiness analytics.

Shared platform infrastructure (local-first IndexedDB storage, `localStorage` learner progress/notes/bookmarks, monochrome/theme system, `AppShell` navigation, search, and offline package verification) may be reused without coupling `CertificationTrack` schemas into `BookManifest` or `PackManifest`.

---

## 2. Repository Conventions Check & Proposed Locations

Inspected repository layout (`src/` and `content/`):
- **Current `content/` layout:** `content/books/`, `content/packs/`, `content/projects/`, `content/competencies/`, `content/proposed/`, `content/catalog/`.
- **Current `src/` layout:** `src/app/`, `src/components/<domain>/`, `src/context/`, `src/data/`, `src/lib/<domain>/`, `src/types/`.

### Proposed Future Locations
1. **Canonical Content (`content/certifications/`):** Aligns directly with `content/books/`, `content/packs/`, and `content/projects/`. Each certification track (e.g., `content/certifications/aws-clf-c02/`) will hold its own `track.json` manifest, `blueprint.json`, domain modules, lesson specs, and question bank metadata.
2. **Application Feature Code (`src/features/certifications/` vs. `src/lib/certifications/` + `src/components/certifications/`):**
   - `src/features/` does not currently exist in `src/`.
   - **Recommendation:** Either introduce `src/features/certifications/` as the first self-contained feature module (co-locating domain schemas, mock-exam timer/scorer, readiness analytics, and UI components while `src/app/certifications/` stays thin), **or** follow the existing split (`src/types/certifications.ts`, `src/lib/certifications/`, `src/components/certifications/`) before the first implementation milestone. Either avoids modifying existing Book/Pack/Project modules.

---

## 3. Target Content & Runtime Data Model (Future Implementation)

| Entity | Purpose | Key Fields (Planned) |
|---|---|---|
| **Certification Manifest** (`CertificationTrackManifest`) | Track identity, lifecycle, compatibility, and asset index | `id` (`aws-clf-c02`), `provider`, `examCode` (`CLF-C02`), `title`, `level`, `version`, `lifecycleStatus`, `pedagogicalVerification`, `examGuideVersion` |
| **Exam Blueprint** (`ExamBlueprint`) | Authoritative vendor exam metadata & domain weighting contract | `durationMinutes`, `totalQuestions`, `scoredQuestions`, `unscoredQuestions`, `passingScore`, `scoreScale`, `domains[]` (`id`, `title`, `weightPercent`, `taskStatements[]`) |
| **Learning Objectives** (`CertificationObjective`) | Atomic, testable statements mapped to official exam tasks | `id`, `domainId`, `taskId`, `statement`, `servicesCovered[]` |
| **Modules & Lessons** (`CertificationModule`, `CertificationLesson`) | Exam-aligned explanations, service comparisons, failure scenarios, and visual diagrams | `id`, `moduleId`, `objectiveIds[]`, `sections[]`, `comparisonTables[]`, `estimatedMinutes` |
| **Original Question Bank** (`CertificationQuestionBank`) | Scenario-based MC & multiple-response questions authored from first principles | `id`, `domainId`, `objectiveIds[]`, `format` (`single-select` \| `multi-select`), `prompt`, `options[]`, `correctOptionIds[]`, `rationale`, `serviceComparisons` |
| **Mock Examinations** (`MockExamBlueprint`) | Domain-weighted blueprint generator pulling non-overlapping bank items | `id`, `trackId`, `timeLimitMinutes`, `questionCount`, `domainQuotas` |
| **Exam Attempts** (`CertificationAttemptRecord`) | Immutable local IndexedDB record of completed timed or untimed practice/mock runs | `attemptId`, `trackId`, `mode`, `startedAt`, `completedAt`, `answers`, `domainBreakdown`, `simulatedScaledResult` |
| **Readiness Analytics** (`ReadinessSummary`) | Local-first diagnostic derived from objective coverage, spaced-review decay, and mock performance | `domainReadiness[]`, `weakObjectives[]`, `recommendedReviewQueue[]` |

---

## 4. Lifecycle, Distribution & Local-First Policy

- **Independent Lifecycle & Validation:** Certification tracks will enforce separate technical schema validation and human pedagogical/accuracy verification (`pedagogicalVerification: "verified"`) plus official exam-guide version pinning (important when vendors retire `CLF-C02` for future revisions).
- **Local-First Persistence:** Mock attempts, question rationales, readiness analytics, and installed certification packages will live locally in IndexedDB and `localStorage` with JSON export/import support—no mandatory cloud account or backend server.
- **Trademark & IP Hygiene:** Never copy proprietary exam questions or AWS trademarked partner seals without license; author all explanations, comparisons, and question banks independently against public AWS documentation and the official exam guide.
