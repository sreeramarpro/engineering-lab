import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { deriveStartupReadiness } from '../src/lib/loading/loadingState';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService, PackInstallProgress } from '../src/lib/library/libraryService';
import { PyodideRunner, PyodideRuntimeStatus, WorkerLike } from '../src/lib/pyodide/runner';
import { createInitialLearnerState } from '../src/lib/storage/learnerStore';

const ROOT = path.resolve(__dirname, '..');

function createMockIDBFactory() {
  const databases = new Map<string, { version: number; stores: Map<string, Map<string, unknown>> }>();
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
  class MockReq<T = unknown> {
    result!: T;
    error: Error | null = null;
    onsuccess: ((ev: Event) => void) | null = null;
    onerror: ((ev: Event) => void) | null = null;
    onupgradeneeded: ((ev: IDBVersionChangeEvent) => void) | null = null;
  }
  return {
    open(name: string, version = 2) {
      const req = new MockReq<IDBDatabase>();
      queueMicrotask(() => {
        let state = databases.get(name);
        const isUpgrade = !state || version > state.version;
        if (!state) {
          state = { version, stores: new Map() };
          databases.set(name, state);
        } else if (version > state.version) {
          state.version = version;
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
          transaction(_storeNames: string | string[], mode: IDBTransactionMode = 'readonly') {
            let done = false;
            const tx: Record<string, unknown> = {
              mode,
              error: null,
              oncomplete: null,
              onerror: null,
              onabort: null,
              abort() {
                if (done) return;
                done = true;
                (tx.onabort as (() => void) | null)?.();
              },
              objectStore(sName: string) {
                const store = state!.stores.get(sName)!;
                return {
                  getAll() {
                    const r = new MockReq<unknown[]>();
                    r.result = Array.from(store.values()).map((v) => clone(v));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown[]>;
                  },
                  put(val: Record<string, unknown>) {
                    const r = new MockReq<IDBValidKey>();
                    const k = String(val.assetKey ?? val.bookId ?? val.packId);
                    store.set(k, clone(val));
                    r.result = k;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<IDBValidKey>;
                  },
                  delete(k: IDBValidKey) {
                    const r = new MockReq<undefined>();
                    store.delete(String(k));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                  clear() {
                    const r = new MockReq<undefined>();
                    store.clear();
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                } as unknown as IDBObjectStore;
              },
            };
            setTimeout(() => {
              if (!done) {
                done = true;
                (tx.oncomplete as (() => void) | null)?.();
              }
            }, 0);
            return tx as unknown as IDBTransaction;
          },
          close() {},
        } as unknown as IDBDatabase;
        req.result = db;
        if (isUpgrade) req.onupgradeneeded?.({ target: req } as unknown as IDBVersionChangeEvent);
        req.onsuccess?.(new Event('success'));
      });
      return req as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

test('Startup readiness state machine: transitions pending -> ready immediately and exposes recovery when IndexedDB fails', () => {
  const s1 = deriveStartupReadiness({
    learnerHydrated: false,
    libraryHydrated: false,
    storageAvailable: true,
  });
  assert.equal(s1.ready, false);
  assert.equal(s1.hasBlockingError, false);
  assert.equal(s1.steps[0].state, 'active');
  assert.equal(s1.steps[1].state, 'pending');

  const s2 = deriveStartupReadiness({
    learnerHydrated: true,
    libraryHydrated: false,
    storageAvailable: true,
  });
  assert.equal(s2.ready, false);
  assert.equal(s2.steps[0].state, 'done');
  assert.equal(s2.steps[1].state, 'active');

  const sReady = deriveStartupReadiness({
    learnerHydrated: true,
    libraryHydrated: true,
    storageAvailable: true,
  });
  assert.equal(sReady.ready, true);
  assert.equal(sReady.hasBlockingError, false);
  assert.equal(sReady.steps.every((s) => s.state === 'done'), true);

  const sFailed = deriveStartupReadiness({
    learnerHydrated: true,
    libraryHydrated: true,
    storageAvailable: false,
    libraryErrorMessage: 'IndexedDB permission denied in private browsing',
  });
  assert.equal(sFailed.ready, false);
  assert.equal(sFailed.hasBlockingError, true);
  assert.equal(sFailed.steps[1].state, 'failed');
  assert.ok(sFailed.detail.includes('IndexedDB permission denied'));
});

test('Pack installation progress: reports accurate ordered book progress and supports clean error handling', async () => {
  const idb = createIndexedDBLibraryStore(createMockIDBFactory());
  const lib = createLocalLibraryService({ idb });

  const events: PackInstallProgress[] = [];
  const res = await lib.installPack('programming-foundations', [], {
    onProgress: (p) => events.push(p),
  });

  assert.equal(res.ok, true);
  assert.equal(events.length, 4);
  assert.deepEqual(
    events.map((e) => [e.currentIndex, e.total]),
    [
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]
  );
  assert.equal(events[0].currentBookId, 'python');
  assert.equal(events[1].currentBookId, 'linux');
  assert.equal(events[2].currentBookId, 'git');
  assert.equal(events[3].currentBookId, 'networking');

  // Invalid ZIP inspect cleans up gracefully with actionable error
  const badZip = lib.inspectZipPackage({
    fileName: 'corrupt.zip',
    zipBytes: new Uint8Array([1, 2, 3, 4]),
    installedBooks: [],
    installedPacks: [],
    learnerState: createInitialLearnerState(),
  });
  assert.equal(badZip.ok, false);

  // Unavailable IndexedDB surfaces clean error instead of crashing
  const brokenIdb = createIndexedDBLibraryStore(null);
  const brokenLib = createLocalLibraryService({ idb: brokenIdb });
  const failInstall = await brokenLib.installBook('python', []);
  assert.equal(failInstall.ok, false);
  assert.equal(failInstall.error.code, 'IDB_UNAVAILABLE');
});

test('PyodideRunner lifecycle: handles initialization, init failure recovery, execution, cancellation, and timeout cleanup', async () => {
  let behavior: 'ok' | 'fail-init' | 'hang' = 'ok';
  let terminatedCount = 0;

  const makeWorker = (): WorkerLike => {
    const w: WorkerLike = {
      onmessage: null,
      onerror: null,
      terminate() {
        terminatedCount += 1;
      },
      postMessage(msg) {
        const m = msg as { id: number; type: string };
        queueMicrotask(() => {
          if (behavior === 'hang') return;
          if (behavior === 'fail-init') {
            w.onmessage?.({ data: { id: m.id, type: 'status', phase: 'initializing' } });
            w.onmessage?.({ data: { id: m.id, type: 'error', error: 'CDN unreachable' } });
            return;
          }
          if (m.type === 'init') {
            w.onmessage?.({ data: { id: m.id, type: 'status', phase: 'initializing' } });
            w.onmessage?.({ data: { id: m.id, type: 'ready' } });
          } else if (m.type === 'run') {
            w.onmessage?.({ data: { id: m.id, type: 'status', phase: 'initializing' } });
            w.onmessage?.({ data: { id: m.id, type: 'status', phase: 'executing' } });
            w.onmessage?.({
              data: {
                id: m.id,
                type: 'result',
                stdout: 'ok',
                stderr: '',
                testsPassed: true,
                testError: null,
                durationMs: 12,
              },
            });
          }
        });
      },
    };
    return w;
  };

  const runner = new PyodideRunner(makeWorker);
  const observedStatuses: PyodideRuntimeStatus[] = [];
  runner.subscribeStatus((s) => observedStatuses.push(s));

  // 1. Initialization failure -> clean error state + no hanging promise
  behavior = 'fail-init';
  await assert.rejects(() => runner.warmup(500), /CDN unreachable/);
  assert.equal(runner.getStatus(), 'error');
  assert.equal(runner.getLastError(), 'CDN unreachable');

  // 2. Recovery -> run works cleanly and reports initializing -> executing -> ready
  behavior = 'ok';
  const okRes = await runner.run('print("ok")', 'assert True', 500);
  assert.equal(okRes.testsPassed, true);
  assert.equal(runner.getStatus(), 'ready');
  assert.ok(observedStatuses.includes('initializing'));
  assert.ok(observedStatuses.includes('executing'));

  // 3. Cancellation during hung execution resets worker cleanly to idle
  behavior = 'hang';
  const pendingCancelled = runner.run('while True: pass', '', 5000);
  runner.resetWorker();
  const cancelRes = await pendingCancelled;
  assert.equal(cancelRes.cancelled, true);
  assert.equal(runner.getStatus(), 'idle');
  assert.ok(terminatedCount >= 2);

  // 4. Execution timeout terminates worker cleanly and resets to idle
  const timeoutRes = await runner.run('while True: pass', '', 40);
  assert.equal(timeoutRes.timedOut, true);
  assert.equal(timeoutRes.testsPassed, false);
  assert.equal(runner.getStatus(), 'idle');
});

test('CSS accessibility: globals.css enforces prefers-reduced-motion rules cleanly', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/app/globals.css'), 'utf8');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes('.el-skeleton'));
});
