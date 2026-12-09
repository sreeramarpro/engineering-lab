'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CurriculumEngine } from '@/lib/curriculum/engine';
import {
  createLocalLibraryService,
  InstallPackOutcome,
  LocalLibraryService,
} from '@/lib/library/libraryService';
import {
  CatalogBookEntry,
  CatalogPackEntry,
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LibraryActionResult,
  LibraryErrorInfo,
} from '@/types/library';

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
  busyPackIds: string[];
  libraryError: LibraryErrorInfo | null;
  interruptedNotice: string | null;
  actionNotice: { ok: boolean; message: string } | null;
  clearLibraryError: () => void;
  dismissInterruptedNotice: () => void;
  clearActionNotice: () => void;
  isBookInstalled: (bookId: string) => boolean;
  findCatalogBookForChapter: (chapterId: string) => CatalogBookEntry | undefined;
  installBook: (
    bookId: string,
    options?: { allowReinstall?: boolean }
  ) => Promise<LibraryActionResult<InstalledLibraryBook>>;
  installPack: (packId: string) => Promise<LibraryActionResult<InstallPackOutcome>>;
  uninstallBook: (bookId: string) => Promise<LibraryActionResult<{ bookId: string }>>;
  refreshLibrary: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const service = useMemo<LocalLibraryService>(() => createLocalLibraryService(), []);

  const [libraryHydrated, setLibraryHydrated] = useState(false);
  const [installedBooks, setInstalledBooks] = useState<InstalledLibraryBook[]>([]);
  const [installedPacks, setInstalledPacks] = useState<InstalledPackRecord[]>([]);
  const [busyBookIds, setBusyBookIds] = useState<string[]>([]);
  const [busyPackIds, setBusyPackIds] = useState<string[]>([]);
  const [libraryError, setLibraryError] = useState<LibraryErrorInfo | null>(null);
  const [interruptedNotice, setInterruptedNotice] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; message: string } | null>(null);

  const installedRef = useRef<InstalledLibraryBook[]>([]);
  const opQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const installedRecords = useMemo(
    () => installedBooks.map((b) => b.record),
    [installedBooks]
  );

  const installedEngine = useMemo(
    () => service.buildInstalledEngine(installedBooks),
    [service, installedBooks]
  );

  const catalogBooks = useMemo(
    () => service.listCatalogBooks(installedRecords),
    [service, installedRecords]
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
    const init = async () => {
      const res = await service.loadInstalledState();
      if (!active) return;
      if (!res.ok) {
        setLibraryError(res.error);
        setLibraryHydrated(true);
        return;
      }
      installedRef.current = res.data.installedBooks;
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
    };
  }, [service]);

  const enqueueOp = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const next = opQueueRef.current.then(fn, fn);
    opQueueRef.current = next.catch(() => undefined);
    return next;
  }, []);

  const installBook = useCallback(
    (
      bookId: string,
      options?: { allowReinstall?: boolean }
    ): Promise<LibraryActionResult<InstalledLibraryBook>> => {
      setBusyBookIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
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
        }
      });
    },
    [applySnapshot, enqueueOp, service]
  );

  const installPack = useCallback(
    (packId: string): Promise<LibraryActionResult<InstallPackOutcome>> => {
      setBusyPackIds((prev) => (prev.includes(packId) ? prev : [...prev, packId]));
      return enqueueOp(async () => {
        try {
          const currentRecords = installedRef.current.map((b) => b.record);
          const res = await service.installPack(packId, currentRecords);
          if (!res.ok) {
            setLibraryError(res.error);
            setActionNotice({ ok: false, message: res.error.message });
            return res;
          }
          await applySnapshot();
          const { installedBookIds, alreadyInstalledBookIds } = res.data;
          if (installedBookIds.length === 0 && alreadyInstalledBookIds.length > 0) {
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
        }
      });
    },
    [applySnapshot, enqueueOp, service]
  );

  const uninstallBook = useCallback(
    (bookId: string): Promise<LibraryActionResult<{ bookId: string }>> => {
      setBusyBookIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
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
        busyPackIds,
        libraryError,
        interruptedNotice,
        actionNotice,
        clearLibraryError: () => setLibraryError(null),
        dismissInterruptedNotice: () => setInterruptedNotice(null),
        clearActionNotice: () => setActionNotice(null),
        isBookInstalled,
        findCatalogBookForChapter,
        installBook,
        installPack,
        uninstallBook,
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
