# Engineering Lab — Audit Summary

**Repository:** `c:\Users\ayith\OneDrive\Desktop\learning`  
**Branch:** `feature/public-curriculum-catalog` (`52f68ab`)  
**Audit Date:** 2026-12-09  
**Detailed Reports Created in `docs/audit/`:**
- [ENGINEERING_LAB_CURRENT_STATE.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/ENGINEERING_LAB_CURRENT_STATE.md)
- [FEATURE_COMPLETENESS_MATRIX.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/FEATURE_COMPLETENESS_MATRIX.md)
- [CURRICULUM_QUALITY_AUDIT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/CURRICULUM_QUALITY_AUDIT.md)
- [RELIABILITY_AND_SECURITY_AUDIT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/RELIABILITY_AND_SECURITY_AUDIT.md)
- [TESTING_AND_RELEASE_AUDIT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/TESTING_AND_RELEASE_AUDIT.md)
- [FINAL_COMPLETION_ROADMAP.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/FINAL_COMPLETION_ROADMAP.md)

---

## 1. What Is Genuinely Complete?

- **Local-First Architecture & Monochrome Design System:** Clean Next.js 16.5.1 + TypeScript application with Dark/Light/System grayscale theme tokens, `@media (prefers-reduced-motion: reduce)` CSS rules, zero backend/account coupling, and clean separation between the local workspace (`AppShell`) and public catalog (`/catalog`).
- **Package Schema, Validator & Authoring Kit (`Milestones 1 & 5`):** Comprehensive Zod schemas for `PackManifest`, `BookManifest`, `Chapter`, 9 `ContentBlock` types, 11 `AssessmentQuestion` types, 3 grading modes (`auto`, `rubric-self`, `human-review`), `0.9.x → 1.0.0` schema migration, authoring documentation (`docs/curriculum-authoring/`), and a working benchmark chapter ([benchmark-python-memory](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/samples/benchmark-python-memory/REVIEW_REPORT.md)).
- **Bookshelf, Catalog & Loading Feedback (`Milestones 2, 4, 5.2`):** IndexedDB library registry keeping installed books separate from `localStorage` learner progress, 6 conflict-preview paths for ZIP imports, catalog search/filtering + SHA-256 verification, startup readiness/error recovery UI, pack progress bars, 5-stage ZIP import tracker with cancellation, and Pyodide execution status/cancellation controls (`41/41` Node tests, `tsc`, and `eslint` passing).
- **Interactive Visualizations & Online CodeLab:** 36 working React visualization widgets (`PythonVisuals`, `LinuxVisuals`, `GitVisuals`, `NetworkingVisuals`, `CSVisuals`), safe declarative fallback for external packages, CodeMirror 6 editing, and isolated Web Worker Pyodide execution when online.

---

## 2. What Is Incomplete?

1. **True Offline / PWA Operation & Offline Python Execution:** No Service Worker, no Web App Manifest, and [pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js) fetches Pyodide at runtime from `https://cdn.jsdelivr.net/pyodide/v0.27.3/full/`.
2. **Active Learning Time Tracking:** Not yet designed/wired into code (`LearnerState` v3 schema, route allowlist, 2-minute idle pause, sleep-gap cap, and multi-tab lock are specified in [ENGINEERING_LAB_CURRENT_STATE.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/ENGINEERING_LAB_CURRENT_STATE.md)).
3. **Phase 1 Curriculum Quality & Human Verification (`0/5` books approved):** All 5 Phase 1 books (36 chapters) remain `draft` / `pending_human_review`, still use legacy plain-narrative schemas (`0` `contentBlocks[]`, `0` `troubleshooting[]`, `0` v2 assessment items), have boilerplate 3-box SVGs on Ch. 1 only, and lack human SME sign-off.
4. **Mobile/Tablet Study Panel Access (`<1280px`):** `AppShell` hides LessonView's `rightPanel` (`xl:block` only), blocking tablet/mobile learners from mastery checklists, bookmarks, difficult-topic toggles, prerequisites, and quick notes.
5. **Automated Browser E2E & Cross-Browser Testing:** `npm test` runs exclusively in Node with mocked IndexedDB, `localStorage`, and `Worker`; zero Playwright DOM/Pyodide/browser tests or CI workflows exist.

---

## 3. What Is Broken or Risky?

- **ZIP & SVG Security Bypasses (`Critical`):** Declaring an SVG/HTML payload inside a `.png` file with `mimeType: "image/svg+xml"` bypasses `validateSafeSvgBytes`, and bit-3 data descriptors / `compressedSize = 0` / LF-vs-CD name mismatch / `<svg/onload=...>` can evade zip bomb and regex checks ([zipReader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipReader.ts)).
- **Broken Phase 1 Curriculum Copy (`Critical`):** Unedited author scratch dialogue inside `git03-mastery.prompt` ([03-git-03-pull-requests-reviews.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/git-and-github/chapters/03-git-03-pull-requests-reviews.json#L267)), personal path `C:\Users\ayith\Desktop\learning` in `linux-01` ([01-linux-01-wsl2-ubuntu.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/linux-fundamentals/chapters/01-linux-01-wsl2-ubuntu.json#L233)), broken Capstone `m1` function name (`describe_endpoint` vs `build_request_url`), **13 `passingDescription` mismatches**, and inverted `cs-01` vs `cs-06` standalone prerequisites.
- **Bundled Bookshelf Installs Drop SVG Diagrams (`Critical`):** `libraryService.installBook` uses `putBookAtomic` (skipping `book_assets`), and `content/generated/bundle.ts` omits SVGs—leaving diagrams missing unless installed via ZIP.
- **Public Catalog Lifecycle Override (`Critical`):** `scripts/build-catalog.ts` distributes all 5 `draft` / `pending_human_review` Phase 1 books with `publicationStatus: "published"` whenever `--strict` is omitted.
- **Data Integrity & Runtime Bugs (`Critical`):** Multi-tab `onStorage` overwrites uncommitted drafts; `saveExerciseDraft`/`saveCSProblemDraft` wipe `recordedQuestionVersion`/`gradingMode`/`pendingHumanReview`; `LearnerContext` & `/notes` fail custom-book lookups via static `@/data/curriculum`; failed Pyodide CDN load during `run` permanently poisons `pyodideReadyPromise` while reporting status `'ready'`; `installPack` masks partial failures; CodeMirror creates a keyboard Tab trap; zero Next.js error/not-found boundaries (`error.tsx`, `global-error.tsx`, `not-found.tsx`).

---

## 4. What Must Be Done Before Release?

1. Complete **Milestone M6** (fix ZIP/SVG security bypasses, Pyodide `run` failure recovery, `bundle.ts`/`putBookAtomic` asset storage, `installPack` rollback/error reporting, multi-tab clobbering, draft metadata loss, custom book lookups, and disabled/allowRetry enforcement).
2. Implement **Error Boundaries (`CORE-01`)**, **Responsive `<xl` `rightPanel` (`CORE-03`)**, **Offline Service Worker + cached/local Pyodide (`CORE-02`)**, and **Learning Time Tracking (`TIME-01..03`)** (Milestone M7).
3. Fix keyboard traps and dialog/mobile-drawer **Accessibility (`A11Y-01..02`)** (Milestone M8).
4. Remediate all 5 Phase 1 books (**`CURR-01..03`**) and complete genuine **human pedagogical sign-off (`CURR-05`)** so `npm run validate:curriculum -- --strict-publish` and `npm run build:catalog -- --strict` succeed cleanly without allowlist bypasses (Milestone M9–M10).
5. Stand up automated **Playwright + CI verification (`E2E-01`, `REL-DIST-01..02`)** and run fresh-profile **Learner Acceptance (`E2E-02`)**.

---

## 5. What Can Safely Be Deferred?

- Authoring new Stage 02–09 curriculum books/packs (`02-sql-and-database-engineering`..`09-production-projects-job-prep` — empty scaffold folders can be cleaned up or explicitly scoped as post-Phase-1 catalog packs).
- Optional Lovable visual polish pass (design tokens and monochrome layout already meet engineering workbench usability; any final visual polish is strictly non-blocking).
- Rich note formatting / cloud-optional sync (explicitly out of scope for local-first v1).

---

## 6. Final Implementation Sequence

1. **M6 — Critical Security, Runtime & Persistence Hardening** *(Recommended first implementation milestone)*
2. **M7 — Offline/PWA + Self-Hosted Pyodide, Error Boundaries, Responsive Study Panel & Learning Time Tracking**
3. **M8 — Accessibility Compliance, UX Polish & Phase 1 UI Decoupling**
4. **M9 — Phase 1 Curriculum Remediation, Content Upgrades & Human Pedagogical Review**
5. **M10 — CI/CD, Strict Public Catalog Publishing & End-to-End Learner Acceptance**

---

## 7. Objective Criteria to Declare Engineering Lab "Complete"

Engineering Lab is objectively complete and release-ready **if and only if** all 7 conditions hold simultaneously:
1. All `Critical` and `High` defects in [FINAL_COMPLETION_ROADMAP.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/FINAL_COMPLETION_ROADMAP.md) are resolved with zero `Critical` security, data-loss, or accessibility bugs open.
2. `npm run validate:curriculum -- --strict-publish` and `npm run build:catalog -- --strict` pass with `0` allowlist overrides and `5/5` Phase 1 books + `programming-foundations` holding genuine human-signed `pedagogicalVerification: "verified"`.
3. Active Learning Time tracking accurately logs desktop & mobile engagement across lessons, labs, experiments, and capstone, pauses on hide/blur/2-min idle/sleep, excludes non-study screens, and avoids multi-tab double counting.
4. Full offline cold-reload and offline Python execution pass after initial load with Service Worker + local/cached Pyodide and `book_assets` populated for both bundled and ZIP installs.
5. `npm test`, `tsc --noEmit`, `eslint .`, `npm run build`, and an automated **Playwright desktop + mobile E2E + accessibility suite** execute cleanly in CI against a fresh build (`public/downloads/*.zip` SHA-256 verified).
6. Cross-browser smoke checks pass in Chromium, Firefox, and Safari/WebKit with `0` console/page errors.
7. A full fresh-profile Phase 1 + Capstone learner acceptance walkthrough passes and is signed off.
