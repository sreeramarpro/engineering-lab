import {
  BUILTIN_PACK_BUNDLES_RAW,
  BUILTIN_STANDALONE_BOOKS_RAW,
} from '../../../content/generated/bundle';
import { BUILTIN_BOOK_ASSETS_RAW } from '../../../content/generated/assets';
import {
  LoadedBookPackage,
  LoadedPackBundle,
  validateBookPackage,
  validatePackBundle,
} from '@/lib/packages/validator';
import type { ExtractedAssetFile } from '@/lib/packages/zipPackageLoader';
import type { CatalogBookEntry, LibrarySourceKind } from '@/types/library';
import type { PackManifest } from '@/types/package';

export interface LocalCatalogSource {
  listPacks: () => PackManifest[];
  getPack: (packId: string) => PackManifest | undefined;
  listAvailableBooks: () => Omit<CatalogBookEntry, 'installed' | 'installedRecord'>[];
  getBookPackage: (bookId: string) => {
    packageData: LoadedBookPackage;
    sourceKind: LibrarySourceKind;
    packId?: string;
    assets: ExtractedAssetFile[];
  } | null;
}

function decodeBase64Bytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function resolveBuiltinBookAssets(bookId: string): ExtractedAssetFile[] {
  const rawList = BUILTIN_BOOK_ASSETS_RAW[bookId] ?? [];
  return rawList.map((item) => ({
    bookId,
    relativePath: item.relativePath,
    mimeType: item.mimeType,
    data: decodeBase64Bytes(item.base64),
  }));
}

function validateBuiltinCatalog(): {
  bundles: LoadedPackBundle[];
  booksById: Map<string, { pkg: LoadedBookPackage; packIds: string[] }>;
  orderedBookIds: string[];
} {
  const bundles: LoadedPackBundle[] = [];
  const booksById = new Map<string, { pkg: LoadedBookPackage; packIds: string[] }>();
  const orderedBookIds: string[] = [];

  for (const rawBundle of BUILTIN_PACK_BUNDLES_RAW) {
    const res = validatePackBundle(rawBundle.pack, rawBundle.books);
    if (!res.ok) {
      throw new Error(
        `Built-in catalog validation failed: ${res.issues
          .map((i) => `[${i.code}] ${i.scope}: ${i.message}`)
          .join('; ')}`
      );
    }
    bundles.push(res.bundle);

    for (const bookPkg of res.bundle.books) {
      const existing = booksById.get(bookPkg.manifest.id);
      if (existing) {
        if (!existing.packIds.includes(res.bundle.pack.id)) {
          existing.packIds.push(res.bundle.pack.id);
        }
      } else {
        booksById.set(bookPkg.manifest.id, {
          pkg: bookPkg,
          packIds: [res.bundle.pack.id],
        });
        orderedBookIds.push(bookPkg.manifest.id);
      }
    }
  }

  for (const rawBook of BUILTIN_STANDALONE_BOOKS_RAW) {
    const bookRes = validateBookPackage(rawBook);
    if (!bookRes.ok) {
      throw new Error(
        `Built-in standalone book validation failed: ${bookRes.issues
          .map((i) => `[${i.code}] ${i.scope}: ${i.message}`)
          .join('; ')}`
      );
    }
    const bookId = bookRes.book.manifest.id;
    if (!booksById.has(bookId)) {
      booksById.set(bookId, { pkg: bookRes.book, packIds: [] });
      orderedBookIds.push(bookId);
    }
  }

  return { bundles, booksById, orderedBookIds };
}

export function createBundledCatalogSource(): LocalCatalogSource {
  const { bundles, booksById, orderedBookIds } = validateBuiltinCatalog();
  const packsById = new Map<string, PackManifest>(bundles.map((b) => [b.pack.id, b.pack]));

  return {
    listPacks: () => bundles.map((b) => b.pack),
    getPack: (packId) => packsById.get(packId),
    listAvailableBooks: () =>
      orderedBookIds
        .map((id) => {
          const item = booksById.get(id);
          if (!item) return null;
          const { pkg, packIds } = item;
          return {
            bookId: pkg.manifest.id,
            slug: pkg.manifest.slug,
            title: pkg.manifest.title,
            shortTitle: pkg.manifest.shortTitle,
            description: pkg.manifest.description,
            accentLabel: pkg.manifest.accentLabel,
            iconKey: pkg.manifest.iconKey,
            subject: pkg.manifest.subject,
            difficulty: pkg.manifest.difficulty,
            estimatedHours: pkg.manifest.estimatedHours,
            chapterCount: pkg.chapters.length,
            learningOutcomes: pkg.manifest.learningOutcomes,
            contentVersion: pkg.manifest.contentVersion,
            packageSchemaVersion: pkg.manifest.schemaVersion,
            lifecycleStatus: pkg.qualityReport.lifecycleStatus,
            prerequisites: pkg.manifest.prerequisites,
            packIds,
            manifest: pkg.manifest,
            curriculumMap: pkg.curriculumMap,
            qualityReport: pkg.qualityReport,
          };
        })
        .filter((x): x is Omit<CatalogBookEntry, 'installed' | 'installedRecord'> => Boolean(x)),
    getBookPackage: (bookId) => {
      const item = booksById.get(bookId);
      if (!item) return null;
      return {
        packageData: item.pkg,
        sourceKind: item.packIds.length > 0 ? 'bundled-pack' : 'bundled-book',
        packId: item.packIds[0],
        assets: resolveBuiltinBookAssets(bookId),
      };
    },
  };
}
