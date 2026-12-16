import { validateAndNormalizeWorkspacePath, validateWorkspaceFileContent } from '@/lib/workspace/pathSafety';
import type { RuntimeFileEntry, WorkspaceFileRecord } from '@/types/workspace';

/**
 * Prepares sanitized workspace files for materialization into Pyodide `/workspace`.
 */
export function prepareFilesForPyodide(
  files: WorkspaceFileRecord[],
  unsavedOverrides?: Record<string, string>
): RuntimeFileEntry[] {
  const out: RuntimeFileEntry[] = [];
  for (const f of files) {
    const check = validateAndNormalizeWorkspacePath(f.relativePath);
    if (!check.ok) continue;
    const content =
      unsavedOverrides && Object.prototype.hasOwnProperty.call(unsavedOverrides, check.path)
        ? unsavedOverrides[check.path]
        : f.content;
    const sizeCheck = validateWorkspaceFileContent(content);
    if (!sizeCheck.ok) continue;
    out.push({ relativePath: check.path, content });
  }
  return out;
}

/**
 * Reconciles runtime-created/modified/deleted files from Pyodide `/workspace`
 * without clobbering newer unsaved editor buffers.
 */
export function filterSafeRuntimeFiles(
  runtimeFiles: RuntimeFileEntry[],
  protectedUnsavedPaths: string[] = []
): RuntimeFileEntry[] {
  const protectedSet = new Set(protectedUnsavedPaths);
  const out: RuntimeFileEntry[] = [];
  for (const item of runtimeFiles) {
    const check = validateAndNormalizeWorkspacePath(item.relativePath);
    if (!check.ok) continue;
    if (protectedSet.has(check.path)) continue;
    const sizeCheck = validateWorkspaceFileContent(item.content);
    if (!sizeCheck.ok) continue;
    out.push({ relativePath: check.path, content: item.content });
  }
  return out;
}
