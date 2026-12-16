# Linux Engineering Fundamentals — Book Release Report

## 1. Lifecycle Changes

In accordance with the repository's canonical lifecycle schema (`ContentLifecycleStatus = 'draft' | 'reviewed' | 'verified' | 'published'`) and publication safeguards (`src/lib/packages/validator.ts`, `src/lib/packages/lifecycle.ts`, `src/lib/catalog/catalogService.ts`), and with Project Owner release approval recorded:

- Moved working Linux package from `content/samples/linux-engineering-fundamentals/` to canonical `content/books/linux-engineering-fundamentals/`.
- Updated `content/books/linux-engineering-fundamentals/book.json`:
  - `lifecycleStatus`: `"draft"` → `"published"`
  - `pedagogicalVerification`: `"pending_human_review"` → `"verified"`
  - Preserved `id: "linux"`, `slug: "linux-fundamentals"`, `contentVersion: "1.0.0"`, `estimatedHours: 30.3`, all 12 chapters (`lin-01` through `lin-12`), and 8 capstone milestones (`lin-capstone-service-diag`).
- Updated `content/books/linux-engineering-fundamentals/quality-report.json`:
  - `lifecycleStatus`: `"published"`
  - `pedagogicalVerification`: `"verified"`
  - `reviewedBy`: `"Project Owner"`
  - `lastUpdatedAt`: `"2026-12-16T15:54:00Z"`
- Updated all 12 chapter manifests (`chapters/01-lin-01-...json` through `chapters/12-lin-12-...json`) to `lifecycleStatus: "published"`.
- Python (`python`), `programming-foundations`, and all other books were **not** modified or released.

---

## 2. Package Version & Identity

- **Book ID**: `linux`
- **Slug**: `linux-fundamentals`
- **Title**: `Linux Engineering Fundamentals`
- **Content Version**: `1.0.0`
- **Package Schema Version**: `1.0.0`
- **Subject**: `Operating Systems & Shell Engineering` (`operating-systems`)
- **Estimated Study Time**: `30.3` hours (canonical `book.json` value)
- **Chapters**: `12` (`lin-01-kernel-userspace-wsl2` through `lin-12-wsl2-troubleshooting-workflows`)
- **Capstone**: `lin-capstone-service-diag` (`8` milestones: `m1` through `m8`)

---

## 3. ZIP Contents & Checksum

- **Distribution Archive**: `public/downloads/linux-fundamentals-1.0.0.zip` (also built in `dist/packages/linux-fundamentals-1.0.0.zip`)
- **Size**: `150,290` bytes (`146.8 KB`)
- **SHA-256**: `daacfe049607e9ca557867730611c5cf7f0484bdae128483c43efee48d75a276`
- **ZIP Entries (`30` files total)**:
  - `book.json`, `curriculum-map.json`, `glossary.json`, `quality-report.json`, `references.json`
  - `chapters/01-lin-01-kernel-userspace-wsl2.json` through `chapters/12-lin-12-wsl2-troubleshooting-workflows.json` (12 files)
  - `assets/diagrams/*.svg` (12 SVG diagrams)
  - `projects/lin-capstone-service-diag.json`
- **Excluded**: Zero research registers, authoring notes, review reports, internal audits, or temporary files are present in the archive.

---

## 4. Catalog Metadata & Routes

Updated `scripts/build-packages.ts` and `scripts/build-catalog.ts` so standalone canonical books under `content/books/` are packaged and published alongside pack-based entries while preserving strict publication gates:

- **Published Catalog Manifest**: `content/catalog/catalog.json` & `content/catalog/generated/catalogBundle.ts`
- **Book Catalog Entry**: `content/catalog/books/linux.json` (`publicationStatus: "published"`, `pedagogicalVerification: "verified"`, `downloadAvailable: true`)
- **Subject Entry**: `content/catalog/subjects/operating-systems.json`
- **Routes**:
  - `/catalog` — lists `Linux Engineering Fundamentals` (`1` published standalone book, `0` published packs, `12` chapters, `~30.3h`)
  - `/catalog/books` — lists `Linux Engineering Fundamentals`
  - `/catalog/books/linux` — static SSG book detail page with 12-chapter list, capstone summary, SHA-256 checksum, and download CTA
  - `/catalog/subjects/operating-systems` — static SSG subject page
  - `/downloads/linux-fundamentals-1.0.0.zip` — public static ZIP artifact
- Unpublished/draft books (`python`, `programming-foundations`) remain excluded from `getPublishedBooks()` and `getPublishedPacks()`.

---

## 5. Download & Selective-Loading Verification

- Loading `/catalog`: `31` network requests, `0` `.zip` requests, `0` failed requests.
- Loading `/catalog/books/linux`: `50` network requests, `0` `.zip` requests, `0` failed requests.
- Clicking `Download linux-fundamentals-1.0.0.zip`: explicitly fetched `/downloads/linux-fundamentals-1.0.0.zip` (`application/zip`, `150,290` bytes) with SHA-256 `daacfe049607e9ca557867730611c5cf7f0484bdae128483c43efee48d75a276`; no other ZIP was downloaded.

---

## 6. Installation & Integration Verification

- Imported `linux-fundamentals-1.0.0.zip` through `/library` ZIP importer (`Validated Offline Archive · 30 files`).
- Confirmed `Linux Engineering Fundamentals` (`v1.0.0 · published`, `12 chapters · ~30.3h`) appears in My Bookshelf without installing any unrelated book.
- Fixed two integration issues discovered during E2E testing:
  1. Removed `'linux'` from `ARCHIVED_OFFLINE_BOOK_IDS` in `src/components/library/BookshelfView.tsx` so Linux no longer displays the `Archived · Offline for redesign` badge.
  2. Added a capstone project tablist (`Installed capstone projects`) and book-scoped milestone keys (`linux:m1`–`linux:m8`, preserving Python's `m1`–`m8`) in `src/app/projects/page.tsx` so Linux's 8 milestones no longer collide with Python's `m1`–`m8`.

---

## 7. Automated Test & Validation Results

All checks ran after the final edit:

- `npm run build:packages`: Passed (`python-programming-1.0.0.zip`, `programming-foundations-1.0.0.zip`, `linux-fundamentals-1.0.0.zip`).
- `npm run build:catalog`: Passed (`1` published standalone book verified with SHA-256 checksums in `public/downloads/`; `[PUBLISH GATE HELD]` for `python`).
- `npm run validate:curriculum`: Passed (`Books audited: 4`, `Technical validation passing: 4/4`, `Human pedagogical review approved: 1/4`, `Eligible for strict public catalog publishing: 1/4`, `Diagnostics: 0 error(s), 0 warning(s)`).
- `npm run typecheck`: Passed (exit 0).
- `npm run lint`: Passed (exit 0).
- `npm test`: Passed (`tests 72`, `pass 72`, `fail 0`, `skipped 0`), with `tests/public-catalog.test.ts` updated for 1 published standalone book (`linux`) and 3 distribution ZIPs.
- `npm run build`: Passed (`next build`, `37/37` static pages generated, including `/catalog/books/linux` and `/catalog/subjects/operating-systems`).

---

## 8. Browser Verification Results (`http://localhost:3000`, `npm run start`)

- `/catalog`: `Linux Engineering Fundamentals` listed; `0` `.zip` requests; `0` console errors.
- `/catalog/books/linux`: Metadata, 12 chapters, capstone, and SHA-256 `daacfe049607e9ca557867730611c5cf7f0484bdae128483c43efee48d75a276` verified; explicit download of `linux-fundamentals-1.0.0.zip` (`150,290` bytes) succeeded.
- `/library`: Imported `linux-fundamentals-1.0.0.zip`, verified `Archived · Offline for redesign` badge is absent on Linux, `0` console errors.
- `/courses/linux` & `/lessons/lin-01-kernel-userspace-wsl2`: All 12 chapters listed; Chapter 1 sections A–H and `assets/diagrams/kernel-userspace-wsl2.svg` rendered cleanly (`blob:` URL, `628.67 x 266.69` px).
- `/projects`: `Linux Engineering Fundamentals (8 milestones)` tab switches heading to `Linux Service Diagnostics` (`0/8` milestones) and opens Milestone 1 and Milestone 8 cleanly with `0` console errors.

---

## 9. Deployment Status

- **Locally released and catalog-generated**: Yes (`content/books/linux-engineering-fundamentals/`, `public/downloads/linux-fundamentals-1.0.0.zip`, `content/catalog/`).
- **Locally verified**: Yes (all automated checks + production build + browser E2E).
- **Actually deployed publicly**: **No** — Git operations and remote deployment were intentionally not performed per operating rules.

---

## 10. Remaining Limitations

- Minor SVG label clipping noted in `assets/diagrams/kernel-userspace-wsl2.svg` (`"userspace-kernel syscall boundary"` slightly clipped at the right by the adjacent `WSL2 Utility VM` box; visual only, non-blocking).
- The browser automation profile reused an existing test browser profile that already contained prior books (`python`, archived `git`/`networking`), though Linux's import, chapter rendering, and capstone isolation were all verified cleanly.

---

## 11. Exact Manual Actions for Public Deployment

No Git commands were executed. To commit and push for deployment manually:

```powershell
git status
git add content/books/linux-engineering-fundamentals content/samples/linux-engineering-fundamentals content/catalog public/downloads/linux-fundamentals-1.0.0.zip scripts/build-packages.ts scripts/build-catalog.ts src/components/library/BookshelfView.tsx src/app/projects/page.tsx tests/public-catalog.test.ts docs/audit/LINUX_BOOK_RELEASE_REPORT.md
git commit -m "feat: release Linux Engineering Fundamentals to public catalog"
git push
```
