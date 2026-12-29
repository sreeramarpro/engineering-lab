import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { zipSync } from 'fflate';
import { isQuestionSubmissionLocked } from '../src/lib/assessment/evaluator';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import {
  resolveSafeRenderableImageMime,
  validateSafeAssetEntry,
  validateSafeSvgBytes,
} from '../src/lib/packages/assetSecurity';
import { readAndValidateZipArchive } from '../src/lib/packages/zipReader';
import { extractAndValidateCurriculumZip } from '../src/lib/packages/zipPackageLoader';
import { PyodideRunner, WorkerLike } from '../src/lib/pyodide/runner';
import {
  BACKUP_MIRROR_KEY,
  computeTopicStatus,
  createBookmarkEntry,
  createInitialLearnerState,
  createNoteEntry,
  loadLearnerStateWithRecovery,
  mergeLearnerStates,
  migrateLearnerState,
  saveLearnerStateMergedSafe,
  saveLearnerStateSafe,
  STORAGE_KEY,
  upsertExerciseAttempt,
} from '../src/lib/storage/learnerStore';

const ROOT = path.resolve(__dirname, '..');

function createTestIDB() {
  const databases = new Map<string, { version: number; stores: Map<string, Map<string, unknown>> }>();
  let failOnPutCount: number | null = null;
  let putCalls = 0;
  const clone = <T,>(v: T): T => structuredClone(v);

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
          transaction(storeNames: string | string[], mode: IDBTransactionMode = 'readonly') {
            const list = Array.isArray(storeNames) ? storeNames : [storeNames];
            const snaps = new Map<string, Map<string, unknown>>();
            for (const s of list) {
              const cur = state!.stores.get(s);
              if (cur) {
                const c = new Map<string, unknown>();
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
                    if (failOnPutCount !== null && putCalls >= failOnPutCount) {
                      failOnPutCount = null;
                      done = true;
                      aborted = true;
                      for (const [s, snap] of snaps.entries()) state!.stores.set(s, snap);
                      const err = Object.assign(new Error('Simulated QuotaExceededError'), {
                        name: 'QuotaExceededError',
                      });
                      tx.error = err;
                      r.error = err;
                      queueMicrotask(() => {
                        r.onerror?.(new Event('error'));
                        (tx.onerror as (() => void) | null)?.();
                      });
                      return r as unknown as IDBRequest<IDBValidKey>;
                    }
                    const k = String(val.assetKey ?? val.bookId ?? val.packId);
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
    failOnNthPut(n: number) {
      putCalls = 0;
      failOnPutCount = n;
    },
  };
}

function createMemoryStorage(): Storage {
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

function buildValidBookZipEntries(overrides?: Record<string, Uint8Array>): Record<string, Uint8Array> {
  const enc = new TextEncoder();
  const validSvg = enc.encode(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><title>Valid Diagram</title><rect width="100" height="50" fill="#171717"/></svg>'
  );
  const manifest = {
    schemaVersion: '1.0.0',
    id: 'custom-rust-intro',
    slug: 'custom-rust-intro',
    title: 'Custom Rust Intro',
    shortTitle: 'Rust Intro',
    description: 'Standalone external curriculum test book.',
    accentLabel: 'RUST',
    iconKey: 'code',
    contentVersion: '1.0.0',
    subject: 'Systems Programming',
    difficulty: 'foundational',
    estimatedHours: 2,
    prerequisites: [],
    learningOutcomes: [
      { id: 'rust-o1', statement: 'Understand ownership', bloomLevel: 'understand', assessedBy: ['rc1-mastery'] },
    ],
    modules: [{ id: 'm1', title: 'Module 1', description: 'Basics', chapterIds: ['rc-01'] }],
    chapterFiles: ['chapters/01-rc-01.json'],
    curriculumMapPath: 'curriculum-map.json',
    glossaryPath: 'glossary.json',
    referencesPath: 'references.json',
    qualityReportPath: 'quality-report.json',
    assetsDir: 'assets',
    lifecycleStatus: 'draft',
  };
  const curriculumMap = {
    schemaVersion: '1.0.0',
    bookId: 'custom-rust-intro',
    contentVersion: '1.0.0',
    subjectObjectives: manifest.learningOutcomes,
    bookPrerequisites: [],
    conceptDependencies: [],
    chapterOutcomes: [{ chapterId: 'rc-01', order: 1, objectiveIds: ['rc-01-obj-1'], prerequisites: [] }],
    assessmentCoverage: [
      {
        chapterId: 'rc-01',
        practiceCount: 1,
        assessmentQuestionCount: 1,
        hasMasteryChallenge: true,
        coveredObjectiveIds: ['rc-01-obj-1'],
      },
    ],
    practicalCompetencies: ['Write ownership checks'],
    completionCriteria: {
      minimumPracticeSolvedRatio: 1,
      requireAllAssessmentQuestions: true,
      requireMasteryChallenge: true,
      requireExperimentRun: true,
      description: 'Complete chapter',
    },
  };
  const chapter = {
    schemaVersion: '1.0.0',
    id: 'rc-01',
    slug: 'ownership-basics',
    bookId: 'custom-rust-intro',
    moduleId: 'm1',
    moduleTitle: 'Module 1',
    order: 1,
    week: 1,
    title: 'Ownership & Move Semantics',
    shortDescription: 'Intro to moves.',
    estimatedMinutes: 25,
    prerequisites: [],
    prerequisiteConcepts: ['memory'],
    relatedChapters: [],
    keywords: ['ownership', 'borrow'],
    objectives: ['Explain move semantics'],
    learningObjectives: [
      { id: 'rc-01-obj-1', statement: 'Explain move semantics', bloomLevel: 'understand', assessedBy: ['rc1-mastery'] },
    ],
    sections: [
      { id: 'sec-A', key: 'A', type: 'introduction', title: 'Intro', requiredForCompletion: false },
      { id: 'sec-B', key: 'B', type: 'explanation', title: 'Explanation', requiredForCompletion: false },
      { id: 'sec-C', key: 'C', type: 'internals', title: 'Internals', requiredForCompletion: false },
      { id: 'sec-D', key: 'D', type: 'visualization', title: 'Visual', requiredForCompletion: false },
      { id: 'sec-E', key: 'E', type: 'experiment', title: 'Experiment', requiredForCompletion: true },
      { id: 'sec-F', key: 'F', type: 'practice', title: 'Practice', requiredForCompletion: true },
      { id: 'sec-G', key: 'G', type: 'application', title: 'Application', requiredForCompletion: false },
      { id: 'sec-H', key: 'H', type: 'assessment', title: 'Assessment', requiredForCompletion: true },
    ],
    explanation: {
      overview: ['Every value has a single owner.'],
      whyItExists: 'Avoid double frees without GC.',
      problemItSolves: 'Dangling pointers.',
      definitions: [{ term: 'Move', definition: 'Ownership transfer.' }],
      realWorldExamples: ['File descriptor closing cleanly.'],
      codeExamples: [{ title: 'Move demo', language: 'python', code: 'x = [1]\ny = x', explanation: 'Demo.' }],
      misconceptions: [{ myth: 'Copy is always implicit', reality: 'Heap handles move.' }],
    },
    internals: {
      summary: 'Stack frame tracks ownership.',
      mechanismSteps: [{ step: 1, title: 'Allocate', detail: 'Heap buffer created.' }],
      deepDiveNote: 'Drop runs once at scope exit.',
    },
    assets: [
      {
        id: 'rc-diag',
        type: 'diagram',
        title: 'Ownership Diagram',
        relativePath: 'assets/ownership.svg',
        mimeType: 'image/svg+xml',
        altText: 'Ownership box',
      },
    ],
    visualization: { id: 'custom-ownership-viz', title: 'Viz', description: 'D', whatYouAreSeeing: 'W' },
    experiment: {
      title: 'Exp',
      instructions: 'Run it.',
      runtime: 'pyodide',
      starterCode: 'print(1)',
      suggestedTweaks: ['Change 1 to 2'],
      whyItHappens: 'Stdout prints.',
      localGuide: {
        environmentLabel: 'Local Python 3.14',
        filename: 'exp.py',
        terminalCommands: ['python exp.py'],
        comparisonNote: 'Local runtime check.',
      },
    },
    practice: [
      {
        id: 'rc1-p1',
        kind: 'mcq',
        title: 'Quick Check',
        prompt: 'How many owners does a value have?',
        options: ['One', 'Two'],
        correctAnswer: 0,
        hints: ['Single owner'],
        explanation: 'Single ownership invariant.',
      },
    ],
    troubleshooting: [],
    practicalApplication: {
      summary: 'Used in memory-safe systems software.',
      useCases: [{ role: 'Systems Engineer', scenario: 'Deterministic RAII file handle cleanup without GC pauses.' }],
    },
    assessment: {
      passingDescription: 'Solve check and mastery task.',
      questions: [
        {
          id: 'rc1-a1',
          kind: 'mcq',
          title: 'Assess',
          prompt: 'Pick 1',
          options: ['One', 'Zero'],
          correctAnswer: 0,
          hints: ['Think'],
          explanation: 'One.',
        },
      ],
      masteryChallenge: {
        id: 'rc1-mastery',
        kind: 'coding',
        title: 'Mastery',
        prompt: 'Return 1',
        starterCode: 'def f():\n    return 1\n',
        pythonTestHarness: 'assert f() == 1\nprint("OK")',
        hints: ['Return 1'],
        explanation: 'Done.',
      },
    },
    lifecycleStatus: 'draft',
  };

  return {
    'book.json': enc.encode(JSON.stringify(manifest)),
    'curriculum-map.json': enc.encode(JSON.stringify(curriculumMap)),
    'glossary.json': enc.encode(JSON.stringify({ schemaVersion: '1.0.0', bookId: 'custom-rust-intro', contentVersion: '1.0.0', terms: [] })),
    'references.json': enc.encode(JSON.stringify({ schemaVersion: '1.0.0', bookId: 'custom-rust-intro', contentVersion: '1.0.0', references: [] })),
    'quality-report.json': enc.encode(
      JSON.stringify({
        schemaVersion: '1.0.0',
        bookId: 'custom-rust-intro',
        contentVersion: '1.0.0',
        lifecycleStatus: 'draft',
        lastUpdatedAt: '2026-12-09T00:00:00.000Z',
        pedagogicalVerification: 'pending_human_review',
        checks: [{ name: 'Schema', status: 'passed', notes: 'OK' }],
        notes: 'Custom book test fixture.',
      })
    ),
    'chapters/01-rc-01.json': enc.encode(JSON.stringify(chapter)),
    'assets/ownership.svg': validSvg,
    ...(overrides ?? {}),
  };
}

test('FIX-01: Blocks disguised SVG MIME spoofing, zero-whitespace onload, XML entities, SMIL, UTF-16 & ZIP header attacks', () => {
  const enc = new TextEncoder();

  // 1. <svg/onload=alert(1)> without space before on*
  const noSpaceSvg = enc.encode('<svg xmlns="http://www.w3.org/2000/svg"/onload=alert(1)></svg>');
  assert.equal(validateSafeSvgBytes('assets/bad.svg', noSpaceSvg)?.code, 'ARCHIVE_UNSAFE_SVG');

  // 2. Entity-obfuscated javascript: & SMIL animate
  const entitySvg = enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><a href="&#x6a;avascript:alert(1)">x</a></svg>');
  assert.equal(validateSafeSvgBytes('assets/entity.svg', entitySvg)?.code, 'ARCHIVE_UNSAFE_SVG');
  const smilSvg = enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><animate onbegin="alert(1)"/></svg>');
  assert.equal(validateSafeSvgBytes('assets/smil.svg', smilSvg)?.code, 'ARCHIVE_UNSAFE_SVG');

  // 3. UTF-16LE encoded SVG payload
  const utf16Bytes = new Uint8Array([0xff, 0xfe, 0x3c, 0x00, 0x73, 0x00, 0x76, 0x00, 0x67, 0x00, 0x3e, 0x00]);
  assert.equal(validateSafeSvgBytes('assets/utf16.svg', utf16Bytes)?.code, 'ARCHIVE_UNSAFE_SVG');

  // 4. SVG payload stored in assets/evil.png AND declared as image/svg+xml in chapter JSON
  const evilSvgInPng = enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>');
  assert.equal(validateSafeAssetEntry('assets/evil.png', evilSvgInPng, 'image/svg+xml')?.code, 'ARCHIVE_UNSAFE_SVG');
  assert.equal(validateSafeAssetEntry('assets/evil.png', evilSvgInPng)?.code, 'ARCHIVE_UNSAFE_SVG');
  assert.equal(resolveSafeRenderableImageMime('image/svg+xml', 'assets/evil.png'), null);
  assert.equal(resolveSafeRenderableImageMime('text/html', 'assets/evil.svg'), null);

  // Full ZIP with disguised SVG inside .png -> rejected during ZIP validation
  const entries = buildValidBookZipEntries({
    'assets/ownership.png': evilSvgInPng,
  });
  const chParsed = JSON.parse(new TextDecoder().decode(entries['chapters/01-rc-01.json'])) as Record<string, unknown>;
  chParsed.assets = [
    {
      id: 'rc-diag',
      type: 'diagram',
      title: 'Evil PNG',
      relativePath: 'assets/ownership.png',
      mimeType: 'image/svg+xml',
      altText: 'spoofed',
    },
  ];
  entries['chapters/01-rc-01.json'] = enc.encode(JSON.stringify(chParsed));
  const spoofZip = zipSync(entries);
  const spoofRes = extractAndValidateCurriculumZip('spoof.zip', spoofZip);
  assert.equal(spoofRes.ok, false);

  // 5. Local File Header vs Central Directory filename mismatch -> rejected cleanly
  const validZip = zipSync({ 'book.json': enc.encode('{"ok":true}') });
  const lhMismatchZip = new Uint8Array(validZip);
  const lhDv = new DataView(lhMismatchZip.buffer, lhMismatchZip.byteOffset, lhMismatchZip.byteLength);
  // Validate Local File Header signature (0x04034b50) and compute filename span from header lengths
  const lfhOffset = 0;
  assert.equal(lhDv.getUint32(lfhOffset, true), 0x04034b50);
  const fileNameLength = lhDv.getUint16(lfhOffset + 26, true);
  const extraFieldLength = lhDv.getUint16(lfhOffset + 28, true);
  const fileNameOffset = lfhOffset + 30;
  assert.ok(fileNameOffset + fileNameLength + extraFieldLength <= lhMismatchZip.length);
  assert.equal(
    new TextDecoder().decode(lhMismatchZip.subarray(fileNameOffset, fileNameOffset + fileNameLength)),
    'book.json'
  );
  // Mutate first Local Header filename 'book.json' -> 'cook.json' while CD keeps 'book.json'
  lhMismatchZip[fileNameOffset] = 0x63; // 'c'
  const mismatchRes = readAndValidateZipArchive(lhMismatchZip);
  assert.equal(mismatchRes.ok, false);
  if (!mismatchRes.ok) {
    assert.equal(mismatchRes.error.code, 'ARCHIVE_MALFORMED');
  }

  // 6. Spoofed uncompressedSize=1 on large DEFLATE bomb -> caught by bounded Inflate
  const largeZeros = new Uint8Array(250 * 1024);
  const rawBomb = new Uint8Array(zipSync({ 'book.json': largeZeros }, { level: 9 }));
  const dv = new DataView(rawBomb.buffer);
  // Spoof LFH uncompressedSize (offset 22) and CD uncompressedSize (CD+24) to 1
  dv.setUint32(22, 1, true);
  for (let i = 0; i <= rawBomb.length - 46; i++) {
    if (dv.getUint32(i, true) === 0x02014b50) {
      dv.setUint32(i + 24, 1, true);
    }
  }
  const spoofBombRes = readAndValidateZipArchive(rawBomb);
  assert.equal(spoofBombRes.ok, false);
  if (!spoofBombRes.ok) {
    assert.equal(spoofBombRes.error.code, 'ARCHIVE_BOMB_DETECTED');
  }

  // 7. Bit-3 flag with zeroed CD compressedSize -> rejected cleanly
  const bit3Zero = new Uint8Array(zipSync({ 'book.json': enc.encode('{}') }, { level: 0 }));
  const dv3 = new DataView(bit3Zero.buffer);
  dv3.setUint16(6, dv3.getUint16(6, true) | 0x0008, true); // LFH flags |= bit 3
  dv3.setUint32(18, 0, true); // LFH compressedSize = 0
  dv3.setUint32(22, 0, true); // LFH uncompressedSize = 0
  for (let i = 0; i <= bit3Zero.length - 46; i++) {
    if (dv3.getUint32(i, true) === 0x02014b50) {
      dv3.setUint16(i + 8, dv3.getUint16(i + 8, true) | 0x0008, true);
      dv3.setUint32(i + 20, 0, true); // missing compressedSize in CD too
    }
  }
  const bit3Res = readAndValidateZipArchive(bit3Zero);
  assert.equal(bit3Res.ok, false);
  if (!bit3Res.ok) {
    assert.equal(bit3Res.error.code, 'ARCHIVE_MALFORMED');
  }

  // 8. Legitimate PNG + valid SVG pass cleanly
  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  assert.equal(validateSafeAssetEntry('assets/ok.png', validPng, 'image/png'), null);
});

test('FIX-02: PyodideRunner distinguishes initFailed during run() from ready and recovers on retry', async () => {
  let failRunInit = true;
  let workerSpawns = 0;

  const runner = new PyodideRunner(() => {
    workerSpawns += 1;
    const w: WorkerLike = {
      onmessage: null,
      onerror: null,
      terminate() {},
      postMessage(msg) {
        const { id, type } = msg as { id: number; type: string };
        queueMicrotask(() => {
          if (type === 'init') {
            w.onmessage?.({ data: { id, type: 'status', phase: 'initializing' } });
            w.onmessage?.({ data: { id, type: 'ready' } });
            return;
          }
          if (type === 'run') {
            if (failRunInit) {
              w.onmessage?.({ data: { id, type: 'status', phase: 'initializing' } });
              w.onmessage?.({
                data: {
                  id,
                  type: 'result',
                  stdout: '',
                  stderr: 'NetworkError: cdn failed',
                  testsPassed: false,
                  testError: 'NetworkError: cdn failed',
                  durationMs: 12,
                  initFailed: true,
                },
              });
              return;
            }
            w.onmessage?.({ data: { id, type: 'status', phase: 'executing' } });
            w.onmessage?.({
              data: {
                id,
                type: 'result',
                stdout: '42',
                stderr: '',
                testsPassed: true,
                testError: null,
                durationMs: 5,
              },
            });
          }
        });
      },
    };
    return w;
  });

  // First run fails initialization -> MUST transition to 'error', never 'ready'
  const failed = await runner.run('print(42)');
  assert.equal(failed.initFailed, true);
  assert.equal(runner.getStatus(), 'error');
  assert.ok(runner.getLastError()?.includes('cdn failed'));

  // Retry after network comes back -> spawns clean fresh worker and succeeds
  failRunInit = false;
  await runner.warmup();
  assert.equal(runner.getStatus(), 'ready');
  const recovered = await runner.run('print(42)');
  assert.equal(recovered.initFailed, false);
  assert.equal(recovered.stdout, '42');
  assert.equal(runner.getStatus(), 'ready');
  assert.equal(workerSpawns, 2);
});

test('FIX-03 & FIX-04: Bundled installs store book_assets, updates prune stale assets, and failed pack installs roll back atomically', async () => {
  const mock = createTestIDB();
  const idb = createIndexedDBLibraryStore(mock.factory);
  const lib = createLocalLibraryService({ idb });

  // 1. Pre-install Python alone so we verify bundled book_assets storage
  const pyInstall = await lib.installBook('python', []);
  assert.equal(pyInstall.ok, true);
  const pyAsset = await lib.getBookAsset('python', 'assets/pyf-01-programs-and-interpreter.svg');
  assert.equal(pyAsset.ok, true);
  if (pyAsset.ok) {
    assert.ok(pyAsset.data);
    assert.equal(pyAsset.data.mimeType, 'image/svg+xml');
    assert.ok(new TextDecoder().decode(pyAsset.data.data).includes('<svg'));
  }
  if (pyInstall.ok) {
    const uninst = await lib.uninstallBook('python', [pyInstall.data.record]);
    assert.equal(uninst.ok, true);
  }

  // 2. Pack installation aborted/quota-failed midway MUST NOT leave partial books or pack record
  const snapBefore = await lib.loadInstalledState();
  assert.equal(snapBefore.ok, true);
  if (!snapBefore.ok) return;

  mock.failOnNthPut(2); // fail inside putImportBundleAtomic midway
  const packFail = await lib.installPack(
    'programming-foundations',
    snapBefore.data.installedBooks.map((b) => b.record)
  );
  assert.equal(packFail.ok, false);

  const snapAfterFail = await lib.loadInstalledState();
  assert.equal(snapAfterFail.ok, true);
  if (snapAfterFail.ok) {
    // No partial python or pack row remains after atomic rollback!
    assert.deepEqual(
      snapAfterFail.data.installedBooks.map((b) => b.record.bookId),
      []
    );
    assert.equal(snapAfterFail.data.installedPacks.length, 0);
  }

  // 3. Stale asset pruning on book update via ZIP (assets/ownership.svg -> assets/ownership-v2.svg)
  const v1Zip = zipSync(buildValidBookZipEntries());
  const v1Inspect = lib.inspectZipPackage({
    fileName: 'rust-v1.zip',
    zipBytes: v1Zip,
    installedBooks: snapAfterFail.data.installedBooks,
    installedPacks: [],
    learnerState: createInitialLearnerState(),
  });
  assert.equal(v1Inspect.ok, true, v1Inspect.ok ? '' : v1Inspect.error.message);
  if (!v1Inspect.ok) return;
  const v1Commit = await lib.installStagedPackage({
    staged: v1Inspect.data.staged,
    plan: v1Inspect.data.plan,
    decisions: { 'custom-rust-intro': 'install' },
    installedBooks: snapAfterFail.data.installedBooks,
    installedPacks: [],
  });
  assert.equal(v1Commit.ok, true);
  const v1Asset = await lib.getBookAsset('custom-rust-intro', 'assets/ownership.svg');
  assert.equal(v1Asset.ok && Boolean(v1Asset.data), true);

  // Build v1.1.0 replacing assets/ownership.svg with assets/ownership-v2.svg
  const enc = new TextEncoder();
  const entriesV2 = buildValidBookZipEntries();
  delete entriesV2['assets/ownership.svg'];
  entriesV2['assets/ownership-v2.svg'] = enc.encode(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50"><rect width="120" height="50" fill="#262626"/></svg>'
  );
  const bmV2 = JSON.parse(new TextDecoder().decode(entriesV2['book.json'])) as Record<string, unknown>;
  bmV2.contentVersion = '1.1.0';
  entriesV2['book.json'] = enc.encode(JSON.stringify(bmV2));
  const chV2 = JSON.parse(new TextDecoder().decode(entriesV2['chapters/01-rc-01.json'])) as Record<string, unknown>;
  chV2.assets = [
    {
      id: 'rc-diag-v2',
      type: 'diagram',
      title: 'Ownership V2',
      relativePath: 'assets/ownership-v2.svg',
      mimeType: 'image/svg+xml',
      altText: 'v2 diagram',
    },
  ];
  entriesV2['chapters/01-rc-01.json'] = enc.encode(JSON.stringify(chV2));

  const snapPreUpdate = await lib.loadInstalledState();
  assert.equal(snapPreUpdate.ok, true);
  if (!snapPreUpdate.ok) return;
  const v2Inspect = lib.inspectZipPackage({
    fileName: 'rust-v2.zip',
    zipBytes: zipSync(entriesV2),
    installedBooks: snapPreUpdate.data.installedBooks,
    installedPacks: [],
    learnerState: createInitialLearnerState(),
  });
  assert.equal(v2Inspect.ok, true, v2Inspect.ok ? '' : v2Inspect.error.message);
  if (!v2Inspect.ok) return;
  const v2Commit = await lib.installStagedPackage({
    staged: v2Inspect.data.staged,
    plan: v2Inspect.data.plan,
    decisions: { 'custom-rust-intro': 'update' },
    installedBooks: snapPreUpdate.data.installedBooks,
    installedPacks: [],
  });
  assert.equal(v2Commit.ok, true);

  const staleAsset = await lib.getBookAsset('custom-rust-intro', 'assets/ownership.svg');
  const freshAsset = await lib.getBookAsset('custom-rust-intro', 'assets/ownership-v2.svg');
  assert.equal(staleAsset.ok && staleAsset.data === null, true, 'Removed asset must be pruned on update');
  assert.equal(freshAsset.ok && freshAsset.data !== null, true);

  // 4. Custom installed book integrates cleanly with installedEngine for learner features
  const finalSnap = await lib.loadInstalledState();
  assert.equal(finalSnap.ok, true);
  if (!finalSnap.ok) return;
  const engine = lib.buildInstalledEngine(finalSnap.data.installedBooks, finalSnap.data.installedPacks);
  const customLesson = engine.getLessonById('rc-01');
  assert.ok(customLesson);
  const st = computeTopicStatus(customLesson, {
    lessonId: 'rc-01',
    status: 'not_started',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: {},
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: new Date().toISOString(),
  });
  assert.equal(st, 'practiced');
});

test('FIX-05 & REL-01: Multi-tab merge preserves concurrent progress, uncommitted drafts, version metadata & repairs primary', () => {
  // 1. Concurrent Tab A (unsaved code & note drafts) + Tab B (newly solved assessment & note)
  const diskState = createInitialLearnerState('dark');
  diskState.lastSavedAt = '2026-12-09T12:00:05.000Z';
  diskState.notes.push(
    createNoteEntry({
      lessonId: 'py-01-variables-types',
      title: 'Tab B Note',
      content: 'Saved in Tab B',
      isQuestion: false,
      isDifficult: false,
    })
  );
  diskState.lessonProgress['py-02-control-flow-functions'] = {
    lessonId: 'py-02-control-flow-functions',
    status: 'practiced',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: upsertExerciseAttempt({}, 'py02-p1', true, 0, 'ok', {
      questionVersion: '2.0.0',
      gradingMode: 'auto',
    }),
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: '2026-12-09T12:00:04.000Z',
  };
  diskState.bookmarks.push(createBookmarkEntry('py-02-control-flow-functions', 'Control Flow'));
  diskState.weeklyActivity['2026-12-09'] = 3;

  const tabAState = createInitialLearnerState('dark');
  tabAState.lastSavedAt = '2026-12-09T12:00:00.000Z';
  tabAState.noteDraft = {
    lessonId: 'py-01-variables-types',
    title: 'Draft in Tab A',
    content: 'Uncommitted typing...',
    isQuestion: true,
    updatedAt: '2026-12-09T12:00:06.000Z',
  };
  tabAState.lessonProgress['py-01-variables-types'] = {
    lessonId: 'py-01-variables-types',
    status: 'in_progress',
    experimentRun: false,
    visualizationExplored: false,
    experimentDraftCode: 'x = 999  # uncommitted Tab A edit',
    practiceResults: {
      'py01-p3': {
        attempts: 1,
        solved: true,
        hintsUsed: 1,
        lastAnswer: 'in-progress refactor',
        recordedQuestionVersion: '2.0.0',
        gradingMode: 'auto',
        pendingHumanReview: false,
        lastUpdatedAt: '2026-12-09T12:00:06.000Z',
      },
    },
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: '2026-12-09T12:00:06.000Z',
  };

  const merged = mergeLearnerStates(diskState, tabAState, {
    noteDraftDirty: true,
    experimentDraftLessonIds: ['py-01-variables-types'],
    practiceDraftKeys: ['py-01-variables-types::py01-p3'],
  });

  // Tab A drafts + metadata survived
  assert.equal(merged.noteDraft?.content, 'Uncommitted typing...');
  assert.equal(
    merged.lessonProgress['py-01-variables-types']?.experimentDraftCode,
    'x = 999  # uncommitted Tab A edit'
  );
  assert.equal(
    merged.lessonProgress['py-01-variables-types']?.practiceResults['py01-p3']?.recordedQuestionVersion,
    '2.0.0'
  );
  // Tab B persisted work survived
  assert.equal(merged.notes.length, 1);
  assert.equal(merged.notes[0].title, 'Tab B Note');
  assert.equal(merged.lessonProgress['py-02-control-flow-functions']?.status, 'practiced');
  assert.equal(merged.bookmarks.length, 1);
  assert.equal(merged.weeklyActivity['2026-12-09'], 3);

  // 2. End-to-end saveLearnerStateMergedSafe against simulated window.localStorage
  const mockWin = { localStorage: createMemoryStorage() };
  const prevWin = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = mockWin;
  try {
    const savedB = saveLearnerStateSafe(diskState);
    assert.equal(savedB.ok, true);
    const mergedSave = saveLearnerStateMergedSafe(
      tabAState,
      { noteDraftDirty: true, experimentDraftLessonIds: ['py-01-variables-types'] },
      '2026-12-09T12:00:00.000Z'
    );
    assert.equal(mergedSave.ok, true);
    if (mergedSave.ok) {
      const persisted = JSON.parse(mockWin.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
      const migrated = migrateLearnerState(persisted).state;
      assert.equal(migrated.notes[0].title, 'Tab B Note');
      assert.equal(migrated.noteDraft?.content, 'Uncommitted typing...');
    }

    // 3. Reject non-integer schemaVersion cleanly & repair primary from mirror on corruption
    assert.throws(() => migrateLearnerState({ schemaVersion: '2' }));
    assert.throws(() => migrateLearnerState({ schemaVersion: 2.5 }));
    mockWin.localStorage.setItem(STORAGE_KEY, '{broken json');
    assert.ok(mockWin.localStorage.getItem(BACKUP_MIRROR_KEY));
    const recovered = loadLearnerStateWithRecovery();
    assert.equal(recovered.recoveredFromCorruption, true);
    // Primary key is now repaired on disk
    assert.doesNotThrow(() => JSON.parse(mockWin.localStorage.getItem(STORAGE_KEY) ?? ''));
  } finally {
    if (prevWin === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWin;
  }
});

test('FIX-06 & Publish Gate: Enforces allowRetry=false, maxAttempts locks, and blocks --strict catalog build on drafts', () => {
  // 1. allowRetry=false locks after 1 unsolved attempt on current version
  assert.equal(
    isQuestionSubmissionLocked({ allowRetry: false, questionVersion: '1.0.0' }, undefined),
    false
  );
  assert.equal(
    isQuestionSubmissionLocked(
      { allowRetry: false, questionVersion: '1.0.0' },
      { attempts: 1, solved: false, hintsUsed: 0, recordedQuestionVersion: '1.0.0', lastUpdatedAt: new Date().toISOString() }
    ),
    true
  );
  // Version bump unlocks fresh question attempts cleanly
  assert.equal(
    isQuestionSubmissionLocked(
      { allowRetry: false, questionVersion: '2.0.0' },
      { attempts: 1, solved: false, hintsUsed: 0, recordedQuestionVersion: '1.0.0', lastUpdatedAt: new Date().toISOString() }
    ),
    false
  );
  // maxAttempts locks after reaching cap, unless solved
  assert.equal(
    isQuestionSubmissionLocked(
      { maxAttempts: 2, questionVersion: '1.0.0' },
      { attempts: 2, solved: false, hintsUsed: 0, recordedQuestionVersion: '1.0.0', lastUpdatedAt: new Date().toISOString() }
    ),
    true
  );
  assert.equal(
    isQuestionSubmissionLocked(
      { maxAttempts: 2, questionVersion: '1.0.0' },
      { attempts: 2, solved: true, hintsUsed: 0, recordedQuestionVersion: '1.0.0', lastUpdatedAt: new Date().toISOString() }
    ),
    false
  );

  // 2. Strict catalog build gate MUST fail non-zero while Phase 1 books remain draft / pending_human_review
  let strictFailed = false;
  try {
    execSync('npx tsx scripts/build-catalog.ts --strict', { cwd: ROOT, stdio: 'pipe' });
  } catch (err) {
    strictFailed = true;
    const stderr = (err as { stderr?: Buffer }).stderr?.toString('utf8') ?? '';
    assert.ok(stderr.includes('Strict public catalog gate failed'), `Unexpected stderr: ${stderr}`);
  }
  assert.equal(strictFailed, true);
});
