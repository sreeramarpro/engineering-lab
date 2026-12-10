# Engineering Lab — Public Curriculum Catalog & Package Distribution

This document defines the Milestone 4 public catalog architecture, metadata schema, quality lifecycle, reproducible package build pipeline, and static-hosting distribution workflow for **Engineering Lab**.

---

## 1. Architectural Separation

Engineering Lab separates two distinct concerns inside one codebase so the public catalog never couples to private browser state:

| Layer | Routes | Responsibilities | Storage & Data |
|---|---|---|---|
| **Public Curriculum Catalog** | `/catalog`, `/catalog/packs`, `/catalog/packs/[packId]`, `/catalog/books`, `/catalog/books/[bookId]`, `/catalog/subjects/[subjectId]`, `/sitemap.xml`, `/robots.txt` | Curriculum discovery, pack/book inspection, SHA-256 verification, static `.zip` package downloads, offline import guidance | Static catalog metadata (`content/catalog/`) and static `.zip` files (`public/downloads/`) |
| **Local Engineering Lab Application** | `/`, `/library`, `/learning-paths`, `/courses/[courseId]`, `/lessons/[lessonId]`, `/projects`, `/notes`, `/settings` | Browser-local ZIP installer, IndexedDB bookshelf, Python runtime (Pyodide), assessments, notes, bookmarks, mastery tracking | Browser-only (`IndexedDB` + `localStorage`) |

There are **no user accounts, no backend database, no cloud learner storage, and no progress synchronization between devices**. Downloaded `.zip` packages are portable educational artifacts; study progress stays strictly on the device where the learner opens them.

---

## 2. Catalog Data Format (`content/catalog/`)

Catalog metadata is generated from canonical curriculum sources (`content/packs/`, `content/books/`, `content/shared/subjects.json`) and validated against Zod schemas in `src/lib/catalog/schemas.ts`:

```text
content/catalog/
  catalog.json                  # Full PublicCatalogManifest (packs, books, subjects, artifact metadata)
  packs/
    programming-foundations.json
  books/
    python.json
    linux.json
    git.json
    networking.json
    cs.json
  subjects/
    programming.json
    operating-systems.json
    version-control.json
    computer-networking.json
    computer-science.json
  generated/
    catalogBundle.ts            # Static TypeScript bundle consumed by PublicCatalogService
```

Key fields on every `CatalogPackEntry` and `CatalogBookEntry`:

- **Identity & metadata**: `schemaVersion`, `id`, `slug`, `title`, descriptions, `subjectId`/`subjectIds`, `difficulty`, `estimatedHours`, `intendedAudience`, `prerequisites`, `learningOutcomes`, `keywords`.
- **Curriculum structure**: Included chapter summaries (`CatalogChapterSummary[]`), project summaries (`CatalogProjectSummary[]`), learning sequence (for packs), glossary counts, and assessment counts.
- **Compatibility**: `compatibility.minAppVersion`, `compatibility.packageSchemaVersion`, `compatibility.offlineSupported`.
- **Lifecycle & verification**:
  - `publicationStatus`: `'draft' | 'reviewed' | 'verified' | 'published'`
  - `curriculumLifecycleStatus`: `'draft' | 'reviewed' | 'verified' | 'published'`
  - `technicalVerification`: `'passed' | 'failed'` (schema, manifest, asset, and archive checks)
  - `pedagogicalVerification`: `'pending_human_review' | 'verified'` (editorial & instructional review)
- **Distribution artifact (`packageArtifact`)**:
  - `fileName`: e.g. `programming-foundations-1.0.0.zip`
  - `downloadPath`: e.g. `/downloads/programming-foundations-1.0.0.zip`
  - `sizeBytes`: exact byte count of the distributed `.zip` archive
  - `sha256`: 64-character lowercase hex SHA-256 digest computed from the exact `.zip` file bytes
  - `downloadAvailable`: boolean verified against disk at catalog build time

---

## 3. Quality Lifecycle & Truthful Verification

`createPublicCatalogService` (`src/lib/catalog/catalogService.ts`) enforces strict public visibility rules:

1. **Published filter**: Only packs and books with `publicationStatus === 'published'` are exposed through `getPublishedPacks()`, `getPublishedBooks()`, `getPublishedBookById()`, `getPublishedPackById()`, and `searchCatalog()`.
2. **Non-empty subjects only**: `getPublishedSubjects()` filters out any subject with zero published books so empty categories never appear.
3. **Pedagogical vs. technical separation**: A package can pass automated technical verification (`technicalVerification: 'passed'`) and be distributed (`publicationStatus: 'published'`) while honestly surfacing `curriculumLifecycleStatus` and `pedagogicalVerification: 'pending_human_review'` until an editorial/domain sign-off completes. Neither the UI nor the catalog generator upgrades unreviewed content to `verified` automatically.

---

## 4. Reproducible Package & Catalog Build Workflow

All package archives and catalog metadata are generated deterministically from canonical curriculum files via two npm scripts:

```bash
# 1. Build ZIP archives into dist/packages/ and verify with Milestone 3 zipPackageLoader
npm run build:packages

# 2. Rebuild ZIPs, stage downloadable archives into public/downloads/, compute SHA-256 digests,
#    write content/catalog/* JSON + generated TS bundle, and verify artifacts on disk
npm run build:catalog
```

### How SHA-256 Checksums Are Computed

In `scripts/build-catalog.ts` and `src/lib/catalog/serverArtifacts.ts`, `computeSha256Hex(bytes)` reads the exact raw bytes written into `public/downloads/<fileName>` (`crypto.createHash('sha256').update(bytes).digest('hex')`). It never hashes an uncompressed source directory and presents it as the archive hash.

### Deployment & Git Ignore Policy

- `.gitignore` keeps `/dist/` and `/public/downloads/*.zip` excluded from Git history so binary archives are never committed into source control.
- During CI/CD or release builds for static or Node hosting, run `npm run build:catalog && npm run build` so `public/downloads/*.zip` is populated alongside Next.js build output.
- Because `public/downloads/` serves plain files over HTTP `GET`, downloads work on any standard static CDN, object storage bucket, Nginx static server, or Next.js static hosting environment without a custom API backend.
- Note on full `output: 'export'`: `next.config.ts` keeps default Next.js routing so all existing dynamic reader routes and build features continue untouched; the `/catalog` routes themselves do not use server sessions or databases and render statically/cleanly at build or request time.

---

## 5. Runbooks

### Publish a New Book

1. Create canonical book files under `content/books/<book-id>/` (`book.json`, `curriculum-map.json`, `chapters/`, `projects/`, `glossary.json`, `references.json`, `quality-report.json`).
2. Add the book definition to `content/shared/subjects.json` and `scripts/build-packages.ts` (`STANDALONE_BOOKS`) and rebuild canonical content bundles if needed.
3. Ensure its catalog publication entry in `scripts/build-catalog.ts` is explicitly marked `publicationStatus: 'published'` once ready.
4. Run `npm run build:catalog && npm test && npm run build`.

### Publish a New Pack

1. Create canonical pack manifest under `content/packs/<pack-id>/pack.json` referencing canonical book IDs.
2. Register the pack in `scripts/build-packages.ts` and `scripts/build-catalog.ts` (with `publicationStatus: 'published'`).
3. Run `npm run build:catalog && npm test && npm run build`.

### Update an Existing Package

1. Bump the SemVer `version` in canonical `book.json` / `pack.json` while preserving stable book, pack, and chapter IDs so existing learner progress remains intact on upgrade.
2. Run `npm run build:catalog` to emit the new `<id>-<version>.zip` in `public/downloads/`, update `sizeBytes`, recompute `sha256`, and update `lastUpdated`.
3. Re-run `npm test`.

### Unpublish a Package

1. Change the package's `publicationStatus` from `'published'` to `'draft'` or `'reviewed'` (or remove the `.zip` from `public/downloads/` and set `downloadAvailable: false`).
2. Re-run `npm run build:catalog` so `catalogBundle.ts` and `catalog.json` exclude it from public listings and `sitemap.ts` stops indexing it.

### Verify a Published Download Locally

Windows (PowerShell):

```powershell
Get-FileHash .\public\downloads\programming-foundations-1.0.0.zip -Algorithm SHA256
```

Linux / macOS / WSL2:

```bash
sha256sum public/downloads/programming-foundations-1.0.0.zip
```

Compare the output hash (case-insensitive hex) against the **SHA-256 Checksum** shown on the package's detail page under `/catalog/packs/[packId]` or `/catalog/books/[bookId]`.
