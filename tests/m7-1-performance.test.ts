import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createIndexedDBLibraryStore, STORE_BOOK_PACKAGES } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import { PYODIDE_REQUIRED_ASSETS, PYODIDE_VERSION } from '../src/lib/pyodide/runtimeCache';
import { PyodideRunner, WorkerLike } from '../src/lib/pyodide/runner';

const ROOT = path.resolve(__dirname, '..');

function createInstrumentedIDB() {
  const databases = new Map<string, { version: number; stores: Map<string, Map<string, unknown>> }>();
  const stats = { bookPackagesGetAllCalls: 0, bookPackagesGetCalls: 0 };

  class MockReq<T = unknown> {
    result!: T;
    error: Error | null = null;
    onsuccess: ((ev: Event) => void) | null = null;
    onerror: ((ev: Event) => void) | null = null;
    onupgradeneeded: ((ev: IDBVersionChangeEvent) => void) | null = null;
  }

  const factory = {
    open(name: string, version = 2) {
      const req = new MockReq<IDBDatabase>();
      queueMicrotask(() => {
        let state = databases.get(name);
        const isUpgrade = !state || version > state.version;
        if (!state) {
          state = { version, stores: new Map() };
          databases.set(name, state);
        }
        const db = {
          get objectStoreNames() {
            const keys = Array.from(state!.stores.keys());
            return { contains: (s: string) => keys.includes(s) } as unknown as DOMStringList;
          },
          createObjectStore(storeName: string) {
            if (!state!.stores.has(storeName)) state!.stores.set(storeName, new Map());
            return {} as IDBObjectStore;
          },
          transaction(storeNames: string | string[]) {
            const list = Array.isArray(storeNames) ? storeNames : [storeNames];
            for (const s of list) {
              if (!state!.stores.has(s)) state!.stores.set(s, new Map());
            }
            const tx: Record<string, unknown> = {
              oncomplete: null as (() => void) | null,
              onerror: null as (() => void) | null,
              onabort: null as (() => void) | null,
              objectStore(sName: string) {
                const store = state!.stores.get(sName)!;
                return {
                  get(key: IDBValidKey) {
                    if (sName === STORE_BOOK_PACKAGES) stats.bookPackagesGetCalls += 1;
                    const r = new MockReq<unknown>();
                    const val = store.get(String(key));
                    r.result = val !== undefined ? structuredClone(val) : undefined;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown>;
                  },
                  getAll() {
                    if (sName === STORE_BOOK_PACKAGES) stats.bookPackagesGetAllCalls += 1;
                    const r = new MockReq<unknown[]>();
                    r.result = Array.from(store.values()).map((v) => structuredClone(v));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown[]>;
                  },
                  put(val: Record<string, unknown>) {
                    const key = String(val.bookId ?? val.packId ?? val.assetKey ?? '');
                    store.set(key, structuredClone(val));
                    const r = new MockReq<IDBValidKey>();
                    r.result = key;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<IDBValidKey>;
                  },
                  delete(key: IDBValidKey) {
                    store.delete(String(key));
                    const r = new MockReq<undefined>();
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                };
              },
            };
            setTimeout(() => (tx.oncomplete as (() => void) | null)?.(), 0);
            return tx as unknown as IDBTransaction;
          },
          close() {},
        } as unknown as IDBDatabase;
        req.result = db;
        if (isUpgrade) {
          req.onupgradeneeded?.({ target: req } as unknown as IDBVersionChangeEvent);
        }
        req.onsuccess?.(new Event('success'));
      });
      return req as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;

  return { factory, stats };
}

test('Finding 1: Self-hosted Pyodide v0.27.3 assets, local worker & Service Worker cache exist without jsDelivr dependency', () => {
  for (const relUrl of PYODIDE_REQUIRED_ASSETS) {
    const filePath = path.join(ROOT, 'public', relUrl.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing self-hosted Pyodide asset: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 1000, `Self-hosted Pyodide asset looks empty: ${filePath}`);
  }

  const workerSource = fs.readFileSync(path.join(ROOT, 'public/workers/pyodide-worker.js'), 'utf8');
  assert.equal(workerSource.includes('cdn.jsdelivr.net'), false, 'Worker must not depend on jsDelivr');
  assert.equal(workerSource.includes(`const PYODIDE_VERSION = '${PYODIDE_VERSION}'`), true);
  assert.equal(workerSource.includes('/pyodide/v${PYODIDE_VERSION}/'), true);
  assert.equal(workerSource.includes('hasCompleteLocalCache'), true);

  const swSource = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
  assert.equal(swSource.includes(`const PYODIDE_VERSION = '${PYODIDE_VERSION}'`), true);
  assert.equal(swSource.includes('PREWARM_PYODIDE'), true);
});

test('Finding 2: Priority single-book IDB hydration loads only requested book_packages row without full-library scan', async () => {
  const { factory, stats } = createInstrumentedIDB();
  const idb = createIndexedDBLibraryStore(factory);
  const lib = createLocalLibraryService({ idb });

  assert.equal((await lib.installBook('networking', [])).ok, true);
  const netBookRecord = (await lib.loadInstalledState());
  assert.equal(netBookRecord.ok, true);
  if (!netBookRecord.ok) return;
  assert.equal((await lib.installBook('linux', netBookRecord.data.installedBooks.map((b) => b.record))).ok, true);

  stats.bookPackagesGetAllCalls = 0;
  stats.bookPackagesGetCalls = 0;

  const targetBookId = lib.findCatalogBookIdForChapter('net-02-tcp-vs-udp');
  assert.equal(targetBookId, 'networking');

  const fastRes = await lib.loadPriorityState('networking');
  assert.equal(fastRes.ok, true);
  if (!fastRes.ok) return;

  assert.equal(stats.bookPackagesGetCalls, 1, 'Must fetch only the priority book package');
  assert.equal(stats.bookPackagesGetAllCalls, 0, 'Must NOT scan all book_packages during priority load');
  assert.equal(fastRes.data.priorityBook?.record.bookId, 'networking');
  assert.equal(fastRes.data.installedRecords.length, 2);
  assert.equal(fastRes.data.hasPendingBooks, true);
});

test('Finding 3: PyodideRunner releases idle worker after consumers unmount and recreates cleanly on demand', async () => {
  let spawns = 0;
  let terminations = 0;

  const runner = new PyodideRunner(
    () => {
      spawns += 1;
      const w: WorkerLike = {
        onmessage: null,
        onerror: null,
        terminate() {
          terminations += 1;
        },
        postMessage(msg) {
          const { id, type, code } = msg as { id: number; type: string; code?: string };
          queueMicrotask(() => {
            if (type === 'init') {
              w.onmessage?.({ data: { id, type: 'ready' } });
            } else if (type === 'run') {
              w.onmessage?.({
                data: {
                  id,
                  type: 'result',
                  stdout: code ?? '',
                  stderr: '',
                  testsPassed: null,
                  testError: null,
                  durationMs: 2,
                },
              });
            }
          });
        },
      };
      return w;
    },
    { idleReleaseMs: 30 }
  );

  // Active subscriber keeps worker resident
  const unsub = runner.subscribeStatus(() => {});
  const res1 = await runner.run('print(1)');
  assert.equal(res1.stdout, 'print(1)');
  assert.equal(spawns, 1);
  assert.equal(terminations, 0);

  await new Promise((r) => setTimeout(r, 60));
  assert.equal(terminations, 0, 'Worker must stay resident while consumer is mounted');

  // Unmount -> after idleReleaseMs worker terminates cleanly
  unsub();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(terminations, 1, 'Worker should terminate after idle grace period with 0 consumers');
  assert.equal(runner.getStatus(), 'idle');

  // Re-running recreates worker seamlessly on demand
  const res2 = await runner.run('print(2)');
  assert.equal(res2.stdout, 'print(2)');
  assert.equal(spawns, 2);
});
