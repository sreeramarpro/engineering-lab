import { zipSync, Zippable } from 'fflate';
import { DEFAULT_ZIP_SECURITY_LIMITS, ZipSecurityLimits } from '@/lib/packages/limits';
import { readAndValidateZipArchive } from '@/lib/packages/zipReader';
import type { ProjectManifest } from '@/types/package';

export interface ProjectSubmissionMetadataFile {
  projectId: string;
  projectVersion: string;
  title: string;
  learnerId?: string;
}

export interface ProjectSubmissionValidationResult {
  ok: boolean;
  code?:
    | 'ARCHIVE_INVALID'
    | 'PROJECT_IDENTITY_MISMATCH'
    | 'PROJECT_VERSION_MISMATCH'
    | 'MISSING_REQUIRED_FILE'
    | 'FORBIDDEN_PATH'
    | 'UNSUPPORTED_FILE_TYPE';
  message: string;
  filesSnapshot: Record<string, string>;
  fileCount: number;
  totalBytes: number;
  missingRequiredFiles: string[];
  validationChecklist: { label: string; passed: boolean; detail: string }[];
}

export function buildProjectTargetKey(projectId: string): string {
  return `project:${projectId}`;
}

export function buildProjectWorkspaceId(projectId: string): string {
  return `project-ws:${projectId}`;
}

/**
 * Packages ONLY the selected project's starter files and submission metadata stub
 * so learners can develop locally in any IDE without installing an entire Pack.
 */
export function buildProjectStarterZip(project: ProjectManifest): Uint8Array {
  const encoder = new TextEncoder();
  const entries: Zippable = {};

  for (const sf of project.starterFiles) {
    entries[sf.path] = encoder.encode(sf.content);
  }

  const meta: ProjectSubmissionMetadataFile = {
    projectId: project.id,
    projectVersion: project.version,
    title: project.title,
  };
  entries['project-submission.json'] = encoder.encode(`${JSON.stringify(meta, null, 2)}\n`);

  return zipSync(entries, { level: 6 });
}

function matchesForbiddenGlob(filePath: string, globs: string[]): string | null {
  for (const g of globs) {
    const clean = g.trim();
    if (!clean) continue;
    if (clean.endsWith('/**')) {
      const prefix = clean.slice(0, -3);
      if (filePath === prefix || filePath.startsWith(`${prefix}/`)) return clean;
    } else if (clean.startsWith('*.')) {
      const ext = clean.slice(1).toLowerCase();
      if (filePath.toLowerCase().endsWith(ext)) return clean;
    } else if (filePath === clean || filePath.includes(`/${clean}/`)) {
      return clean;
    }
  }
  return null;
}

/**
 * Validates a learner's local-IDE Project submission ZIP independently of Book/Pack manifests.
 * Never executes any submitted code.
 */
export function validateAndExtractProjectSubmissionZip(
  project: ProjectManifest,
  zipBytes: Uint8Array
): ProjectSubmissionValidationResult {
  const reqs = project.submissionRequirements;
  const allowedExts = new Set([
    ...reqs.allowedExtensions.map((e) => e.toLowerCase()),
    '.json',
  ]);

  const limits: ZipSecurityLimits = {
    ...DEFAULT_ZIP_SECURITY_LIMITS,
    maxCompressedBytes: reqs.maxArchiveBytes,
    maxUncompressedBytes: Math.max(reqs.maxArchiveBytes * 4, 8 * 1024 * 1024),
    maxSingleFileBytes: Math.min(reqs.maxArchiveBytes, DEFAULT_ZIP_SECURITY_LIMITS.maxSingleFileBytes),
    maxEntryCount: reqs.maxFileCount,
  };

  const archiveRes = readAndValidateZipArchive(zipBytes, limits);
  if (!archiveRes.ok) {
    return {
      ok: false,
      code: 'ARCHIVE_INVALID',
      message: archiveRes.error.message,
      filesSnapshot: {},
      fileCount: 0,
      totalBytes: 0,
      missingRequiredFiles: reqs.requiredFiles,
      validationChecklist: [
        { label: 'Archive security & limits', passed: false, detail: archiveRes.error.message },
      ],
    };
  }

  const checklist: { label: string; passed: boolean; detail: string }[] = [
    {
      label: 'Archive security & limits',
      passed: true,
      detail: `${archiveRes.archive.entryCount} file(s), ${archiveRes.archive.uncompressedBytes} bytes uncompressed.`,
    },
  ];

  // Check forbidden globs & allowed extensions
  const forbidden = reqs.forbiddenGlobs ?? [];
  for (const filePath of archiveRes.archive.files.keys()) {
    const matched = matchesForbiddenGlob(filePath, forbidden);
    if (matched) {
      const msg = `Submission contains forbidden artifact "${filePath}" matching "${matched}". Remove virtualenvs/caches before zipping.`;
      checklist.push({ label: 'Clean project directory', passed: false, detail: msg });
      return {
        ok: false,
        code: 'FORBIDDEN_PATH',
        message: msg,
        filesSnapshot: {},
        fileCount: archiveRes.archive.entryCount,
        totalBytes: archiveRes.archive.uncompressedBytes,
        missingRequiredFiles: [],
        validationChecklist: checklist,
      };
    }
    const baseName = filePath.split('/').pop() ?? '';
    const dotIdx = baseName.lastIndexOf('.');
    const ext = dotIdx > 0 ? baseName.slice(dotIdx).toLowerCase() : '';
    if (ext && !allowedExts.has(ext)) {
      const msg = `Unsupported file extension "${ext}" on "${filePath}".`;
      checklist.push({ label: 'Allowed file types', passed: false, detail: msg });
      return {
        ok: false,
        code: 'UNSUPPORTED_FILE_TYPE',
        message: msg,
        filesSnapshot: {},
        fileCount: archiveRes.archive.entryCount,
        totalBytes: archiveRes.archive.uncompressedBytes,
        missingRequiredFiles: [],
        validationChecklist: checklist,
      };
    }
  }
  checklist.push({
    label: 'Clean project directory',
    passed: true,
    detail: 'No forbidden virtualenv, cache, or dependency directories found.',
  });

  // Check optional or required project-submission.json identity & version
  const metaBytes = archiveRes.archive.files.get('project-submission.json');
  if (reqs.requiresManifestFile && !metaBytes) {
    const msg = 'Missing required project-submission.json metadata file.';
    checklist.push({ label: 'Project identity & version', passed: false, detail: msg });
    return {
      ok: false,
      code: 'PROJECT_IDENTITY_MISMATCH',
      message: msg,
      filesSnapshot: {},
      fileCount: archiveRes.archive.entryCount,
      totalBytes: archiveRes.archive.uncompressedBytes,
      missingRequiredFiles: ['project-submission.json'],
      validationChecklist: checklist,
    };
  }

  if (metaBytes) {
    try {
      const meta = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(metaBytes)) as Partial<ProjectSubmissionMetadataFile>;
      if (meta.projectId !== project.id) {
        const msg = `Submission projectId "${String(meta.projectId ?? '')}" does not match expected project "${project.id}".`;
        checklist.push({ label: 'Project identity & version', passed: false, detail: msg });
        return {
          ok: false,
          code: 'PROJECT_IDENTITY_MISMATCH',
          message: msg,
          filesSnapshot: {},
          fileCount: archiveRes.archive.entryCount,
          totalBytes: archiveRes.archive.uncompressedBytes,
          missingRequiredFiles: [],
          validationChecklist: checklist,
        };
      }
      if (meta.projectVersion && meta.projectVersion !== project.version) {
        const msg = `Submission projectVersion "${meta.projectVersion}" does not match expected version "${project.version}".`;
        checklist.push({ label: 'Project identity & version', passed: false, detail: msg });
        return {
          ok: false,
          code: 'PROJECT_VERSION_MISMATCH',
          message: msg,
          filesSnapshot: {},
          fileCount: archiveRes.archive.entryCount,
          totalBytes: archiveRes.archive.uncompressedBytes,
          missingRequiredFiles: [],
          validationChecklist: checklist,
        };
      }
      checklist.push({
        label: 'Project identity & version',
        passed: true,
        detail: `Verified ${project.id} v${project.version}.`,
      });
    } catch {
      const msg = 'Invalid JSON in project-submission.json.';
      checklist.push({ label: 'Project identity & version', passed: false, detail: msg });
      return {
        ok: false,
        code: 'PROJECT_IDENTITY_MISMATCH',
        message: msg,
        filesSnapshot: {},
        fileCount: archiveRes.archive.entryCount,
        totalBytes: archiveRes.archive.uncompressedBytes,
        missingRequiredFiles: [],
        validationChecklist: checklist,
      };
    }
  }

  // Check required files
  const missingRequiredFiles = reqs.requiredFiles.filter(
    (reqPath) => !archiveRes.archive.files.has(reqPath)
  );
  if (missingRequiredFiles.length > 0) {
    const msg = `Missing required project file(s): ${missingRequiredFiles.join(', ')}.`;
    checklist.push({ label: 'Required deliverables', passed: false, detail: msg });
    return {
      ok: false,
      code: 'MISSING_REQUIRED_FILE',
      message: msg,
      filesSnapshot: {},
      fileCount: archiveRes.archive.entryCount,
      totalBytes: archiveRes.archive.uncompressedBytes,
      missingRequiredFiles,
      validationChecklist: checklist,
    };
  }
  checklist.push({
    label: 'Required deliverables',
    passed: true,
    detail: `All ${reqs.requiredFiles.length} required file(s) present.`,
  });

  // Decode safe UTF-8 snapshots (never executing any code)
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const filesSnapshot: Record<string, string> = {};
  for (const [filePath, bytes] of archiveRes.archive.files.entries()) {
    filesSnapshot[filePath] = decoder.decode(bytes);
  }

  return {
    ok: true,
    message: `Validated ${archiveRes.archive.entryCount} file(s) for "${project.title}" v${project.version}.`,
    filesSnapshot,
    fileCount: archiveRes.archive.entryCount,
    totalBytes: archiveRes.archive.uncompressedBytes,
    missingRequiredFiles: [],
    validationChecklist: checklist,
  };
}
