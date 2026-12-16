# Upcoming Books in the Public Catalog — Implementation Report

## 1. Three Upcoming Books

The following three planned roadmap books are now represented in the public catalog using their canonical identifiers and slugs:

| Book ID | Slug | Title | Subject | Lifecycle Status |
|---|---|---|---|---|
| `git` | `git-and-github` | `Git & GitHub` | Version Control & Collaboration | `proposed` |
| `networking` | `networking-fundamentals` | `Networking Fundamentals` | Computer Networks & Web Protocols | `proposed` |
| `cs` | `computer-science-fundamentals` | `Computer Science Fundamentals` | Data Structures, Algorithms & Computer Systems | `proposed` |

- No archived curriculum files under `content/archive/` were modified, rewritten, or packaged.
- No chapter counts, learning hours, completion dates, or detailed learning outcomes were invented (`chapterCount: 0`, `chapters: []`, `estimatedHours: 0`, `learningOutcomes: []`).
- `linux` (`published`, `verified`) and `python` (`draft`, `pending_human_review`) remain completely unchanged.

---

## 2. Lifecycle & Schema Changes

- **`src/types/package.ts` & `src/lib/packages/schemas.ts`**: Added `'proposed'` to `ContentLifecycleStatus` (`'proposed' | 'draft' | 'reviewed' | 'verified' | 'published'`).
- **`src/lib/packages/lifecycle.ts`**: Added `'proposed'` to `LIFECYCLE_ORDER`, `ALLOWED_TRANSITIONS` (`proposed: ['proposed', 'draft']`), and `chapterSummary`; `'proposed'` is never eligible for package publication.
- **`src/lib/catalog/schemas.ts`**: Updated `CatalogBookEntrySchema` with `.superRefine` rules so `proposed` entries may omit chapters/hours/outcomes while strictly requiring `curriculumLifecycleStatus === 'proposed'`, `packageArtifact.downloadAvailable === false`, and `packageArtifact.sizeBytes === 0`. Non-`proposed` entries continue to require positive `estimatedHours`, at least 1 chapter, and at least 1 learning outcome.
- **`src/lib/catalog/catalogService.ts`**:
  - Enforced `INVALID_PUBLICATION_LIFECYCLE` if a `proposed` book claims `downloadAvailable: true` or `sizeBytes > 0`.
  - Added `getUpcomingBooks()` (filtering strictly for `proposed` non-downloadable entries) and `getCatalogBookById()` (returning `published` or `proposed` books, never `draft`/`reviewed`).
  - Kept `getPublishedBooks()` strictly limited to `isVerifiedPublishedEntry`.
  - Included upcoming books in `searchCatalog()` labeled `Upcoming · <subjectTitle>`.

---

## 3. Catalog & Landing Presentation Changes

- **`scripts/build-catalog.ts`**: Emits the three `proposed` book entries (`git`, `networking`, `cs`) into `content/catalog/catalog.json`, `content/catalog/books/{git,networking,cs}.json`, and `content/catalog/generated/catalogBundle.ts` with `downloadAvailable: false`, `sizeBytes: 0`, and zero placeholder ZIPs on disk.
- **`src/app/catalog/page.tsx` & `src/components/catalog/BookCatalogBrowser.tsx`**: Added a restrained **Upcoming Books** section with an `Upcoming` badge, short description, and `Planned details →` link, keeping released `Linux Engineering Fundamentals` as the primary installable book.
- **`src/app/catalog/books/[bookId]/page.tsx`**: Added static generation (`generateStaticParams`) and an upcoming detail view for `proposed` books displaying title, `Upcoming` badge, short description, subject/difficulty/prerequisites metadata, and a `"Planned Roadmap Entry — Not Yet Available"` notice with **no** download or installation controls.
- **`src/components/landing/LandingData.ts`**: Added a brief mention of upcoming books in the `Selective Bookshelf` pillar.

---

## 4. Installability & Download Safeguards

- `getPublishedBooks()` excludes `proposed`, `draft`, `reviewed`, and `archived` entries.
- `CatalogBookEntrySchema` and `validateCatalogManifest()` reject any `proposed` entry with `downloadAvailable: true` or `sizeBytes > 0`.
- Zero placeholder ZIPs exist under `public/downloads/` for `git`, `networking`, or `cs`.
- `/catalog/books/git`, `/catalog/books/networking`, and `/catalog/books/cs` render no `DownloadPackageCard`, no ZIP links, and no install buttons.

---

## 5. Validation, Test & Browser Verification Results

### Automated Checks
- `npm run build:packages`: Passed (`python-programming-1.0.0.zip`, `programming-foundations-1.0.0.zip`, `linux-fundamentals-1.0.0.zip`).
- `npm run build:catalog`: Passed (`1` published standalone book + `3` proposed upcoming books; `[PUBLISH GATE HELD]` for `python`).
- `npm run validate:curriculum`: Passed (`Books audited: 4`, `Technical validation passing: 4/4`, `Human pedagogical review approved: 1/4`, `Diagnostics: 0 error(s), 0 warning(s)`).
- `npm run typecheck`: Passed (exit 0).
- `npm run lint`: Passed (exit 0).
- `npm test`: Passed (`tests 73`, `pass 73`, `fail 0`, `skipped 0`), including new test `Upcoming books: proposed books appear in roadmap discovery, cannot be downloaded/installed, and have no placeholder ZIPs` in `tests/public-catalog.test.ts`.
- `npm run build`: Passed (`next build`, `40/40` static pages generated, including `/catalog/books/linux`, `/catalog/books/git`, `/catalog/books/networking`, `/catalog/books/cs`).

### Browser Verification (`http://localhost:3001`, production `next start`)
- `/catalog`: Displays `Linux Engineering Fundamentals` under Published Standalone Books and `Git & GitHub`, `Networking Fundamentals`, `Computer Science Fundamentals` under Upcoming Books with `Upcoming` badges and no download/install controls.
- `/catalog/books`: Lists `Linux Engineering Fundamentals` as `1 published curriculum book(s)` and the 3 upcoming books below.
- `/catalog/books/git`, `/catalog/books/networking`, `/catalog/books/cs`: Each renders title, `Upcoming` badge, description, `"Planned Roadmap Entry — Not Yet Available"`, and zero download/install buttons or `.zip` links.
- `/catalog/books/linux`: Displays all 12 chapters and working `Download linux-fundamentals-1.0.0.zip` (`150,290` bytes).
- Zero console errors and zero failed network requests across all 6 routes.

---

## 6. Remaining Limitations & Manual Deployment

- Note: If an older `next dev` server is left running on port `3000`, it may hold stale cached schema modules in memory until restarted. Restarting `next dev` or running `npm run build && npm run start` serves the updated schema cleanly.
- No Git operations were executed. To commit and push manually:

```powershell
git status
git add src/types/package.ts src/lib/packages/schemas.ts src/lib/packages/lifecycle.ts src/lib/catalog/schemas.ts src/lib/catalog/catalogService.ts scripts/build-catalog.ts src/app/catalog/page.tsx src/components/catalog/BookCatalogBrowser.tsx src/app/catalog/books/[bookId]/page.tsx src/components/landing/LandingData.ts content/catalog tests/public-catalog.test.ts docs/audit/UPCOMING_BOOKS_CATALOG_IMPLEMENTATION.md
git commit -m "feat: add proposed upcoming books to public catalog"
git push
```
