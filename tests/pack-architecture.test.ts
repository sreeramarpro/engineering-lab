import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { zipSync } from 'fflate';
import { CompetencyRegistryFileSchema } from '../src/lib/packages/schemas';
import {
  satisfiesVersionConstraint,
  validateDependencyGraph,
} from '../src/lib/packages/dependencyGraph';
import {
  buildPackProgressionSummary,
  evaluateCompetencyAttainment,
} from '../src/lib/packages/competencyEngine';
import {
  auditBookLifecycle,
  auditCompetencyLifecycle,
  auditProjectLifecycle,
  validateLifecycleTransition,
} from '../src/lib/packages/lifecycle';
import {
  loadBookFromDirectory,
  loadCompetenciesFromFile,
  loadPackFromDirectory,
  loadProjectFromFile,
} from '../src/lib/packages/fsLoader';
import { buildEngineDataFromBooks } from '../src/lib/packages/adapter';
import {
  buildProjectStarterZip,
  validateAndExtractProjectSubmissionZip,
} from '../src/lib/projects/projectSubmissionService';
import { defaultPublicCatalog } from '../src/lib/catalog';
import { buildProjectTargetKey } from '../src/lib/projects/projectSubmissionService';
import {
  dismissFiveDayStorageReminder,
  FIVE_DAYS_MS,
  recordFirstBookStartedIfNeeded,
  shouldShowFiveDayStorageReminder,
} from '../src/lib/onboarding/acknowledgement';
import {
  completeQuickTour,
  dismissWelcomePrompt,
  loadTutorialState,
  setQuickTourStep,
  skipQuickTour,
  startQuickTour,
} from '../src/lib/onboarding/tutorialStore';
import { FULL_GUIDE_CHAPTERS, QUICK_TOUR_STEPS } from '../src/lib/onboarding/tutorialContent';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import type { LibraryIDBStore } from '../src/lib/library/idbStore';
import {
  createInitialLearnerState,
  loadLearnerStateWithRecovery,
  saveLearnerStateSafe,
} from '../src/lib/storage/learnerStore';
import {
  buildCapstoneWorkspaceId,
  buildExerciseDraftId,
  buildExerciseTargetKey,
  createIndexedDBWorkspaceStore,
} from '../src/lib/workspace/workspaceStore';
import type { InstalledBookRecord, InstalledLibraryBook, StoredBookAssetRecord } from '../src/types/library';
import type { CompetencyDefinition, ProjectManifest } from '../src/types/package';
import type { SubmissionRecord } from '../src/types/workspace';

const ROOT = process.cwd();

test('1. Canonical manifests, source-of-truth, and dependency graph', () => {
  const packRes = loadPackFromDirectory(
    path.join(ROOT, 'content/packs/programming-foundations')
  );
  assert.equal(packRes.ok, true);
  if (!packRes.ok) return;

  const bookIds = packRes.bundle.pack.books.map((b) => b.bookId);
  assert.deepEqual(bookIds, ['python', 'linux', 'git', 'cs', 'networking']);

  const catalogPack = defaultPublicCatalog.getDiscoverablePackById('programming-foundations');
  assert.ok(catalogPack);
  assert.deepEqual(catalogPack.bookIds, bookIds);

  const compRes = loadCompetenciesFromFile(
    path.join(ROOT, 'content/competencies/competencies.json')
  );
  assert.equal(compRes.ok, true);
  if (!compRes.ok) return;
  assert.equal(CompetencyRegistryFileSchema.safeParse(compRes.registry).success, true);

  const pyProj = loadProjectFromFile(
    path.join(ROOT, 'content/projects/personal-data-collector.json')
  );
  const linProj = loadProjectFromFile(
    path.join(ROOT, 'content/projects/linux-service-diagnostics.json')
  );
  const netProj = loadProjectFromFile(
    path.join(ROOT, 'content/projects/network-traffic-and-outage-lab.json')
  );
  assert.equal(pyProj.ok, true);
  assert.equal(linProj.ok, true);
  assert.equal(netProj.ok, true);
  if (!pyProj.ok || !linProj.ok || !netProj.ok) return;

  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  const linBook = loadBookFromDirectory(
    path.join(ROOT, 'content/books/linux-engineering-fundamentals')
  );
  const gitBook = loadBookFromDirectory(path.join(ROOT, 'content/books/git-and-github'));
  const netBook = loadBookFromDirectory(path.join(ROOT, 'content/books/networking-fundamentals'));
  assert.equal(pyBook.ok, true);
  assert.equal(linBook.ok, true);
  assert.equal(gitBook.ok, true);
  assert.equal(netBook.ok, true);
  if (!pyBook.ok || !linBook.ok || !gitBook.ok || !netBook.ok) return;

  const depRes = validateDependencyGraph({
    packs: [packRes.bundle.pack],
    books: [pyBook.book.manifest, linBook.book.manifest, gitBook.book.manifest, netBook.book.manifest],
    competencies: compRes.registry.competencies,
    projects: [pyProj.project, linProj.project, netProj.project],
  });
  assert.equal(depRes.ok, true);
});

test('2. SemVer constraints and circular/missing dependency detection', () => {
  assert.equal(satisfiesVersionConstraint('1.2.3', '^1.0.0'), true);
  assert.equal(satisfiesVersionConstraint('2.0.0', '^1.0.0'), false);
  assert.equal(satisfiesVersionConstraint('1.0.5', '~1.0.0'), true);
  assert.equal(satisfiesVersionConstraint('1.1.0', '~1.0.0'), false);

  const compA: CompetencyDefinition = {
    id: 'c-a',
    name: 'Comp A',
    description: 'A',
    domain: 'test',
    observableOutcomes: ['out'],
    prerequisites: ['c-b'],
    evidenceExpectations: [{ kind: 'exercise', description: 'ex' }],
  };
  const compB: CompetencyDefinition = { ...compA, id: 'c-b', prerequisites: ['c-a'] };
  const compMissing: CompetencyDefinition = {
    ...compA,
    id: 'c-c',
    prerequisites: ['does-not-exist'],
  };

  const res = validateDependencyGraph({
    packs: [],
    books: [],
    competencies: [compA, compB, compMissing],
    projects: [],
  });
  assert.equal(res.ok, false);
  assert.equal(res.issues.some((i) => i.code === 'CIRCULAR_DEPENDENCY'), true);
  assert.equal(res.issues.some((i) => i.code === 'MISSING_DEPENDENCY_REF'), true);
});

test('3. Lifecycle & public catalog rules', () => {
  const py = defaultPublicCatalog.getCatalogBookById('python');
  const lin = defaultPublicCatalog.getCatalogBookById('linux');
  const git = defaultPublicCatalog.getCatalogBookById('git');

  assert.equal(py?.publicationStatus, 'published');
  assert.equal(py?.packageArtifact.downloadAvailable, true);
  assert.equal(lin?.publicationStatus, 'published');
  assert.equal(lin?.packageArtifact.downloadAvailable, true);

  assert.equal(git?.publicationStatus, 'published');
  assert.equal(git?.packageArtifact.downloadAvailable, true);
  assert.ok((git?.packageArtifact.sizeBytes ?? 0) > 0);

  const discoverable = defaultPublicCatalog.getDiscoverablePacks();
  assert.equal(discoverable.some((p) => p.id === 'programming-foundations'), true);

  const pyProj = loadProjectFromFile(
    path.join(ROOT, 'content/projects/personal-data-collector.json')
  );
  assert.equal(pyProj.ok, true);
  if (!pyProj.ok) return;
  assert.equal(auditProjectLifecycle(pyProj.project).eligibleForPublishing, true);

  const draftProj: ProjectManifest = { ...pyProj.project, lifecycleStatus: 'draft' };
  assert.equal(auditProjectLifecycle(draftProj).eligibleForPublishing, false);

  const trans = validateLifecycleTransition('draft', 'published', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'pending_human_review',
  });
  assert.equal(trans.allowed, false);
});

test('4. Dynamic Learning Path: 0 books, 1 book, multiple books without duplication', () => {
  const emptyEngine = buildEngineDataFromBooks([], []);
  assert.equal(emptyEngine.books.length, 0);
  assert.equal(emptyEngine.lessons.length, 0);

  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  const linBook = loadBookFromDirectory(
    path.join(ROOT, 'content/books/linux-engineering-fundamentals')
  );
  assert.equal(pyBook.ok && linBook.ok, true);
  if (!pyBook.ok || !linBook.ok) return;

  const oneBookEngine = buildEngineDataFromBooks([pyBook.book], []);
  assert.equal(oneBookEngine.books.length, 1);
  assert.equal(oneBookEngine.lessons.length, pyBook.book.chapters.length);

  const twoBookEngine = buildEngineDataFromBooks([pyBook.book, linBook.book], []);
  assert.equal(twoBookEngine.books.length, 2);
  const uniqueLessonIds = new Set(twoBookEngine.lessons.map((l) => l.id));
  assert.equal(
    uniqueLessonIds.size,
    pyBook.book.chapters.length + linBook.book.chapters.length
  );
});

test('5. Project starter export & secure ZIP submission validation', () => {
  const pyProjRes = loadProjectFromFile(
    path.join(ROOT, 'content/projects/personal-data-collector.json')
  );
  assert.equal(pyProjRes.ok, true);
  if (!pyProjRes.ok) return;
  const project = pyProjRes.project;

  const starterBytes = buildProjectStarterZip(project);
  const validRes = validateAndExtractProjectSubmissionZip(project, starterBytes);
  assert.equal(validRes.ok, true);
  assert.ok(validRes.filesSnapshot['collector/client.py']?.includes('build_request_url'));
  assert.ok(validRes.filesSnapshot['project-submission.json']?.includes(project.id));

  const enc = new TextEncoder();

  // Path traversal rejected
  const travRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({ '../evil.py': enc.encode('print(1)') })
  );
  assert.equal(travRes.ok, false);
  assert.equal(travRes.code, 'ARCHIVE_INVALID');

  // Forbidden .venv rejected
  const venvRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({
      'README.md': enc.encode('# ok'),
      'collector/client.py': enc.encode('x = 1'),
      'collector/cli.py': enc.encode('x = 1'),
      '.venv/bin/python.py': enc.encode('x = 1'),
    })
  );
  assert.equal(venvRes.ok, false);
  assert.equal(venvRes.code, 'FORBIDDEN_PATH');

  // Mismatched project identity rejected
  const idRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({
      'README.md': enc.encode('# ok'),
      'collector/client.py': enc.encode('x = 1'),
      'collector/cli.py': enc.encode('x = 1'),
      'project-submission.json': enc.encode(
        JSON.stringify({ projectId: 'other-project', projectVersion: project.version })
      ),
    })
  );
  assert.equal(idRes.ok, false);
  assert.equal(idRes.code, 'PROJECT_IDENTITY_MISMATCH');

  // Missing required file rejected
  const missRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({ 'README.md': enc.encode('# ok') })
  );
  assert.equal(missRes.ok, false);
  assert.equal(missRes.code, 'MISSING_REQUIRED_FILE');
  assert.equal(missRes.missingRequiredFiles.includes('collector/client.py'), true);
});

test('6. Competency evidence & Pack progression aggregation', () => {
  const compRes = loadCompetenciesFromFile(
    path.join(ROOT, 'content/competencies/competencies.json')
  );
  const pyProjRes = loadProjectFromFile(
    path.join(ROOT, 'content/projects/personal-data-collector.json')
  );
  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  const packRes = loadPackFromDirectory(
    path.join(ROOT, 'content/packs/programming-foundations')
  );
  assert.equal(compRes.ok && pyProjRes.ok && pyBook.ok && packRes.ok, true);
  if (!compRes.ok || !pyProjRes.ok || !pyBook.ok || !packRes.ok) return;

  const httpComp = compRes.registry.competencies.find(
    (c) => c.id === 'comp-py-http-cli-engineering'
  )!;
  assert.equal(auditCompetencyLifecycle(httpComp).valid, true);

  const state = createInitialLearnerState();
  state.lessonProgress['pyf-21-http-web-apis'] = {
    lessonId: 'pyf-21-http-web-apis',
    status: 'in_progress',
    experimentRun: false,
    visualizationExplored: false,
    completedSections: ['A', 'B'],
    practiceResults: {},
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: '2026-12-16T00:00:00.000Z',
  };

  const notAchieved = evaluateCompetencyAttainment({
    competency: httpComp,
    learnerState: state,
    installedBooks: [{ manifest: pyBook.book.manifest, chapters: pyBook.book.chapters }],
    projects: [pyProjRes.project],
    projectSubmissions: [],
  });
  assert.equal(notAchieved.status, 'not-started');

  const sub: SubmissionRecord = {
    submissionId: 'sub-1',
    targetKey: 'project:personal-data-collector',
    attemptNumber: 1,
    answer: '3 file(s) submitted',
    passed: true,
    feedback: 'Validated',
    hintsUsed: 0,
    submittedAt: '2026-12-16T00:00:00.000Z',
    filesSnapshot: [{ relativePath: 'README.md', content: '# ok' }],
  };

  const achieved = evaluateCompetencyAttainment({
    competency: httpComp,
    learnerState: state,
    installedBooks: [{ manifest: pyBook.book.manifest, chapters: pyBook.book.chapters }],
    projects: [pyProjRes.project],
    projectSubmissions: [sub],
  });
  assert.equal(achieved.status, 'achieved');
  assert.equal(achieved.evidence.some((e) => e.kind === 'project-submission'), true);

  const summary = buildPackProgressionSummary({
    pack: packRes.bundle.pack,
    installedBooks: [{ manifest: pyBook.book.manifest, chapters: pyBook.book.chapters }],
    catalogBookLifecycles: {
      python: 'published',
      linux: 'published',
      git: 'proposed',
      networking: 'proposed',
    },
    competencies: compRes.registry.competencies,
    projects: [pyProjRes.project],
    learnerState: state,
    projectSubmissions: [sub],
  });
  assert.equal(summary.isExpanding, true);
  assert.deepEqual(summary.installedBookIds, ['python']);
  assert.deepEqual(summary.upcomingProposedBookIds, ['git', 'cs', 'networking']);
  assert.equal(summary.achievedCompetencyCount, 1);
});

test('7. Existing Python (21ch) and Linux (12ch) compatibility & catalog routes', () => {
  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  const linBook = loadBookFromDirectory(
    path.join(ROOT, 'content/books/linux-engineering-fundamentals')
  );
  assert.equal(pyBook.ok && linBook.ok, true);
  if (!pyBook.ok || !linBook.ok) return;

  assert.equal(pyBook.book.chapters.length, 21);
  assert.equal(linBook.book.chapters.length, 12);
  assert.equal(auditBookLifecycle(pyBook.book, true).eligibleForPublishing, true);
  assert.equal(auditBookLifecycle(linBook.book, true).eligibleForPublishing, true);
  assert.equal(fs.existsSync(path.join(ROOT, 'content/catalog/books/python.json')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'content/catalog/books/linux.json')), true);
  assert.equal(
    fs.existsSync(path.join(ROOT, 'content/catalog/packs/programming-foundations.json')),
    true
  );
});

test('8. Legacy Python draft metadata reconciliation is safe, idempotent, and preserves learner data', async () => {
  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  assert.equal(pyBook.ok, true);
  if (!pyBook.ok) return;

  const staleRecord: InstalledBookRecord = {
    bookId: 'python',
    slug: 'python-programming',
    title: pyBook.book.manifest.title,
    contentVersion: pyBook.book.manifest.contentVersion,
    packageSchemaVersion: '1.0.0',
    librarySchemaVersion: 2,
    lifecycleStatus: 'draft',
    installedAt: '2026-12-09T00:00:00.000Z',
    updatedAt: '2026-12-09T00:00:00.000Z',
    sourceKind: 'bundled-pack',
    packId: 'programming-foundations',
    installedFromPackIds: ['programming-foundations'],
    installStatus: 'installed',
  };
  const stalePkg = {
    ...pyBook.book,
    manifest: { ...pyBook.book.manifest, lifecycleStatus: 'draft' as const },
    qualityReport: {
      ...pyBook.book.qualityReport,
      lifecycleStatus: 'draft' as const,
      pedagogicalVerification: 'pending_human_review' as const,
    },
  };

  let storedBooks: InstalledLibraryBook[] = [{ record: staleRecord, packageData: stalePkg }];
  let putCalls = 0;

  const mockIdb: LibraryIDBStore = {
    isAvailable: () => true,
    readSnapshot: async () => ({
      ok: true,
      data: { installedBooks: storedBooks, installedPacks: [], recoveredInterruptedIds: [] },
    }),
    readPrioritySnapshot: async () => ({
      ok: true,
      data: {
        priorityBook: storedBooks[0] ?? null,
        installedRecords: storedBooks.map((b) => b.record),
        installedPacks: [],
        hasPendingBooks: false,
      },
    }),
    putBookAtomic: async (record, packageData) => {
      putCalls += 1;
      storedBooks = [{ record, packageData }];
      return { ok: true, data: { record, packageData } };
    },
    putImportBundleAtomic: async () => ({ ok: true, data: { installedBookIds: [] } }),
    deleteBookAtomic: async () => ({ ok: true, data: undefined }),
    deletePackAtomic: async () => ({
      ok: true,
      data: { removedBookIds: [], preservedSharedBookIds: [] },
    }),
    getBookAsset: async () => ({ ok: true, data: null }),
    putPackRecord: async (pack) => ({ ok: true, data: pack }),
    clearAll: async () => ({ ok: true, data: undefined }),
  };

  const lib = createLocalLibraryService({ idb: mockIdb });

  // Catalog listing already sees Python as published even with stale installed record
  const catalogBefore = lib.listCatalogBooks(
    storedBooks.map((b) => b.record),
    storedBooks
  );
  assert.equal(catalogBefore.find((b) => b.bookId === 'python')?.lifecycleStatus, 'published');

  // First load reconciles metadata safely without deleting or reinstalling
  const snap1 = await lib.loadInstalledState();
  assert.equal(snap1.ok, true);
  if (!snap1.ok) return;
  assert.equal(putCalls, 1);
  assert.equal(snap1.data.installedBooks[0].record.lifecycleStatus, 'published');
  assert.equal(
    snap1.data.installedBooks[0].packageData.qualityReport.pedagogicalVerification,
    'verified'
  );
  assert.deepEqual(snap1.data.installedBooks[0].record.installedFromPackIds, [
    'programming-foundations',
  ]);

  // Second load is strictly idempotent (zero additional writes)
  const snap2 = await lib.loadInstalledState();
  assert.equal(snap2.ok, true);
  assert.equal(putCalls, 1);

  // Newer installed version (9.0.0) is never downgraded or overwritten
  storedBooks = [
    {
      record: { ...staleRecord, contentVersion: '9.0.0', lifecycleStatus: 'draft' },
      packageData: {
        ...stalePkg,
        manifest: { ...stalePkg.manifest, contentVersion: '9.0.0' },
      },
    },
  ];
  const snapNewer = await lib.loadInstalledState();
  assert.equal(snapNewer.ok, true);
  assert.equal(putCalls, 1);
  if (snapNewer.ok) {
    assert.equal(snapNewer.data.installedBooks[0].record.contentVersion, '9.0.0');
  }

  // Stale 6-chapter draft 'networking' record upgrades cleanly to published 10-chapter package
  const netBookRes = loadBookFromDirectory(
    path.join(ROOT, 'content/books/networking-fundamentals')
  );
  assert.equal(netBookRes.ok, true);
  if (!netBookRes.ok) return;
  const staleNetRecord: InstalledBookRecord = {
    bookId: 'networking',
    slug: 'networking-fundamentals',
    title: 'Course 4 — Networking Fundamentals',
    contentVersion: '1.0.0',
    packageSchemaVersion: '1.0.0',
    librarySchemaVersion: 1,
    lifecycleStatus: 'draft',
    installedAt: '2026-12-09T00:00:00.000Z',
    updatedAt: '2026-12-09T00:00:00.000Z',
    sourceKind: 'bundled-pack',
    packId: 'programming-foundations',
    installedFromPackIds: ['programming-foundations'],
    installStatus: 'installed',
  };
  const staleNetPkg = {
    ...netBookRes.book,
    manifest: { ...netBookRes.book.manifest, lifecycleStatus: 'draft' as const },
    chapters: netBookRes.book.chapters.slice(0, 6).map((ch, idx) => ({
      ...ch,
      id: `net-0${idx + 1}-ip-ports-subnetting`,
    })),
    qualityReport: {
      ...netBookRes.book.qualityReport,
      lifecycleStatus: 'draft' as const,
      pedagogicalVerification: 'pending_human_review' as const,
    },
  };
  storedBooks = [{ record: staleNetRecord, packageData: staleNetPkg }];
  const snapNet = await lib.loadInstalledState();
  assert.equal(snapNet.ok, true);
  if (snapNet.ok) {
    assert.equal(snapNet.data.installedBooks[0].record.lifecycleStatus, 'published');
    assert.equal(snapNet.data.installedBooks[0].packageData.chapters.length, 10);
    assert.equal(
      snapNet.data.installedBooks[0].packageData.chapters[0].id,
      'net-01-models-layers-encapsulation'
    );
  }
});

test('9. Project ZIP negative security tests & pendingHumanReview competency guard', () => {
  const pyProjRes = loadProjectFromFile(
    path.join(ROOT, 'content/projects/personal-data-collector.json')
  );
  const compRes = loadCompetenciesFromFile(
    path.join(ROOT, 'content/competencies/competencies.json')
  );
  const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
  assert.equal(pyProjRes.ok && compRes.ok && pyBook.ok, true);
  if (!pyProjRes.ok || !compRes.ok || !pyBook.ok) return;

  const project = pyProjRes.project;
  const enc = new TextEncoder();

  // Malformed ZIP
  const badZip = validateAndExtractProjectSubmissionZip(project, new Uint8Array([1, 2, 3, 4, 5]));
  assert.equal(badZip.ok, false);
  assert.equal(badZip.code, 'ARCHIVE_INVALID');

  // Unsupported file extension (.exe)
  const exeRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({
      'README.md': enc.encode('# ok'),
      'collector/client.py': enc.encode('x = 1'),
      'collector/cli.py': enc.encode('x = 1'),
      'payload.exe': enc.encode('MZ'),
    })
  );
  assert.equal(exeRes.ok, false);

  // Wrong projectVersion
  const verRes = validateAndExtractProjectSubmissionZip(
    project,
    zipSync({
      'README.md': enc.encode('# ok'),
      'collector/client.py': enc.encode('x = 1'),
      'collector/cli.py': enc.encode('x = 1'),
      'project-submission.json': enc.encode(
        JSON.stringify({ projectId: project.id, projectVersion: '9.9.9' })
      ),
    })
  );
  assert.equal(verRes.ok, false);
  assert.equal(verRes.code, 'PROJECT_VERSION_MISMATCH');

  // Excessive file count (> maxFileCount)
  const tooManyEntries: Record<string, Uint8Array> = {
    'README.md': enc.encode('# ok'),
    'collector/client.py': enc.encode('x = 1'),
    'collector/cli.py': enc.encode('x = 1'),
  };
  for (let i = 0; i < project.submissionRequirements.maxFileCount + 2; i++) {
    tooManyEntries[`extra_${i}.txt`] = enc.encode('hi');
  }
  const countRes = validateAndExtractProjectSubmissionZip(project, zipSync(tooManyEntries));
  assert.equal(countRes.ok, false);
  assert.equal(countRes.code, 'ARCHIVE_INVALID');

  // pendingHumanReview submission must NOT auto-award competency mastery
  const httpComp = compRes.registry.competencies.find(
    (c) => c.id === 'comp-py-http-cli-engineering'
  )!;
  const pendingSub: SubmissionRecord = {
    submissionId: 'sub-pending',
    targetKey: 'project:personal-data-collector',
    attemptNumber: 1,
    answer: 'Submitted ZIP',
    passed: true,
    pendingHumanReview: true,
    gradingMode: 'human-review',
    feedback: 'Archive validated; awaiting review',
    hintsUsed: 0,
    submittedAt: '2026-12-16T00:00:00.000Z',
  };
  const att = evaluateCompetencyAttainment({
    competency: httpComp,
    learnerState: createInitialLearnerState(),
    installedBooks: [{ manifest: pyBook.book.manifest, chapters: pyBook.book.chapters }],
    projects: [project],
    projectSubmissions: [pendingSub],
  });
  assert.equal(att.status, 'not-started');
});

test('10. Populated learner profile preservation across legacy Python metadata reconciliation', async () => {
  // Build an isolated in-memory IDBFactory supporting both Library and Workspace stores + put spy
  const databases = new Map<
    string,
    { version: number; stores: Map<string, Map<string, Record<string, unknown>>> }
  >();
  let libraryPutCalls = 0;

  const cloneValue = <T>(val: T): T => {
    if (val instanceof Uint8Array) return new Uint8Array(val) as unknown as T;
    if (Array.isArray(val)) return val.map(cloneValue) as unknown as T;
    if (val && typeof val === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val)) {
        out[k] = cloneValue(v);
      }
      return out as T;
    }
    return val;
  };

  class MockReq<T> {
    result!: T;
    error: Error | null = null;
    onsuccess: ((e: Event) => void) | null = null;
    onerror: ((e: Event) => void) | null = null;
    onupgradeneeded: ((e: IDBVersionChangeEvent) => void) | null = null;
  }

  const idbFactory = {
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
                if (!state!.stores.has(sName)) state!.stores.set(sName, new Map());
                const store = state!.stores.get(sName)!;
                const getKey = (val: Record<string, unknown>) =>
                  String(
                    val.assetKey ??
                      val.bookId ??
                      val.packId ??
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
                    const v = store.get(String(key));
                    r.result = v !== undefined ? cloneValue(v) : undefined;
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown>;
                  },
                  getAll() {
                    const r = new MockReq<unknown[]>();
                    r.result = Array.from(store.values()).map((v) => cloneValue(v));
                    queueMicrotask(() => r.onsuccess?.(new Event('success')));
                    return r as unknown as IDBRequest<unknown[]>;
                  },
                  put(val: Record<string, unknown>) {
                    const r = new MockReq<IDBValidKey>();
                    if (name.includes('library')) libraryPutCalls += 1;
                    const k = getKey(val);
                    store.set(k, cloneValue(val));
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

  // Isolated in-memory localStorage
  const origWindow = (globalThis as { window?: unknown }).window;
  const lsMap = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      get length() {
        return lsMap.size;
      },
      clear: () => lsMap.clear(),
      getItem: (k: string) => lsMap.get(k) ?? null,
      key: (i: number) => Array.from(lsMap.keys())[i] ?? null,
      removeItem: (k: string) => {
        lsMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        lsMap.set(k, v);
      },
    },
  };

  try {
    const pyBook = loadBookFromDirectory(path.join(ROOT, 'content/books/python-fundamentals'));
    assert.equal(pyBook.ok, true);
    if (!pyBook.ok) return;

    const libraryStore = createIndexedDBLibraryStore(idbFactory);
    const workspaceStore = createIndexedDBWorkspaceStore(idbFactory);
    const lib = createLocalLibraryService({ idb: libraryStore });

    // 1. Seed legacy Python v1.0.0 with stale 'draft' lifecycle + real book_assets
    const assetRelPath = 'assets/pyf-01-programs-and-interpreter.svg';
    const assetBytes = new Uint8Array(
      fs.readFileSync(path.join(ROOT, 'content/books/python-fundamentals', assetRelPath))
    );
    const staleRecord: InstalledBookRecord = {
      bookId: 'python',
      slug: 'python-programming',
      title: pyBook.book.manifest.title,
      contentVersion: '1.0.0',
      packageSchemaVersion: '1.0.0',
      librarySchemaVersion: 2,
      lifecycleStatus: 'draft',
      installedAt: '2026-12-09T00:00:00.000Z',
      updatedAt: '2026-12-09T00:00:00.000Z',
      sourceKind: 'bundled-pack',
      packId: 'programming-foundations',
      installedFromPackIds: ['programming-foundations'],
      installStatus: 'installed',
    };
    const stalePkg = {
      ...pyBook.book,
      manifest: { ...pyBook.book.manifest, lifecycleStatus: 'draft' as const },
      qualityReport: {
        ...pyBook.book.qualityReport,
        lifecycleStatus: 'draft' as const,
        pedagogicalVerification: 'pending_human_review' as const,
      },
    };
    const assetRec: StoredBookAssetRecord = {
      assetKey: `python::${assetRelPath}`,
      bookId: 'python',
      relativePath: assetRelPath,
      mimeType: 'image/svg+xml',
      data: assetBytes,
      storedAt: '2026-12-09T00:00:00.000Z',
    };
    const seedBookRes = await libraryStore.putBookAtomic(staleRecord, stalePkg, {
      assets: [assetRec],
    });
    assert.equal(seedBookRes.ok, true);

    // 2. Seed learner progress & capstone milestones in localStorage
    const learner = createInitialLearnerState('dark');
    learner.lessonProgress['pyf-01-programs-and-interpreter'] = {
      lessonId: 'pyf-01-programs-and-interpreter',
      status: 'mastered',
      experimentRun: true,
      visualizationExplored: true,
      completedSections: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
      practiceResults: {
        'pyf-01-ex-1': {
          attempts: 1,
          solved: true,
          hintsUsed: 0,
          lastUpdatedAt: '2026-12-10T10:00:00.000Z',
        },
      },
      assessmentResults: {},
      masteryChallengePassed: true,
      lastVisitedAt: '2026-12-10T10:00:00.000Z',
      masteredAt: '2026-12-10T10:05:00.000Z',
    };
    learner.capstoneMilestones['m1'] = {
      completed: true,
      checkedCriteria: ['0', '1', '2'],
      code: 'TARGET_SCHEMA = {"city": {"type": "str", "required": True}}\n',
      updatedAt: '2026-12-10T10:10:00.000Z',
    };
    const saveRes = saveLearnerStateSafe(learner);
    assert.equal(saveRes.ok, true);

    // 3. Seed workspace files, drafts, execution history, and multiple project submissions
    const capWsId = buildCapstoneWorkspaceId('m1');
    await workspaceStore.ensureWorkspace({
      workspaceId: capWsId,
      kind: 'capstone-milestone',
      title: 'Capstone M1',
      entryFile: 'm1_api_spec.py',
      starterContent: 'print("starter")',
      bookId: 'python',
      milestoneId: 'm1',
    });
    await workspaceStore.saveWorkspaceFile({
      workspaceId: capWsId,
      relativePath: 'm1_api_spec.py',
      content: 'print("learner-edited-code")\n',
      forceOverwrite: true,
    });
    const exDraftId = buildExerciseDraftId('exercise', 'pyf-01-programs-and-interpreter', 'pyf-01-ex-2');
    await workspaceStore.saveDraft({
      draftId: exDraftId,
      scope: 'exercise',
      content: 'x = 42  # unsaved draft',
      bookId: 'python',
      lessonId: 'pyf-01-programs-and-interpreter',
      exerciseId: 'pyf-01-ex-2',
      forceOverwrite: true,
    });
    await workspaceStore.recordExecution({
      targetKey: buildExerciseTargetKey('pyf-01-programs-and-interpreter', 'pyf-01-ex-1'),
      runtime: 'pyodide',
      stdout: 'HELLO_WORLD\n',
      stderr: '',
      testsPassed: true,
      testError: null,
      durationMs: 42,
    });
    const projTarget = buildProjectTargetKey('personal-data-collector');
    await workspaceStore.recordSubmission({
      targetKey: projTarget,
      answer: 'Attempt 1',
      passed: true,
      pendingHumanReview: true,
      gradingMode: 'human-review',
      feedback: 'Validated v1',
      hintsUsed: 0,
      filesSnapshot: [{ relativePath: 'README.md', content: '# v1' }],
    });
    await workspaceStore.recordSubmission({
      targetKey: projTarget,
      answer: 'Attempt 2',
      passed: true,
      pendingHumanReview: true,
      gradingMode: 'human-review',
      feedback: 'Validated v2',
      hintsUsed: 0,
      filesSnapshot: [{ relativePath: 'README.md', content: '# v2' }],
    });

    // 4. Capture complete before-state snapshots
    const beforeAsset = await libraryStore.getBookAsset('python', assetRelPath);
    const beforeLearner = loadLearnerStateWithRecovery().state;
    const beforeWs = await workspaceStore.getWorkspaceWithFiles(capWsId);
    const beforeDraft = await workspaceStore.getDraft(exDraftId);
    const beforeExecs = await workspaceStore.getExecutionsForTarget(
      buildExerciseTargetKey('pyf-01-programs-and-interpreter', 'pyf-01-ex-1')
    );
    const beforeSubs = await workspaceStore.getSubmissionsForTarget(projTarget);

    // 5. Run production reconciliation via loadInstalledState() (Run 1)
    const putsBeforeReconcile = libraryPutCalls;
    const snap1 = await lib.loadInstalledState();
    assert.equal(snap1.ok, true);
    if (!snap1.ok) return;
    assert.ok(libraryPutCalls > putsBeforeReconcile, 'Reconciliation should write updated metadata once');
    const putsAfterRun1 = libraryPutCalls;

    // Verify metadata promoted while version & pack ownership remain intact
    assert.equal(snap1.data.installedBooks.length, 1);
    const rec1 = snap1.data.installedBooks[0].record;
    assert.equal(rec1.lifecycleStatus, 'published');
    assert.equal(rec1.contentVersion, '1.0.0');
    assert.deepEqual(rec1.installedFromPackIds, ['programming-foundations']);
    assert.equal(
      snap1.data.installedBooks[0].packageData.qualityReport.pedagogicalVerification,
      'verified'
    );

    // Verify every learner-data & asset category matches before-state
    const afterAsset = await libraryStore.getBookAsset('python', assetRelPath);
    assert.equal(afterAsset.ok && beforeAsset.ok, true);
    if (afterAsset.ok && beforeAsset.ok) {
      assert.deepEqual(afterAsset.data?.data, beforeAsset.data?.data);
    }

    const afterLearner = loadLearnerStateWithRecovery().state;
    assert.deepEqual(afterLearner.lessonProgress, beforeLearner.lessonProgress);
    assert.deepEqual(afterLearner.capstoneMilestones, beforeLearner.capstoneMilestones);

    const afterWs = await workspaceStore.getWorkspaceWithFiles(capWsId);
    assert.deepEqual(afterWs, beforeWs);

    const afterDraft = await workspaceStore.getDraft(exDraftId);
    assert.deepEqual(afterDraft, beforeDraft);

    const afterExecs = await workspaceStore.getExecutionsForTarget(
      buildExerciseTargetKey('pyf-01-programs-and-interpreter', 'pyf-01-ex-1')
    );
    assert.deepEqual(afterExecs, beforeExecs);

    const afterSubs = await workspaceStore.getSubmissionsForTarget(projTarget);
    assert.deepEqual(afterSubs, beforeSubs);
    assert.equal(afterSubs.ok && afterSubs.data.length, 2);

    // 6. Run reconciliation a second time -> strictly idempotent (zero additional writes)
    const snap2 = await lib.loadInstalledState();
    assert.equal(snap2.ok, true);
    assert.equal(libraryPutCalls, putsAfterRun1, 'Second reconciliation must perform zero writes');
    assert.deepEqual(loadLearnerStateWithRecovery().state.lessonProgress, beforeLearner.lessonProgress);
  } finally {
    (globalThis as { window?: unknown }).window = origWindow;
  }
});

test('12. Interactive Getting Started tutorial persistence, step navigation, and non-interference', () => {
  const origWindow = (globalThis as { window?: unknown }).window;
  const lsMap = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    dispatchEvent: () => true,
    localStorage: {
      get length() {
        return lsMap.size;
      },
      clear: () => lsMap.clear(),
      getItem: (k: string) => lsMap.get(k) ?? null,
      key: (i: number) => Array.from(lsMap.keys())[i] ?? null,
      removeItem: (k: string) => {
        lsMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        lsMap.set(k, v);
      },
    },
  };

  try {
    assert.equal(QUICK_TOUR_STEPS.length, 6);
    assert.equal(FULL_GUIDE_CHAPTERS.length, 7);

    const init = loadTutorialState();
    assert.equal(init.welcomeDismissed, false);
    assert.equal(init.tourActive, false);
    assert.equal(init.tourCompleted, false);

    // Dismiss welcome prompt -> survives reload
    dismissWelcomePrompt();
    assert.equal(loadTutorialState().welcomeDismissed, true);

    // Start tour & advance to step 3 -> survives reload
    startQuickTour();
    setQuickTourStep(2);
    const reloaded = loadTutorialState();
    assert.equal(reloaded.tourActive, true);
    assert.equal(reloaded.currentStepIndex, 2);

    // Skip & restart -> restarts cleanly without touching learnerStore
    skipQuickTour();
    assert.equal(loadTutorialState().tourActive, false);
    startQuickTour();
    setQuickTourStep(5);
    completeQuickTour();
    const done = loadTutorialState();
    assert.equal(done.tourActive, false);
    assert.equal(done.tourCompleted, true);
  } finally {
    (globalThis as { window?: unknown }).window = origWindow;
  }
});

test('11. 5-day local storage reminder triggers 5 days after first book start and snoozes for 5 days', () => {
  const origWindow = (globalThis as { window?: unknown }).window;
  const lsMap = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      get length() {
        return lsMap.size;
      },
      clear: () => lsMap.clear(),
      getItem: (k: string) => lsMap.get(k) ?? null,
      key: (i: number) => Array.from(lsMap.keys())[i] ?? null,
      removeItem: (k: string) => {
        lsMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        lsMap.set(k, v);
      },
    },
  };

  try {
    const t0 = 1_700_000_000_000;
    assert.equal(shouldShowFiveDayStorageReminder(t0), false);

    recordFirstBookStartedIfNeeded(true, t0);
    // Calling again later never overwrites original start timestamp
    recordFirstBookStartedIfNeeded(true, t0 + 2 * 24 * 60 * 60 * 1000);

    assert.equal(shouldShowFiveDayStorageReminder(t0 + FIVE_DAYS_MS - 1000), false);
    assert.equal(shouldShowFiveDayStorageReminder(t0 + FIVE_DAYS_MS), true);

    dismissFiveDayStorageReminder(t0 + FIVE_DAYS_MS);
    assert.equal(shouldShowFiveDayStorageReminder(t0 + FIVE_DAYS_MS + 1000), false);
    assert.equal(shouldShowFiveDayStorageReminder(t0 + 2 * FIVE_DAYS_MS), true);
  } finally {
    (globalThis as { window?: unknown }).window = origWindow;
  }
});

test('12. Interactive Getting Started tutorial persistence, step navigation, and non-interference', () => {
  const origWindow = (globalThis as { window?: unknown }).window;
  const lsMap = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    dispatchEvent: () => true,
    localStorage: {
      get length() {
        return lsMap.size;
      },
      clear: () => lsMap.clear(),
      getItem: (k: string) => lsMap.get(k) ?? null,
      key: (i: number) => Array.from(lsMap.keys())[i] ?? null,
      removeItem: (k: string) => {
        lsMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        lsMap.set(k, v);
      },
    },
  };

  try {
    assert.equal(QUICK_TOUR_STEPS.length, 6);
    assert.equal(FULL_GUIDE_CHAPTERS.length, 7);

    const init = loadTutorialState();
    assert.equal(init.welcomeDismissed, false);
    assert.equal(init.tourActive, false);
    assert.equal(init.tourCompleted, false);

    // Dismiss welcome prompt -> survives reload
    dismissWelcomePrompt();
    assert.equal(loadTutorialState().welcomeDismissed, true);

    // Start tour & advance to step 3 -> survives reload
    startQuickTour();
    setQuickTourStep(2);
    const reloaded = loadTutorialState();
    assert.equal(reloaded.tourActive, true);
    assert.equal(reloaded.currentStepIndex, 2);

    // Skip & restart -> restarts cleanly without touching learnerStore
    skipQuickTour();
    assert.equal(loadTutorialState().tourActive, false);
    startQuickTour();
    setQuickTourStep(5);
    completeQuickTour();
    const done = loadTutorialState();
    assert.equal(done.tourActive, false);
    assert.equal(done.tourCompleted, true);
  } finally {
    (globalThis as { window?: unknown }).window = origWindow;
  }
});
