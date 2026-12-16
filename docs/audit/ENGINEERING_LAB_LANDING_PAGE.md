# Engineering Lab — Product Landing Page & First-Time Learner Education

## 1. Executive Summary

Engineering Lab now serves a dedicated, local-first Product Landing Page at `/` while preserving the learner dashboard at `/dashboard` and all existing learning, library, catalog, project, notes, and settings routes. The page communicates Engineering Lab's editorial philosophy, explains the `Pack → Book → Chapter → Lesson → Practice → Assessment → Mastery` model, details the exact browser storage architecture, highlights browser-data risks, provides an interactive local-storage acknowledgement, and answers common questions honestly.

---

## 2. Explicit Answers to Required Questions

1. **What data is stored locally?**
   - **`localStorage` (`engineering-lab-learner-state-v1` + `:mirror` + `:corrupted`, plus theme keys `color-scheme` and `engineering-lab-color-theme`, learning-time lease key, and `engineering-lab-onboarding-ack-v1`)**: Chapter progress (`lessonProgress`), mastery status, assessment summary results, notes, note drafts, bookmarks, difficult topics, capstone milestone checklist state, active learning time, revision schedules, and theme preferences.
   - **IndexedDB (`engineering-lab-learner-workspace`)**: Multi-file project workspaces (`workspaces`), nested workspace files (`workspace_files`), unsubmitted editor drafts (`editor_drafts`), immutable submission snapshots (`submissions`), execution history (`execution_history`), and migration metadata (`migration_meta`).
   - **IndexedDB (`engineering-lab-library-v1`)**: Installed books (`installed_books`), book package payloads (`book_packages`), installed packs (`installed_packs`), and bundled SVG/diagram assets (`book_assets`).
   - **Cache Storage (`engineering-lab-app-v1`, `engineering-lab-pyodide-v0.27.3`)**: Re-downloadable static application bundles and the self-hosted Pyodide 0.27.3 WebAssembly Python runtime cached by `public/sw.js`.

2. **What happens when the browser is closed?**
   - In a normal (non-incognito) browser profile, closing a tab or the browser preserves `localStorage` and IndexedDB data. Pending 350ms drafts flush on page lifecycle events (`pagehide` / `visibilitychange`), and work restores on the next visit.

3. **What happens when site data is cleared?**
   - Clearing **"cached images and files"** usually removes HTTP/Service Worker caches (re-downloadable app assets and Pyodide runtime files) without necessarily wiping IndexedDB or `localStorage`, though browser dialog wording varies.
   - Clearing **"cookies and site data"**, **"site storage"**, or **IndexedDB** can permanently delete Engineering Lab's `localStorage` and IndexedDB stores—erasing progress, notes, drafts, installed books, and multi-file workspace projects.

4. **What happens when a learner switches devices or browsers?**
   - Each browser profile maintains its own separate local workspace. Progress and workspace files do **not** automatically sync to another browser or laptop.

5. **Does a backup/export facility exist?**
   - **Yes, for `LearnerState` (`localStorage`)**: `Settings & Data Management` (`/settings`) provides `exportLearnerBackup` and `validateAndParseBackup` to export and restore chapter progress, assessment results, notes, bookmarks, learning time, and preferences as JSON.
   - **Verified limitation**: Multi-file project workspaces and editor drafts stored in IndexedDB (`engineering-lab-learner-workspace`) and custom offline ZIP packages are **not** included in the `/settings` JSON export. Both the landing page and the safety checklist state this explicitly.

6. **How does the user know work has saved?**
   - The persistent header indicator (`SaveStatusIndicator`) displays `Saving…` while a write or 350ms debounce is active, `Saved locally` (with timestamp tooltip) once persisted to browser storage, and `Save failed` (with retry and `/settings` backup link) if persistence fails.

7. **What does the first-time user see and acknowledge?**
   - On `/` (`#data-protection`) and in `AppShell.tsx` (only when `installedBooks.length === 0`, `Object.keys(state.lessonProgress).length === 0`, and `engineering-lab-onboarding-ack-v1 !== '1'`), first-time learners see a local-storage warning explaining browser-local storage, site-data deletion risks, and the same-browser/device limitation, with required confirmation checkboxes before dismissing. Returning learners with existing books or progress are not interrupted.

8. **Did the landing page alter any existing learner data or persistence behavior?**
   - **No.** Neither `learnerStore.ts`, `LearnerContext.tsx`, `workspaceStore.ts`, `WorkspaceContext.tsx`, nor `idbStore.ts` was modified. The landing page never writes to `engineering-lab-learner-state-v1` or IndexedDB; onboarding acknowledgement uses a separate dedicated key (`engineering-lab-onboarding-ack-v1`) only upon explicit user action.

---

## 3. Landing Page Structure & Design Decisions

- **Route Architecture**:
  - `/` (`src/app/page.tsx`) renders `LandingPage` with an editorial public header (`LandingHeader` + `ThemeToggle`).
  - `/dashboard` (`src/app/dashboard/page.tsx`) renders `DashboardView`. `AppShell.tsx` sidebar `Dashboard` link points to `/dashboard`; `sitemap.ts` includes `/`.
- **Sections Implemented**:
  - **Hero (`#overview`)**: Editorial split layout with real active book metadata (`Python Fundamentals: Engineering Edition`, 21 chapters / 49h, Pyodide 3.12.7, no account required) and an in-browser workspace preview (`pyf-01`, `Saved locally`, IndexedDB workspace files, Pyodide code/stdout).
  - **Learning Experience (`#learning-experience`)**: 7-stage `Pack → Book → Chapter → Lesson → Practice → Assessment → Mastery` flow and 3-pillar summary.
  - **Design Philosophy**: 6-point editorial breakdown differentiating Engineering Lab from passive video platforms.
  - **Bookshelf & Catalog (`#library`)**: 5-step workflow clarifying that browsing `/catalog` does not auto-install every book.
  - **Local-First Architecture (`#local-first`)**: Plain-language explanation, 4-layer Verified Storage Inventory, and "How saving & status indicators work" (`350ms` debounce, immediate submission/progress writes, immutable submission snapshots, `SaveStatusIndicator` states).
  - **Protect Your Learning Data (`#data-protection`)**: High-visibility `"Before you clear your browser data"` warning + interactive acknowledgement (`DataSafetyWarningBlock`), responsive `@container` Browser Action Comparison Table (8 actions), 6-item Safety Checklist, and honest JSON backup explanation linking to `/settings`.
  - **First-Time Learner Guide**: 6-step onboarding sequence.
  - **FAQ (`#faq`)**: 10 native `<details>`/`<summary>` items with `Expand all` / `Collapse all` (`aria-expanded`).
  - **Footer**: Links to `/dashboard`, `/library`, `/catalog`, `/learning-paths`, `/projects`, `/notes`, and `/settings`.

---

## 4. Files Created or Modified

### Created
- `src/components/landing/LandingData.ts`
- `src/components/landing/LandingInteractive.tsx`
- `src/components/landing/LandingPage.tsx`
- `src/lib/onboarding/acknowledgement.ts`
- `src/app/dashboard/page.tsx`
- `docs/audit/ENGINEERING_LAB_LANDING_PAGE.md`

### Modified
- `src/app/page.tsx` (renders `LandingPage` with landing metadata)
- `src/components/shell/AppShell.tsx` (updated `Dashboard` nav link to `/dashboard` and added lightweight first-run notice for unacknowledged new learners)
- `src/app/globals.css` (added `@container` responsive table styles and reduced-motion-safe FAQ chevron rotation)
- `src/app/sitemap.ts` (added `/` route)

---

## 5. Verification Results

### Automated Checks
- `npm run typecheck` — Passed (exit 0).
- `npm run lint` — Passed (exit 0).
- `npm run validate:curriculum` — Passed (`Books audited: 4`, `Technical validation passing: 4/4`, `Diagnostics: 0 error(s), 0 warning(s)`).
- `npm test` — Passed (`tests 72`, `pass 72`, `fail 0`, `skipped 0`).
- `npm run build` — Passed (`next build`, `35/35` static pages generated, including `/` and `/dashboard`).

### Browser Verification (`http://localhost:3000`, `npm run start`)
- **Desktop (`1280x800`) & Tablet (`768x1024`)**: Zero horizontal overflow, all sections rendered cleanly, FAQ `Expand all` / `Collapse all` and individual toggles worked, and `"Before you clear your browser data"` acknowledgement checkboxes/button persisted across reload.
- **Mobile (`390x844`)**: Initial pass caught a CSS grid `min-w-0` overflow in the Hero `<pre>` block (`534px` width). Added `min-w-0` to Hero grid columns and `max-w-full` to `<pre>`, rebuilt, and re-verified: `0` overflow across `390x844` (`html`/`body` `380px`, `<pre>` `314.67px` with internal horizontal scroll).
- **Routes & Console**: `/`, `/dashboard`, `/library`, `/catalog`, and `/settings` all returned HTTP `200` with `0` console errors and `0` hydration warnings.
- **Keyboard Navigation**: `Tab` order verified across skip link, header brand, theme toggle, mobile menu button, Hero CTAs, `<pre>` region, and FAQ summaries.
- **Limitation**: `page.emulateMedia()` for `prefers-reduced-motion` is not exposed in the browser subagent harness; reduced-motion CSS rules in `src/app/globals.css` were verified by code inspection (`@media (prefers-reduced-motion: no-preference)` for FAQ chevron rotation and existing `@media (prefers-reduced-motion: reduce)` rules).
