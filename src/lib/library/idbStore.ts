import {
  InstalledBookRecord,
  InstalledLibraryBook,
  InstalledPackRecord,
  LIBRARY_DB_NAME,
  LIBRARY_SCHEMA_VERSION,
  LibraryActionResult,
  LibraryErrorCode,
  LibraryErrorInfo,
  StoredBookAssetRecord,
  StoredBookPackageRecord,
} from '@/types/library';
import type { LoadedBookPackage } from '@/lib/packages/validator';

export const STORE_INSTALLED_BOOKS = 'installed_books' as const;
export const STORE_BOOK_PACKAGES = 'book_packages' as const;
export const STORE_INSTALLED_PACKS = 'installed_packs' as const;
export const STORE_BOOK_ASSETS = 'book_assets' as const;

export interface LibrarySnapshot {
  installedBooks: InstalledLibraryBook[];
  installedPacks: InstalledPackRecord[];
  recoveredInterruptedIds: string[];
}

export interface PriorityLibrarySnapshot {
  priorityBook: InstalledLibraryBook | null;
  installedRecords: InstalledBookRecord[];
  installedPacks: InstalledPackRecord[];
  hasPendingBooks: boolean;
}

export interface LibraryIDBStore {
  isAvailable: () => boolean;
  readSnapshot: () => Promise<LibraryActionResult<LibrarySnapshot>>;
  readPrioritySnapshot: (priorityBookId: string) => Promise<LibraryActionResult<PriorityLibrarySnapshot>>;
  putBookAtomic: (
    record: InstalledBookRecord,
    pkg: LoadedBookPackage,
    options?: {
      assets?: StoredBookAssetRecord[];
      preserveExistingAssets?: boolean;
      abortBeforeCommit?: boolean;
      leaveInstallingState?: boolean;
    }
  ) => Promise<LibraryActionResult<InstalledLibraryBook>>;
  putImportBundleAtomic: (params: {
    books: { record: InstalledBookRecord; packageData: LoadedBookPackage }[];
    assets: StoredBookAssetRecord[];
    replaceAssetBookIds?: string[];
    pack?: InstalledPackRecord;
    options?: { abortBeforeCommit?: boolean };
  }) => Promise<LibraryActionResult<{ installedBookIds: string[]; packId?: string }>>;
  getBookAsset: (
    bookId: string,
    relativePath: string
  ) => Promise<LibraryActionResult<StoredBookAssetRecord | null>>;
  deleteBookAtomic: (bookId: string) => Promise<LibraryActionResult<void>>;
  deletePackAtomic: (
    packId: string,
    options: { removeUnsharedBooks: boolean }
  ) => Promise<LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>>;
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
    tx.onabort = () =>
      reject(tx.error ?? Object.assign(new Error('Transaction aborted'), { name: 'AbortError' }));
  });
}

export function getBookPackIds(record: InstalledBookRecord): string[] {
  const ids = new Set<string>(record.installedFromPackIds ?? []);
  if (record.packId) ids.add(record.packId);
  return Array.from(ids);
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
      return Promise.reject(
        Object.assign(new Error('IndexedDB is unavailable in this environment.'), {
          name: 'UnavailableError',
        })
      );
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
          if (!db.objectStoreNames.contains(STORE_BOOK_ASSETS)) {
            db.createObjectStore(STORE_BOOK_ASSETS, { keyPath: 'assetKey' });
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

      const pkgMap = new Map<string, StoredBookPackageRecord>(packages.map((p) => [p.bookId, p]));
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
          record: {
            ...rec,
            installedFromPackIds: getBookPackIds(rec),
          },
          packageData: storedPkg.packageData,
        });
      }

      const recordIds = new Set(records.map((r) => r.bookId));
      for (const p of packages) {
        if (!recordIds.has(p.bookId) && !interruptedIds.includes(p.bookId)) {
          interruptedIds.push(p.bookId);
        }
      }

      if (interruptedIds.length > 0) {
        const cleanTx = db.transaction(
          [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_BOOK_ASSETS, STORE_INSTALLED_PACKS],
          'readwrite'
        );
        for (const badId of interruptedIds) {
          cleanTx.objectStore(STORE_INSTALLED_BOOKS).delete(badId);
          cleanTx.objectStore(STORE_BOOK_PACKAGES).delete(badId);
        }
        const badSet = new Set(interruptedIds);
        const allAssetsReq = cleanTx.objectStore(STORE_BOOK_ASSETS).getAll();
        allAssetsReq.onsuccess = () => {
          const allAssets = (allAssetsReq.result ?? []) as StoredBookAssetRecord[];
          for (const a of allAssets) {
            if (badSet.has(a.bookId)) {
              cleanTx.objectStore(STORE_BOOK_ASSETS).delete(a.assetKey);
            }
          }
        };
        const allPacksReq = cleanTx.objectStore(STORE_INSTALLED_PACKS).getAll();
        allPacksReq.onsuccess = () => {
          const allPacks = (allPacksReq.result ?? []) as InstalledPackRecord[];
          for (const p of allPacks) {
            if (p.bookIds.some((bid) => badSet.has(bid))) {
              const remaining = p.bookIds.filter((bid) => !badSet.has(bid));
              if (remaining.length === 0) {
                cleanTx.objectStore(STORE_INSTALLED_PACKS).delete(p.packId);
              } else {
                cleanTx.objectStore(STORE_INSTALLED_PACKS).put({
                  ...p,
                  bookIds: remaining,
                });
              }
            }
          }
        };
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

  const readPrioritySnapshot = async (
    priorityBookId: string
  ): Promise<LibraryActionResult<PriorityLibrarySnapshot>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is not available in this browser context.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const pkgStoreName = STORE_BOOK_PACKAGES;
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_INSTALLED_PACKS, pkgStoreName],
        'readonly'
      );
      const pkgStore = tx.objectStore(pkgStoreName);
      if (typeof pkgStore.get !== 'function') {
        db.close();
        db = null;
        const full = await readSnapshot();
        if (!full.ok) return full;
        return {
          ok: true,
          data: {
            priorityBook:
              full.data.installedBooks.find((b) => b.record.bookId === priorityBookId) ?? null,
            installedRecords: full.data.installedBooks.map((b) => b.record),
            installedPacks: full.data.installedPacks,
            hasPendingBooks: false,
          },
        };
      }

      const [recordsRaw, packsRaw, priorityPkgRaw] = await Promise.all([
        idbRequestToPromise(tx.objectStore(STORE_INSTALLED_BOOKS).getAll()),
        idbRequestToPromise(tx.objectStore(STORE_INSTALLED_PACKS).getAll()),
        idbRequestToPromise(pkgStore.get(priorityBookId)),
        txDone(tx),
      ]);

      const records = ((recordsRaw ?? []) as InstalledBookRecord[]).map((rec) => ({
        ...rec,
        installedFromPackIds: getBookPackIds(rec),
      }));
      const installedPacks = (packsRaw ?? []) as InstalledPackRecord[];
      const hasInterrupted = records.some((r) => r.installStatus !== 'installed');

      if (hasInterrupted) {
        db.close();
        db = null;
        const full = await readSnapshot();
        if (!full.ok) return full;
        return {
          ok: true,
          data: {
            priorityBook:
              full.data.installedBooks.find((b) => b.record.bookId === priorityBookId) ?? null,
            installedRecords: full.data.installedBooks.map((b) => b.record),
            installedPacks: full.data.installedPacks,
            hasPendingBooks: false,
          },
        };
      }

      const targetRecord = records.find((r) => r.bookId === priorityBookId) ?? null;
      const storedPkg = priorityPkgRaw as StoredBookPackageRecord | undefined;
      if (
        targetRecord &&
        (!storedPkg || !storedPkg.packageData || !Array.isArray(storedPkg.packageData.chapters))
      ) {
        db.close();
        db = null;
        const full = await readSnapshot();
        if (!full.ok) return full;
        return {
          ok: true,
          data: {
            priorityBook:
              full.data.installedBooks.find((b) => b.record.bookId === priorityBookId) ?? null,
            installedRecords: full.data.installedBooks.map((b) => b.record),
            installedPacks: full.data.installedPacks,
            hasPendingBooks: false,
          },
        };
      }

      const priorityBook: InstalledLibraryBook | null =
        targetRecord && storedPkg
          ? { record: targetRecord, packageData: storedPkg.packageData }
          : null;

      const hasPendingBooks = records.some((r) => r.bookId !== priorityBookId);
      return {
        ok: true,
        data: {
          priorityBook,
          installedRecords: records,
          installedPacks,
          hasPendingBooks,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, 'Failed to read priority book from IndexedDB'),
      };
    } finally {
      db?.close();
    }
  };

  const putBookAtomic = async (
    record: InstalledBookRecord,
    pkg: LoadedBookPackage,
    options?: {
      assets?: StoredBookAssetRecord[];
      preserveExistingAssets?: boolean;
      abortBeforeCommit?: boolean;
      leaveInstallingState?: boolean;
    }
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
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_BOOK_ASSETS],
        'readwrite'
      );
      const finalRecord: InstalledBookRecord = {
        ...record,
        installedFromPackIds: getBookPackIds(record),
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
        if (!options?.preserveExistingAssets) {
          const incomingAssets = options?.assets ?? [];
          const incomingKeys = new Set(incomingAssets.map((a) => a.assetKey));

          // Prune stale assets from prior versions of this book inside the same transaction
          const assetsReq = tx.objectStore(STORE_BOOK_ASSETS).getAll();
          assetsReq.onsuccess = () => {
            const existing = (assetsReq.result ?? []) as StoredBookAssetRecord[];
            for (const oldAsset of existing) {
              if (oldAsset.bookId === record.bookId && !incomingKeys.has(oldAsset.assetKey)) {
                tx.objectStore(STORE_BOOK_ASSETS).delete(oldAsset.assetKey);
              }
            }
          };

          for (const asset of incomingAssets) {
            tx.objectStore(STORE_BOOK_ASSETS).put(asset);
          }
        }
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

  const putImportBundleAtomic = async ({
    books,
    assets,
    replaceAssetBookIds,
    pack,
    options,
  }: {
    books: { record: InstalledBookRecord; packageData: LoadedBookPackage }[];
    assets: StoredBookAssetRecord[];
    replaceAssetBookIds?: string[];
    pack?: InstalledPackRecord;
    options?: { abortBeforeCommit?: boolean };
  }): Promise<LibraryActionResult<{ installedBookIds: string[]; packId?: string }>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable; cannot import package.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_BOOK_ASSETS, STORE_INSTALLED_PACKS],
        'readwrite'
      );

      for (const item of books) {
        const finalRecord: InstalledBookRecord = {
          ...item.record,
          installedFromPackIds: getBookPackIds(item.record),
          installStatus: 'installed',
        };
        const storedPkg: StoredBookPackageRecord = {
          bookId: item.record.bookId,
          contentVersion: item.record.contentVersion,
          packageSchemaVersion: item.record.packageSchemaVersion,
          packageData: item.packageData,
          storedAt: item.record.updatedAt,
        };
        tx.objectStore(STORE_INSTALLED_BOOKS).put(finalRecord);
        tx.objectStore(STORE_BOOK_PACKAGES).put(storedPkg);
      }

      const pruneBookIds = new Set(replaceAssetBookIds ?? []);
      if (pruneBookIds.size > 0) {
        const incomingKeys = new Set(assets.map((a) => a.assetKey));
        const assetsReq = tx.objectStore(STORE_BOOK_ASSETS).getAll();
        assetsReq.onsuccess = () => {
          const existing = (assetsReq.result ?? []) as StoredBookAssetRecord[];
          for (const oldAsset of existing) {
            if (pruneBookIds.has(oldAsset.bookId) && !incomingKeys.has(oldAsset.assetKey)) {
              tx.objectStore(STORE_BOOK_ASSETS).delete(oldAsset.assetKey);
            }
          }
        };
      }

      for (const asset of assets) {
        tx.objectStore(STORE_BOOK_ASSETS).put(asset);
      }

      if (pack) {
        tx.objectStore(STORE_INSTALLED_PACKS).put(pack);
      }

      if (options?.abortBeforeCommit) {
        tx.abort();
      }

      await txDone(tx);
      return {
        ok: true,
        data: {
          installedBookIds: books.map((b) => b.record.bookId),
          packId: pack?.packId,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, 'Failed to commit imported package to IndexedDB'),
      };
    } finally {
      db?.close();
    }
  };

  const getBookAsset = async (
    bookId: string,
    relativePath: string
  ): Promise<LibraryActionResult<StoredBookAssetRecord | null>> => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.'),
      };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction([STORE_BOOK_ASSETS], 'readonly');
      const assetKey = `${bookId}::${relativePath}`;
      const store = tx.objectStore(STORE_BOOK_ASSETS);
      if (typeof store.get === 'function') {
        const getReq = store.get(assetKey);
        const [item] = await Promise.all([idbRequestToPromise(getReq), txDone(tx)]);
        return { ok: true, data: (item as StoredBookAssetRecord | undefined) ?? null };
      }
      const allReq = store.getAll();
      const [allAssets] = await Promise.all([idbRequestToPromise(allReq), txDone(tx)]);
      const found = ((allAssets ?? []) as StoredBookAssetRecord[]).find(
        (a) => a.assetKey === assetKey
      );
      return { ok: true, data: found ?? null };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, `Failed to load asset "${relativePath}"`),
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
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_INSTALLED_PACKS, STORE_BOOK_ASSETS],
        'readwrite'
      );
      tx.objectStore(STORE_INSTALLED_BOOKS).delete(bookId);
      tx.objectStore(STORE_BOOK_PACKAGES).delete(bookId);

      const assetsReq = tx.objectStore(STORE_BOOK_ASSETS).getAll();
      assetsReq.onsuccess = () => {
        const assets = (assetsReq.result ?? []) as StoredBookAssetRecord[];
        for (const a of assets) {
          if (a.bookId === bookId) {
            tx.objectStore(STORE_BOOK_ASSETS).delete(a.assetKey);
          }
        }
      };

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

  const deletePackAtomic = async (
    packId: string,
    options: { removeUnsharedBooks: boolean }
  ): Promise<
    LibraryActionResult<{ removedBookIds: string[]; preservedSharedBookIds: string[] }>
  > => {
    if (!isAvailable()) {
      return {
        ok: false,
        error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable; cannot remove pack.'),
      };
    }

    let db: IDBDatabase | null = null;
    const removedBookIds: string[] = [];
    const preservedSharedBookIds: string[] = [];

    try {
      db = await openDb();
      const tx = db.transaction(
        [STORE_INSTALLED_PACKS, STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_BOOK_ASSETS],
        'readwrite'
      );

      const packsReq = tx.objectStore(STORE_INSTALLED_PACKS).getAll();
      const booksReq = tx.objectStore(STORE_INSTALLED_BOOKS).getAll();
      const assetsReq = tx.objectStore(STORE_BOOK_ASSETS).getAll();

      let packs: InstalledPackRecord[] = [];
      let books: InstalledBookRecord[] = [];
      let assets: StoredBookAssetRecord[] = [];
      let loadedCount = 0;

      const processDeletes = () => {
        loadedCount++;
        if (loadedCount < 3) return;

        const targetPack = packs.find((p) => p.packId === packId);
        const remainingPackOwners = new Map<string, Set<string>>();
        for (const p of packs) {
          if (p.packId === packId) continue;
          for (const bid of p.bookIds) {
            if (!remainingPackOwners.has(bid)) remainingPackOwners.set(bid, new Set());
            remainingPackOwners.get(bid)!.add(p.packId);
          }
        }

        tx.objectStore(STORE_INSTALLED_PACKS).delete(packId);

        const targetBookIds = new Set(targetPack?.bookIds ?? []);
        for (const b of books) {
          const owners = new Set(getBookPackIds(b));
          const hadTargetOwner = owners.delete(packId) || targetBookIds.has(b.bookId);
          if (!hadTargetOwner) continue;

          // Combine remaining owners from pack registry + record metadata
          for (const otherPack of remainingPackOwners.get(b.bookId) ?? []) {
            owners.add(otherPack);
          }

          if (owners.size > 0) {
            // Still referenced by another installed pack -> preserve book and update owner list
            preservedSharedBookIds.push(b.bookId);
            tx.objectStore(STORE_INSTALLED_BOOKS).put({
              ...b,
              packId: Array.from(owners)[0],
              installedFromPackIds: Array.from(owners),
            });
          } else if (options.removeUnsharedBooks) {
            // No remaining packs reference this book -> safe to delete
            removedBookIds.push(b.bookId);
            tx.objectStore(STORE_INSTALLED_BOOKS).delete(b.bookId);
            tx.objectStore(STORE_BOOK_PACKAGES).delete(b.bookId);
            for (const a of assets) {
              if (a.bookId === b.bookId) {
                tx.objectStore(STORE_BOOK_ASSETS).delete(a.assetKey);
              }
            }
          } else {
            // User chose to keep standalone books when removing the pack
            preservedSharedBookIds.push(b.bookId);
            tx.objectStore(STORE_INSTALLED_BOOKS).put({
              ...b,
              packId: undefined,
              installedFromPackIds: [],
            });
          }
        }
      };

      packsReq.onsuccess = () => {
        packs = (packsReq.result ?? []) as InstalledPackRecord[];
        processDeletes();
      };
      booksReq.onsuccess = () => {
        books = (booksReq.result ?? []) as InstalledBookRecord[];
        processDeletes();
      };
      assetsReq.onsuccess = () => {
        assets = (assetsReq.result ?? []) as StoredBookAssetRecord[];
        processDeletes();
      };

      await txDone(tx);
      return { ok: true, data: { removedBookIds, preservedSharedBookIds } };
    } catch (err) {
      return {
        ok: false,
        error: classifyIDBError(err, `Failed to remove pack "${packId}"`),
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
        [STORE_INSTALLED_BOOKS, STORE_BOOK_PACKAGES, STORE_INSTALLED_PACKS, STORE_BOOK_ASSETS],
        'readwrite'
      );
      tx.objectStore(STORE_INSTALLED_BOOKS).clear();
      tx.objectStore(STORE_BOOK_PACKAGES).clear();
      tx.objectStore(STORE_INSTALLED_PACKS).clear();
      tx.objectStore(STORE_BOOK_ASSETS).clear();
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
    readPrioritySnapshot,
    putBookAtomic,
    putImportBundleAtomic,
    getBookAsset,
    deleteBookAtomic,
    deletePackAtomic,
    putPackRecord,
    clearAll,
  };
}
