import assert from 'node:assert/strict';
import test from 'node:test';
import { PyodideRunner, WorkerLike } from '../src/lib/pyodide/runner';
import { createInitialLearnerState } from '../src/lib/storage/learnerStore';
import {
  filterSafeRuntimeFiles,
  prepareFilesForPyodide,
} from '../src/lib/workspace/pyodideSync';
import {
  validateAndNormalizeWorkspacePath,
  validateWorkspaceFileContent,
  WORKSPACE_MAX_FILE_BYTES,
} from '../src/lib/workspace/pathSafety';
import {
  buildCapstoneWorkspaceId,
  buildExerciseDraftId,
  buildExerciseTargetKey,
  buildExperimentDraftId,
  createIndexedDBWorkspaceStore,
  MAX_EXECUTIONS_PER_TARGET,
} from '../src/lib/workspace/workspaceStore';

function createMockWorkspaceIDB() {
  const databases = new Map<
    string,
    { version: number; stores: Map<string, Map<string, Record<string, unknown>>> }
  >();
  let putCalls = 0;
  let failOnPutAt: number | null = null;
  let failErrorName = 'QuotaExceededError';

  const clone = <T>(val: T): T => JSON.parse(JSON.stringify(val)) as T;

  class MockReq<T> {
    result!: T;
    error: Error | null = null;
    onsuccess: ((e: Event) => void) | null = null;
    onerror: ((e: Event) => void) | null = null;
    onupgradeneeded: ((e: IDBVersionChangeEvent) => void) | null = null;
  }

  const factory = {
    open(name: string, version = 1) {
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
            return {
              createIndex() {
                return {};
              },
            } as unknown as IDBObjectStore;
          },
          transaction(storeNames: string | string[], mode: IDBTransactionMode = 'readonly') {
            const list = Array.isArray(storeNames) ? storeNames : [storeNames];
            const snaps = new Map<string, Map<string, Record<string, unknown>>>();
            for (const s of list) {
              const cur = state!.stores.get(s);
              if (cur) {
                const c = new Map<string, Record<string, unknown>>();
                for (const [k, v] of cur.entries()) c.set(k, clone(v));
                snaps.set(s, c);
              }
            }
            let done = false;
            let aborted = false;
            const tx: Record<string, unknown> = {
              mode,
              error: null as Error | null,
              oncomplete: null as (() => void) | null,
              onerror: null as (() => void) | null,
              onabort: null as (() => void) | null,
              abort() {
                if (done) return;
                done = true;
                aborted = true;
                for (const [s, snap] of snaps.entries()) state!.stores.set(s, snap);
                tx.error = Object.assign(new Error('Transaction aborted'), { name: 'AbortError' });
                queueMicrotask(() => (tx.onabort as (() => void) | null)?.());
              },
              objectStore(sName: string) {
                const store = state!.stores.get(sName)!;
                const keyOf = (val: Record<string, unknown>) =>
                  String(
                    val.fileKey ??
                      val.workspaceId ??
                      val.draftId ??
                      val.submissionId ??
                      val.execId ??
                      val.key
                  );
                return {
                  get(key: IDBValidKey) {
                    const r = new MockReq<unknown>();
                    const val = store.get(String(key));
                    r.result = val !== undefined ? clone(val) : undefined;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown>;
                  },
                  getAll() {
                    const r = new MockReq<unknown[]>();
                    r.result = Array.from(store.values()).map((v) => clone(v));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown[]>;
                  },
                  put(val: Record<string, unknown>) {
                    const r = new MockReq<IDBValidKey>();
                    if (done || aborted) return r as unknown as IDBRequest<IDBValidKey>;
                    putCalls += 1;
                    if (failOnPutAt !== null && putCalls >= failOnPutAt) {
                      failOnPutAt = null;
                      done = true;
                      aborted = true;
                      for (const [s, snap] of snaps.entries()) state!.stores.set(s, snap);
                      const err = Object.assign(new Error(`Simulated ${failErrorName}`), {
                        name: failErrorName,
                      });
                      tx.error = err;
                      r.error = err;
                      queueMicrotask(() => {
                        r.onerror?.(new Event('error'));
                        (tx.onerror as (() => void) | null)?.();
                      });
                      return r as unknown as IDBRequest<IDBValidKey>;
                    }
                    const k = keyOf(val);
                    store.set(k, clone(val));
                    r.result = k;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<IDBValidKey>;
                  },
                  delete(k: IDBValidKey) {
                    const r = new MockReq<undefined>();
                    if (!done && !aborted) store.delete(String(k));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                  clear() {
                    const r = new MockReq<undefined>();
                    if (!done && !aborted) store.clear();
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                };
              },
            };
            setTimeout(() => {
              if (!done && !aborted) {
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

  return {
    factory,
    databases,
    failOnNthPut(n: number, errName = 'QuotaExceededError') {
      putCalls = 0;
      failOnPutAt = n;
      failErrorName = errName;
    },
  };
}

test('1. Editor drafts save, restore, preserve intentional empty drafts, and serialize rapid writes', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const draftId = buildExerciseDraftId('exercise', 'pyf-01-programs-and-interpreter', 'pyf01-p3');

  // Rapid consecutive writes serialize in order
  const p1 = store.saveDraft({
    draftId,
    scope: 'exercise',
    lessonId: 'pyf-01-programs-and-interpreter',
    exerciseId: 'pyf01-p3',
    content: 'step1 = 1',
  });
  const p2 = store.saveDraft({
    draftId,
    scope: 'exercise',
    lessonId: 'pyf-01-programs-and-interpreter',
    exerciseId: 'pyf01-p3',
    content: 'step2 = 2 # PERSISTENCE_TEST',
  });
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);

  const loaded = await store.getDraft(draftId);
  assert.equal(loaded.ok, true);
  if (loaded.ok) {
    assert.equal(loaded.data?.content, 'step2 = 2 # PERSISTENCE_TEST');
    assert.equal(loaded.data?.isEmptyIntentional, false);
    assert.equal(loaded.data?.revision, 2);
  }

  // Intentional empty draft is preserved and NOT converted to starter code
  const emptySave = await store.saveDraft({
    draftId,
    scope: 'exercise',
    lessonId: 'pyf-01-programs-and-interpreter',
    exerciseId: 'pyf01-p3',
    content: '',
  });
  assert.equal(emptySave.ok, true);
  const loadedEmpty = await store.getDraft(draftId);
  assert.equal(loadedEmpty.ok, true);
  if (loadedEmpty.ok) {
    assert.equal(loadedEmpty.data?.content, '');
    assert.equal(loadedEmpty.data?.isEmptyIntentional, true);
  }
});

test('2. Multi-file workspaces support nested directories, rename, delete, and path/size security', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const wsId = buildCapstoneWorkspaceId('m2');

  const init = await store.ensureWorkspace({
    workspaceId: wsId,
    kind: 'capstone-milestone',
    title: 'Milestone 2',
    entryFile: 'm2_fetcher.py',
    starterContent: 'def fetch(): pass',
    milestoneId: 'm2',
  });
  assert.equal(init.ok, true);

  // Create nested files
  const f1 = await store.saveWorkspaceFile({
    workspaceId: wsId,
    relativePath: 'src/utils/http_client.py',
    content: 'TIMEOUT = 5',
  });
  const f2 = await store.saveWorkspaceFile({
    workspaceId: wsId,
    relativePath: 'data/sample.json',
    content: '{"ok": true}',
  });
  assert.equal(f1.ok, true);
  assert.equal(f2.ok, true);

  // Path traversal & invalid path checks
  for (const bad of ['../secret.py', '/etc/passwd', 'C:\\evil.py', 'a\\b.py', 'pkg/__pycache__/a.pyc', 'CON']) {
    assert.equal(validateAndNormalizeWorkspacePath(bad).ok, false, `Should reject ${bad}`);
  }
  const oversized = 'x'.repeat(WORKSPACE_MAX_FILE_BYTES + 1);
  assert.equal(validateWorkspaceFileContent(oversized).ok, false);

  // Rename nested file
  const ren = await store.renameWorkspaceFile(wsId, 'src/utils/http_client.py', 'src/net/client.py');
  assert.equal(ren.ok, true);
  if (ren.ok) {
    assert.ok(ren.data.files.some((f) => f.relativePath === 'src/net/client.py'));
    assert.ok(!ren.data.files.some((f) => f.relativePath === 'src/utils/http_client.py'));
  }

  // Delete file works, but deleting the last remaining file is blocked
  const del1 = await store.deleteWorkspaceFile(wsId, 'data/sample.json');
  assert.equal(del1.ok, true);
  const del2 = await store.deleteWorkspaceFile(wsId, 'src/net/client.py');
  assert.equal(del2.ok, true);
  const delLast = await store.deleteWorkspaceFile(wsId, 'm2_fetcher.py');
  assert.equal(delLast.ok, false);
});

test('3. Submissions and execution history remain independent from drafts and enforce retention limits', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const targetKey = buildExerciseTargetKey('pyf-03-names-objects-memory', 'pyf03-mastery');
  const draftId = buildExerciseDraftId('mastery', 'pyf-03-names-objects-memory', 'pyf03-mastery');

  // Record 2 submissions
  const s1 = await store.recordSubmission({
    targetKey,
    answer: 'def fix(x): return list(x)',
    passed: false,
    feedback: 'Failed edge case',
    hintsUsed: 0,
  });
  const s2 = await store.recordSubmission({
    targetKey,
    answer: 'def fix(x): return [list(row) for row in x]',
    passed: true,
    feedback: 'All tests passed',
    hintsUsed: 1,
    questionVersion: '1.0.0',
    gradingMode: 'auto',
  });
  assert.equal(s1.ok && s2.ok, true);

  // Learner continues editing draft after passing -> submissions stay intact!
  await store.saveDraft({
    draftId,
    scope: 'mastery',
    lessonId: 'pyf-03-names-objects-memory',
    exerciseId: 'pyf03-mastery',
    content: '# experimenting later',
  });

  const subs = await store.getSubmissionsForTarget(targetKey);
  assert.equal(subs.ok, true);
  if (subs.ok) {
    assert.equal(subs.data.length, 2);
    assert.equal(subs.data[0].attemptNumber, 2);
    assert.equal(subs.data[0].passed, true);
    assert.equal(subs.data[0].answer, 'def fix(x): return [list(row) for row in x]');
    assert.equal(subs.data[1].attemptNumber, 1);
  }

  // Execution history retention caps at MAX_EXECUTIONS_PER_TARGET
  for (let i = 0; i < MAX_EXECUTIONS_PER_TARGET + 4; i++) {
    const ex = await store.recordExecution({
      targetKey,
      runtime: 'pyodide',
      stdout: `run-${i}`,
      stderr: '',
      testsPassed: i % 2 === 0,
      testError: null,
      durationMs: 12,
    });
    assert.equal(ex.ok, true);
  }
  const execs = await store.getExecutionsForTarget(targetKey);
  assert.equal(execs.ok, true);
  if (execs.ok) {
    assert.equal(execs.data.length, MAX_EXECUTIONS_PER_TARGET);
  }
});

test('4. Multi-tab optimistic concurrency detects conflicts and quota failures roll back atomically', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const draftId = buildExerciseDraftId('exercise', 'pyf-01-programs-and-interpreter', 'pyf01-p3');

  const init = await store.saveDraft({ draftId, scope: 'exercise', content: 'v1' });
  assert.equal(init.ok, true);

  // Tab A writes rev 2
  const tabA = await store.saveDraft({
    draftId,
    scope: 'exercise',
    content: 'tab A edit',
    expectedRevision: 1,
  });
  assert.equal(tabA.ok, true);

  // Tab B still has expectedRevision: 1 -> CONFLICT instead of silent overwrite
  const tabB = await store.saveDraft({
    draftId,
    scope: 'exercise',
    content: 'tab B edit',
    expectedRevision: 1,
  });
  assert.equal(tabB.ok, false);
  if (!tabB.ok) assert.equal(tabB.error.code, 'CONFLICT');

  // Verify Tab A's edit is untouched
  const afterConflict = await store.getDraft(draftId);
  assert.equal(afterConflict.ok && afterConflict.data?.content, 'tab A edit');

  // Quota failure rolls back workspace write atomically
  const wsId = buildCapstoneWorkspaceId('m3');
  await store.ensureWorkspace({
    workspaceId: wsId,
    kind: 'capstone-milestone',
    title: 'M3',
    entryFile: 'm3.py',
    starterContent: 'initial',
  });
  mock.failOnNthPut(2, 'QuotaExceededError');
  const failedSave = await store.saveWorkspaceFile({
    workspaceId: wsId,
    relativePath: 'm3.py',
    content: 'should roll back',
  });
  assert.equal(failedSave.ok, false);
  if (!failedSave.ok) assert.equal(failedSave.error.code, 'IDB_QUOTA');

  const wsCheck = await store.getWorkspaceWithFiles(wsId);
  assert.equal(wsCheck.ok && wsCheck.data?.files[0]?.content, 'initial');
});

test('5. Idempotent migration preserves existing localStorage drafts, empty drafts, submissions, and capstone code', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);

  const legacy = createInitialLearnerState();
  legacy.lessonProgress['pyf-02-values-types-expressions'] = {
    lessonId: 'pyf-02-values-types-expressions',
    status: 'practiced',
    experimentRun: true,
    visualizationExplored: false,
    experimentDraftCode: 'x = 10\nprint(x)',
    practiceResults: {
      'pyf02-p1': {
        attempts: 0,
        solved: false,
        hintsUsed: 0,
        lastAnswer: '', // intentional empty draft!
        lastUpdatedAt: '2026-12-15T10:00:00.000Z',
      },
      'pyf02-p3': {
        attempts: 2,
        solved: true,
        hintsUsed: 1,
        lastAnswer: 'def add(a, b): return a + b',
        recordedQuestionVersion: '1.0.0',
        gradingMode: 'auto',
        lastUpdatedAt: '2026-12-15T10:05:00.000Z',
      },
    },
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: '2026-12-15T10:05:00.000Z',
  };
  legacy.capstoneMilestones['m1'] = {
    completed: true,
    checkedCriteria: ['c1'],
    code: 'def spec(): return "ok"',
    updatedAt: '2026-12-15T10:10:00.000Z',
  };

  const m1 = await store.migrateFromLearnerState(legacy);
  assert.equal(m1.ok, true);
  if (m1.ok) {
    assert.equal(m1.data.migratedDrafts, 3);
    assert.equal(m1.data.migratedWorkspaces, 1);
    assert.equal(m1.data.migratedSubmissions, 1);
  }

  // Repeated migration is idempotent and preserves edits made after migration
  const expDraftId = buildExperimentDraftId('pyf-02-values-types-expressions');
  await store.saveDraft({
    draftId: expDraftId,
    scope: 'experiment',
    lessonId: 'pyf-02-values-types-expressions',
    content: 'x = 99',
  });
  const m2 = await store.migrateFromLearnerState(legacy);
  assert.equal(m2.ok, true);

  const expAfter = await store.getDraft(expDraftId);
  assert.equal(expAfter.ok && expAfter.data?.content, 'x = 99');

  const emptyAfter = await store.getDraft(
    buildExerciseDraftId('exercise', 'pyf-02-values-types-expressions', 'pyf02-p1')
  );
  assert.equal(emptyAfter.ok && emptyAfter.data?.content, '');
  assert.equal(emptyAfter.ok && emptyAfter.data?.isEmptyIntentional, true);
});

test('6. Pyodide /workspace round-trip persists runtime-created files and reconstructs after worker reset', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const wsId = buildCapstoneWorkspaceId('m5');

  await store.ensureWorkspace({
    workspaceId: wsId,
    kind: 'capstone-milestone',
    title: 'M5',
    entryFile: 'm5_export.py',
    starterContent: 'with open("data/out.json", "w") as f: f.write("{}")',
  });
  await store.saveWorkspaceFile({
    workspaceId: wsId,
    relativePath: 'src/helper.py',
    content: 'VERSION = 1',
  });

  // Mock worker simulating Pyodide MEMFS materialization + Python writing data/out.json
  let workerMemFs = new Map<string, string>();
  const runner = new PyodideRunner(
    () => {
      const w: WorkerLike = {
        onmessage: null,
        onerror: null,
        terminate() {},
        postMessage(msg: unknown) {
          const m = msg as {
            id: number;
            type: string;
            workspaceFiles?: { relativePath: string; content: string }[];
          };
          if (m.type === 'run') {
            workerMemFs = new Map();
            for (const f of m.workspaceFiles ?? []) {
              workerMemFs.set(f.relativePath, f.content);
            }
            // Simulate Python execution creating a nested output file
            workerMemFs.set('data/out.json', '{"records": 3}');
            queueMicrotask(() => {
              w.onmessage?.({
                data: {
                  id: m.id,
                  type: 'result',
                  stdout: 'wrote data/out.json',
                  stderr: '',
                  testsPassed: true,
                  testError: null,
                  durationMs: 12,
                  workspaceFilesAfter: Array.from(workerMemFs.entries()).map(
                    ([relativePath, content]) => ({ relativePath, content })
                  ),
                },
              });
            });
          }
        },
      };
      return w;
    },
    { idleReleaseMs: 0 }
  );

  const before = await store.getWorkspaceWithFiles(wsId);
  assert.equal(before.ok && before.data !== null, true);
  if (!before.ok || !before.data) return;

  const prepared = prepareFilesForPyodide(before.data.files);
  const runRes = await runner.run(before.data.files[0].content, '', 5000, {
    workspaceFiles: prepared,
  });
  assert.equal(runRes.testsPassed, true);
  assert.ok(runRes.workspaceFilesAfter?.some((f) => f.relativePath === 'data/out.json'));

  // Sync back while protecting an unsaved editor buffer on src/helper.py
  const safeFiles = filterSafeRuntimeFiles(runRes.workspaceFilesAfter ?? [], ['src/helper.py']);
  const synced = await store.syncWorkspaceRuntimeFiles({
    workspaceId: wsId,
    runtimeFiles: safeFiles,
    protectedPaths: ['src/helper.py'],
  });
  assert.equal(synced.ok, true);

  // Destroy worker runtime completely and verify fresh runtime reconstructs full project from IDB
  runner.resetWorker();
  workerMemFs.clear();

  const reloaded = await store.getWorkspaceWithFiles(wsId);
  assert.equal(reloaded.ok && reloaded.data !== null, true);
  if (!reloaded.ok || !reloaded.data) return;

  const paths = reloaded.data.files.map((f) => f.relativePath);
  assert.deepEqual(paths, ['data/out.json', 'm5_export.py', 'src/helper.py']);
  assert.equal(
    reloaded.data.files.find((f) => f.relativePath === 'data/out.json')?.content,
    '{"records": 3}'
  );
});

test('7. Workspace deletion regression: single, sequential, nested, directory, unrelated survival, nonexistent, and rollback', async () => {
  const mock = createMockWorkspaceIDB();
  const store = createIndexedDBWorkspaceStore(mock.factory);
  const wsId = buildCapstoneWorkspaceId('m1');

  await store.ensureWorkspace({
    workspaceId: wsId,
    kind: 'capstone-milestone',
    title: 'M1',
    entryFile: 'm1_api_spec.py',
    starterContent: '# entry',
  });

  // Populate single, nested, directory, and similarly-prefixed unrelated files
  for (const [rel, content] of [
    ['main.py', 'print(1)'],
    ['helpers.py', 'X = 1'],
    ['a/b/c/deep.py', 'DEEP = True'],
    ['data/sample.json', '{"a":1}'],
    ['data/output.txt', 'PERSISTED_FILE_CONTENT_2026'],
    ['data_backup/keep.json', '{"keep":true}'],
    ['metadata.json', '{"meta":1}'],
  ]) {
    const res = await store.saveWorkspaceFile({ workspaceId: wsId, relativePath: rel, content });
    assert.equal(res.ok, true);
  }

  // 1 & 3. Delete single file inside nested directory
  const delDeep = await store.deleteWorkspaceFile(wsId, 'a/b/c/deep.py');
  assert.equal(delDeep.ok, true);
  let snap = await store.getWorkspaceWithFiles(wsId);
  assert.equal(snap.ok && snap.data !== null, true);
  if (snap.ok && snap.data) {
    assert.equal(snap.data.files.some((f) => f.relativePath === 'a/b/c/deep.py'), false);
  }

  // 2. Delete multiple files sequentially
  for (const rel of ['main.py', 'helpers.py']) {
    const d = await store.deleteWorkspaceFile(wsId, rel);
    assert.equal(d.ok, true, `Sequential delete failed for ${rel}`);
  }
  snap = await store.getWorkspaceWithFiles(wsId);
  if (snap.ok && snap.data) {
    assert.equal(snap.data.files.some((f) => f.relativePath === 'main.py'), false);
    assert.equal(snap.data.files.some((f) => f.relativePath === 'helpers.py'), false);
  }

  // 4 & 5. Delete directory 'data' containing multiple files; unrelated 'data_backup/keep.json' & 'metadata.json' must survive
  const delDir = await store.deleteWorkspaceDirectory(wsId, 'data');
  assert.equal(delDir.ok, true);
  if (delDir.ok) {
    assert.deepEqual(delDir.data.deletedPaths.sort(), ['data/output.txt', 'data/sample.json']);
  }
  snap = await store.getWorkspaceWithFiles(wsId);
  if (snap.ok && snap.data) {
    const paths = snap.data.files.map((f) => f.relativePath);
    assert.deepEqual(paths, ['data_backup/keep.json', 'm1_api_spec.py', 'metadata.json']);
  }

  // 6. Attempting to delete a nonexistent file fails with NOT_FOUND and does not alter revision
  const revBeforeMissing = snap.ok && snap.data ? snap.data.workspace.revision : -1;
  const delMissing = await store.deleteWorkspaceFile(wsId, 'does/not/exist.py');
  assert.equal(delMissing.ok, false);
  if (!delMissing.ok) assert.equal(delMissing.error.code, 'NOT_FOUND');
  snap = await store.getWorkspaceWithFiles(wsId);
  assert.equal(snap.ok && snap.data?.workspace.revision, revBeforeMissing);

  // 7. Failed deletion (simulated IDB abort/quota on workspace put) rolls back atomically without losing files
  mock.failOnNthPut(1, 'AbortError');
  const failedDel = await store.deleteWorkspaceFile(wsId, 'metadata.json');
  assert.equal(failedDel.ok, false);
  snap = await store.getWorkspaceWithFiles(wsId);
  if (snap.ok && snap.data) {
    assert.equal(snap.data.files.some((f) => f.relativePath === 'metadata.json'), true);
    assert.equal(snap.data.workspace.revision, revBeforeMissing);
  }
});
