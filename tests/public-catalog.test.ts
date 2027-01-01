import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { PUBLIC_CATALOG_RAW } from '../content/catalog/generated/catalogBundle';
import {
  createPublicCatalogService,
  validateCatalogManifest,
} from '../src/lib/catalog/catalogService';
import {
  computeSha256Hex,
  inspectDistributedArtifact,
} from '../src/lib/catalog/serverArtifacts';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import { createInitialLearnerState } from '../src/lib/storage/learnerStore';
import type { PublicCatalogManifest } from '../src/types/catalog';

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const CATALOG_JSON_PATH = path.join(ROOT, 'content/catalog/catalog.json');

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
                } as unknown as IDBObjectStore;
              },
            };
            queueMicrotask(() => {
              if (!done) {
                done = true;
                (tx.oncomplete as (() => void) | null)?.();
              }
            });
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

function cloneCatalog(): PublicCatalogManifest {
  return JSON.parse(JSON.stringify(PUBLIC_CATALOG_RAW)) as PublicCatalogManifest;
}

/**
 * Produces an in-memory test fixture simulating human-verified packages so published catalog
 * filtering, sorting, search, and ZIP artifact checks are tested without promoting real Phase 1 drafts.
 */
function makeVerifiedPublishedFixture(): PublicCatalogManifest {
  const cat = cloneCatalog();
  for (const b of cat.books) {
    if (b.publicationStatus !== 'published') continue;
    b.curriculumLifecycleStatus = 'verified';
    b.pedagogicalVerification = 'verified';
    b.publicationStatus = 'published';
    b.packageArtifact.downloadAvailable = true;
  }
  for (const p of cat.packs) {
    p.curriculumLifecycleStatus = 'verified';
    p.pedagogicalVerification = 'verified';
    p.publicationStatus = 'published';
    p.packageArtifact.downloadAvailable = true;
  }
  return cat;
}

test('Catalog validation: generated catalog bundle and catalog.json validate cleanly and do NOT auto-promote drafts', () => {
  const fromBundle = validateCatalogManifest(PUBLIC_CATALOG_RAW);
  assert.equal(fromBundle.ok, true);

  assert.equal(fs.existsSync(CATALOG_JSON_PATH), true);
  const rawDisk = JSON.parse(fs.readFileSync(CATALOG_JSON_PATH, 'utf-8')) as unknown;
  const fromDisk = validateCatalogManifest(rawDisk);
  assert.equal(fromDisk.ok, true);

  // Draft pack (programming-foundations) remains draft / pending_human_review -> not publicly published;
  // verified + published Python, Linux, Git, Networking, and SQL Foundations books are publicly listed
  const workspaceService = createPublicCatalogService(PUBLIC_CATALOG_RAW);
  assert.equal(workspaceService.getPublishedPacks().length, 0);
  assert.equal(workspaceService.getPublishedBooks().length, 5);
  assert.deepEqual(
    workspaceService.getPublishedBooks().map((b) => b.id).sort(),
    ['git', 'linux', 'networking', 'python', 'sql-foundations']
  );
  assert.equal(workspaceService.getPublishedSubjects().length, 5);

  // Tampered catalog claiming publicationStatus="published" with pending_human_review is rejected
  const forged = cloneCatalog();
  forged.books[0].publicationStatus = 'published';
  forged.books[0].pedagogicalVerification = 'pending_human_review';
  const forgedCheck = validateCatalogManifest(forged);
  assert.equal(forgedCheck.ok, false);
  if (!forgedCheck.ok) {
    assert.ok(forgedCheck.issues.some((i) => i.code === 'INVALID_PUBLICATION_LIFECYCLE'));
  }

  const verifiedService = createPublicCatalogService(makeVerifiedPublishedFixture());
  assert.equal(verifiedService.getPublishedPacks().length, 2);
  assert.equal(verifiedService.getPublishedBooks().length, 5);
  assert.equal(verifiedService.getPublishedSubjects().length, 5);
});

test('Catalog validation: rejects invalid metadata, duplicate IDs, missing refs, bad versions, and invalid checksums', () => {
  // Invalid top-level payload
  const badSchema = validateCatalogManifest({ broken: true });
  assert.equal(badSchema.ok, false);
  if (!badSchema.ok) {
    assert.ok(badSchema.issues.some((i) => i.code === 'SCHEMA_INVALID'));
  }

  // Duplicate book ID
  const dupBook = cloneCatalog();
  dupBook.books.push({ ...dupBook.books[0] });
  const dupRes = validateCatalogManifest(dupBook);
  assert.equal(dupRes.ok, false);
  if (!dupRes.ok) {
    assert.ok(dupRes.issues.some((i) => i.code === 'DUPLICATE_ID'));
  }

  // Missing book ref in pack
  const missingBookRef = cloneCatalog();
  missingBookRef.packs[0].bookIds.push('non-existent-book');
  const missingBookRes = validateCatalogManifest(missingBookRef);
  assert.equal(missingBookRes.ok, false);
  if (!missingBookRes.ok) {
    assert.ok(missingBookRes.issues.some((i) => i.code === 'MISSING_BOOK_REF'));
  }

  // Missing subject ref on book
  const missingSubjRef = cloneCatalog();
  missingSubjRef.books[0].subjectId = 'non-existent-subject';
  const missingSubjRes = validateCatalogManifest(missingSubjRef);
  assert.equal(missingSubjRes.ok, false);
  if (!missingSubjRes.ok) {
    assert.ok(missingSubjRes.issues.some((i) => i.code === 'MISSING_SUBJECT_REF'));
  }

  // Invalid SemVer package version
  const badVersion = makeVerifiedPublishedFixture();
  badVersion.books[0].version = 'v1-beta';
  const badVerRes = validateCatalogManifest(badVersion);
  assert.equal(badVerRes.ok, false);

  // Missing / malformed SHA-256 checksum
  const badChecksum = makeVerifiedPublishedFixture();
  badChecksum.books[0].packageArtifact.sha256 = 'not-a-sha256';
  const badChecksumRes = validateCatalogManifest(badChecksum);
  assert.equal(badChecksumRes.ok, false);
});

test('Catalog lifecycle: hides unpublished draft/reviewed packs, books, and empty subjects', () => {
  const modified = makeVerifiedPublishedFixture();
  // Mark Python Fundamentals and Linux as draft (not published)
  const pyBook = modified.books.find((b) => b.id === 'python');
  assert.ok(pyBook);
  pyBook.publicationStatus = 'draft';
  pyBook.curriculumLifecycleStatus = 'draft';
  const linBook = modified.books.find((b) => b.id === 'linux');
  assert.ok(linBook);
  linBook.publicationStatus = 'draft';
  linBook.curriculumLifecycleStatus = 'draft';
  const gitBook = modified.books.find((b) => b.id === 'git');
  if (gitBook) {
    gitBook.publicationStatus = 'draft';
    gitBook.curriculumLifecycleStatus = 'draft';
  }
  const netBook = modified.books.find((b) => b.id === 'networking');
  if (netBook) {
    netBook.publicationStatus = 'draft';
    netBook.curriculumLifecycleStatus = 'draft';
  }
  const sqlBook = modified.books.find((b) => b.id === 'sql-foundations');
  if (sqlBook) {
    sqlBook.publicationStatus = 'draft';
    sqlBook.curriculumLifecycleStatus = 'draft';
  }

  // Add an extra pack still in reviewed state with only an unpublished draft book
  pyBook.includedInPackIds = [...pyBook.includedInPackIds, 'draft-devops-pack'];
  modified.packs.push({
    ...modified.packs[0],
    id: 'draft-devops-pack',
    slug: 'draft-devops-pack',
    title: 'Draft DevOps Pack',
    bookIds: ['python'],
    totalBooks: 1,
    publicationStatus: 'reviewed',
    curriculumLifecycleStatus: 'reviewed',
  });

  // Add an extra empty subject with no published books
  modified.subjects.push({
    id: 'empty-subject',
    slug: 'empty-subject',
    title: 'Empty Subject',
    description: 'Should stay hidden',
    order: 99,
    bookIds: [],
    packIds: [],
    estimatedHours: 0,
  });

  const service = createPublicCatalogService(modified);
  assert.equal(service.getPublishedBookById('python'), undefined);
  assert.equal(service.getPublishedBookById('linux'), undefined);
  assert.equal(service.getPublishedPackById('draft-devops-pack'), undefined);
  assert.equal(service.getPublishedPacks().length, 0);

  // In-development (re-releasing) books remain previewable via getCatalogBookById & getInDevelopmentBooks
  assert.equal(service.getInDevelopmentBooks().some((b) => b.id === 'python'), true);
  assert.equal(service.getCatalogBookById('python')?.publicationStatus, 'draft');

  // Empty subjects & subject exclusively backed by unpublished books must not show
  const subjects = service.getPublishedSubjects();
  assert.equal(subjects.some((s) => s.id === 'empty-subject'), false);
  assert.equal(subjects.some((s) => s.id === 'programming'), false);

  // Draft pack/book must never show in public search
  const searchDraft = service.searchCatalog('Draft DevOps Pack');
  assert.equal(searchDraft.some((h) => h.id === 'draft-devops-pack'), false);
  const searchPython = service.searchCatalog('Python');
  assert.equal(searchPython.some((h) => h.id === 'python'), false);
});

test('Catalog search, filtering, and sorting work without backend', () => {
  const service = createPublicCatalogService(makeVerifiedPublishedFixture());

  const pythonSearch = service.searchCatalog('Python');
  assert.ok(pythonSearch.some((h) => h.kind === 'book' && h.id === 'python'));
  assert.ok(pythonSearch.some((h) => h.kind === 'pack' && h.id === 'programming-foundations'));

  const bySubject = service.getPublishedBooks({ subjectId: 'programming' });
  assert.equal(bySubject.length, 1);
  assert.equal(bySubject[0].id, 'python');

  const longBooks = service.getPublishedBooks({ duration: 'long' });
  assert.ok(longBooks.every((b) => b.estimatedHours > 12));

  const sortedDesc = service.getPublishedBooks({ sort: 'duration-desc' });
  for (let i = 1; i < sortedDesc.length; i++) {
    assert.ok(sortedDesc[i - 1].estimatedHours >= sortedDesc[i].estimatedHours);
  }
});

test('Distribution integrity: all 4 ZIPs exist in public/downloads with exact byte size and SHA-256 checksum', () => {
  const service = createPublicCatalogService(makeVerifiedPublishedFixture());
  const artifacts = [
    ...service.getPublishedPacks().map((p) => ({ label: p.id, artifact: p.packageArtifact })),
    ...service.getPublishedBooks().map((b) => ({ label: b.id, artifact: b.packageArtifact })),
  ];
  assert.equal(artifacts.length, 7);

  for (const item of artifacts) {
    assert.equal(item.artifact.downloadAvailable, true, `${item.label} should be marked downloadable`);
    assert.ok(item.artifact.downloadPath.startsWith('/downloads/'));
    const check = inspectDistributedArtifact(PUBLIC_DIR, item.artifact);
    assert.equal(
      check.status,
      'AVAILABLE',
      `${item.label} failed artifact check: ${check.status} (${check.filePath})`
    );
    assert.equal(check.actualSizeBytes, item.artifact.sizeBytes);
    assert.equal(check.actualSha256, item.artifact.sha256);
  }
});

test('Distribution safety: gracefully handles missing ZIP artifact, size mismatch, and checksum mismatch', () => {
  const service = createPublicCatalogService(makeVerifiedPublishedFixture());
  const pythonArtifact = service.getPublishedBookById('python')!.packageArtifact;

  const tempPublicDir = fs.mkdtempSync(path.join(os.tmpdir(), 'englab-catalog-test-'));
  try {
    // Missing file
    const missing = inspectDistributedArtifact(tempPublicDir, pythonArtifact);
    assert.equal(missing.status, 'MISSING_ARTIFACT');

    // Size mismatch
    const dlDir = path.join(tempPublicDir, 'downloads');
    fs.mkdirSync(dlDir, { recursive: true });
    const fakeFile = path.join(dlDir, pythonArtifact.fileName);
    fs.writeFileSync(fakeFile, Buffer.from('corrupt-short-bytes'));
    const sizeMismatch = inspectDistributedArtifact(tempPublicDir, pythonArtifact);
    assert.equal(sizeMismatch.status, 'SIZE_MISMATCH');

    // Same size, wrong bytes -> checksum mismatch
    const sameLenBuf = Buffer.alloc(pythonArtifact.sizeBytes, 0x41);
    fs.writeFileSync(fakeFile, sameLenBuf);
    const hashMismatch = inspectDistributedArtifact(tempPublicDir, pythonArtifact);
    assert.equal(hashMismatch.status, 'CHECKSUM_MISMATCH');
  } finally {
    fs.rmSync(tempPublicDir, { recursive: true, force: true });
  }
});

test('End-to-end Milestone 3 + 4 integration: distributed catalog ZIPs pass SHA-256 check, install offline, and open in reader engine', async () => {
  const service = createPublicCatalogService(makeVerifiedPublishedFixture());
  const pack = service.getPublishedPackById('programming-foundations');
  assert.ok(pack);

  const zipPath = path.join(PUBLIC_DIR, pack.packageArtifact.downloadPath.replace(/^\/+/, ''));
  const zipBytes = new Uint8Array(fs.readFileSync(zipPath));

  // Verify downloaded bytes match catalog size + SHA-256 exactly
  assert.equal(zipBytes.byteLength, pack.packageArtifact.sizeBytes);
  assert.equal(computeSha256Hex(zipBytes), pack.packageArtifact.sha256);

  // Inspect and install through Milestone 3 local library service
  const idb = createIndexedDBLibraryStore(createMockIDBFactory());
  const lib = createLocalLibraryService({ idb });
  const initialSnapshot = await lib.loadInstalledState();
  assert.equal(initialSnapshot.ok, true);

  const inspectResult = lib.inspectZipPackage({
    fileName: pack.packageArtifact.fileName,
    zipBytes,
    installedBooks: [],
    installedPacks: [],
    learnerState: createInitialLearnerState(),
  });
  assert.equal(inspectResult.ok, true, inspectResult.ok ? '' : inspectResult.error.message);
  if (!inspectResult.ok) return;

  const { staged, plan } = inspectResult.data;
  const decisions: Record<string, 'install'> = {};
  for (const b of plan.books) decisions[b.bookId] = 'install';

  const commitResult = await lib.installStagedPackage({
    staged,
    plan,
    decisions,
    installedBooks: [],
    installedPacks: [],
  });
  assert.equal(commitResult.ok, true, commitResult.ok ? '' : commitResult.error.message);
  if (!commitResult.ok) return;

  assert.equal(commitResult.data.installedBookIds.length, 4);
  assert.equal(commitResult.data.packId, 'programming-foundations');

  const reloaded = await lib.loadInstalledState();
  assert.equal(reloaded.ok, true);
  if (!reloaded.ok) return;

  assert.equal(reloaded.data.installedBooks.length, 4);
  assert.equal(reloaded.data.installedPacks.length, 1);

  const engine = lib.buildInstalledEngine(reloaded.data.installedBooks, reloaded.data.installedPacks);
  assert.equal(engine.courses.length, 4);
  assert.equal(engine.lessons.length, 53);
  const firstPython = engine.getLessonById('pyf-01-programs-and-interpreter');
  assert.ok(firstPython);
  assert.ok(engine.getLessonById('pyf-02-values-types-expressions'));
});

test('Upcoming books: proposed books appear in roadmap discovery, cannot be downloaded/installed, and have no placeholder ZIPs', () => {
  const service = createPublicCatalogService(PUBLIC_CATALOG_RAW);

  // 1. Proposed books are visible in catalog discovery
  const upcoming = service.getUpcomingBooks();
  const upcomingIds = upcoming.map((b) => b.id).sort();
  assert.deepEqual(upcomingIds, [
    'analytical-sql',
    'cs',
    'data-ingestion-engineering',
    'data-modelling-warehousing',
    'data-pipeline-quality-formats',
    'dsa',
    'fastapi-backend-engineering',
    'postgresql-internals-performance',
    'relational-database-design',
    'reliable-api-engineering',
  ]);

  const pack02And03Ids = new Set([
    'sql-foundations',
    'analytical-sql',
    'relational-database-design',
    'postgresql-internals-performance',
    'data-modelling-warehousing',
    'fastapi-backend-engineering',
    'reliable-api-engineering',
    'data-ingestion-engineering',
    'data-pipeline-quality-formats',
  ]);

  for (const b of upcoming) {
    assert.equal(b.publicationStatus, 'proposed');
    assert.equal(b.curriculumLifecycleStatus, 'proposed');
    assert.equal(b.chapters.length, 0);
    assert.ok(b.estimatedHours > 0, `${b.id} should expose blueprint estimatedHours`);
    assert.ok((b.proposedChapters?.length ?? 0) >= 6, `${b.id} should expose proposedChapters`);
    assert.equal(b.chapterCount, b.proposedChapters?.length ?? 0);
    assert.ok(b.learningOutcomes.length >= 5, `${b.id} should expose learningOutcomes`);
    if (pack02And03Ids.has(b.id)) {
      assert.ok((b.topicCoverage?.length ?? 0) >= 6, `${b.id} should expose topicCoverage`);
      assert.ok((b.proposedChapters?.length ?? 0) >= 7, `${b.id} should expose >=7 proposedChapters`);
      assert.ok(b.projectRelationship, `${b.id} should expose projectRelationship`);
    } else {
      assert.ok((b.topicCoverage?.length ?? 0) >= 3, `${b.id} should expose topicCoverage`);
      assert.ok(b.practicalLearningApproach?.length, `${b.id} should expose practicalLearningApproach`);
      assert.ok(b.assessmentApproach?.length, `${b.id} should expose assessmentApproach`);
      assert.ok(b.scopeBoundaries?.inScope.length, `${b.id} should expose scopeBoundaries`);
    }
    // 2. Proposed books cannot be downloaded or installed
    assert.equal(b.packageArtifact.downloadAvailable, false);
    assert.equal(b.packageArtifact.sizeBytes, 0);
    // 6. No placeholder ZIPs exist on disk
    assert.equal(fs.existsSync(path.join(PUBLIC_DIR, b.packageArtifact.downloadPath)), false);
    // 5. Catalog detail helper returns upcoming entry without exposing it in published books
    assert.equal(service.getPublishedBookById(b.id), undefined);
    assert.equal(service.getCatalogBookById(b.id)?.publicationStatus, 'proposed');
  }

  // Search surfaces upcoming entries as Upcoming
  const csHits = service.searchCatalog('Computer Science');
  assert.ok(csHits.some((h) => h.kind === 'book' && h.id === 'cs' && h.subtitle.startsWith('Upcoming')));

  // 3. Released Linux, Python, Git, and Networking remain downloadable & installable
  const networking = service.getPublishedBookById('networking');
  assert.ok(networking);
  assert.equal(networking.publicationStatus, 'published');
  assert.equal(networking.packageArtifact.downloadAvailable, true);
  const linux = service.getPublishedBookById('linux');
  assert.ok(linux);
  assert.equal(linux.publicationStatus, 'published');
  assert.equal(linux.packageArtifact.downloadAvailable, true);
  const python = service.getPublishedBookById('python');
  assert.ok(python);
  assert.equal(python.publicationStatus, 'published');
  assert.equal(python.packageArtifact.downloadAvailable, true);
  const git = service.getPublishedBookById('git');
  assert.ok(git);
  assert.equal(git.publicationStatus, 'published');
  assert.equal(git.packageArtifact.downloadAvailable, true);

  // Tampered proposed book claiming downloadAvailable=true is rejected
  const forged = cloneCatalog();
  const forgedCs = forged.books.find((b) => b.id === 'cs');
  assert.ok(forgedCs);
  forgedCs.packageArtifact.downloadAvailable = true;
  forgedCs.packageArtifact.sizeBytes = 1024;
  const forgedRes = validateCatalogManifest(forged);
  assert.equal(forgedRes.ok, false);
});

test('Public pack discovery: Programming Foundations, Pack 02, and Pack 03 are discoverable with lifecycle-derived membership', () => {
  const service = createPublicCatalogService(PUBLIC_CATALOG_RAW);

  // Strict published packs remains empty while packs are draft
  assert.equal(service.getPublishedPacks().length, 0);

  // Discoverable packs includes Pack 01, Pack 02, and Pack 03 in pathway sequence order
  const discoverable = service.getDiscoverablePacks();
  assert.deepEqual(
    discoverable.map((p) => p.id),
    ['programming-foundations', 'sql-database-engineering', 'backend-data-ingestion']
  );
  const pf = service.getDiscoverablePackById('programming-foundations');
  assert.ok(pf);
  assert.equal(pf.packageArtifact.downloadAvailable, false);

  const membership = service.getPackMembershipByLifecycle('programming-foundations');
  assert.deepEqual(
    membership.available.map((b) => b.id),
    ['python', 'linux', 'git', 'networking']
  );
  assert.deepEqual(
    membership.inDevelopment.map((b) => b.id),
    []
  );
  assert.deepEqual(
    membership.upcoming.map((b) => b.id).sort(),
    ['cs']
  );

  // Verify Pack 01 full 16-week multi-book sequence and released vs expanding hours breakdown
  assert.equal(pf.estimatedWeeks, 16);
  assert.equal(pf.learningSequence.length, 16);
  assert.equal(pf.learningSequence[0]?.availability, 'released');
  assert.equal(pf.learningSequence[12]?.availability, 'released');
  assert.equal(pf.learningSequence[14]?.availability, 'upcoming');
  assert.equal(pf.releasedHours, 115.3);
  assert.equal(pf.releasedProjectHours, 14);
  assert.equal(pf.expandingHours, 21.5);

  // Verify enriched Pack 01 upcoming/re-releasing previews and standalone DSA
  const upcomingMap = new Map(service.getUpcomingBooks().map((b) => [b.id, b]));
  const csBook = upcomingMap.get('cs');
  const netBook = service.getPublishedBookById('networking');
  const dsaBook = upcomingMap.get('dsa');
  assert.ok(csBook && netBook && dsaBook);
  assert.equal(csBook.proposedChapters?.length, 9);
  assert.equal(csBook.estimatedHours, 21.5);
  assert.ok(csBook.scopeBoundaries?.inScope.length);
  assert.ok(csBook.proposedChapters?.[0]?.concepts?.length);
  assert.ok(csBook.proposedChapters?.[0]?.practicalApplication);
  assert.ok(netBook.chapters.length > 0);
  assert.ok(netBook.estimatedHours > 0);
  assert.deepEqual(dsaBook.includedInPackIds, []);
  assert.deepEqual(dsaBook.prerequisites, ['python']);
  assert.equal(dsaBook.proposedModules?.length, 10);
  assert.equal(dsaBook.proposedChapters?.length, 28);
  assert.equal(dsaBook.proposedCapstone?.title, 'Algorithmic Route, Index & Dependency Engine');
  assert.equal(dsaBook.proposedCapstone?.estimatedHours, 5);
  assert.equal(dsaBook.planningStatusTitle, 'Upcoming Book — Academic Planning Completed');
  assert.equal(dsaBook.estimatedHours, 96);
  assert.ok(dsaBook.scopeBoundaries?.outOfScope.length);

  // Pack 02: SQL & Database Engineering
  const pack02 = service.getDiscoverablePackById('sql-database-engineering');
  assert.ok(pack02);
  assert.equal(pack02.packageArtifact.downloadAvailable, false);
  assert.equal(pack02.estimatedTotalHours, 112);
  const p2Membership = service.getPackMembershipByLifecycle('sql-database-engineering');
  assert.equal(p2Membership.available.length, 1);
  assert.deepEqual(
    p2Membership.available.map((b) => b.id),
    ['sql-foundations']
  );
  assert.deepEqual(
    p2Membership.upcoming.map((b) => b.id),
    [
      'analytical-sql',
      'relational-database-design',
      'postgresql-internals-performance',
      'data-modelling-warehousing',
    ]
  );
  assert.deepEqual(
    pack02.practicalProjects.map((p) => p.id),
    ['relational-data-platform']
  );

  // Pack 03: Backend Engineering & Data Ingestion
  const pack03 = service.getDiscoverablePackById('backend-data-ingestion');
  assert.ok(pack03);
  assert.equal(pack03.packageArtifact.downloadAvailable, false);
  assert.equal(pack03.estimatedTotalHours, 100);
  const p3Membership = service.getPackMembershipByLifecycle('backend-data-ingestion');
  assert.equal(p3Membership.available.length, 0);
  assert.deepEqual(
    p3Membership.upcoming.map((b) => b.id),
    [
      'fastapi-backend-engineering',
      'reliable-api-engineering',
      'data-ingestion-engineering',
      'data-pipeline-quality-formats',
    ]
  );
  assert.deepEqual(
    pack03.practicalProjects.map((p) => p.id),
    ['api-to-warehouse-pipeline']
  );
  for (const up of membership.upcoming) {
    assert.equal(up.packageArtifact.downloadAvailable, false);
    assert.equal(up.packageArtifact.sizeBytes, 0);
  }
});
