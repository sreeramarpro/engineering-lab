import assert from 'node:assert/strict';
import test from 'node:test';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import {
  createInitialLearnerState,
  loadLearnerStateWithRecovery,
  saveLearnerStateSafe,
} from '../src/lib/storage/learnerStore';

/**
 * Minimal in-memory IDBFactory implementation supporting transactions,
 * object stores, keyPath puts/deletes/getAll/clear, transaction aborts,
 * and QuotaExceededError simulation for Node automated testing.
 */
function createMemoryIDBFactory() {
  const databases = new Map<string, { version: number; stores: Map<string, Map<string, unknown>> }>();
  let forceNextWriteError: { name: string; message: string } | null = null;

  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

  class MockRequest<T = unknown> {
    result!: T;
    error: DOMException | Error | null = null;
    onsuccess: ((ev: Event) => void) | null = null;
    onerror: ((ev: Event) => void) | null = null;
    onupgradeneeded: ((ev: IDBVersionChangeEvent) => void) | null = null;
    onblocked: ((ev: Event) => void) | null = null;
  }

  function makeDatabaseWrapper(dbState: { version: number; stores: Map<string, Map<string, unknown>> }) {
    const dbObj = {
      get objectStoreNames() {
        const names = Array.from(dbState.stores.keys());
        return {
          contains: (name: string) => names.includes(name),
          item: (i: number) => names[i] ?? null,
          get length() {
            return names.length;
          },
          [Symbol.iterator]: () => names[Symbol.iterator](),
        } as unknown as DOMStringList;
      },
      createObjectStore(name: string) {
        if (!dbState.stores.has(name)) {
          dbState.stores.set(name, new Map());
        }
        return {} as IDBObjectStore;
      },
      transaction(storeNames: string | string[], mode: IDBTransactionMode = 'readonly') {
        const names = Array.isArray(storeNames) ? storeNames : [storeNames];
        // Snapshot for atomic rollback if tx.abort() or error occurs
        const rollbackSnapshots = new Map<string, Map<string, unknown>>();
        for (const n of names) {
          const cur = dbState.stores.get(n);
          if (cur) {
            const copy = new Map<string, unknown>();
            for (const [k, v] of cur.entries()) copy.set(k, clone(v));
            rollbackSnapshots.set(n, copy);
          }
        }

        let finished = false;
        let aborted = false;
        const tx: Record<string, unknown> = {
          mode,
          error: null as Error | null,
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          abort() {
            if (finished) return;
            aborted = true;
            finished = true;
            for (const [n, snap] of rollbackSnapshots.entries()) {
              dbState.stores.set(n, snap);
            }
            const err = Object.assign(new Error('Transaction aborted'), { name: 'AbortError' });
            tx.error = err;
            queueMicrotask(() => {
              if (typeof tx.onabort === 'function') (tx.onabort as () => void)();
            });
          },
          objectStore(name: string) {
            const storeMap = dbState.stores.get(name);
            if (!storeMap) throw new Error(`Missing object store ${name}`);
            return {
              getAll() {
                const req = new MockRequest<unknown[]>();
                req.result = Array.from(storeMap.values()).map((v) => clone(v));
                queueMicrotask(() => req.onsuccess?.(new Event('success')));
                return req as unknown as IDBRequest<unknown[]>;
              },
              put(val: Record<string, unknown>) {
                const req = new MockRequest<IDBValidKey>();
                if (aborted || finished) {
                  return req as unknown as IDBRequest<IDBValidKey>;
                }
                if (forceNextWriteError) {
                  const err = Object.assign(new Error(forceNextWriteError.message), {
                    name: forceNextWriteError.name,
                  });
                  forceNextWriteError = null;
                  aborted = true;
                  finished = true;
                  for (const [n, snap] of rollbackSnapshots.entries()) {
                    dbState.stores.set(n, snap);
                  }
                  tx.error = err;
                  req.error = err;
                  queueMicrotask(() => {
                    req.onerror?.(new Event('error'));
                    if (typeof tx.onerror === 'function') (tx.onerror as () => void)();
                  });
                  return req as unknown as IDBRequest<IDBValidKey>;
                }
                const key = String(val.assetKey ?? val.bookId ?? val.packId);
                storeMap.set(key, clone(val));
                req.result = key;
                queueMicrotask(() => req.onsuccess?.(new Event('success')));
                return req as unknown as IDBRequest<IDBValidKey>;
              },
              delete(key: IDBValidKey) {
                const req = new MockRequest<undefined>();
                storeMap.delete(String(key));
                queueMicrotask(() => req.onsuccess?.(new Event('success')));
                return req as unknown as IDBRequest<undefined>;
              },
              clear() {
                const req = new MockRequest<undefined>();
                storeMap.clear();
                queueMicrotask(() => req.onsuccess?.(new Event('success')));
                return req as unknown as IDBRequest<undefined>;
              },
            };
          },
        };

        // Schedule completion on macrotask after microtask requests fire
        setTimeout(() => {
          if (finished || aborted) return;
          finished = true;
          if (typeof tx.oncomplete === 'function') (tx.oncomplete as () => void)();
        }, 0);

        return tx as unknown as IDBTransaction;
      },
      close() {
        // no-op
      },
    };
    return dbObj as unknown as IDBDatabase;
  }

  const factory = {
    open(name: string, version = 1) {
      const req = new MockRequest<IDBDatabase>();
      queueMicrotask(() => {
        let state = databases.get(name);
        const isUpgrade = !state || version > state.version;
        if (!state) {
          state = { version, stores: new Map() };
          databases.set(name, state);
        } else if (version > state.version) {
          state.version = version;
        }
        const wrapper = makeDatabaseWrapper(state);
        req.result = wrapper;
        if (isUpgrade) {
          req.onupgradeneeded?.({} as IDBVersionChangeEvent);
        }
        req.onsuccess?.(new Event('success'));
      });
      return req as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;

  return {
    factory,
    triggerNextWriteQuotaError() {
      forceNextWriteError = { name: 'QuotaExceededError', message: 'Simulated quota full' };
    },
  };
}

function createMemoryLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

test('1. First launch starts with empty bookshelf and separates Available vs Installed books', async () => {
  const mem = createMemoryIDBFactory();
  const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

  const initial = await service.loadInstalledState();
  assert.equal(initial.ok, true);
  if (!initial.ok) return;

  assert.equal(initial.data.installedBooks.length, 0);
  const catalog = service.listCatalogBooks([]);
  assert.equal(catalog.length, 5);
  assert.ok(catalog.every((b) => b.installed === false));
  assert.deepEqual(
    catalog.map((b) => b.bookId),
    ['python', 'linux', 'git', 'networking', 'sql-foundations']
  );

  // Empty engine exposes 0 courses and 0 lessons
  const emptyEngine = service.buildInstalledEngine(initial.data.installedBooks);
  assert.equal(emptyEngine.courses.length, 0);
  assert.equal(emptyEngine.lessons.length, 0);
});

test('2. Individual installation of active Python book, persistence across restart, and reader lookup', async () => {
  const mem = createMemoryIDBFactory();
  const service1 = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

  const bookIds = ['python'];
  const installedRecords = [];

  for (const id of bookIds) {
    const res = await service1.installBook(id, installedRecords);
    assert.equal(res.ok, true, `Failed installing ${id}: ${JSON.stringify(res)}`);
    if (!res.ok) return;
    installedRecords.push(res.data.record);
    assert.equal(res.data.record.bookId, id);
    assert.equal(res.data.record.contentVersion, '1.0.0');
    assert.equal(res.data.record.packageSchemaVersion, '1.0.0');
    assert.ok(Date.parse(res.data.record.installedAt) > 0);
  }

  // Simulate browser restart by instantiating a brand new service over the same IDBFactory
  const service2 = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });
  const reloaded = await service2.loadInstalledState();
  assert.equal(reloaded.ok, true);
  if (!reloaded.ok) return;

  assert.equal(reloaded.data.installedBooks.length, 1);
  const engine = service2.buildInstalledEngine(reloaded.data.installedBooks);
  assert.equal(engine.courses.length, 1);
  assert.equal(engine.lessons.length, 21);
  assert.equal(engine.capstoneMilestones.length, 8);
  assert.equal(engine.weeklyProblems.length, 0);

  // Verify chapter lookup succeeds only for installed chapters
  const chHit = service2.getInstalledChapter('pyf-01-programs-and-interpreter', reloaded.data.installedBooks);
  assert.ok(chHit);
  assert.equal(chHit.book.record.bookId, 'python');
  assert.equal(service2.getInstalledVersion('python', reloaded.data.installedBooks.map((b) => b.record)), '1.0.0');
});

test('3. Duplicate installation prevention, pack install skipping, and reinstallation', async () => {
  const mem = createMemoryIDBFactory();
  const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

  const first = await service.installBook('python', []);
  assert.equal(first.ok, true);
  if (!first.ok) return;

  // Duplicate install blocked cleanly
  const dup = await service.installBook('python', [first.data.record]);
  assert.equal(dup.ok, false);
  if (!dup.ok) {
    assert.equal(dup.error.code, 'ALREADY_INSTALLED');
  }

  // Explicit reinstall succeeds without duplicate records
  const reinstall = await service.installBook('python', [first.data.record], { allowReinstall: true });
  assert.equal(reinstall.ok, true);
  const snapAfterReinstall = await service.loadInstalledState();
  assert.equal(snapAfterReinstall.ok, true);
  if (snapAfterReinstall.ok) {
    assert.equal(snapAfterReinstall.data.installedBooks.length, 1);
  }

  // Installing Pack skips already-installed 'python' and installs 'linux', 'git', and 'networking'
  const packRes = await service.installPack('programming-foundations', [first.data.record]);
  assert.equal(packRes.ok, true);
  if (!packRes.ok) return;
  assert.deepEqual(packRes.data.alreadyInstalledBookIds, ['python']);
  assert.deepEqual(packRes.data.installedBookIds, ['linux', 'git', 'networking']);
});

test('4. Uninstalling a book removes it cleanly while preserving existing localStorage learner progress, notes, and capstone', async () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const mockLs = createMemoryLocalStorage();
  (globalThis as { window?: unknown }).window = { localStorage: mockLs };

  try {
    // Seed existing learner progress + note + bookmark + capstone milestone in localStorage
    const learnerState = createInitialLearnerState('dark');
    learnerState.lessonProgress['py-01-variables-types'] = {
      lessonId: 'py-01-variables-types',
      status: 'mastered',
      experimentRun: true,
      visualizationExplored: true,
      completedSections: ['B', 'C'],
      practiceResults: {},
      assessmentResults: {},
      masteryChallengePassed: true,
      lastVisitedAt: '2026-12-09T10:00:00.000Z',
      masteredAt: '2026-12-09T10:05:00.000Z',
    };
    learnerState.notes.push({
      id: 'n-1',
      lessonId: 'py-01-variables-types',
      title: 'Python object identity note',
      content: 'id(x) vs == distinction saved safely.',
      isQuestion: false,
      isDifficult: false,
      updatedAt: '2026-12-09T10:00:00.000Z',
    });
    learnerState.capstoneMilestones['m1'] = {
      completed: true,
      checkedCriteria: ['m1-c0'],
      code: 'print("ok")',
      updatedAt: '2026-12-09T10:00:00.000Z',
    };
    const saveRes = saveLearnerStateSafe(learnerState);
    assert.equal(saveRes.ok, true);

    const mem = createMemoryIDBFactory();
    const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

    const instPy = await service.installBook('python', []);
    assert.equal(instPy.ok, true);
    if (!instPy.ok) return;

    // Uninstall python
    const rmRes = await service.uninstallBook('python', [instPy.data.record]);
    assert.equal(rmRes.ok, true);

    // Book is gone from installed library & engine
    const afterRm = await service.loadInstalledState();
    assert.equal(afterRm.ok, true);
    if (!afterRm.ok) return;
    assert.equal(afterRm.data.installedBooks.length, 0);
    assert.equal(service.buildInstalledEngine(afterRm.data.installedBooks).courses.length, 0);

    // Learner progress in localStorage MUST be 100% intact!
    const recovered = loadLearnerStateWithRecovery();
    assert.equal(recovered.state.lessonProgress['py-01-variables-types']?.status, 'mastered');
    assert.equal(recovered.state.notes.length, 1);
    assert.equal(recovered.state.capstoneMilestones['m1']?.completed, true);

    // Reinstalling python brings back full course/capstone access with preserved progress
    const reInst = await service.installBook('python', []);
    assert.equal(reInst.ok, true);
    const snap2 = await service.loadInstalledState();
    assert.equal(snap2.ok, true);
    if (!snap2.ok) return;
    const engine2 = service.buildInstalledEngine(snap2.data.installedBooks);
    assert.equal(engine2.courses.length, 1);
    assert.equal(engine2.lessons.length, 21);
    assert.equal(engine2.capstoneMilestones.length, 8);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('5. IndexedDB error handling: unavailable storage, transaction abort, quota error, and interrupted install recovery', async () => {
  // A. Unavailable IndexedDB
  const noIdbService = createLocalLibraryService({ idb: createIndexedDBLibraryStore(null) });
  assert.equal(noIdbService.isStorageAvailable(), false);
  const unavailSnap = await noIdbService.loadInstalledState();
  assert.equal(unavailSnap.ok, false);
  if (!unavailSnap.ok) {
    assert.equal(unavailSnap.error.code, 'IDB_UNAVAILABLE');
  }

  // B. Transaction abort during install leaves ZERO partial state
  const mem = createMemoryIDBFactory();
  const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });
  const abortRes = await service.installBook('python', [], { abortBeforeCommit: true });
  assert.equal(abortRes.ok, false);
  if (!abortRes.ok) {
    assert.equal(abortRes.error.code, 'IDB_ABORTED');
  }
  const snapAfterAbort = await service.loadInstalledState();
  assert.equal(snapAfterAbort.ok, true);
  if (snapAfterAbort.ok) {
    assert.equal(snapAfterAbort.data.installedBooks.length, 0);
  }

  // C. QuotaExceededError classification
  mem.triggerNextWriteQuotaError();
  const quotaRes = await service.installBook('python', []);
  assert.equal(quotaRes.ok, false);
  if (!quotaRes.ok) {
    assert.equal(quotaRes.error.code, 'IDB_QUOTA');
  }

  // D. Interrupted 'installing' record is detected & cleaned up safely on startup
  const interruptedRes = await service.installBook('python', [], { leaveInstallingState: true });
  assert.equal(interruptedRes.ok, true);
  const recoveredSnap = await service.loadInstalledState();
  assert.equal(recoveredSnap.ok, true);
  if (!recoveredSnap.ok) return;
  assert.deepEqual(recoveredSnap.data.recoveredInterruptedIds, ['python']);
  assert.equal(recoveredSnap.data.installedBooks.length, 0);

  // After cleanup, installing 'python' cleanly succeeds
  const cleanInstall = await service.installBook('python', []);
  assert.equal(cleanInstall.ok, true);
});

test('6. Networking Fundamentals resolves via LocalCatalogSource, installs all 10 published chapters, and opens all 10 lessons', async () => {
  const mem = createMemoryIDBFactory();
  const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

  const available = service.listCatalogBooks([]);
  const netEntry = available.find((b) => b.bookId === 'networking');
  assert.ok(netEntry);
  assert.equal(netEntry.lifecycleStatus, 'published');
  assert.equal(netEntry.chapterCount, 10);

  const installRes = await service.installBook('networking', []);
  assert.equal(installRes.ok, true);
  if (!installRes.ok) return;
  assert.equal(installRes.data.record.lifecycleStatus, 'published');
  assert.equal(installRes.data.packageData.chapters.length, 10);

  const snap = await service.loadInstalledState();
  assert.equal(snap.ok, true);
  if (!snap.ok) return;

  const expectedChapterIds = [
    'net-01-models-layers-encapsulation',
    'net-02-ipv4-cidr-subnetting',
    'net-03-routing-arp-nat-icmp-ipv6',
    'net-04-ports-sockets-tcp-udp',
    'net-05-tcp-reliability-flow-congestion',
    'net-06-dns-hierarchy-records-caching',
    'net-07-http-semantics-and-evolution',
    'net-08-https-tls-pki-network-security',
    'net-09-proxies-load-balancing-cloud',
    'net-10-diagnostics-latency-wireshark',
  ];
  for (const cid of expectedChapterIds) {
    const hit = service.getInstalledChapter(cid, snap.data.installedBooks);
    assert.ok(hit, `Missing installed Networking chapter ${cid}`);
    assert.equal(hit.book.record.bookId, 'networking');
  }

  const engine = service.buildInstalledEngine(snap.data.installedBooks);
  assert.equal(engine.courses.length, 1);
  assert.equal(engine.courses[0].id, 'networking');
  assert.equal(engine.lessons.length, 10);
});

test('7. SQL Querying & Relational Foundations resolves via LocalCatalogSource, installs all 10 published chapters, and opens all 10 lessons', async () => {
  const mem = createMemoryIDBFactory();
  const service = createLocalLibraryService({ idb: createIndexedDBLibraryStore(mem.factory) });

  const available = service.listCatalogBooks([]);
  const sqlEntry = available.find((b) => b.bookId === 'sql-foundations');
  assert.ok(sqlEntry);
  assert.equal(sqlEntry.lifecycleStatus, 'published');
  assert.equal(sqlEntry.chapterCount, 10);

  const installRes = await service.installBook('sql-foundations', []);
  assert.equal(installRes.ok, true);
  if (!installRes.ok) return;
  assert.equal(installRes.data.record.lifecycleStatus, 'published');
  assert.equal(installRes.data.packageData.chapters.length, 10);

  const snap = await service.loadInstalledState();
  assert.equal(snap.ok, true);
  if (!snap.ok) return;

  const expectedChapterIds = [
    'sqlf-01-relational-model-and-bag-semantics',
    'sqlf-02-select-where-order-limit',
    'sqlf-03-null-three-valued-logic',
    'sqlf-04-safe-dml-and-returning',
    'sqlf-05-aggregation-groupby-having',
    'sqlf-06-case-and-conditional-aggregation',
    'sqlf-07-joins-and-cardinality',
    'sqlf-08-set-ops-duplicates-and-subqueries',
    'sqlf-09-date-time-and-timezones',
    'sqlf-10-query-correctness-and-integration',
  ];
  for (const cid of expectedChapterIds) {
    const hit = service.getInstalledChapter(cid, snap.data.installedBooks);
    assert.ok(hit, `Missing installed SQL Foundations chapter ${cid}`);
    assert.equal(hit.book.record.bookId, 'sql-foundations');
  }

  const engine = service.buildInstalledEngine(snap.data.installedBooks);
  assert.equal(engine.courses.length, 1);
  assert.equal(engine.courses[0].id, 'sql-foundations');
  assert.equal(engine.lessons.length, 10);
});
