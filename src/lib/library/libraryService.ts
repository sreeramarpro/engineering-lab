import {
  CurriculumEngine,
  createCurriculumEngineFromBooks,
} from '@/lib/curriculum/engine';
import { createBundledCatalogSource, LocalCatalogSource } from '@/lib/library/catalog';
import { createIndexedDBLibraryStore, LibraryIDBStore } from '@/lib/library/idbStore';
import { validateBookPackage } from '@/lib/packages/validator';
import {
  CatalogBookEntry,
  CatalogPackEntry,
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LIBRARY_SCHEMA_VERSION,
  LibraryActionResult,
  LibraryErrorInfo,
} from '@/types/library';
import type { Chapter } from '@/types/package';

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

export interface LocalLibraryService {
  isStorageAvailable: () => boolean;
  loadInstalledState: () => Promise<LibraryActionResult<LibrarySnapshotState>>;
  listCatalogBooks: (installedRecords: InstalledBookRecord[]) => CatalogBookEntry[];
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
    currentInstalled: InstalledBookRecord[]
  ) => Promise<LibraryActionResult<InstallPackOutcome>>;
  uninstallBook: (
    bookId: string,
    currentInstalled: InstalledBookRecord[]
  ) => Promise<LibraryActionResult<{ bookId: string }>>;
  buildInstalledEngine: (installedBooks: InstalledLibraryBook[]) => CurriculumEngine;
  clearLibrary: () => Promise<LibraryActionResult<void>>;
}

function makeServiceError(code: LibraryErrorInfo['code'], message: string): LibraryErrorInfo {
  return { code, message, at: new Date().toISOString() };
}

export function createLocalLibraryService(deps?: {
  idb?: LibraryIDBStore;
  catalog?: LocalCatalogSource;
}): LocalLibraryService {
  const idb = deps?.idb ?? createIndexedDBLibraryStore();
  const catalog = deps?.catalog ?? createBundledCatalogSource();

  const isStorageAvailable = () => idb.isAvailable();

  const loadInstalledState = async (): Promise<LibraryActionResult<LibrarySnapshotState>> => {
    return idb.readSnapshot();
  };

  const listCatalogBooks = (installedRecords: InstalledBookRecord[]): CatalogBookEntry[] => {
    const installedMap = new Map(
      installedRecords
        .filter((r) => r.installStatus === 'installed')
        .map((r) => [r.bookId, r])
    );

    return catalog.listAvailableBooks().map((item) => {
      const rec = installedMap.get(item.bookId);
      return {
        ...item,
        installed: Boolean(rec),
        installedRecord: rec,
      };
    });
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

    // Re-validate package before persisting into IndexedDB
    const knownExternalChapters = new Set<string>(source.packageData.curriculumMap.externalPrerequisites ?? []);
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
      packId: source.packId,
      installStatus: 'installed',
    };

    return idb.putBookAtomic(record, valRes.book, {
      abortBeforeCommit: options?.abortBeforeCommit,
      leaveInstallingState: options?.leaveInstallingState,
    });
  };

  const installPack = async (
    packId: string,
    currentInstalled: InstalledBookRecord[]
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

    const workingInstalled = [...currentInstalled];
    const installedBookIds: string[] = [];
    const alreadyInstalledBookIds: string[] = [];
    const failedBooks: { bookId: string; error: LibraryErrorInfo }[] = [];

    for (const ref of [...pack.books].sort((a, b) => a.order - b.order)) {
      if (isBookInstalled(ref.bookId, workingInstalled)) {
        alreadyInstalledBookIds.push(ref.bookId);
        continue;
      }
      const res = await installBook(ref.bookId, workingInstalled);
      if (res.ok) {
        installedBookIds.push(ref.bookId);
        workingInstalled.push(res.data.record);
      } else {
        failedBooks.push({ bookId: ref.bookId, error: res.error });
      }
    }

    if (failedBooks.length > 0 && installedBookIds.length === 0) {
      return {
        ok: false,
        error: failedBooks[0].error,
      };
    }

    const finalBookIds = pack.books
      .map((b) => b.bookId)
      .filter((id) => isBookInstalled(id, workingInstalled));

    await idb.putPackRecord({
      packId: pack.id,
      title: pack.title,
      packageVersion: pack.packageVersion,
      packageSchemaVersion: pack.schemaVersion,
      installedAt: new Date().toISOString(),
      bookIds: finalBookIds,
    });

    return {
      ok: true,
      data: {
        packId: pack.id,
        installedBookIds,
        alreadyInstalledBookIds,
        failedBooks,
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

  const buildInstalledEngine = (installedBooks: InstalledLibraryBook[]): CurriculumEngine => {
    const activePackages = installedBooks
      .filter((b) => b.record.installStatus === 'installed')
      .map((b) => b.packageData);
    return createCurriculumEngineFromBooks(activePackages, catalog.listPacks());
  };

  const clearLibrary = async (): Promise<LibraryActionResult<void>> => {
    return idb.clearAll();
  };

  return {
    isStorageAvailable,
    loadInstalledState,
    listCatalogBooks,
    listCatalogPacks,
    isBookInstalled,
    getInstalledBook,
    getInstalledChapter,
    getInstalledVersion,
    installBook,
    installPack,
    uninstallBook,
    buildInstalledEngine,
    clearLibrary,
  };
}
