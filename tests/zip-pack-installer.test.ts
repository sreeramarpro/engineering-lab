import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { zipSync, unzipSync, Zippable } from 'fflate';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import { DEFAULT_ZIP_SECURITY_LIMITS, ZipSecurityLimits } from '../src/lib/packages/limits';
import { readAndValidateZipArchive } from '../src/lib/packages/zipReader';
import { extractAndValidateCurriculumZip } from '../src/lib/packages/zipPackageLoader';
import {
  createInitialLearnerState,
  loadLearnerStateWithRecovery,
  saveLearnerStateSafe,
} from '../src/lib/storage/learnerStore';

const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist/packages');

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
            return {
              contains: (s: string) => keys.includes(s),
            } as unknown as DOMStringList;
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
            const tx: Record<string, unknown> = {
              mode,
              error: null as Error | null,
              oncomplete: null as (() => void) | null,
              onerror: null as (() => void) | null,
              onabort: null as (() => void) | null,
              abort() {
                if (done) return;
                done = true;
                for (const [s, snap] of snaps.entries()) state!.stores.set(s, snap);
                tx.error = Object.assign(new Error('Transaction aborted'), { name: 'AbortError' });
                queueMicrotask(() => (tx.onabort as (() => void) | null)?.());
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
                    if (done) return r as unknown as IDBRequest<IDBValidKey>;
                    const k = String(val.assetKey ?? val.bookId ?? val.packId);
                    store.set(k, clone(val));
                    r.result = k;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<IDBValidKey>;
                  },
                  delete(k: IDBValidKey) {
                    const r = new MockReq<undefined>();
                    if (!done) store.delete(String(k));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                  clear() {
                    const r = new MockReq<undefined>();
                    if (!done) store.clear();
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<undefined>;
                  },
                };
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
        if (isUpgrade) req.onupgradeneeded?.({} as IDBVersionChangeEvent);
        req.onsuccess?.(new Event('success'));
      });
      return req as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

function createMemoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k: string) => m.get(k) ?? null,
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    removeItem: (k: string) => {
      m.delete(k);
    },
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
  };
}

/** Builds a valid raw ZIP byte array with a mutated raw filename in both Local Header and Central Directory. */
function buildCraftedEntryNameZip(badFilename: string): Uint8Array {
  const enc = new TextEncoder();
  const placeholder = 'X'.repeat(badFilename.length);
  const zipped = zipSync({ [placeholder]: enc.encode('{}') });
  const view = new Uint8Array(zipped);
  const placeholderBytes = enc.encode(placeholder);
  const badBytes = enc.encode(badFilename);
  // Replace every occurrence of placeholderBytes with badBytes
  for (let i = 0; i <= view.length - placeholderBytes.length; i++) {
    let match = true;
    for (let j = 0; j < placeholderBytes.length; j++) {
      if (view[i + j] !== placeholderBytes[j]) {
        match = false;
        break;
      }
    }
    if (match) {
      view.set(badBytes, i);
    }
  }
  return view;
}

test('1. All 6 generated distributable ZIP packages extract and validate cleanly', () => {
  const expectedFiles = [
    'programming-foundations-1.0.0.zip',
    'python-programming-2.0.0.zip',
    'linux-fundamentals-1.0.0.zip',
    'git-and-github-1.0.0.zip',
    'networking-fundamentals-1.0.0.zip',
    'computer-science-fundamentals-1.0.0.zip',
  ];

  for (const fileName of expectedFiles) {
    const abs = path.join(DIST_DIR, fileName);
    assert.equal(fs.existsSync(abs), true, `Missing packaged archive ${fileName}`);
    const bytes = new Uint8Array(fs.readFileSync(abs));
    const res = extractAndValidateCurriculumZip(fileName, bytes);
    assert.equal(res.ok, true, `ZIP validation failed for ${fileName}: ${JSON.stringify(res)}`);
    if (!res.ok) continue;

    if (fileName.startsWith('programming-foundations')) {
      assert.equal(res.staged.kind, 'pack');
      if (res.staged.kind === 'pack') {
        assert.equal(res.staged.bundle.books.length, 5);
        assert.equal(res.staged.assets.length, 12);
      }
    } else {
      assert.equal(res.staged.kind, 'book');
      if (res.staged.kind === 'book') {
        assert.equal(res.staged.assets.length, fileName.startsWith('python-programming') ? 8 : 1);
      }
    }
  }
});

test('2. Rejects malformed, empty, missing manifest, traversal, absolute, drive, null-byte, and duplicate ZIPs', () => {
  const enc = new TextEncoder();

  // Malformed & empty
  const emptyRes = readAndValidateZipArchive(new Uint8Array(0));
  assert.equal(emptyRes.ok, false);
  if (!emptyRes.ok) assert.equal(emptyRes.error.code, 'ARCHIVE_EMPTY');

  const corruptRes = readAndValidateZipArchive(enc.encode('not-a-zip-archive-at-all'));
  assert.equal(corruptRes.ok, false);
  if (!corruptRes.ok) assert.equal(corruptRes.error.code, 'ARCHIVE_MALFORMED');

  // Missing manifest ZIP
  const noManifestZip = zipSync({ 'readme.txt': enc.encode('hello') });
  const noManifestRes = extractAndValidateCurriculumZip('no-manifest.zip', noManifestZip);
  assert.equal(noManifestRes.ok, false);
  if (!noManifestRes.ok) assert.equal(noManifestRes.code, 'MISSING_MANIFEST');

  // Traversal, absolute, Windows drive, null byte
  const badNames = ['../evil.json', '/etc/passwd', 'C:\\evil.json', 'book\0.json'];
  for (const bad of badNames) {
    const crafted = buildCraftedEntryNameZip(bad);
    const r = readAndValidateZipArchive(crafted);
    assert.equal(r.ok, false, `Expected archive with "${bad}" to fail`);
    if (!r.ok) assert.equal(r.error.code, 'ARCHIVE_UNSAFE_PATH');
  }

  // Forbidden file extensions (.js, .html, nested .zip)
  for (const fname of ['payload.js', 'index.html', 'nested.zip']) {
    const z = zipSync({ [fname]: enc.encode('console.log(1)') });
    const r = readAndValidateZipArchive(z);
    assert.equal(r.ok, false, `Expected forbidden extension "${fname}" to fail`);
    if (!r.ok) assert.equal(r.error.code, 'ARCHIVE_FORBIDDEN_EXTENSION');
  }

  // Unsafe SVG with <script> or external HTTP URL
  const unsafeSvg = zipSync({
    'assets/diagram.svg': enc.encode('<svg><script>alert(1)</script></svg>'),
  });
  const svgRes = readAndValidateZipArchive(unsafeSvg);
  assert.equal(svgRes.ok, false);
  if (!svgRes.ok) assert.equal(svgRes.error.code, 'ARCHIVE_UNSAFE_SVG');

  // Duplicate archive entry path in Central Directory
  const twoEntries = zipSync({
    'aa.json': enc.encode('{}'),
    'bb.json': enc.encode('{}'),
  });
  const dupView = new Uint8Array(twoEntries);
  // Overwrite 'bb.json' with 'aa.json' in CD & LFH
  const bbBytes = enc.encode('bb.json');
  const aaBytes = enc.encode('aa.json');
  for (let i = 0; i <= dupView.length - bbBytes.length; i++) {
    let m = true;
    for (let j = 0; j < bbBytes.length; j++) {
      if (dupView[i + j] !== bbBytes[j]) {
        m = false;
        break;
      }
    }
    if (m) dupView.set(aaBytes, i);
  }
  const dupRes = readAndValidateZipArchive(dupView);
  assert.equal(dupRes.ok, false);
  if (!dupRes.ok) assert.equal(dupRes.error.code, 'ARCHIVE_DUPLICATE_PATH');
});

test('3. Rejects unsupported compression, compression bombs, and configurable size/count limits', () => {
  const enc = new TextEncoder();

  // Mutate Central Directory compressionMethod from 0/8 to 14 (LZMA unsupported)
  const validSmall = zipSync({ 'book.json': enc.encode('{"hello":true}') });
  const mutatedComp = new Uint8Array(validSmall);
  const dv = new DataView(mutatedComp.buffer);
  for (let i = 0; i < mutatedComp.length - 46; i++) {
    if (dv.getUint32(i, true) === 0x02014b50) {
      dv.setUint16(i + 10, 14, true);
    }
  }
  const compRes = readAndValidateZipArchive(mutatedComp);
  assert.equal(compRes.ok, false);
  if (!compRes.ok) assert.equal(compRes.error.code, 'ARCHIVE_UNSUPPORTED_COMPRESSION');

  // Compression bomb heuristic (> maxCompressionRatio on large highly compressible zeroes)
  const hugeZeros = new Uint8Array(300 * 1024); // compresses ~300KB -> ~400 bytes (~750:1 ratio > 100:1 limit!)
  const bombZip = zipSync({ 'book.json': hugeZeros }, { level: 9 });
  const bombRes = readAndValidateZipArchive(bombZip);
  assert.equal(bombRes.ok, false);
  if (!bombRes.ok) assert.equal(bombRes.error.code, 'ARCHIVE_BOMB_DETECTED');

  // Configurable entry count, compressed bytes, uncompressed bytes, and single file limits
  const strictLimits: ZipSecurityLimits = {
    ...DEFAULT_ZIP_SECURITY_LIMITS,
    maxEntryCount: 2,
    maxCompressedBytes: 500,
    maxSingleFileBytes: 200,
    maxUncompressedBytes: 300,
  };
  const threeFiles = zipSync({
    'a.json': enc.encode('{}'),
    'b.json': enc.encode('{}'),
    'c.json': enc.encode('{}'),
  });
  const countRes = readAndValidateZipArchive(threeFiles, strictLimits);
  assert.equal(countRes.ok, false);
  if (!countRes.ok) assert.equal(countRes.error.code, 'ARCHIVE_TOO_LARGE');

  const bigSingle = zipSync({ 'a.json': enc.encode('x'.repeat(250)) }, { level: 0 });
  const singleRes = readAndValidateZipArchive(bigSingle, strictLimits);
  assert.equal(singleRes.ok, false);
  if (!singleRes.ok) assert.equal(singleRes.error.code, 'ARCHIVE_TOO_LARGE');
});

test('4. Rejects invalid/unsupported schemas, broken prereqs, missing chapters & invalid assets inside ZIP', () => {
  const enc = new TextEncoder();
  const baseZipBytes = new Uint8Array(
    fs.readFileSync(path.join(DIST_DIR, 'git-and-github-1.0.0.zip'))
  );
  const unzipped = unzipSync(baseZipBytes);

  const rebuild = (mutator: (entries: Record<string, Uint8Array>) => void) => {
    const clone: Record<string, Uint8Array> = {};
    for (const [k, v] of Object.entries(unzipped)) clone[k] = new Uint8Array(v);
    mutator(clone);
    return zipSync(clone as Zippable);
  };

  // Unsupported schemaVersion 2.0.0
  const badSchemaZip = rebuild((e) => {
    const bm = JSON.parse(new TextDecoder().decode(e['book.json']));
    bm.schemaVersion = '2.0.0';
    e['book.json'] = enc.encode(JSON.stringify(bm));
  });
  const resSchema = extractAndValidateCurriculumZip('bad-schema.zip', badSchemaZip);
  assert.equal(resSchema.ok, false);
  if (!resSchema.ok) assert.equal(resSchema.code, 'UNSUPPORTED_SCHEMA');

  // Invalid/unsupported contentVersion string
  const badContentVerZip = rebuild((e) => {
    const bm = JSON.parse(new TextDecoder().decode(e['book.json']));
    bm.contentVersion = 'not-semver';
    e['book.json'] = enc.encode(JSON.stringify(bm));
  });
  const resContent = extractAndValidateCurriculumZip('bad-ver.zip', badContentVerZip);
  assert.equal(resContent.ok, false);
  if (!resContent.ok) assert.equal(resContent.code, 'SCHEMA_INVALID');

  // Missing chapter file
  const missingChZip = rebuild((e) => {
    delete e['chapters/01-git-01-repos-commits-branches.json'];
  });
  const resMissingCh = extractAndValidateCurriculumZip('missing-ch.zip', missingChZip);
  assert.equal(resMissingCh.ok, false);
  if (!resMissingCh.ok) assert.equal(resMissingCh.code, 'MISSING_CHAPTER');

  // Broken prerequisite inside chapter
  const brokenPrereqZip = rebuild((e) => {
    const ch = JSON.parse(
      new TextDecoder().decode(e['chapters/01-git-01-repos-commits-branches.json'])
    );
    ch.prerequisites = ['totally-missing-chapter-404'];
    e['chapters/01-git-01-repos-commits-branches.json'] = enc.encode(JSON.stringify(ch));
  });
  const resPrereq = extractAndValidateCurriculumZip('broken-pre.zip', brokenPrereqZip);
  assert.equal(resPrereq.ok, false);
  if (!resPrereq.ok) assert.equal(resPrereq.code, 'BROKEN_PREREQUISITE');

  // Missing declared SVG asset inside ZIP
  const missingAssetZip = rebuild((e) => {
    delete e['assets/git-commit-dag.svg'];
  });
  const resAsset = extractAndValidateCurriculumZip('missing-asset.zip', missingAssetZip);
  assert.equal(resAsset.ok, false);
  if (!resAsset.ok) assert.equal(resAsset.code, 'MISSING_ASSET');
});

test('5. Transactional installation, preview conflict detection, version updates, pack sharing & learner preservation', async () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const mockLs = createMemoryStorage();
  (globalThis as { window?: unknown }).window = { localStorage: mockLs };

  try {
    // Seed existing learner progress + note + capstone milestone in localStorage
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
      id: 'n-keep-1',
      lessonId: 'py-01-variables-types',
      title: 'Important note',
      content: 'Must survive book update and pack removal.',
      isQuestion: false,
      isDifficult: false,
      updatedAt: '2026-12-09T10:00:00.000Z',
    });
    learnerState.capstoneMilestones['m1'] = {
      completed: true,
      checkedCriteria: ['m1-c0'],
      code: 'print("saved")',
      updatedAt: '2026-12-09T10:00:00.000Z',
    };
    saveLearnerStateSafe(learnerState);

    const idbFactory = createMockIDBFactory();
    const service = createLocalLibraryService({
      idb: createIndexedDBLibraryStore(idbFactory),
    });

    // A. Inspect and install standalone Python ZIP + verify offline SVG asset stored
    const pyZipBytes = new Uint8Array(
      fs.readFileSync(path.join(DIST_DIR, 'python-programming-2.0.0.zip'))
    );
    const pyInspect = service.inspectZipPackage({
      fileName: 'python-programming-2.0.0.zip',
      zipBytes: pyZipBytes,
      installedBooks: [],
      installedPacks: [],
      learnerState,
    });
    assert.equal(pyInspect.ok, true);
    if (!pyInspect.ok) return;
    assert.equal(pyInspect.data.plan.overallStatus, 'fresh-book');

    // Verify transaction rollback on abort leaves nothing persisted
    const rollbackRes = await service.installStagedPackage({
      staged: pyInspect.data.staged,
      plan: pyInspect.data.plan,
      decisions: { python: 'install' },
      installedBooks: [],
      installedPacks: [],
      abortBeforeCommit: true,
    });
    assert.equal(rollbackRes.ok, false);
    const afterAbort = await service.loadInstalledState();
    assert.equal(afterAbort.ok, true);
    if (afterAbort.ok) assert.equal(afterAbort.data.installedBooks.length, 0);

    // Commit standalone Python ZIP cleanly
    const pyCommit = await service.installStagedPackage({
      staged: pyInspect.data.staged,
      plan: pyInspect.data.plan,
      decisions: { python: 'install' },
      installedBooks: [],
      installedPacks: [],
    });
    assert.equal(pyCommit.ok, true);
    if (!pyCommit.ok) return;
    assert.deepEqual(pyCommit.data.installedBookIds, ['python']);

    // Verify SVG asset retrievable completely offline
    const assetRes = await service.getBookAsset('python', 'assets/python-object-model.svg');
    assert.equal(assetRes.ok, true);
    if (assetRes.ok) {
      assert.ok(assetRes.data);
      assert.equal(assetRes.data.mimeType, 'image/svg+xml');
    }

    // B. Partial overlap Pack ZIP (Programming Foundations Pack while Python is already installed!)
    let snap = await service.loadInstalledState();
    assert.equal(snap.ok, true);
    if (!snap.ok) return;

    const packZipBytes = new Uint8Array(
      fs.readFileSync(path.join(DIST_DIR, 'programming-foundations-1.0.0.zip'))
    );
    const packInspect = service.inspectZipPackage({
      fileName: 'programming-foundations-1.0.0.zip',
      zipBytes: packZipBytes,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      learnerState,
    });
    assert.equal(packInspect.ok, true);
    if (!packInspect.ok) return;
    assert.equal(packInspect.data.plan.overallStatus, 'partial-overlap-pack');
    const pyPlan = packInspect.data.plan.books.find((b) => b.bookId === 'python');
    assert.equal(pyPlan?.conflictType, 'same-version');
    assert.equal(pyPlan?.defaultAction, 'attach-pack');

    const packDecisions: Record<string, 'install' | 'attach-pack' | 'skip'> = {};
    for (const b of packInspect.data.plan.books) {
      packDecisions[b.bookId] = b.defaultAction === 'attach-pack' ? 'attach-pack' : 'install';
    }
    const packCommit = await service.installStagedPackage({
      staged: packInspect.data.staged,
      plan: packInspect.data.plan,
      decisions: packDecisions,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
    });
    assert.equal(packCommit.ok, true);
    if (!packCommit.ok) return;
    assert.deepEqual(packCommit.data.attachedSharedBookIds, ['python']);
    assert.deepEqual(packCommit.data.installedBookIds, ['linux', 'git', 'networking', 'cs']);

    // C. Duplicate Pack ZIP -> reports already-installed-pack
    snap = await service.loadInstalledState();
    if (!snap.ok) return;
    const dupPackInspect = service.inspectZipPackage({
      fileName: 'programming-foundations-1.0.0.zip',
      zipBytes: packZipBytes,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      learnerState,
    });
    assert.equal(dupPackInspect.ok, true);
    if (dupPackInspect.ok) {
      assert.equal(dupPackInspect.data.plan.overallStatus, 'already-installed-pack');
    }

    // D. Update existing book (v2.0.0 -> v2.1.0) + reject incompatible update removing progressed chapter
    const unzippedPy = unzipSync(pyZipBytes);
    const enc = new TextEncoder();
    const buildPyVer = (ver: string, dropPy01 = false) => {
      const files: Record<string, Uint8Array> = {};
      for (const [k, v] of Object.entries(unzippedPy)) files[k] = new Uint8Array(v);
      const bm = JSON.parse(new TextDecoder().decode(files['book.json']));
      bm.contentVersion = ver;
      if (dropPy01) {
        bm.chapterFiles = (bm.chapterFiles as string[]).filter((f) => f !== 'chapters/02-py-01-variables-types.json');
        bm.modules[0].chapterIds = (bm.modules[0].chapterIds as string[]).filter((id) => id !== 'py-01-variables-types');
        delete files['chapters/02-py-01-variables-types.json'];
        for (let idx = 0; idx < bm.chapterFiles.length; idx++) {
          const ch = JSON.parse(new TextDecoder().decode(files[bm.chapterFiles[idx]]));
          ch.order = idx + 1;
          ch.prerequisites = (ch.prerequisites as string[]).filter((p) => p !== 'py-01-variables-types');
          files[bm.chapterFiles[idx]] = enc.encode(JSON.stringify(ch));
        }
        const cm = JSON.parse(new TextDecoder().decode(files['curriculum-map.json']));
        cm.chapterOutcomes = cm.chapterOutcomes
          .filter((o: { chapterId: string }) => o.chapterId !== 'py-01-variables-types')
          .map((o: { order: number; prerequisites: string[] }, i: number) => ({
            ...o,
            order: i + 1,
            prerequisites: o.prerequisites.filter((p) => p !== 'py-01-variables-types'),
          }));
        cm.assessmentCoverage = cm.assessmentCoverage.filter(
          (a: { chapterId: string }) => a.chapterId !== 'py-01-variables-types'
        );
        cm.conceptDependencies = cm.conceptDependencies.filter(
          (d: { fromConcept: string; toConcept: string }) =>
            d.fromConcept !== 'py-01-variables-types' && d.toConcept !== 'py-01-variables-types'
        );
        files['curriculum-map.json'] = enc.encode(JSON.stringify(cm));
      }
      files['book.json'] = enc.encode(JSON.stringify(bm));
      return zipSync(files as Zippable);
    };

    const incompatibleBytes = buildPyVer('2.2.0', true);
    const incompInspect = service.inspectZipPackage({
      fileName: 'python-2.2.0-breaking.zip',
      zipBytes: incompatibleBytes,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      learnerState,
    });
    assert.equal(incompInspect.ok, true);
    if (!incompInspect.ok) return;
    assert.equal(incompInspect.data.plan.books[0].conflictType, 'incompatible-content');
    assert.deepEqual(incompInspect.data.plan.books[0].missingProgressedChapterIds, ['py-01-variables-types']);

    // Without allowIncompatibleOverride -> cleanly rejected!
    const rejectIncomp = await service.installStagedPackage({
      staged: incompInspect.data.staged,
      plan: incompInspect.data.plan,
      decisions: { python: 'update' },
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      allowIncompatibleOverride: false,
    });
    assert.equal(rejectIncomp.ok, false);
    if (!rejectIncomp.ok) assert.equal(rejectIncomp.error.code, 'INCOMPATIBLE_UPDATE');

    // Compatible upgrade v2.1.0 -> installs cleanly and preserves learner progress
    const py210Bytes = buildPyVer('2.1.0', false);
    const upInspect = service.inspectZipPackage({
      fileName: 'python-programming-2.1.0.zip',
      zipBytes: py210Bytes,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      learnerState,
    });
    assert.equal(upInspect.ok, true);
    if (!upInspect.ok) return;
    assert.equal(upInspect.data.plan.books[0].conflictType, 'newer-version');
    const upCommit = await service.installStagedPackage({
      staged: upInspect.data.staged,
      plan: upInspect.data.plan,
      decisions: { python: 'update' },
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
    });
    assert.equal(upCommit.ok, true);

    // E. Shared book across 2 packs: install a custom Pack 2 referencing 'linux' + 'python'
    snap = await service.loadInstalledState();
    if (!snap.ok) return;
    const linuxZipBytes = new Uint8Array(
      fs.readFileSync(path.join(DIST_DIR, 'linux-fundamentals-1.0.0.zip'))
    );
    const unzippedLinux = unzipSync(linuxZipBytes);
    const pack2Files: Record<string, Uint8Array> = {};
    for (const [k, v] of Object.entries(unzippedLinux)) {
      pack2Files[`books/linux-fundamentals/${k}`] = new Uint8Array(v);
    }
    const linuxBm = JSON.parse(new TextDecoder().decode(unzippedLinux['book.json']));
    const devopsPack = {
      schemaVersion: '1.0.0',
      id: 'devops-pack',
      slug: 'devops-pack',
      title: 'DevOps Shared Pack',
      description: 'Shares Linux book with Programming Foundations.',
      packageVersion: '1.0.0',
      lifecycleStatus: 'draft',
      authors: [{ name: 'Maintainer' }],
      license: 'MIT',
      tags: ['devops'],
      books: [
        {
          bookId: linuxBm.id,
          slug: linuxBm.slug,
          path: 'books/linux-fundamentals',
          versionConstraint: '^1.0.0',
          required: true,
          order: 1,
        },
      ],
      learningPath: [],
      metadata: {
        targetAudience: 'Engineers',
        estimatedWeeks: 2,
        createdAt: '2026-12-09T10:00:00.000Z',
        updatedAt: '2026-12-09T10:00:00.000Z',
      },
    };
    // Remove external py-11 prereq inside linux copy's curriculum map check for standalone zip validation by keeping or inspecting pack2:
    // Actually linux-05 lists py-11-venv-dependencies; let linux's curriculumMap declare externalPrerequisites: ['py-11-venv-dependencies'] (it already does!),
    // Notice validatePackBundle checks strict knownExternalChapterIds when validating a pack — let's include both linux + python in devops-pack!
    for (const [k, v] of Object.entries(unzippedPy)) {
      pack2Files[`books/python-fundamentals/${k}`] = new Uint8Array(v);
    }
    const pyBm = JSON.parse(new TextDecoder().decode(unzippedPy['book.json']));
    devopsPack.books.push({
      bookId: pyBm.id,
      slug: pyBm.slug,
      path: 'books/python-fundamentals',
      versionConstraint: '^2.0.0',
      required: true,
      order: 2,
    });
    pack2Files['pack.json'] = enc.encode(JSON.stringify(devopsPack));
    const devopsZip = zipSync(pack2Files as Zippable);

    const devopsInspect = service.inspectZipPackage({
      fileName: 'devops-pack-1.0.0.zip',
      zipBytes: devopsZip,
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
      learnerState,
    });
    assert.equal(devopsInspect.ok, true);
    if (!devopsInspect.ok) return;
    const devopsCommit = await service.installStagedPackage({
      staged: devopsInspect.data.staged,
      plan: devopsInspect.data.plan,
      decisions: { linux: 'attach-pack', python: 'attach-pack' },
      installedBooks: snap.data.installedBooks,
      installedPacks: snap.data.installedPacks,
    });
    assert.equal(devopsCommit.ok, true);

    // Removing Programming Foundations Pack with removeUnsharedBooks=true removes git, networking, cs,
    // while PRESERVING linux & python because devops-pack STILL references them!
    snap = await service.loadInstalledState();
    if (!snap.ok) return;
    const rmPack1 = await service.removePack('programming-foundations', true, snap.data.installedPacks);
    assert.equal(rmPack1.ok, true);
    if (!rmPack1.ok) return;
    assert.ok(rmPack1.data.preservedSharedBookIds.includes('linux'));
    assert.ok(rmPack1.data.preservedSharedBookIds.includes('python'));
    assert.deepEqual(rmPack1.data.removedBookIds.sort(), ['cs', 'git', 'networking']);

    // Verify removing final pack removes remaining unshared books while learner progress stays 100% intact!
    snap = await service.loadInstalledState();
    if (!snap.ok) return;
    const rmPack2 = await service.removePack('devops-pack', true, snap.data.installedPacks);
    assert.equal(rmPack2.ok, true);

    const finalSnap = await service.loadInstalledState();
    assert.equal(finalSnap.ok, true);
    if (finalSnap.ok) assert.equal(finalSnap.data.installedBooks.length, 0);

    const recoveredLearner = loadLearnerStateWithRecovery();
    assert.equal(recoveredLearner.state.lessonProgress['py-01-variables-types']?.status, 'mastered');
    assert.equal(recoveredLearner.state.notes.length, 1);
    assert.equal(recoveredLearner.state.capstoneMilestones['m1']?.completed, true);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});
