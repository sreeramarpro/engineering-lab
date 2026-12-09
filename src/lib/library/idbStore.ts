import {
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LIBRARY_DB_NAME,
  LIBRARY_SCHEMA_VERSION,
  LibraryActionResult,
  LibraryErrorCode,
  LibraryErrorInfo,
  StoredBookPackageRecord,
} from '@/types/library';
import type { LoadedBookPackage } from '@/lib/packages/validator';

export const STORE_INSTALLED_BOOKS = 'installed_books' as const;
export const STORE_BOOK_PACKAGES = 'book_packages' as const;
export const STORE_INSTALLED_PACKS = 'installed_packs' as const;

export interface LibrarySnapshot {
  installedBooks: InstalledLibraryBook[];
  installedPacks: InstalledPackRecord[];
  recoveredInterruptedIds: string[];
}

export interface LibraryIDBStore {
  isAvailable: () => boolean;
  readSnapshot: () => Promise<LibraryActionResult<LibrarySnapshot>>;
  putBookAtomic: (
    record: InstalledBookRecord,
    pkg: LoadedBookPackage,
    options?: {
      /** Test-only fault-injection hook simulating transaction abort before completion */
      abortBeforeCommit?: boolean;
      /** Test-only hook to stage an interrupted `'installing'` record */
      leaveInstallingState?: boolean;
    }
  ) => Promise<LibraryActionResult<InstalledLibraryBook>>;
  deleteBookAtomic: (bookId: string) => Promise<LibraryActionResult<void>>;
  putPackRecord: (pack: InstalledPackRecord) => Promise<LibraryActionResult<InstalledPackRecord>>;
  clearAll: () => Promise<LibraryActionResult<void>>;
}

function makeError(code: LibraryErrorCode, message: string): LibraryErrorInfo {
  return { code, message, at: new Date().toISOString() };
}

function classifyIDBError(err: unknown, fallbackMessage: string): LibraryErrorInfo {
  const domErr = err as { name?: string; message?: string } | null;
  const name = domErr?.name ?? '';
  const msg = domErr?.message ? `${fallbackMessage}: ${domErr.message}` : fallbackMessage;
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return makeError('IDB_QUOTA', `Browser IndexedDB storage quota exceeded (${msg}).`);
  }
  if (name === 'AbortError') {
    return makeError('IDB_ABORTED', `IndexedDB transaction aborted cleanly without partial writes (${msg}).`);
  }
  return makeError('IDB_ERROR', msg);
}

function idbRequestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request error'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? Object.assign(new Error('Transaction aborted'), { name: 'AbortError' }));
  });
}

export function createIndexedDBLibraryStore(injectedFactory?: IDBFactory | null): LibraryIDBStore {
  const getFactory = (): IDBFactory | null => {
    if (injectedFactory !== undefined) return injectedFactory;
    if (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && globalThis.indexedDB) {
      return globalThis.indexedDB;
    }
    return null;
  };

  const openDb = (): Promise<IDBDatabase> => {
    const factory = getFactory();
    if (!factory) {
      return Promise.reject(Object.assign(new Error('IndexedDB is unavailable in this environment.'), { name: 'UnavailableError' }));
    }
    return new Promise((resolve, reject) => {
      try {
        const req = factory.open(LIBRARY_DB_NAME, LIBRARY_SCHEMA_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_INSTALLED_BOOKS)) {
            db.createObjectStore(STORE_INSTALLED_BOOKS, { keyPath: 'bookId' });
          }
          if (!db.objectStoreNames.contains(STORE_BOOK_PACKAGES)) {
            db.createObjectStore(STORE_BOOK_PACKAGES, { keyPath: 'bookId' });
          }
          if (!db.objectStoreNames.contains(STORE_INSTALLED_PACKS)) {
            db.createObjectStore(STORE_INSTALLED_PACKS, { keyPath: 'packId' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB library database'));
        req.onblocked = () =>
          reject(new Error('IndexedDB upgrade blocked by another open Engineering Lab tab.'));
      } catch (err) {
        reject(err);
      }
    });
  };

  const isAvailable = () => Boolean(getFactory());

  const readSnapshot = async (): Promise<LibraryActionResult<LibrarySnapshot>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is not available in this browser context.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_INSTALLED_PACKS],
        'readonly'
      );
      const [recordsRaw, packagesRaw, packsRaw] = await Promise.all([
        idbRequestToPromise(tx.objectStore(STORE_INSTALLED_BOOKS).getAll()),
        idbRequestToPromise(tx.objectStore(STORE_BOOK_PACKAGES).getAll()),
        idbRequestToPromise(tx.objectStore(STORE_INSTALLED_PACKS).getAll()),
        txDone(tx),
      ]);

      const records = (recordsRaw ?? []) as InstalledBookRecord[];
      const packages = (packagesRaw ?? []) as StoredBookPackageRecord[];
      const installedPacks = (packsRaw ?? []) as InstalledPackRecord[];

      const pkgMap = new Map<string, StoredBookPackageRecord>(
        packages.map((p) => [p.bookId, p])
      );
      const installedBooks: InstalledLibraryBook[] = [];
      const interruptedIds: string[] = [];

      for (const rec of records) {
        const storedPkg = pkgMap.get(rec.bookId);
        if (
          rec.installStatus !== 'installed' ||
          !storedPkg ||
          !storedPkg.packageData ||
          !Array.isArray(storedPkg.packageData.chapters)
        ) {
          interruptedIds.push(rec.bookId);
          continue;
        }
        installedBooks.push({
          record: rec,
          packageData: storedPkg.packageData,
        });
      }

      // Also detect orphan package rows without metadata record
      const recordIds = new Set(records.map((r) => r.bookId));
      for (const p of packages) {
        if (!recordIds.has(p.bookId) && !interruptedIds.includes(p.bookId)) {
          interruptedIds.push(p.bookId);
        }
      }

      // Clean up any interrupted/incomplete records in a separate readwrite transaction
      if (interruptedIds.length > 0) {
        const cleanTx = db.transaction([STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES], 'readwrite');
        for (const badId of interruptedIds) {
          cleanTx.objectStore(STORE_INSTALLED_BOOKS).delete(badId);
          cleanTx.objectStore(STORE_BOOK_PACKAGES).delete(badId);
        }
        await txDone(cleanTx);
      }

      return {
        ok: true,
        data: {
          installedBooks,
          installedPacks,
          recoveredInterruptedIds: interruptedIds,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, 'Failed to read installed library from IndexedDB'),
      };
    } finally {
      db?.close();
    }
  };

  const putBookAtomic = async (
    record: InstalledBookRecord,
    pkg: LoadedBookPackage,
    options?: { abortBeforeCommit?: boolean; leaveInstallingState?: boolean }
  ): Promise<LibraryActionResult<InstalledLibraryBook>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable; cannot persist book locally.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction([STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES], 'readwrite');
      const finalRecord: InstalledBookRecord = {
        ...record,
        installStatus: options?.leaveInstallingState ? 'installing' : 'installed',
      };
      const storedPkg: StoredBookPackageRecord = {
        bookId: record.bookId,
        contentVersion: record.contentVersion,
        packageSchemaVersion: record.packageSchemaVersion,
        packageData: pkg,
        storedAt: record.updatedAt,
      };

      tx.objectStore(STORE_INSTALLED_BOOKS).put(finalRecord);
      if (!options?.leaveInstallingState) {
        tx.objectStore(STORE_BOOK_PACKAGES).put(storedPkg);
      }

      if (options?.abortBeforeCommit) {
        tx.abort();
      }

      await txDone(tx);

      return {
        ok: true,
        data: { record: finalRecord, packageData: pkg },
      };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, `Failed to store book "${record.bookId}" in IndexedDB`),
      };
    } finally {
      db?.close();
    }
  };

  const deleteBookAtomic = async (bookId: string): Promise<LibraryActionResult<void>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable; cannot remove book.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_INSTALLED_PACKS],
        'readwrite'
      );
      tx.objectStore(STORE_INSTALLED_BOOKS).delete(bookId);
      tx.objectStore(STORE_BOOK_PACKAGES).delete(bookId);

      // Update any pack registry entries to drop uninstalled book cleanly
      const packsReq = tx.objectStore(STORE_INSTALLED_PACKS).getAll();
      packsReq.onsuccess = () => {
        const packs = (packsReq.result ?? []) as InstalledPackRecord[];
        for (const p of packs) {
          if (p.bookIds.includes(bookId)) {
            const remaining = p.bookIds.filter((id) => id !== bookId);
            if (remaining.length === 0) {
              tx.objectStore(STORE_INSTALLED_PACKS).delete(p.packId);
            } else {
              tx.objectStore(STORE_INSTALLED_PACKS).put({ ...p, bookIds: remaining });
            }
          }
        }
      };

      await txDone(tx);
      return { ok: true, data: undefined };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, `Failed to uninstall book "${bookId}" from IndexedDB`),
      };
    } finally {
      db?.close();
    }
  };

  const putPackRecord = async (
    pack: InstalledPackRecord
  ): Promise<LibraryActionResult<InstalledPackRecord>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable; cannot store pack record.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction([STORE_INSTALLED_PACKS], 'readwrite');
      tx.objectStore(STORE_INSTALLED_PACKS).put(pack);
      await txDone(tx);
      return { ok: true, data: pack };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, `Failed to record pack "${pack.packId}"`),
      };
    } finally {
      db?.close();
    }
  };

  const clearAll = async (): Promise<LibraryActionResult<void>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_INSTALLED_PACKS],
        'readwrite'
      );
      tx.objectStore(STORE_INSTALLED_BOOKS).clear();
      tx.objectStore(STORE_BOOK_PACKAGES).clear();
      tx.objectStore(STORE_INSTALLED_PACKS).clear();
      await txDone(tx);
      return { ok: true, data: undefined };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, 'Failed to clear IndexedDB library'),
      };
    } finally {
      db?.close();
    }
  };

  return {
    isAvailable,
    readSnapshot,
    putBookAtomic,
    deleteBookAtomic,
    putPackRecord,
    clearAll,
  };
}
