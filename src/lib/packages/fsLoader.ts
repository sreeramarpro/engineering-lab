import fs from 'node:fs';
import path from 'node:path';
import {
  BookManifestSchema,
  CompetencyRegistryFileSchema,
  PackManifestSchema,
  ProjectManifestSchema,
  migratePackageSchema,
} from '@/lib/packages/schemas';
import type { CompetencyRegistryFile, ProjectManifest } from '@/types/package';
import {
  LoadedBookPackage,
  LoadedPackBundle,
  ValidationIssue,
  validateBookPackage,
  validatePackBundle,
} from '@/lib/packages/validator';

function readJsonFile(filePath: string): { ok: true; data: unknown } | { ok: false; issue: ValidationIssue } {
  if (!fs.existsSync(filePath)) {
    return {
      ok: false,
      issue: {
        level: 'error',
        code: 'MISSING_ASSET',
        scope: filePath,
        message: `Required package file not found: ${filePath}`,
      },
    };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch (err) {
    return {
      ok: false,
      issue: {
        level: 'error',
        code: 'SCHEMA_INVALID',
        scope: filePath,
        message: `Invalid JSON in ${filePath}: ${err instanceof Error ? err.message : String(err)}`,
      },
    };
  }
}

function collectFilesInDir(baseDir: string, currentDir: string, out: Set<string>) {
  if (!fs.existsSync(currentDir)) return;
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const abs = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFilesInDir(baseDir, abs, out);
    } else if (entry.isFile()) {
      const relPosix = path.relative(baseDir, abs).split(path.sep).join('/');
      out.add(relPosix);
    }
  }
}

export function loadBookFromDirectory(
  bookDir: string
): { ok: true; book: LoadedBookPackage; warnings: ValidationIssue[] } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const manifestRes = readJsonFile(path.join(bookDir, 'book.json'));
  if (!manifestRes.ok) {
    return { ok: false, issues: [manifestRes.issue] };
  }

  const parsedManifest = BookManifestSchema.safeParse(migratePackageSchema(manifestRes.data).data);
  if (!parsedManifest.success) {
    return {
      ok: false,
      issues: parsedManifest.error.issues.map((i) => ({
        level: 'error',
        code: i.message.toLowerCase().includes('unsupported package schemaversion')
          ? 'UNSUPPORTED_SCHEMA'
          : 'SCHEMA_INVALID',
        scope: `book.json:${i.path.map(String).join('.')}`,
        message: i.message,
      })),
    };
  }

  const bm = parsedManifest.data;
  const cmRes = readJsonFile(path.join(bookDir, bm.curriculumMapPath));
  const glRes = readJsonFile(path.join(bookDir, bm.glossaryPath));
  const refRes = readJsonFile(path.join(bookDir, bm.referencesPath));
  const qrRes = readJsonFile(path.join(bookDir, bm.qualityReportPath));

  for (const r of [cmRes, glRes, refRes, qrRes]) {
    if (!r.ok) issues.push(r.issue);
  }

  let projectsRaw: unknown;
  if (bm.projectsPath) {
    const pRes = readJsonFile(path.join(bookDir, bm.projectsPath));
    if (!pRes.ok) issues.push(pRes.issue);
    else projectsRaw = pRes.data;
  }

  let weeklyRaw: unknown;
  if (bm.weeklyProblemsPath) {
    const wRes = readJsonFile(path.join(bookDir, bm.weeklyProblemsPath));
    if (!wRes.ok) issues.push(wRes.issue);
    else weeklyRaw = wRes.data;
  }

  const chaptersRaw: unknown[] = [];
  for (const relChapter of bm.chapterFiles) {
    const chRes = readJsonFile(path.join(bookDir, relChapter));
    if (!chRes.ok) issues.push(chRes.issue);
    else chaptersRaw.push(chRes.data);
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const existingAssetPaths = new Set<string>();
  collectFilesInDir(bookDir, path.join(bookDir, bm.assetsDir), existingAssetPaths);

  return validateBookPackage({
    manifest: manifestRes.data,
    curriculumMap: (cmRes as { ok: true; data: unknown }).data,
    chapters: chaptersRaw,
    glossary: (glRes as { ok: true; data: unknown }).data,
    references: (refRes as { ok: true; data: unknown }).data,
    qualityReport: (qrRes as { ok: true; data: unknown }).data,
    projects: projectsRaw,
    weeklyProblems: weeklyRaw,
    existingAssetPaths,
  });
}

export function loadPackFromDirectory(
  packDir: string
): { ok: true; bundle: LoadedPackBundle; warnings: ValidationIssue[] } | { ok: false; issues: ValidationIssue[] } {
  const packRes = readJsonFile(path.join(packDir, 'pack.json'));
  if (!packRes.ok) {
    return { ok: false, issues: [packRes.issue] };
  }

  const parsedPack = PackManifestSchema.safeParse(migratePackageSchema(packRes.data).data);
  if (!parsedPack.success) {
    return {
      ok: false,
      issues: parsedPack.error.issues.map((i) => ({
        level: 'error',
        code: i.message.toLowerCase().includes('unsupported package schemaversion')
          ? 'UNSUPPORTED_SCHEMA'
          : 'SCHEMA_INVALID',
        scope: `pack.json:${i.path.map(String).join('.')}`,
        message: i.message,
      })),
    };
  }

  const issues: ValidationIssue[] = [];
  const rawBooks: Parameters<typeof validatePackBundle>[1] = [];

  for (const ref of parsedPack.data.books) {
    const bookDir = path.resolve(packDir, ref.path);
    if (ref.lifecycleHint === 'proposed' && !fs.existsSync(path.join(bookDir, 'book.json'))) {
      continue;
    }
    const manifestRes = readJsonFile(path.join(bookDir, 'book.json'));
    if (!manifestRes.ok) {
      issues.push(manifestRes.issue);
      continue;
    }
    const parsedBm = BookManifestSchema.safeParse(migratePackageSchema(manifestRes.data).data);
    if (!parsedBm.success) {
      issues.push(
        ...parsedBm.error.issues.map((i) => ({
          level: 'error' as const,
          code: (i.message.toLowerCase().includes('unsupported package schemaversion')
            ? 'UNSUPPORTED_SCHEMA'
            : 'SCHEMA_INVALID') as ValidationIssue['code'],
          scope: `${ref.bookId}:book.json:${i.path.map(String).join('.')}`,
          message: i.message,
        }))
      );
      continue;
    }

    const bm = parsedBm.data;
    const cmRes = readJsonFile(path.join(bookDir, bm.curriculumMapPath));
    const glRes = readJsonFile(path.join(bookDir, bm.glossaryPath));
    const refRes = readJsonFile(path.join(bookDir, bm.referencesPath));
    const qrRes = readJsonFile(path.join(bookDir, bm.qualityReportPath));
    const preLen = issues.length;
    for (const r of [cmRes, glRes, refRes, qrRes]) {
      if (!r.ok) issues.push(r.issue);
    }

    let projectsRaw: unknown;
    if (bm.projectsPath) {
      const pRes = readJsonFile(path.join(bookDir, bm.projectsPath));
      if (!pRes.ok) issues.push(pRes.issue);
      else projectsRaw = pRes.data;
    }

    let weeklyRaw: unknown;
    if (bm.weeklyProblemsPath) {
      const wRes = readJsonFile(path.join(bookDir, bm.weeklyProblemsPath));
      if (!wRes.ok) issues.push(wRes.issue);
      else weeklyRaw = wRes.data;
    }

    const chaptersRaw: unknown[] = [];
    for (const relCh of bm.chapterFiles) {
      const chRes = readJsonFile(path.join(bookDir, relCh));
      if (!chRes.ok) issues.push(chRes.issue);
      else chaptersRaw.push(chRes.data);
    }

    if (issues.length > preLen) {
      continue;
    }

    const existingAssetPaths = new Set<string>();
    collectFilesInDir(bookDir, path.join(bookDir, bm.assetsDir), existingAssetPaths);

    rawBooks.push({
      manifest: manifestRes.data,
      curriculumMap: (cmRes as { ok: true; data: unknown }).data,
      chapters: chaptersRaw,
      glossary: (glRes as { ok: true; data: unknown }).data,
      references: (refRes as { ok: true; data: unknown }).data,
      qualityReport: (qrRes as { ok: true; data: unknown }).data,
      projects: projectsRaw,
      weeklyProblems: weeklyRaw,
      existingAssetPaths,
    });
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return validatePackBundle(packRes.data, rawBooks);
}

export function loadProjectFromFile(
  filePath: string
): { ok: true; project: ProjectManifest } | { ok: false; issues: ValidationIssue[] } {
  const res = readJsonFile(filePath);
  if (!res.ok) return { ok: false, issues: [res.issue] };
  const parsed = ProjectManifestSchema.safeParse(migratePackageSchema(res.data).data);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({
        level: 'error',
        code: 'SCHEMA_INVALID',
        scope: `${filePath}:${i.path.map(String).join('.')}`,
        message: i.message,
      })),
    };
  }
  return { ok: true, project: parsed.data };
}

export function loadCompetenciesFromFile(
  filePath: string
): { ok: true; registry: CompetencyRegistryFile } | { ok: false; issues: ValidationIssue[] } {
  const res = readJsonFile(filePath);
  if (!res.ok) return { ok: false, issues: [res.issue] };
  const parsed = CompetencyRegistryFileSchema.safeParse(res.data);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({
        level: 'error',
        code: 'SCHEMA_INVALID',
        scope: `${filePath}:${i.path.map(String).join('.')}`,
        message: i.message,
      })),
    };
  }
  return { ok: true, registry: parsed.data };
}
