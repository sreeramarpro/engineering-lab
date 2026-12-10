# Engineering Lab — Testing & Release Readiness Audit

---

## 1. Existing Verification Infrastructure (Observed Results)

During this audit, the following commands were run directly against the current repository (`feature/public-curriculum-catalog` @ `52f68ab`):

| Script / Command | Scope | Latest Result | Execution Environment |
|---|---|---|---|
| `npm test` (`npx tsx --test` across 7 files) | Package schemas, validator, IDB store, library service, ZIP security, catalog service, authoring lifecycle, content blocks, assessment evaluator, loading/Pyodide state machines | **41/41 tests passed** (`3020.9ms`) | **Node.js only** with custom in-memory mocks |
| `npm run typecheck` (`tsc --noEmit`) | TypeScript 6.0.3 strict type checking across app, scripts, and tests | **Passed** (`0` errors) | Node / tsc |
| `npm run lint` (`eslint .`) | Next.js core-web-vitals & TypeScript ESLint rules (ignores `public/workers/**`) | **Passed** (`0` errors, `0` warnings) | Node / ESLint |
| `npm run validate:curriculum` | `scripts/validate-curriculum.ts` across 5 Phase 1 books + 2 sample books + 1 pack | **Passed structural checks** (`7/7` technical pass, `0` errors, `0` warnings; `0/7` pedagogically verified) | Node `fs` |
| `npm run build:packages` & `npm run build:catalog` | Generates 6 ZIPs + hashes SHA-256 + validates catalog & `public/downloads/*.zip` | Ran in Milestone 5.2 prior to audit (`6` ZIPs in `dist/packages/` & `public/downloads/`) | Node `fs` + `fflate` |
| `npm run build` | Production Turbopack build (`next build`) | Ran cleanly at `52f68ab` (`60/60` routes generated; not modified since) | Next.js / Node |

### What Tests Rely on Mocks vs. Real Runtime
Inspection of all 7 files in [tests/](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/package-architecture.test.ts) confirms **100% of `npm test` runs in Node.js without a browser DOM, real IndexedDB, or WebAssembly Pyodide**:
- [library-bookshelf.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/library-bookshelf.test.ts), [zip-pack-installer.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/zip-pack-installer.test.ts), [public-catalog.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/public-catalog.test.ts), [learning-experience-engine.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/learning-experience-engine.test.ts), and [loading-states.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/loading-states.test.ts) each embed local `createMockIDBFactory()` / `createMemoryIDBFactory()` and `createMemoryLocalStorage()` mocks.
- [loading-states.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/loading-states.test.ts#L195) replaces `Worker` with a fake `WorkerLike` stub (`makeWorker`).
- **Missing from `package.json`:** Neither a real browser test suite (Playwright/WebDriver) nor the standalone persistence/Python-harness checks (previously run as scratch scripts outside the repo) exist as committed `npm` scripts. Also `eslint.config.mjs:8` explicitly ignores `public/workers/**`.

---

## 2. Untested Critical Paths & Missing Tests

1. **Zero Automated React / DOM / Browser E2E Tests:**
   - Every component under `src/components/**` and route under `src/app/**` has **0** automated unit/component/Playwright regression tests.
   - Cross-page UI state flows (`LearnerContext` + `LibraryContext` + Next App Router navigation) are verified only via ad-hoc manual browser sessions, not repeatable CI tests.
2. **Untested Multi-Tab Concurrency:**
   - Zero tests verify concurrent edits between Tab A (debounced draft) and Tab B (saved progress) via real `window.storage` events or cross-tab IndexedDB version/state drift.
3. **Untested v2 Content & Assessment UIs in Real Browsers:**
   - None of the 5 Phase 1 books use `contentBlocks[]`, `multiple-select`, `fill-code`, `numerical`, `ordering`, `matching`, `short-answer` (`rubric-self`), or `human-review`, so those UI renderers (`src/components/assessment/*`, `RichContentRenderer`) have never been exercised by a real end-to-end learner flow on built-in books.
4. **Untested Failure & Adversarial Paths:**
   - Worker `ensurePyodide()` failure during `type === 'run'` (currently masks failure as `'ready'`).
   - Browser IDB storage eviction (`navigator.storage.persisted()`), blocked upgrades (`onblocked`), and `QuotaExceededError` during multi-book `installPack` partial writes.
   - Bit-3 data descriptor / spoofed-header zip bombs, `compressedSize = 0` bombs, and `.png`-named `image/svg+xml` MIME spoofing payloads.
   - `prefers-reduced-motion: reduce` live media emulation (`page.emulateMedia` was unavailable during prior browser runs).
   - Cross-browser verification in Safari/WebKit and Firefox (only Chromium was tested manually).
   - **Bundled vs. ZIP Chapter SVG Rendering:** Automated tests did not catch that bundled `installBook()` leaves `book_assets` empty while ZIP install populates SVGs.

---

## 3. Production Build, Distribution & Deployment Risks

1. **Gitignored Distribution Artifacts (`public/downloads/*.zip` & `dist/`):**
   - `.gitignore:30-31` excludes `/dist/` and `/public/downloads/*.zip`. A fresh clone or standard Vercel/Docker/Netlify deploy running only `npm install && npm run build` will deploy `/catalog` pages **without any `.zip` files in `public/downloads/`**! Download cards would silently fail availability checks (`ArtifactMissing`) unless `npm run build:catalog` runs as an explicit prebuild/CI step (or static `.zip` assets are published to release storage).
2. **Public Catalog Ships Draft/Unreviewed Content Without `--strict`:**
   - [package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json#L13) runs `build-catalog.ts` without `--strict`. Because `LEGACY_MIGRATED_PHASE1_ALLOWLIST` bypasses `auditBookLifecycle().eligibleForPublishing`, running `npm run build:catalog` currently publishes all 5 `draft` / `pending_human_review` Phase 1 books on `/catalog`.
3. **Zero CI/CD Pipeline:**
   - No `.github/workflows/` directory exists to enforce `npm test`, `npm run typecheck`, `npm run lint`, `npm run validate:curriculum`, `npm run build:catalog -- --strict`, or E2E Playwright checks before merges to `main`.
4. **External Runtime & Build Dependencies Preventing Full Offline Operation:**
   - Runtime Pyodide (`https://cdn.jsdelivr.net/pyodide/v0.27.3/full/`) fails completely offline or behind strict firewalls.
   - `next/font/google` in [layout.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/layout.tsx#L2) requires internet connectivity during `next build`.
   - Zero Service Worker / PWA manifest means offline page reloads after closing/reopening the browser fail once volatile HTTP cache expires.
5. **Catalog Builder Scalability Gap:**
   - `scripts/build-catalog.ts` ignores any pack outside `content/packs/programming-foundations` and throws if a book isn't in hardcoded `SUBJECT_DEFS`.
6. **Documentation vs. Reality Drift:**
   - Documentation under `docs/` describes `public/downloads/*.zip` publishing, offline installation, and `contentBlocks`/`AssessmentQuestion` v2 authoring as production workflows, whereas `scripts/build-catalog.ts` still ships legacy Phase 1 `draft` allowlist overrides, `Pyodide` requires live CDN access, and `0` built-in chapters use the v2 content/assessment schemas yet.
