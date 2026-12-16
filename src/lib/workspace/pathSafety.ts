export const WORKSPACE_MAX_FILE_BYTES = 512 * 1024; // 512 KB per file
export const WORKSPACE_MAX_FILES = 200;
export const WORKSPACE_MAX_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB per workspace

const INVALID_SEGMENT_NAMES = new Set(['.', '..', '__pycache__']);
const RESERVED_WINDOWS_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function validateAndNormalizeWorkspacePath(
  rawPath: string
): { ok: true; path: string } | { ok: false; message: string } {
  if (typeof rawPath !== 'string') {
    return { ok: false, message: 'File path must be a string.' };
  }
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return { ok: false, message: 'File path cannot be empty.' };
  }
  if (trimmed.includes('\0') || /[\x00-\x1f\x7f]/.test(trimmed)) {
    return { ok: false, message: 'File path contains invalid control characters.' };
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('\\') || /^[A-Za-z]:/.test(trimmed)) {
    return { ok: false, message: 'Absolute paths and drive letters are not allowed.' };
  }
  if (trimmed.includes('\\')) {
    return { ok: false, message: 'Use forward slashes (/) for workspace paths.' };
  }

  const segments = trimmed.split('/');
  if (segments.some((s) => s.length === 0)) {
    return { ok: false, message: 'File path cannot contain empty segments or trailing slashes.' };
  }

  for (const seg of segments) {
    if (INVALID_SEGMENT_NAMES.has(seg)) {
      return { ok: false, message: `Invalid path segment "${seg}".` };
    }
    if (RESERVED_WINDOWS_NAMES.test(seg)) {
      return { ok: false, message: `Reserved filename "${seg}" is not allowed.` };
    }
    if (seg.endsWith('.pyc')) {
      return { ok: false, message: 'Compiled .pyc files are excluded from workspace persistence.' };
    }
  }

  return { ok: true, path: segments.join('/') };
}

export function validateWorkspaceFileContent(
  content: string
): { ok: true; sizeBytes: number } | { ok: false; message: string } {
  if (typeof content !== 'string') {
    return { ok: false, message: 'File content must be a text string.' };
  }
  const sizeBytes = new TextEncoder().encode(content).byteLength;
  if (sizeBytes > WORKSPACE_MAX_FILE_BYTES) {
    return {
      ok: false,
      message: `File exceeds maximum allowed size (${Math.round(WORKSPACE_MAX_FILE_BYTES / 1024)} KB).`,
    };
  }
  return { ok: true, sizeBytes };
}
