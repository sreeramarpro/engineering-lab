import { DEFAULT_ZIP_SECURITY_LIMITS, ZipSecurityLimits } from '@/lib/packages/limits';
import { validateSafeAssetEntry } from '@/lib/packages/assetSecurity';
import {
  BookManifestSchema,
  PackManifestSchema,
  isSafeBookRelativePath,
  migratePackageSchema,
} from '@/lib/packages/schemas';
import {
  LoadedBookPackage,
  LoadedPackBundle,
  ValidationIssue,
  validateBookPackage,
  validatePackBundle,
} from '@/lib/packages/validator';
import { ExtractedZipArchive, readAndValidateZipArchive } from '@/lib/packages/zipReader';

export interface ExtractedAssetFile {
  bookId: string;
  relativePath: string;
  mimeType: string;
  data: Uint8Array;
}

export type StagedImportPackage =
  | {
      kind: 'pack';
      fileName: string;
      compressedBytes: number;
      uncompressedBytes: number;
      entryCount: number;
      bundle: LoadedPackBundle;
      assets: ExtractedAssetFile[];
    }
  | {
      kind: 'book';
      fileName: string;
      compressedBytes: number;
      uncompressedBytes: number;
      entryCount: number;
      book: LoadedBookPackage;
      assets: ExtractedAssetFile[];
    };

export type ZipPackageLoadResult =
  | { ok: true; staged: StagedImportPackage; warnings: ValidationIssue[] }
  | { ok: false; code: string; message: string; issues?: ValidationIssue[] };

function parseJsonEntry(
  files: Map<string, Uint8Array>,
  posixPath: string,
  limits: ZipSecurityLimits
): { ok: true; data: unknown } | { ok: false; message: string } {
  const bytes = files.get(posixPath);
  if (!bytes) {
    return { ok: false, message: `Missing required package file "${posixPath}".` };
  }
  if (bytes.byteLength > limits.maxManifestBytes) {
    return {
      ok: false,
      message: `JSON file "${posixPath}" (${bytes.byteLength} bytes) exceeds manifest size limit (${limits.maxManifestBytes} bytes).`,
    };
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch (err) {
    return {
      ok: false,
      message: `Invalid UTF-8 or JSON syntax in "${posixPath}": ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

function resolveRelativePosixDir(baseDir: string, relPath: string): string | null {
  const stack = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const seg of relPath.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length === 0) return null; // escaped archive root
      stack.pop();
    } else {
      stack.push(seg);
    }
  }
  return stack.join('/');
}

function collectBookAssetPathsInArchive(
  files: Map<string, Uint8Array>,
  bookPrefix: string,
  assetsDir: string
): Set<string> {
  const prefix = bookPrefix ? `${bookPrefix}/` : '';
  const assetDirPrefix = `${prefix}${assetsDir}/`;
  const result = new Set<string>();
  for (const key of files.keys()) {
    if (key.startsWith(assetDirPrefix)) {
      result.add(key.slice(prefix.length));
    }
  }
  return result;
}

function extractBookAssetsFromArchive(
  book: LoadedBookPackage,
  files: Map<string, Uint8Array>,
  bookPrefix: string,
  limits: ZipSecurityLimits
): { ok: true; assets: ExtractedAssetFile[] } | { ok: false; message: string } {
  const prefix = bookPrefix ? `${bookPrefix}/` : '';
  const assets: ExtractedAssetFile[] = [];
  const seenAssetPaths = new Set<string>();

  for (const ch of book.chapters) {
    for (const asset of ch.assets) {
      if (!isSafeBookRelativePath(asset.relativePath)) {
        return {
          ok: false,
          message: `Unsafe asset path "${asset.relativePath}" in chapter "${ch.id}".`,
        };
      }
      const extDot = asset.relativePath.lastIndexOf('.');
      const ext = extDot > 0 ? asset.relativePath.slice(extDot).toLowerCase() : '';
      if (!ext || !limits.allowedAssetExtensions.has(ext)) {
        return {
          ok: false,
          message: `Disallowed asset extension "${ext || '(none)'}" on "${asset.relativePath}".`,
        };
      }
      if (seenAssetPaths.has(asset.relativePath)) continue;
      seenAssetPaths.add(asset.relativePath);

      const archiveKey = `${prefix}${asset.relativePath}`;
      const bytes = files.get(archiveKey);
      if (!bytes) {
        return {
          ok: false,
          message: `Declared asset "${asset.relativePath}" is missing inside ZIP archive.`,
        };
      }
      const assetSecurityErr = validateSafeAssetEntry(asset.relativePath, bytes, asset.mimeType);
      if (assetSecurityErr) {
        return {
          ok: false,
          message: assetSecurityErr.message,
        };
      }
      assets.push({
        bookId: book.manifest.id,
        relativePath: asset.relativePath,
        mimeType: asset.mimeType,
        data: bytes,
      });
    }
  }

  return { ok: true, assets };
}

function readRawBookFromArchive(
  files: Map<string, Uint8Array>,
  bookPrefix: string,
  limits: ZipSecurityLimits
):
  | {
      ok: true;
      rawBook: Parameters<typeof validateBookPackage>[0];
    }
  | { ok: false; code: string; message: string; issues?: ValidationIssue[] } {
  const joinBook = (rel: string) => (bookPrefix ? `${bookPrefix}/${rel}` : rel);

  const bmRes = parseJsonEntry(files, joinBook('book.json'), limits);
  if (!bmRes.ok) {
    return { ok: false, code: 'MISSING_BOOK_MANIFEST', message: bmRes.message };
  }

  const migratedBm = migratePackageSchema(bmRes.data).data;
  const parsedBm = BookManifestSchema.safeParse(migratedBm);
  if (!parsedBm.success) {
    const issues: ValidationIssue[] = parsedBm.error.issues.map((i) => ({
      level: 'error',
      code: i.message.toLowerCase().includes('unsupported package schemaversion')
        ? 'UNSUPPORTED_SCHEMA'
        : 'SCHEMA_INVALID',
      scope: `${joinBook('book.json')}:${i.path.map(String).join('.')}`,
      message: i.message,
    }));
    return {
      ok: false,
      code: issues[0]?.code ?? 'SCHEMA_INVALID',
      message: `Invalid book manifest "${joinBook('book.json')}": ${issues[0]?.message ?? ''}`,
      issues,
    };
  }

  const bm = parsedBm.data;
  const cmRes = parseJsonEntry(files, joinBook(bm.curriculumMapPath), limits);
  const glRes = parseJsonEntry(files, joinBook(bm.glossaryPath), limits);
  const refRes = parseJsonEntry(files, joinBook(bm.referencesPath), limits);
  const qrRes = parseJsonEntry(files, joinBook(bm.qualityReportPath), limits);

  for (const r of [cmRes, glRes, refRes, qrRes]) {
    if (!r.ok) {
      return { ok: false, code: 'MISSING_REQUIRED_FILE', message: r.message };
    }
  }

  let projectsData: unknown;
  if (bm.projectsPath) {
    const pRes = parseJsonEntry(files, joinBook(bm.projectsPath), limits);
    if (!pRes.ok) return { ok: false, code: 'MISSING_REQUIRED_FILE', message: pRes.message };
    projectsData = pRes.data;
  }

  let weeklyData: unknown;
  if (bm.weeklyProblemsPath) {
    const wRes = parseJsonEntry(files, joinBook(bm.weeklyProblemsPath), limits);
    if (!wRes.ok) return { ok: false, code: 'MISSING_REQUIRED_FILE', message: wRes.message };
    weeklyData = wRes.data;
  }

  const chapters: unknown[] = [];
  for (const chPath of bm.chapterFiles) {
    const chRes = parseJsonEntry(files, joinBook(chPath), limits);
    if (!chRes.ok) return { ok: false, code: 'MISSING_CHAPTER', message: chRes.message };
    chapters.push(chRes.data);
  }

  const existingAssetPaths = collectBookAssetPathsInArchive(files, bookPrefix, bm.assetsDir);

  return {
    ok: true,
    rawBook: {
      manifest: bmRes.data,
      curriculumMap: (cmRes as { ok: true; data: unknown }).data,
      chapters,
      glossary: (glRes as { ok: true; data: unknown }).data,
      references: (refRes as { ok: true; data: unknown }).data,
      qualityReport: (qrRes as { ok: true; data: unknown }).data,
      projects: projectsData,
      weeklyProblems: weeklyData,
      existingAssetPaths,
    },
  };
}

export function extractAndValidateCurriculumZip(
  fileName: string,
  zipBytes: Uint8Array,
  limits: ZipSecurityLimits = DEFAULT_ZIP_SECURITY_LIMITS
): ZipPackageLoadResult {
  const archiveRes = readAndValidateZipArchive(zipBytes, limits);
  if (!archiveRes.ok) {
    return {
      ok: false,
      code: archiveRes.error.code,
      message: archiveRes.error.message,
    };
  }

  const archive: ExtractedZipArchive = archiveRes.archive;
  const { files } = archive;

  // Case 1: Multi-book or single-book Pack ZIP (`pack.json` at package root)
  if (files.has('pack.json')) {
    const packRawRes = parseJsonEntry(files, 'pack.json', limits);
    if (!packRawRes.ok) {
      return { ok: false, code: 'SCHEMA_INVALID', message: packRawRes.message };
    }

    const migratedPack = migratePackageSchema(packRawRes.data).data;
    const parsedPack = PackManifestSchema.safeParse(migratedPack);
    if (!parsedPack.success) {
      const issues: ValidationIssue[] = parsedPack.error.issues.map((i) => ({
        level: 'error',
        code: i.message.toLowerCase().includes('unsupported package schemaversion')
          ? 'UNSUPPORTED_SCHEMA'
          : 'SCHEMA_INVALID',
        scope: `pack.json:${i.path.map(String).join('.')}`,
        message: i.message,
      }));
      return {
        ok: false,
        code: issues[0]?.code ?? 'SCHEMA_INVALID',
        message: `Invalid pack.json: ${issues[0]?.message ?? 'Schema validation failed'}`,
        issues,
      };
    }

    const rawBooks: Parameters<typeof validatePackBundle>[1] = [];
    const bookPrefixByBookId = new Map<string, string>();

    for (const ref of parsedPack.data.books) {
      const bookPrefix = resolveRelativePosixDir('', ref.path);
      if (bookPrefix === null) {
        return {
          ok: false,
          code: 'ARCHIVE_UNSAFE_PATH',
          message: `Book reference path "${ref.path}" escapes archive root.`,
        };
      }
      const bookJsonInZip = bookPrefix ? `${bookPrefix}/book.json` : 'book.json';
      if (ref.lifecycleHint === 'proposed' && !files.has(bookJsonInZip)) {
        continue;
      }
      const rawBookRes = readRawBookFromArchive(files, bookPrefix, limits);
      if (!rawBookRes.ok) {
        return rawBookRes;
      }
      rawBooks.push(rawBookRes.rawBook);
      bookPrefixByBookId.set(ref.bookId, bookPrefix);
    }

    const bundleRes = validatePackBundle(packRawRes.data, rawBooks);
    if (!bundleRes.ok) {
      return {
        ok: false,
        code: bundleRes.issues[0]?.code ?? 'VALIDATION_FAILED',
        message: bundleRes.issues.map((i) => `[${i.scope}] ${i.message}`).join(' | '),
        issues: bundleRes.issues,
      };
    }

    const allAssets: ExtractedAssetFile[] = [];
    for (const book of bundleRes.bundle.books) {
      const prefix = bookPrefixByBookId.get(book.manifest.id) ?? '';
      const assetRes = extractBookAssetsFromArchive(book, files, prefix, limits);
      if (!assetRes.ok) {
        return { ok: false, code: 'MISSING_ASSET', message: assetRes.message };
      }
      allAssets.push(...assetRes.assets);
    }

    return {
      ok: true,
      warnings: bundleRes.warnings,
      staged: {
        kind: 'pack',
        fileName,
        compressedBytes: archive.compressedBytes,
        uncompressedBytes: archive.uncompressedBytes,
        entryCount: archive.entryCount,
        bundle: bundleRes.bundle,
        assets: allAssets,
      },
    };
  }

  // Case 2: Standalone Book ZIP (`book.json` at package root)
  if (files.has('book.json')) {
    const rawBookRes = readRawBookFromArchive(files, '', limits);
    if (!rawBookRes.ok) {
      return rawBookRes;
    }

    // For standalone imported books, declared externalPrerequisites in curriculumMap remain allowed
    const bookRes = validateBookPackage(rawBookRes.rawBook);
    if (!bookRes.ok) {
      return {
        ok: false,
        code: bookRes.issues[0]?.code ?? 'VALIDATION_FAILED',
        message: bookRes.issues.map((i) => `[${i.scope}] ${i.message}`).join(' | '),
        issues: bookRes.issues,
      };
    }

    const assetRes = extractBookAssetsFromArchive(bookRes.book, files, '', limits);
    if (!assetRes.ok) {
      return { ok: false, code: 'MISSING_ASSET', message: assetRes.message };
    }

    return {
      ok: true,
      warnings: bookRes.warnings,
      staged: {
        kind: 'book',
        fileName,
        compressedBytes: archive.compressedBytes,
        uncompressedBytes: archive.uncompressedBytes,
        entryCount: archive.entryCount,
        book: bookRes.book,
        assets: assetRes.assets,
      },
    };
  }

  return {
    ok: false,
    code: 'MISSING_MANIFEST',
    message:
      'ZIP archive does not contain a top-level pack.json or book.json manifest.',
  };
}
