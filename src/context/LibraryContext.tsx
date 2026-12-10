'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CurriculumEngine } from '@/lib/curriculum/engine';
import {
  createLocalLibraryService,
  InstallPackOutcome,
  LocalLibraryService,
  PackInstallProgress,
  ZipImportCommitOutcome,
  ZipImportInspectOutcome,
} from '@/lib/library/libraryService';
import { StagedImportPackage } from '@/lib/packages/zipPackageLoader';
import {
  BookImportAction,
  CatalogBookEntry,
  CatalogPackEntry,
  ImportPreviewPlan,
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LibraryActionResult,
  LibraryErrorInfo,
  StoredBookAssetRecord,
} from '@/types/library';
import type { LearnerState } from '@/types/curriculum';

export type BookOperationKind = 'installing' | 'reinstalling' | 'uninstalling';

interface LibraryContextValue {
  libraryHydrated: boolean;
  storageAvailable: boolean;
  installedBooks: InstalledLibraryBook[];
  installedRecords: InstalledBookRecord[];
  installedPacks: InstalledPackRecord[];
  catalogBooks: CatalogBookEntry[];
  catalogPacks: CatalogPackEntry[];
  installedEngine: CurriculumEngine;
  busyBookIds: string[];
  bookOpStatus: Record<string, BookOperationKind>;
  busyPackIds: string[];
  packInstallProgress: PackInstallProgress | null;
  libraryError: LibraryErrorInfo | null;
  interruptedNotice: string | null;
  actionNotice: { ok: boolean; message: string } | null;
  clearLibraryError: () => void;
  dismissInterruptedNotice: () => void;
  clearActionNotice: () => void;
  isBookInstalled: (bookId: string) => boolean;
  findCatalogBookForChapter: (chapterId: string) => CatalogBookEntry | undefined;
  getBookAsset: (
    bookId: string,
    relativePath: string
  ) => Promise<LibraryActionResult<StoredBookAssetRecord | null>>;
  installBook: (
    bookId: string,
    options?: { allowReinstall?: boolean }
  ) => Promise<LibraryActionResult<InstalledLibraryBook>>;
  installPack: (packId: string) => Promise<LibraryActionResult<InstallPackOutcome>>;
  inspectZipImport: (params: {
    fileName: string;
    zipBytes: Uint8Array;
    learnerState: LearnerState;
  }) => LibraryActionResult<ZipImportInspectOutcome>;
  commitZipImport: (params: {
    staged: StagedImportPackage;
    plan: ImportPreviewPlan;
    decisions: Record<string, BookImportAction>;
    allowIncompatibleOverride?: boolean;
  }) => Promise<LibraryActionResult<ZipImportCommitOutcome>>;
  uninstallBook: (bookId: string) => Promise<LibraryActionResult<{ bookId: string }>>;
  removePack: (
    packId: string,
    removeUnsharedBooks: boolean
  ) => Promise<LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>>;
  refreshLibrary: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const service = useMemo<LocalLibraryService>(() => createLocalLibraryService(), []);

  const [libraryHydrated, setLibraryHydrated] = useState(false);
  const [installedBooks, setInstalledBooks] = useState<InstalledLibraryBook[]>([]);
  const [installedRecordsMeta, setInstalledRecordsMeta] = useState<InstalledBookRecord[] | null>(null);
  const [installedPacks, setInstalledPacks] = useState<InstalledPackRecord[]>([]);
  const [busyBookIds, setBusyBookIds] = useState<string[]>([]);
  const [bookOpStatus, setBookOpStatus] = useState<Record<string, BookOperationKind>>({});
  const [busyPackIds, setBusyPackIds] = useState<string[]>([]);
  const [packInstallProgress, setPackInstallProgress] = useState<PackInstallProgress | null>(null);
  const [libraryError, setLibraryError] = useState<LibraryErrorInfo | null>(null);
  const [interruptedNotice, setInterruptedNotice] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; message: string } | null>(null);

  const installedRef = useRef<InstalledLibraryBook[]>([]);
  const installedPacksRef = useRef<InstalledPackRecord[]>([]);
  const bgHydratePromiseRef = useRef<Promise<void> | null>(null);
  const opQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const installedRecords = useMemo(
    () => installedRecordsMeta ?? installedBooks.map((b) => b.record),
    [installedRecordsMeta, installedBooks]
  );

  const installedEngine = useMemo(
    () => service.buildInstalledEngine(installedBooks, installedPacks),
    [service, installedBooks, installedPacks]
  );

  const catalogBooks = useMemo(
    () => service.listCatalogBooks(installedRecords, installedBooks),
    [service, installedRecords, installedBooks]
  );

  const catalogPacks = useMemo(
    () => service.listCatalogPacks(installedRecords),
    [service, installedRecords]
  );

  const chapterToBookMap = useMemo(() => {
    const map = new Map<string, CatalogBookEntry>();
    for (const book of catalogBooks) {
      for (const chPath of book.curriculumMap.chapterOutcomes) {
        map.set(chPath.chapterId, book);
      }
      for (const mod of book.manifest.modules) {
        for (const cid of mod.chapterIds) {
          map.set(cid, book);
        }
      }
    }
    return map;
  }, [catalogBooks]);

  const applySnapshot = useCallback(async () => {
    const res = await service.loadInstalledState();
    if (!res.ok) {
      setLibraryError(res.error);
      setLibraryHydrated(true);
      return;
    }
    installedRef.current = res.data.installedBooks;
    installedPacksRef.current = res.data.installedPacks;
    setInstalledRecordsMeta(null);
    setInstalledBooks(res.data.installedBooks);
    setInstalledPacks(res.data.installedPacks);
    setLibraryError(null);
    if (res.data.recoveredInterruptedIds.length > 0) {
      setInterruptedNotice(
        `Cleaned up ${res.data.recoveredInterruptedIds.length} interrupted installation record(s): ${res.data.recoveredInterruptedIds.join(', ')}. You can safely install them again.`
      );
    }
    setLibraryHydrated(true);
  }, [service]);

  useEffect(() => {
    let active = true;
    let bgTimer: ReturnType<typeof setTimeout> | null = null;

    const resolvePriorityBookId = (): string | undefined => {
      if (typeof window === 'undefined') return undefined;
      const path = window.location.pathname;
      const lessonMatch = /^\/lessons\/([^/]+)\/?$/.exec(path);
      if (lessonMatch) {
        return service.findCatalogBookIdForChapter(decodeURIComponent(lessonMatch[1]));
      }
      const courseMatch = /^\/courses\/([^/]+)\/?$/.exec(path);
      if (courseMatch) {
        return decodeURIComponent(courseMatch[1]);
      }
      return undefined;
    };

    const init = async () => {
      const priorityBookId = resolvePriorityBookId();
      if (priorityBookId) {
        const fastRes = await service.loadPriorityState(priorityBookId);
        if (!active) return;
        if (fastRes.ok) {
          const initialBooks = fastRes.data.priorityBook ? [fastRes.data.priorityBook] : [];
          installedRef.current = initialBooks;
          installedPacksRef.current = fastRes.data.installedPacks;
          setInstalledRecordsMeta(fastRes.data.installedRecords);
          setInstalledBooks(initialBooks);
          setInstalledPacks(fastRes.data.installedPacks);
          setLibraryError(null);
          setLibraryHydrated(true);

          if (fastRes.data.hasPendingBooks) {
            bgTimer = setTimeout(() => {
              if (!active) return;
              const p = applySnapshot().finally(() => {
                if (bgHydratePromiseRef.current === p) {
                  bgHydratePromiseRef.current = null;
                }
              });
              bgHydratePromiseRef.current = p;
            }, 0);
          } else {
            setInstalledRecordsMeta(null);
          }
          return;
        }
      }

      const res = await service.loadInstalledState();
      if (!active) return;
      if (!res.ok) {
        setLibraryError(res.error);
        setLibraryHydrated(true);
        return;
      }
      installedRef.current = res.data.installedBooks;
      installedPacksRef.current = res.data.installedPacks;
      setInstalledRecordsMeta(null);
      setInstalledBooks(res.data.installedBooks);
      setInstalledPacks(res.data.installedPacks);
      setLibraryError(null);
      if (res.data.recoveredInterruptedIds.length > 0) {
        setInterruptedNotice(
          `Recovered from interrupted installation (${res.data.recoveredInterruptedIds.join(', ')}). Clean local state restored.`
        );
      }
      setLibraryHydrated(true);
    };
    void init();
    return () => {
      active = false;
      if (bgTimer) clearTimeout(bgTimer);
    };
  }, [applySnapshot, service]);

  const enqueueOp = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const runWithFullState = async () => {
      if (bgHydratePromiseRef.current) {
        await bgHydratePromiseRef.current;
      }
      return fn();
    };
    const next = opQueueRef.current.then(runWithFullState, runWithFullState);
    opQueueRef.current = next.catch(() => undefined);
    return next;
  }, []);

  const setBookOp = useCallback((bookId: string, op: BookOperationKind | null) => {
    setBookOpStatus((prev) => {
      const next = { ...prev };
      if (op === null) delete next[bookId];
      else next[bookId] = op;
      return next;
    });
  }, []);

  const installBook = useCallback(
    (
      bookId: string,
      options?: { allowReinstall?: boolean }
    ): Promise<LibraryActionResult<InstalledLibraryBook>> => {
      setBusyBookIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
      setBookOp(bookId, options?.allowReinstall ? 'reinstalling' : 'installing');
      return enqueueOp(async () => {
        try {
          const currentRecords = installedRef.current.map((b) => b.record);
          const res = await service.installBook(bookId, currentRecords, options);
          if (!res.ok) {
            setLibraryError(res.error);
            setActionNotice({ ok: false, message: res.error.message });
            return res;
          }
          await applySnapshot();
          setActionNotice({
            ok: true,
            message: `Installed "${res.data.record.title}" (v${res.data.record.contentVersion}) into My Bookshelf.`,
          });
          return res;
        } finally {
          setBusyBookIds((prev) => prev.filter((id) => id !== bookId));
          setBookOp(bookId, null);
        }
      });
    },
    [applySnapshot, enqueueOp, service, setBookOp]
  );

  const installPack = useCallback(
    (packId: string): Promise<LibraryActionResult<InstallPackOutcome>> => {
      setBusyPackIds((prev) => (prev.includes(packId) ? prev : [...prev, packId]));
      return enqueueOp(async () => {
        try {
          const currentRecords = installedRef.current.map((b) => b.record);
          const res = await service.installPack(packId, currentRecords, {
            onProgress: (p) => setPackInstallProgress(p),
          });
          if (!res.ok) {
            setLibraryError(res.error);
            setActionNotice({ ok: false, message: res.error.message });
            return res;
          }
          await applySnapshot();
          const { installedBookIds, alreadyInstalledBookIds, failedBooks } = res.data;
          if (failedBooks.length > 0) {
            setLibraryError(failedBooks[0].error);
            setActionNotice({
              ok: false,
              message: `Pack installation incomplete: ${failedBooks.length} book(s) failed (${failedBooks[0].error.message}).`,
            });
          } else if (installedBookIds.length === 0 && alreadyInstalledBookIds.length > 0) {
            setActionNotice({
              ok: true,
              message: `All ${alreadyInstalledBookIds.length} books in this pack are already installed.`,
            });
          } else {
            setActionNotice({
              ok: true,
              message: `Installed ${installedBookIds.length} book(s) into My Bookshelf${
                alreadyInstalledBookIds.length > 0
                  ? ` (${alreadyInstalledBookIds.length} already installed)`
                  : ''
              }.`,
            });
          }
          return res;
        } finally {
          setBusyPackIds((prev) => prev.filter((id) => id !== packId));
          setPackInstallProgress(null);
        }
      });
    },
    [applySnapshot, enqueueOp, service]
  );

  const inspectZipImport = useCallback(
    ({
      fileName,
      zipBytes,
      learnerState,
    }: {
      fileName: string;
      zipBytes: Uint8Array;
      learnerState: LearnerState;
    }): LibraryActionResult<ZipImportInspectOutcome> => {
      return service.inspectZipPackage({
        fileName,
        zipBytes,
        installedBooks: installedRef.current,
        installedPacks: installedPacksRef.current,
        learnerState,
      });
    },
    [service]
  );

  const commitZipImport = useCallback(
    ({
      staged,
      plan,
      decisions,
      allowIncompatibleOverride,
    }: {
      staged: StagedImportPackage;
      plan: ImportPreviewPlan;
      decisions: Record<string, BookImportAction>;
      allowIncompatibleOverride?: boolean;
    }): Promise<LibraryActionResult<ZipImportCommitOutcome>> => {
      return enqueueOp(async () => {
        const res = await service.installStagedPackage({
          staged,
          plan,
          decisions,
          installedBooks: installedRef.current,
          installedPacks: installedPacksRef.current,
          allowIncompatibleOverride,
        });
        if (!res.ok) {
          setLibraryError(res.error);
          setActionNotice({ ok: false, message: res.error.message });
          return res;
        }
        await applySnapshot();
        const { installedBookIds, updatedBookIds, attachedSharedBookIds, skippedBookIds } = res.data;
        const parts: string[] = [];
        if (installedBookIds.length > 0) parts.push(`${installedBookIds.length} installed`);
        if (updatedBookIds.length > 0) parts.push(`${updatedBookIds.length} updated`);
        if (attachedSharedBookIds.length > 0) {
          parts.push(`${attachedSharedBookIds.length} shared book(s) linked`);
        }
        if (skippedBookIds.length > 0) parts.push(`${skippedBookIds.length} skipped`);

        setActionNotice({
          ok: true,
          message: `Imported "${staged.fileName}": ${parts.join(', ') || 'completed'}. Existing learner progress preserved.`,
        });
        return res;
      });
    },
    [applySnapshot, enqueueOp, service]
  );

  const uninstallBook = useCallback(
    (bookId: string): Promise<LibraryActionResult<{ bookId: string }>> => {
      setBusyBookIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
      setBookOp(bookId, 'uninstalling');
      return enqueueOp(async () => {
        try {
          const currentRecords = installedRef.current.map((b) => b.record);
          const targetTitle =
            installedRef.current.find((b) => b.record.bookId === bookId)?.record.title ?? bookId;
          const res = await service.uninstallBook(bookId, currentRecords);
          if (!res.ok) {
            setLibraryError(res.error);
            setActionNotice({ ok: false, message: res.error.message });
            return res;
          }
          await applySnapshot();
          setActionNotice({
            ok: true,
            message: `Removed "${targetTitle}" from My Bookshelf. Your saved learner progress, notes, and bookmarks remain intact.`,
          });
          return res;
        } finally {
          setBusyBookIds((prev) => prev.filter((id) => id !== bookId));
          setBookOp(bookId, null);
        }
      });
    },
    [applySnapshot, enqueueOp, service, setBookOp]
  );

  const removePack = useCallback(
    (
      packId: string,
      removeUnsharedBooks: boolean
    ): Promise<
      LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>
    > => {
      setBusyPackIds((prev) => (prev.includes(packId) ? prev : [...prev, packId]));
      return enqueueOp(async () => {
        try {
          const res = await service.removePack(
            packId,
            removeUnsharedBooks,
            installedPacksRef.current
          );
          if (!res.ok) {
            setLibraryError(res.error);
            setActionNotice({ ok: false, message: res.error.message });
            return res;
          }
          await applySnapshot();
          const { removedBookIds, preservedSharedBookIds } = res.data;
          setActionNotice({
            ok: true,
            message: `Removed pack "${packId}". ${removedBookIds.length} unshared book(s) removed, ${preservedSharedBookIds.length} book(s) preserved. Learner progress intact.`,
          });
          return res;
        } finally {
          setBusyPackIds((prev) => prev.filter((id) => id !== packId));
        }
      });
    },
    [applySnapshot, enqueueOp, service]
  );

  const isBookInstalled = useCallback(
    (bookId: string) => service.isBookInstalled(bookId, installedRecords),
    [service, installedRecords]
  );

  const findCatalogBookForChapter = useCallback(
    (chapterId: string) => chapterToBookMap.get(chapterId),
    [chapterToBookMap]
  );

  const getBookAsset = useCallback(
    (bookId: string, relativePath: string) => service.getBookAsset(bookId, relativePath),
    [service]
  );

  return (
    <LibraryContext.Provider
      value={{
        libraryHydrated,
        storageAvailable: libraryHydrated ? service.isStorageAvailable() : true,
        installedBooks,
        installedRecords,
        installedPacks,
        catalogBooks,
        catalogPacks,
        installedEngine,
        busyBookIds,
        bookOpStatus,
        busyPackIds,
        packInstallProgress,
        libraryError,
        interruptedNotice,
        actionNotice,
        clearLibraryError: () => setLibraryError(null),
        dismissInterruptedNotice: () => setInterruptedNotice(null),
        clearActionNotice: () => setActionNotice(null),
        isBookInstalled,
        findCatalogBookForChapter,
        getBookAsset,
        installBook,
        installPack,
        inspectZipImport,
        commitZipImport,
        uninstallBook,
        removePack,
        refreshLibrary: applySnapshot,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return ctx;
}

export function useOptionalLibrary(): LibraryContextValue | null {
  return useContext(LibraryContext);
}
