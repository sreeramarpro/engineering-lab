# Engineering Lab — Project Architecture & ZIP Submission Specification

## 1. Independent Project Entity (`ProjectManifest`)

Canonical Projects live in `content/projects/*.json` and validate against `ProjectManifestSchema` (`src/lib/packages/schemas.ts`).

### Supported Execution Modes

- `in-browser-pyodide`: Interactive milestones executed in the browser Pyodide worker.
- `local-ide-zip`: Local development in the learner's preferred IDE (VS Code, WSL2, terminal) with starter ZIP export and `.zip` submission upload.
- `hybrid`: Supports both in-browser Pyodide milestones and local-IDE ZIP starter/submission workflows (used by `personal-data-collector` and `linux-service-diagnostics`).

### Backward Compatibility with Book Capstones

- Existing Book-internal capstones (`BookProjectsFile`) remain supported.
- `ProjectManifest.compatibility.legacyCapstoneBookId` preserves existing milestone storage keys (`m1..m8` for `python`, `linux:m1..linux:m8` for `linux`) so zero learner progress or workspace drafts are orphaned.

---

## 2. Local-IDE Starter Export & Secure ZIP Submission Lifecycle

Implemented in `src/lib/projects/projectSubmissionService.ts` and `src/components/projects/ProjectZipWorkflow.tsx`:

1. **Starter ZIP Export (`buildProjectStarterZip`):**
   - Packages only `project.starterFiles` and a `project-submission.json` metadata stub (`projectId`, `projectVersion`, `title`) into `<slug>-starter.zip`.
   - Never bundles unrelated Books or Packs.
2. **Secure Submission Validation (`validateAndExtractProjectSubmissionZip`):**
   - Reuses `readAndValidateZipArchive` (`src/lib/packages/zipReader.ts`) with project-scoped `ZipSecurityLimits` (`maxArchiveBytes`, `maxFileCount`, path traversal rejection, CRC32 verification, decompression bomb protection).
   - Rejects forbidden artifacts (`.venv/**`, `node_modules/**`, `__pycache__/**`, `*.pyc`), disallowed file extensions, missing `requiredFiles`, and mismatched `project-submission.json` identity/version.
   - **Never executes submitted code.**
3. **Immutable Submission History:**
   - Each upload records a new `SubmissionRecord` in `workspaceStore` under `targetKey = "project:<projectId>"` with incrementing `attemptNumber`, `submittedAt`, `passed`, `feedback`, and UTF-8 `filesSnapshot`.
   - Previous attempts are never overwritten and remain inspectable in the UI.
