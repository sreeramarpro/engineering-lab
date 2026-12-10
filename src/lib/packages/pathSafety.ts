/**
 * Pure-JS safe book & pack path validation helpers (shared by Zod schemas without circular imports).
 */

export function isSafeBookRelativePath(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  if (value.includes('\0') || value.includes('\\')) return false;
  if (value.startsWith('/') || value.startsWith('~')) return false;
  if (/^[a-zA-Z]:/.test(value)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const segments = value.split('/');
  if (segments.some((s) => s === '..' || s === '')) return false;
  return true;
}

export function isSafePackBookRefPath(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  if (value.includes('\0') || value.includes('\\')) return false;
  if (value.startsWith('/') || value.startsWith('~')) return false;
  if (/^[a-zA-Z]:/.test(value)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const segments = value.split('/');
  if (segments.some((s) => s === '')) return false;
  return true;
}
