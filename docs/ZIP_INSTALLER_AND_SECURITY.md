# Offline ZIP Package Installer, Format & Security Limits

## 1. ZIP Distribution Format

Engineering Lab supports importing offline `.zip` curriculum archives cleanly in the browser using `fflate`, with **zero server uploads** and **zero internet dependency**.

### A. Multi-Book Pack Archive (`<pack-slug>-<version>.zip`)

```text
programming-foundations-1.0.0.zip
├── pack.json
└── books/
    ├── python-fundamentals/
    │   ├── book.json
    │   ├── curriculum-map.json
    │   ├── glossary.json
    │   ├── references.json
    │   ├── quality-report.json
    │   ├── chapters/
    │   ├── projects/
    │   └── assets/
    └── ...
```

### B. Standalone Book Archive (`<book-slug>-<version>.zip`)

```text
python-programming-1.0.0.zip
├── book.json
├── curriculum-map.json
├── glossary.json
├── references.json
├── quality-report.json
├── chapters/
├── projects/
└── assets/
```

---

## 2. Reproducible Package Generation

Generate all six distributable archives from canonical `content/` sources without duplicating content:

```bash
npm run build:packages
```

Generated archives are written to `dist/packages/` (gitignored via `/dist/`) and verified immediately against `extractAndValidateCurriculumZip()`.

---

## 3. Centralized Security & Resource Limits

Configured in [src/lib/packages/limits.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/limits.ts) (`DEFAULT_ZIP_SECURITY_LIMITS`) and enforced **prior to** and **during** inflation in [src/lib/packages/zipReader.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/zipReader.ts):

| Limit | Default Value | Purpose |
|---|---|---|
| `maxCompressedBytes` | 25 MB | Prevents oversized archive memory spikes |
| `maxUncompressedBytes` | 100 MB | Prevents decompressed browser heap exhaustion |
| `maxSingleFileBytes` | 10 MB | Caps individual asset/file entries |
| `maxManifestBytes` | 2 MB | Caps `pack.json`, `book.json`, chapter JSON payloads |
| `maxEntryCount` | 2,000 entries | Prevents inode/directory fan-out DOS |
| `maxPathDepth` | 10 segments | Prevents pathological path nesting |
| `maxCompressionRatio` | 100:1 (>128 KB) | Blocks ZIP compression bombs |
| `allowedCompressionMethods` | Store (`0`), Deflate (`8`) | Rejects unsupported or obfuscated compression methods |
| `forbiddenExtensions` | `.js`, `.html`, `.exe`, `.sh`, `.wasm`, `.zip`, etc. | Blocks active executables, scripts, and nested archives |
| SVG Safety Check | No `<script>`, `<foreignObject>`, `on*=`, `javascript:`, external `https://` | Keeps imported offline diagrams purely passive |

---

## 4. Transactional Installation, Preview Conflicts & Shared Books

1. **Archive Inspection**: Parses Central Directory headers -> inflates within strict caps -> validates manifests via Milestone 1 Zod schemas (`validatePackBundle` / `validateBookPackage`) -> stores zero IndexedDB state until user confirms preview.
2. **Conflict Resolution**:
   - **Fresh book / pack**: Installs directly.
   - **Same version / Shared book across packs**: Reuses the existing installed book copy and attaches pack ownership (`installedFromPackIds`) without duplicating package bytes.
   - **Newer version (`update`) / Older version (`downgrade`)**: Surfaces explicit action controls while preserving existing `localStorage` learner progress (`lessonProgress`, notes, bookmarks, assessments, capstone milestones).
   - **Incompatible content** (removed chapters referenced by existing learner progress, slug conflict, or major jump): Blocked unless explicitly acknowledged in preview.
3. **Atomic IndexedDB Commit (`engineering-lab-library-v1`, v2)**:
   - Writes `installed_books`, `book_packages`, `book_assets`, and `installed_packs` inside a single `readwrite` transaction; aborts or quota failures roll back completely without leaving partial state.
   - Removing an installed pack removes unshared books (when requested) while preserving any book still referenced by another installed pack and never deleting `localStorage` learner progress.
