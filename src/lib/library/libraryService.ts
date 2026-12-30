import {
  CurriculumEngine,
  createCurriculumEngineFromBooks,
} from '@/lib/curriculum/engine';
import { createBundledCatalogSource, LocalCatalogSource } from '@/lib/library/catalog';
import {
  createIndexedDBLibraryStore,
  getBookPackIds,
  LibraryIDBStore,
  PriorityLibrarySnapshot,
} from '@/lib/library/idbStore';
import { buildImportPreviewPlan } from '@/lib/library/importPlanner';
import { validateSafeAssetEntry } from '@/lib/packages/assetSecurity';
import { parseSemver } from '@/lib/packages/schemas';
import { LoadedBookPackage, validateBookPackage } from '@/lib/packages/validator';
import {
  extractAndValidateCurriculumZip,
  StagedImportPackage,
} from '@/lib/packages/zipPackageLoader';
import {
  BookImportAction,
  CatalogBookEntry,
  CatalogPackEntry,
  ImportPreviewPlan,
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LIBRARY_SCHEMA_VERSION,
  LibraryActionResult,
  LibraryErrorInfo,
  StoredBookAssetRecord,
} from '@/types/library';
import type { LearnerState } from '@/types/curriculum';
import type { Chapter, PackManifest } from '@/types/package';

export interface LibrarySnapshotState {
  installedBooks: InstalledLibraryBook[];
  installedPacks: InstalledPackRecord[];
  recoveredInterruptedIds: string[];
}

export interface InstallPackOutcome {
  packId: string;
  installedBookIds: string[];
  alreadyInstalledBookIds: string[];
  failedBooks: { bookId: string; error: LibraryErrorInfo }[];
}

export interface PackInstallProgress {
  packId: string;
  currentBookId: string;
  currentBookTitle: string;
  currentIndex: number;
  total: number;
}

export interface ZipImportInspectOutcome {
  staged: StagedImportPackage;
  plan: ImportPreviewPlan;
}

export interface ZipImportCommitOutcome {
  installedBookIds: string[];
  updatedBookIds: string[];
  attachedSharedBookIds: string[];
  skippedBookIds: string[];
  packId?: string;
}

export interface LocalLibraryService {
  isStorageAvailable: () => boolean;
  loadInstalledState: () => Promise<LibraryActionResult<LibrarySnapshotState>>;
  loadPriorityState: (priorityBookId: string) => Promise<LibraryActionResult<PriorityLibrarySnapshot>>;
  findCatalogBookIdForChapter: (chapterId: string) => string | undefined;
  listCatalogBooks: (
    installedRecords: InstalledBookRecord[],
    installedBooks?: InstalledLibraryBook[]
  ) => CatalogBookEntry[];
  listCatalogPacks: (installedRecords: InstalledBookRecord[]) => CatalogPackEntry[];
  isBookInstalled: (bookId: string, installedRecords: InstalledBookRecord[]) => boolean;
  getInstalledBook: (
    bookId: string,
    installedBooks: InstalledLibraryBook[]
  ) => InstalledLibraryBook | null;
  getInstalledChapter: (
    chapterId: string,
    installedBooks: InstalledLibraryBook[]
  ) => { book: InstalledLibraryBook; chapter: Chapter } | null;
  getInstalledVersion: (
    bookId: string,
    installedRecords: InstalledBookRecord[]
  ) => string | null;
  getBookAsset: (
    bookId: string,
    relativePath: string
  ) => Promise<LibraryActionResult<StoredBookAssetRecord | null>>;
  installBook: (
    bookId: string,
    currentInstalled: InstalledBookRecord[],
    options?: {
      allowReinstall?: boolean;
      abortBeforeCommit?: boolean;
      leaveInstallingState?: boolean;
    }
  ) => Promise<LibraryActionResult<InstalledLibraryBook>>;
  installPack: (
    packId: string,
    currentInstalled: InstalledBookRecord[],
    options?: {
      onProgress?: (progress: PackInstallProgress) => void;
      abortBeforeCommit?: boolean;
    }
  ) => Promise<LibraryActionResult<InstallPackOutcome>>;
  inspectZipPackage: (params: {
    fileName: string;
    zipBytes: Uint8Array;
    installedBooks: InstalledLibraryBook[];
    installedPacks: InstalledPackRecord[];
    learnerState: LearnerState;
  }) => LibraryActionResult<ZipImportInspectOutcome>;
  installStagedPackage: (params: {
    staged: StagedImportPackage;
    plan: ImportPreviewPlan;
    decisions: Record<string, BookImportAction>;
    installedBooks: InstalledLibraryBook[];
    installedPacks: InstalledPackRecord[];
    allowIncompatibleOverride?: boolean;
    abortBeforeCommit?: boolean;
  }) => Promise<LibraryActionResult<ZipImportCommitOutcome>>;
  uninstallBook: (
    bookId: string,
    currentInstalled: InstalledBookRecord[]
  ) => Promise<LibraryActionResult<{ bookId: string }>>;
  removePack: (
    packId: string,
    removeUnsharedBooks: boolean,
    installedPacks: InstalledPackRecord[]
  ) => Promise<LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>>;
  buildInstalledEngine: (
    installedBooks: InstalledLibraryBook[],
    installedPacks?: InstalledPackRecord[]
  ) => CurriculumEngine;
  reconcileInstalledMetadata: (
    installedBooks: InstalledLibraryBook[]
  ) => Promise<LibraryActionResult<{ reconciledBookIds: string[]; books: InstalledLibraryBook[] }>>;
  clearLibrary: () => Promise<LibraryActionResult<void>>;
}

function makeServiceError(code: LibraryErrorInfo['code'], message: string): LibraryErrorInfo {
  return { code, message, at: new Date().toISOString() };
}

function compareSemverStrings(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

export function createLocalLibraryService(deps?: {
  idb?: LibraryIDBStore;
  catalog?: LocalCatalogSource;
}): LocalLibraryService {
  const idb = deps?.idb ?? createIndexedDBLibraryStore();
  const catalog = deps?.catalog ?? createBundledCatalogSource();

  const isStorageAvailable = () => idb.isAvailable();

  const reconcileInstalledMetadata = async (
    installedBooks: InstalledLibraryBook[]
  ): Promise<LibraryActionResult<{ reconciledBookIds: string[]; books: InstalledLibraryBook[] }>> => {
    const canonicalById = new Map(catalog.listAvailableBooks().map((b) => [b.bookId, b]));
    const reconciledBookIds: string[] = [];
    const nextBooks: InstalledLibraryBook[] = [];
    const now = new Date().toISOString();

    for (const item of installedBooks) {
      const canonical = canonicalById.get(item.record.bookId);
      if (!canonical) {
        nextBooks.push(item);
        continue;
      }

      const cmp = compareSemverStrings(
        item.record.contentVersion,
        canonical.manifest.contentVersion
      );
      // Never downgrade a newer installed version, and never overwrite custom zip-import versions
      if (
        cmp > 0 ||
        (item.record.sourceKind === 'zip-import' &&
          item.record.contentVersion !== canonical.manifest.contentVersion)
      ) {
        nextBooks.push(item);
        continue;
      }

      const canonicalStatus = canonical.qualityReport.lifecycleStatus;
      const canonicalSource =
        canonicalStatus === 'published' && item.record.sourceKind !== 'zip-import'
          ? catalog.getBookPackage(item.record.bookId)
          : null;
      const chaptersChanged =
        Boolean(canonicalSource) &&
        item.packageData.chapters.map((c) => c.id).join(',') !==
          canonicalSource!.packageData.chapters.map((c) => c.id).join(',');
      const needsLifecyclePromo =
        canonicalStatus === 'published' &&
        (chaptersChanged ||
          item.record.lifecycleStatus !== 'published' ||
          item.packageData.manifest.lifecycleStatus !== 'published' ||
          item.packageData.qualityReport.lifecycleStatus !== 'published' ||
          (canonical.qualityReport.pedagogicalVerification === 'verified' &&
            item.packageData.qualityReport.pedagogicalVerification !== 'verified'));

      if (!needsLifecyclePromo) {
        nextBooks.push(item);
        continue;
      }

      const updatedRecord: InstalledBookRecord = {
        ...item.record,
        ...(chaptersChanged && canonicalSource
          ? {
              slug: canonicalSource.packageData.manifest.slug,
              title: canonicalSource.packageData.manifest.title,
              contentVersion: canonicalSource.packageData.manifest.contentVersion,
              packageSchemaVersion: canonicalSource.packageData.manifest.schemaVersion,
            }
          : {}),
        lifecycleStatus: canonicalStatus,
        updatedAt: now,
      };
      const basePkg = chaptersChanged && canonicalSource ? canonicalSource.packageData : item.packageData;
      const updatedPkg: LoadedBookPackage = {
        ...basePkg,
        manifest: {
          ...basePkg.manifest,
          lifecycleStatus: canonicalStatus,
        },
        qualityReport: {
          ...basePkg.qualityReport,
          lifecycleStatus: canonicalStatus,
          pedagogicalVerification: canonical.qualityReport.pedagogicalVerification,
          reviewedBy:
            basePkg.qualityReport.reviewedBy ?? canonical.qualityReport.reviewedBy,
        },
      };

      const upgradedAssets: StoredBookAssetRecord[] | undefined =
        chaptersChanged && canonicalSource
          ? canonicalSource.assets.map((asset) => ({
              assetKey: `${updatedRecord.bookId}::${asset.relativePath}`,
              bookId: updatedRecord.bookId,
              relativePath: asset.relativePath,
              mimeType: asset.mimeType,
              data: asset.data,
              storedAt: now,
            }))
          : undefined;

      try {
        const writeRes = await idb.putBookAtomic(
          updatedRecord,
          updatedPkg,
          chaptersChanged
            ? { assets: upgradedAssets, preserveExistingAssets: false }
            : { preserveExistingAssets: true }
        );
        if (writeRes.ok) {
          reconciledBookIds.push(item.record.bookId);
          nextBooks.push(writeRes.data);
        } else {
          nextBooks.push(item);
        }
      } catch {
        nextBooks.push(item);
      }
    }

    return { ok: true, data: { reconciledBookIds, books: nextBooks } };
  };

  const loadInstalledState = async (): Promise<LibraryActionResult<LibrarySnapshotState>> => {
    const res = await idb.readSnapshot();
    if (!res.ok) return res;
    const recRes = await reconcileInstalledMetadata(res.data.installedBooks);
    if (!recRes.ok) return res;
    return {
      ok: true,
      data: {
        ...res.data,
        installedBooks: recRes.data.books,
      },
    };
  };

  const loadPriorityState = async (
    priorityBookId: string
  ): Promise<LibraryActionResult<PriorityLibrarySnapshot>> => {
    return idb.readPrioritySnapshot(priorityBookId);
  };

  const findCatalogBookIdForChapter = (chapterId: string): string | undefined => {
    for (const item of catalog.listAvailableBooks()) {
      if (
        item.curriculumMap.chapterOutcomes.some((c) => c.chapterId === chapterId) ||
        item.manifest.modules.some((m) => m.chapterIds.includes(chapterId))
      ) {
        return item.bookId;
      }
    }
    return undefined;
  };

  const listCatalogBooks = (
    installedRecords: InstalledBookRecord[],
    installedBooks?: InstalledLibraryBook[]
  ): CatalogBookEntry[] => {
    const installedMap = new Map(
      installedRecords
        .filter((r) => r.installStatus === 'installed')
        .map((r) => [r.bookId, r])
    );

    const bundledEntries: CatalogBookEntry[] = catalog.listAvailableBooks().map((item) => {
      const rec = installedMap.get(item.bookId);
      const installedPkg = installedBooks?.find((b) => b.record.bookId === item.bookId)?.packageData;
      // Reflect installed version/metadata if an external ZIP updated a bundled book
      const activeManifest = installedPkg?.manifest ?? item.manifest;
      const activeMap = installedPkg?.curriculumMap ?? item.curriculumMap;
      const activeQuality = installedPkg?.qualityReport ?? item.qualityReport;

      const isCanonicalNewerOrSame =
        !installedPkg ||
        compareSemverStrings(installedPkg.manifest.contentVersion, item.manifest.contentVersion) <= 0;
      const effectiveLifecycle =
        isCanonicalNewerOrSame && item.qualityReport.lifecycleStatus === 'published'
          ? 'published'
          : activeQuality.lifecycleStatus;

      return {
        ...item,
        title: activeManifest.title,
        shortTitle: activeManifest.shortTitle,
        description: activeManifest.description,
        accentLabel: activeManifest.accentLabel,
        subject: activeManifest.subject,
        estimatedHours: activeManifest.estimatedHours,
        chapterCount: installedPkg ? installedPkg.chapters.length : item.chapterCount,
        learningOutcomes: activeManifest.learningOutcomes,
        contentVersion: activeManifest.contentVersion,
        packageSchemaVersion: activeManifest.schemaVersion,
        lifecycleStatus: effectiveLifecycle,
        manifest: activeManifest,
        curriculumMap: activeMap,
        qualityReport: activeQuality,
        packIds: rec ? Array.from(new Set([...item.packIds, ...getBookPackIds(rec)])) : item.packIds,
        installed: Boolean(rec),
        installedRecord: rec,
      };
    });

    // Append any custom/external books installed via ZIP that aren't in the bundled catalog
    const catalogIds = new Set(bundledEntries.map((b) => b.bookId));
    if (installedBooks) {
      for (const item of installedBooks) {
        if (item.record.installStatus !== 'installed') continue;
        if (catalogIds.has(item.record.bookId)) continue;
        const { manifest, curriculumMap, qualityReport, chapters } = item.packageData;
        bundledEntries.push({
          bookId: manifest.id,
          slug: manifest.slug,
          title: manifest.title,
          shortTitle: manifest.shortTitle,
          description: manifest.description,
          accentLabel: manifest.accentLabel,
          iconKey: manifest.iconKey,
          subject: manifest.subject,
          difficulty: manifest.difficulty,
          estimatedHours: manifest.estimatedHours,
          chapterCount: chapters.length,
          learningOutcomes: manifest.learningOutcomes,
          contentVersion: manifest.contentVersion,
          packageSchemaVersion: manifest.schemaVersion,
          lifecycleStatus: qualityReport.lifecycleStatus,
          prerequisites: manifest.prerequisites,
          packIds: getBookPackIds(item.record),
          manifest,
          curriculumMap,
          qualityReport,
          installed: true,
          installedRecord: item.record,
        });
      }
    }

    return bundledEntries;
  };

  const listCatalogPacks = (installedRecords: InstalledBookRecord[]): CatalogPackEntry[] => {
    const installedSet = new Set(
      installedRecords.filter((r) => r.installStatus === 'installed').map((r) => r.bookId)
    );
    return catalog.listPacks().map((pack) => {
      const bookIds = pack.books.map((b) => b.bookId);
      const installedBookIds = bookIds.filter((id) => installedSet.has(id));
      return {
        pack,
        bookIds,
        installedBookIds,
        allInstalled: bookIds.length > 0 && installedBookIds.length === bookIds.length,
      };
    });
  };

  const isBookInstalled = (bookId: string, installedRecords: InstalledBookRecord[]): boolean => {
    return installedRecords.some((r) => r.bookId === bookId && r.installStatus === 'installed');
  };

  const getInstalledBook = (
    bookId: string,
    installedBooks: InstalledLibraryBook[]
  ): InstalledLibraryBook | null => {
    return (
      installedBooks.find(
        (b) => b.record.bookId === bookId && b.record.installStatus === 'installed'
      ) ?? null
    );
  };

  const getInstalledChapter = (
    chapterId: string,
    installedBooks: InstalledLibraryBook[]
  ): { book: InstalledLibraryBook; chapter: Chapter } | null => {
    for (const book of installedBooks) {
      if (book.record.installStatus !== 'installed') continue;
      const ch = book.packageData.chapters.find((c) => c.id === chapterId);
      if (ch) return { book, chapter: ch };
    }
    return null;
  };

  const getInstalledVersion = (
    bookId: string,
    installedRecords: InstalledBookRecord[]
  ): string | null => {
    const rec = installedRecords.find(
      (r) => r.bookId === bookId && r.installStatus === 'installed'
    );
    return rec?.contentVersion ?? null;
  };

  const getBookAsset = async (
    bookId: string,
    relativePath: string
  ): Promise<LibraryActionResult<StoredBookAssetRecord | null>> => {
    return idb.getBookAsset(bookId, relativePath);
  };

  const installBook = async (
    bookId: string,
    currentInstalled: InstalledBookRecord[],
    options?: {
      allowReinstall?: boolean;
      abortBeforeCommit?: boolean;
      leaveInstallingState?: boolean;
    }
  ): Promise<LibraryActionResult<InstalledLibraryBook>> => {
    const existing = currentInstalled.find(
      (r) => r.bookId === bookId && r.installStatus === 'installed'
    );
    if (existing && !options?.allowReinstall) {
      return {
        ok: false,
        error: makeServiceError(
          'ALREADY_INSTALLED',
          `Book "${existing.title}" (v${existing.contentVersion}) is already installed in your bookshelf.`
        ),
      };
    }

    const source = catalog.getBookPackage(bookId);
    if (!source) {
      return {
        ok: false,
        error: makeServiceError(
          'NOT_FOUND_IN_CATALOG',
          `Book "${bookId}" was not found in the local package catalog.`
        ),
      };
    }

    const knownExternalChapters = new Set<string>(
      source.packageData.curriculumMap.externalPrerequisites ?? []
    );
    const knownExternalBooks = new Set<string>(source.packageData.manifest.prerequisites);
    const valRes = validateBookPackage(
      source.packageData,
      knownExternalChapters,
      knownExternalBooks
    );
    if (!valRes.ok) {
      return {
        ok: false,
        error: makeServiceError(
          'VALIDATION_FAILED',
          `Book package "${bookId}" failed schema/integrity checks: ${valRes.issues[0]?.message ?? 'unknown error'}`
        ),
      };
    }

    const now = new Date().toISOString();
    const ownerPacks = existing ? getBookPackIds(existing) : [];
    if (source.packId && !ownerPacks.includes(source.packId)) {
      ownerPacks.push(source.packId);
    }

    const record: InstalledBookRecord = {
      bookId: valRes.book.manifest.id,
      slug: valRes.book.manifest.slug,
      title: valRes.book.manifest.title,
      contentVersion: valRes.book.manifest.contentVersion,
      packageSchemaVersion: valRes.book.manifest.schemaVersion,
      librarySchemaVersion: LIBRARY_SCHEMA_VERSION,
      lifecycleStatus: valRes.book.qualityReport.lifecycleStatus,
      installedAt: existing?.installedAt ?? now,
      updatedAt: now,
      sourceKind: source.sourceKind,
      packId: source.packId ?? existing?.packId,
      installedFromPackIds: ownerPacks,
      installStatus: 'installed',
    };

    const storedAssets: StoredBookAssetRecord[] = [];
    for (const asset of source.assets) {
      const secErr = validateSafeAssetEntry(asset.relativePath, asset.data, asset.mimeType);
      if (secErr) {
        return {
          ok: false,
          error: makeServiceError('VALIDATION_FAILED', secErr.message),
        };
      }
      storedAssets.push({
        assetKey: `${valRes.book.manifest.id}::${asset.relativePath}`,
        bookId: valRes.book.manifest.id,
        relativePath: asset.relativePath,
        mimeType: asset.mimeType,
        data: asset.data,
        storedAt: now,
      });
    }

    return idb.putBookAtomic(record, valRes.book, {
      assets: storedAssets,
      abortBeforeCommit: options?.abortBeforeCommit,
      leaveInstallingState: options?.leaveInstallingState,
    });
  };

  const installPack = async (
    packId: string,
    currentInstalled: InstalledBookRecord[],
    options?: {
      onProgress?: (progress: PackInstallProgress) => void;
      abortBeforeCommit?: boolean;
    }
  ): Promise<LibraryActionResult<InstallPackOutcome>> => {
    const pack = catalog.getPack(packId);
    if (!pack) {
      return {
        ok: false,
        error: makeServiceError(
          'NOT_FOUND_IN_CATALOG',
          `Pack "${packId}" was not found in the local catalog.`
        ),
      };
    }

    const existingMap = new Map(
      currentInstalled
        .filter((r) => r.installStatus === 'installed')
        .map((r) => [r.bookId, r])
    );
    const installedBookIds: string[] = [];
    const alreadyInstalledBookIds: string[] = [];
    const booksToWrite: { record: InstalledBookRecord; packageData: LoadedBookPackage }[] = [];
    const assetsToWrite: StoredBookAssetRecord[] = [];
    const replaceAssetBookIds: string[] = [];
    const now = new Date().toISOString();

    const sortedRefs = [...pack.books]
      .filter(
        (ref) => ref.lifecycleHint !== 'proposed' || Boolean(catalog.getBookPackage(ref.bookId))
      )
      .sort((a, b) => a.order - b.order);
    for (let idx = 0; idx < sortedRefs.length; idx++) {
      const ref = sortedRefs[idx];
      const bookSrc = catalog.getBookPackage(ref.bookId);
      options?.onProgress?.({
        packId,
        currentBookId: ref.bookId,
        currentBookTitle: bookSrc?.packageData.manifest.shortTitle ?? ref.bookId,
        currentIndex: idx + 1,
        total: sortedRefs.length,
      });

      const existing = existingMap.get(ref.bookId);
      if (existing) {
        alreadyInstalledBookIds.push(ref.bookId);
        // Ensure existing installed record tracks membership in this pack cleanly
        if (bookSrc) {
          const owners = getBookPackIds(existing);
          if (!owners.includes(pack.id)) {
            owners.push(pack.id);
            booksToWrite.push({
              record: {
                ...existing,
                packId: existing.packId ?? pack.id,
                installedFromPackIds: owners,
                updatedAt: now,
              },
              packageData: bookSrc.packageData,
            });
          }
        }
        continue;
      }

      if (!bookSrc) {
        return {
          ok: false,
          error: makeServiceError(
            'NOT_FOUND_IN_CATALOG',
            `Book "${ref.bookId}" required by pack "${pack.title}" was not found in the catalog.`
          ),
        };
      }

      const knownExternalChapters = new Set<string>(
        bookSrc.packageData.curriculumMap.externalPrerequisites ?? []
      );
      const knownExternalBooks = new Set<string>(bookSrc.packageData.manifest.prerequisites);
      const valRes = validateBookPackage(
        bookSrc.packageData,
        knownExternalChapters,
        knownExternalBooks
      );
      if (!valRes.ok) {
        return {
          ok: false,
          error: makeServiceError(
            'VALIDATION_FAILED',
            `Book package "${ref.bookId}" failed validation: ${valRes.issues[0]?.message ?? 'unknown error'}`
          ),
        };
      }

      for (const asset of bookSrc.assets) {
        const secErr = validateSafeAssetEntry(asset.relativePath, asset.data, asset.mimeType);
        if (secErr) {
          return {
            ok: false,
            error: makeServiceError('VALIDATION_FAILED', secErr.message),
          };
        }
        assetsToWrite.push({
          assetKey: `${valRes.book.manifest.id}::${asset.relativePath}`,
          bookId: valRes.book.manifest.id,
          relativePath: asset.relativePath,
          mimeType: asset.mimeType,
          data: asset.data,
          storedAt: now,
        });
      }

      const record: InstalledBookRecord = {
        bookId: valRes.book.manifest.id,
        slug: valRes.book.manifest.slug,
        title: valRes.book.manifest.title,
        contentVersion: valRes.book.manifest.contentVersion,
        packageSchemaVersion: valRes.book.manifest.schemaVersion,
        librarySchemaVersion: LIBRARY_SCHEMA_VERSION,
        lifecycleStatus: valRes.book.qualityReport.lifecycleStatus,
        installedAt: now,
        updatedAt: now,
        sourceKind: 'bundled-pack',
        packId: pack.id,
        installedFromPackIds: [pack.id],
        installStatus: 'installed',
      };

      booksToWrite.push({ record, packageData: valRes.book });
      replaceAssetBookIds.push(valRes.book.manifest.id);
      installedBookIds.push(ref.bookId);
    }

    const packRecord: InstalledPackRecord = {
      packId: pack.id,
      title: pack.title,
      description: pack.description,
      packageVersion: pack.packageVersion,
      packageSchemaVersion: pack.schemaVersion,
      installedAt: now,
      updatedAt: now,
      sourceKind: 'bundled-pack',
      bookIds: sortedRefs.map((b) => b.bookId),
      packManifest: pack,
    };

    const commitRes = await idb.putImportBundleAtomic({
      books: booksToWrite,
      assets: assetsToWrite,
      replaceAssetBookIds,
      pack: packRecord,
      options: { abortBeforeCommit: options?.abortBeforeCommit },
    });

    if (!commitRes.ok) {
      return { ok: false, error: commitRes.error };
    }

    return {
      ok: true,
      data: {
        packId: pack.id,
        installedBookIds,
        alreadyInstalledBookIds,
        failedBooks: [],
      },
    };
  };

  const inspectZipPackage = ({
    fileName,
    zipBytes,
    installedBooks,
    installedPacks,
    learnerState,
  }: {
    fileName: string;
    zipBytes: Uint8Array;
    installedBooks: InstalledLibraryBook[];
    installedPacks: InstalledPackRecord[];
    learnerState: LearnerState;
  }): LibraryActionResult<ZipImportInspectOutcome> => {
    const zipRes = extractAndValidateCurriculumZip(fileName, zipBytes);
    if (!zipRes.ok) {
      return {
        ok: false,
        error: makeServiceError('VALIDATION_FAILED', zipRes.message),
      };
    }

    const plan = buildImportPreviewPlan({
      staged: zipRes.staged,
      installedBooks,
      installedPacks,
      learnerState,
    });

    return {
      ok: true,
      data: { staged: zipRes.staged, plan },
    };
  };

  const installStagedPackage = async ({
    staged,
    plan,
    decisions,
    installedBooks,
    installedPacks,
    allowIncompatibleOverride = false,
    abortBeforeCommit = false,
  }: {
    staged: StagedImportPackage;
    plan: ImportPreviewPlan;
    decisions: Record<string, BookImportAction>;
    installedBooks: InstalledLibraryBook[];
    installedPacks: InstalledPackRecord[];
    allowIncompatibleOverride?: boolean;
    abortBeforeCommit?: boolean;
  }): Promise<LibraryActionResult<ZipImportCommitOutcome>> => {
    const now = new Date().toISOString();
    const existingBooksMap = new Map(installedBooks.map((b) => [b.record.bookId, b]));
    const packId = staged.kind === 'pack' ? staged.bundle.pack.id : undefined;

    const booksToWrite: { record: InstalledBookRecord; packageData: LoadedBookPackage }[] = [];
    const assetsToWrite: StoredBookAssetRecord[] = [];
    const replaceAssetBookIds: string[] = [];
    const installedBookIds: string[] = [];
    const updatedBookIds: string[] = [];
    const attachedSharedBookIds: string[] = [];
    const skippedBookIds: string[] = [];

    const incomingBooks = staged.kind === 'pack' ? staged.bundle.books : [staged.book];
    const incomingByBookId = new Map(incomingBooks.map((b) => [b.manifest.id, b]));

    for (const itemPlan of plan.books) {
      const action = decisions[itemPlan.bookId] ?? itemPlan.defaultAction;
      if (itemPlan.conflictType === 'incompatible-content' && action !== 'skip' && !allowIncompatibleOverride) {
        return {
          ok: false,
          error: makeServiceError(
            'INCOMPATIBLE_UPDATE',
            itemPlan.incompatibleReason ?? `Incompatible update for "${itemPlan.title}".`
          ),
        };
      }

      const incomingPkg = incomingByBookId.get(itemPlan.bookId);
      if (!incomingPkg) continue;
      const existing = existingBooksMap.get(itemPlan.bookId);

      if (action === 'skip') {
        skippedBookIds.push(itemPlan.bookId);
        continue;
      }

      if (action === 'attach-pack' && existing && packId) {
        const owners = getBookPackIds(existing.record);
        if (!owners.includes(packId)) {
          owners.push(packId);
        }
        booksToWrite.push({
          record: {
            ...existing.record,
            packId: existing.record.packId ?? packId,
            installedFromPackIds: owners,
            updatedAt: now,
          },
          packageData: existing.packageData,
        });
        attachedSharedBookIds.push(itemPlan.bookId);
        continue;
      }

      // install / update / downgrade
      const owners = existing ? getBookPackIds(existing.record) : [];
      if (packId && !owners.includes(packId)) {
        owners.push(packId);
      }

      const record: InstalledBookRecord = {
        bookId: incomingPkg.manifest.id,
        slug: incomingPkg.manifest.slug,
        title: incomingPkg.manifest.title,
        contentVersion: incomingPkg.manifest.contentVersion,
        packageSchemaVersion: incomingPkg.manifest.schemaVersion,
        librarySchemaVersion: LIBRARY_SCHEMA_VERSION,
        lifecycleStatus: incomingPkg.qualityReport.lifecycleStatus,
        installedAt: existing?.record.installedAt ?? now,
        updatedAt: now,
        sourceKind: 'zip-import',
        packId: packId ?? existing?.record.packId,
        installedFromPackIds: owners,
        installStatus: 'installed',
      };

      booksToWrite.push({ record, packageData: incomingPkg });
      replaceAssetBookIds.push(incomingPkg.manifest.id);

      for (const a of staged.assets) {
        if (a.bookId === incomingPkg.manifest.id) {
          assetsToWrite.push({
            assetKey: `${a.bookId}::${a.relativePath}`,
            bookId: a.bookId,
            relativePath: a.relativePath,
            mimeType: a.mimeType,
            data: a.data,
            storedAt: now,
          });
        }
      }

      if (existing) {
        updatedBookIds.push(itemPlan.bookId);
      } else {
        installedBookIds.push(itemPlan.bookId);
      }
    }

    let packRecord: InstalledPackRecord | undefined;
    if (staged.kind === 'pack') {
      const packManifest = staged.bundle.pack;
      const existingPack = installedPacks.find((p) => p.packId === packManifest.id);
      const bookIdsInInstalledPack = packManifest.books
        .map((ref) => ref.bookId)
        .filter((bid) => {
          const action = decisions[bid] ?? 'skip';
          return action !== 'skip' || existingBooksMap.has(bid);
        });

      packRecord = {
        packId: packManifest.id,
        title: packManifest.title,
        description: packManifest.description,
        packageVersion: packManifest.packageVersion,
        packageSchemaVersion: packManifest.schemaVersion,
        installedAt: existingPack?.installedAt ?? now,
        updatedAt: now,
        sourceKind: 'zip-import',
        bookIds: bookIdsInInstalledPack,
        packManifest,
      };
    }

    if (booksToWrite.length === 0 && !packRecord) {
      return {
        ok: true,
        data: {
          installedBookIds,
          updatedBookIds,
          attachedSharedBookIds,
          skippedBookIds,
          packId,
        },
      };
    }

    const writeRes = await idb.putImportBundleAtomic({
      books: booksToWrite,
      assets: assetsToWrite,
      replaceAssetBookIds,
      pack: packRecord,
      options: { abortBeforeCommit },
    });

    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error };
    }

    return {
      ok: true,
      data: {
        installedBookIds,
        updatedBookIds,
        attachedSharedBookIds,
        skippedBookIds,
        packId,
      },
    };
  };

  const uninstallBook = async (
    bookId: string,
    currentInstalled: InstalledBookRecord[]
  ): Promise<LibraryActionResult<{ bookId: string }>> => {
    if (!isBookInstalled(bookId, currentInstalled)) {
      return {
        ok: false,
        error: makeServiceError(
          'NOT_INSTALLED',
          `Cannot uninstall "${bookId}" because it is not currently installed in your bookshelf.`
        ),
      };
    }

    const res = await idb.deleteBookAtomic(bookId);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    return { ok: true, data: { bookId } };
  };

  const removePack = async (
    packId: string,
    removeUnsharedBooks: boolean,
    installedPacks: InstalledPackRecord[]
  ): Promise<
    LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>
  > => {
    if (!installedPacks.some((p) => p.packId === packId)) {
      return {
        ok: false,
        error: makeServiceError(
          'NOT_INSTALLED',
          `Pack "${packId}" is not currently installed.`
        ),
      };
    }
    return idb.deletePackAtomic(packId, { removeUnsharedBooks });
  };

  const buildInstalledEngine = (
    installedBooks: InstalledLibraryBook[],
    installedPacks: InstalledPackRecord[] = []
  ): CurriculumEngine => {
    const activePackages = installedBooks
      .filter((b) => b.record.installStatus === 'installed')
      .map((b) => b.packageData);

    // Combine catalog packs with any imported pack manifests so offline imported packs retain full metadata & learning paths
    const packMap = new Map<string, PackManifest>();
    for (const p of installedPacks) {
      if (p.packManifest) {
        packMap.set(p.packId, p.packManifest);
      }
    }
    for (const p of catalog.listPacks()) {
      if (!packMap.has(p.id)) {
        packMap.set(p.id, p);
      }
    }

    return createCurriculumEngineFromBooks(activePackages, Array.from(packMap.values()));
  };

  const clearLibrary = async (): Promise<LibraryActionResult<void>> => {
    return idb.clearAll();
  };

  return {
    isStorageAvailable,
    loadInstalledState,
    loadPriorityState,
    findCatalogBookIdForChapter,
    listCatalogBooks,
    listCatalogPacks,
    isBookInstalled,
    getInstalledBook,
    getInstalledChapter,
    getInstalledVersion,
    getBookAsset,
    installBook,
    installPack,
    inspectZipPackage,
    installStagedPackage,
    uninstallBook,
    removePack,
    buildInstalledEngine,
    reconcileInstalledMetadata,
    clearLibrary,
  };
}
