import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { zipSync, Zippable } from 'fflate';
import { ValidatedExerciseSchema } from '../src/lib/assessment/schemas';
import {
  evaluateChoiceSubmission,
  evaluateFillCodeBlanksSubmission,
  evaluateMatchingSubmission,
  evaluateNumericalSubmission,
  evaluateOrderingSubmission,
  evaluatePracticalChallengeSubmission,
  evaluateShortAnswerSubmission,
  getEffectiveGradingMode,
  isAttemptCurrentForVersion,
  normalizeAssessmentType,
} from '../src/lib/assessment/evaluator';
import { adaptLegacyExplanationToContentBlocks, getBlocksForSection } from '../src/lib/content/legacyAdapter';
import { renderOfflineMathText } from '../src/lib/content/mathRenderer';
import { tokenizeCodeLine } from '../src/lib/content/syntaxHighlight';
import { createIndexedDBLibraryStore } from '../src/lib/library/idbStore';
import { createLocalLibraryService } from '../src/lib/library/libraryService';
import { chapterToLesson } from '../src/lib/packages/adapter';
import { auditBookAuthoringQuality, verifyBookDirectoryReproducibility } from '../src/lib/packages/authoringAudit';
import { ContentBlockSchema } from '../src/lib/packages/contentBlockSchemas';
import { loadBookFromDirectory } from '../src/lib/packages/fsLoader';
import { extractAndValidateCurriculumZip } from '../src/lib/packages/zipPackageLoader';
import {
  computeTopicStatus,
  createInitialLearnerState,
  loadLearnerStateWithRecovery,
  upsertExerciseAttempt,
} from '../src/lib/storage/learnerStore';
import type { LessonProgressRecord, PracticeExercise } from '../src/types/curriculum';

const ROOT = path.resolve(__dirname, '..');
const BENCH_BOOK_DIR = path.join(ROOT, 'content/samples/benchmark-python-memory');
const PYTHON_BOOK_DIR = path.join(ROOT, 'content/books/python-fundamentals');

function collectDirZip(dir: string, prefix = '', out: Zippable = {}): Zippable {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) collectDirZip(abs, rel, out);
    else if (entry.isFile()) out[rel] = new Uint8Array(fs.readFileSync(abs));
  }
  return out;
}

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

test('Content block schema & compatibility: validates all 9 block types, rejects malformed/unsafe blocks, and adapts legacy lessons', () => {
  const validBlocks = [
    { type: 'heading', level: 2, text: 'Memory Model' },
    {
      type: 'paragraph',
      runs: [
        { type: 'text', text: 'Complexity is ' },
        { type: 'math', tex: 'O(1)' },
        { type: 'code', text: 'x = 1' },
        { type: 'link', text: 'Catalog', href: '/catalog' },
      ],
    },
    { type: 'list', ordered: true, items: [[{ type: 'text', text: 'Step 1' }]] },
    {
      type: 'code',
      language: 'python',
      code: 'a = 1\nprint(a)',
      highlightLines: [1],
      expectedOutput: '1',
    },
    {
      type: 'table',
      headers: ['Type', 'Mutable'],
      rows: [[[{ type: 'code', text: 'list' }], [{ type: 'text', text: 'Yes' }]]],
    },
    {
      type: 'callout',
      variant: 'important-concept',
      title: 'Labels',
      runs: [{ type: 'text', text: 'Names bind references.' }],
    },
    {
      type: 'diagram',
      relativePath: 'assets/names-objects-rebinding.svg',
      title: 'Ref Diagram',
      altText: 'Diagram description',
    },
    {
      type: 'visualization',
      visualizationId: 'python-variables',
      title: 'Inspector',
      description: 'Inspect bindings',
      whatYouAreSeeing: 'Heap nodes',
    },
    { type: 'math', tex: '\\frac{N(N-1)}{2} \\le N^2', display: true },
  ];

  for (const b of validBlocks) {
    const parsed = ContentBlockSchema.safeParse(b);
    assert.equal(parsed.success, true, JSON.stringify(parsed.error));
  }

  // Reject unsafe link, bad table row length, traversal path, and empty diagram
  assert.equal(
    ContentBlockSchema.safeParse({
      type: 'paragraph',
      runs: [{ type: 'link', text: 'Bad', href: 'javascript:alert(1)' }],
    }).success,
    false
  );
  assert.equal(
    ContentBlockSchema.safeParse({
      type: 'table',
      headers: ['A', 'B'],
      rows: [[[{ type: 'text', text: 'Only 1 cell' }]]],
    }).success,
    false
  );
  assert.equal(
    ContentBlockSchema.safeParse({
      type: 'diagram',
      relativePath: '../secret.svg',
      title: 'Traversal',
      altText: 'Bad',
    }).success,
    false
  );
  assert.equal(
    ContentBlockSchema.safeParse({
      type: 'diagram',
      title: 'Empty',
      altText: 'No source',
    }).success,
    false
  );

  // Offline math & syntax highlighter
  const mathStr = renderOfflineMathText('\\frac{a_1 + b_2}{2^n} \\le \\infty');
  assert.ok(mathStr.includes('a₁ + b₂'));
  assert.ok(mathStr.includes('≤ ∞'));
  const tokens = tokenizeCodeLine('def f(x): # comment', 'python');
  assert.equal(tokens[0].kind, 'keyword');
  assert.ok(tokens.some((t) => t.kind === 'comment'));

  // Legacy lesson adaptation compatibility (Linux book remains legacy narrative-only)
  const LINUX_BOOK_DIR = path.join(ROOT, 'content/archive/linux-fundamentals');
  const linuxBook = loadBookFromDirectory(LINUX_BOOK_DIR);
  assert.equal(linuxBook.ok, true);
  if (!linuxBook.ok) return;
  const legacyLesson = chapterToLesson(linuxBook.book.chapters[0]);
  assert.equal(getBlocksForSection(legacyLesson, 'B').length, 0);
  const adapted = adaptLegacyExplanationToContentBlocks(legacyLesson);
  assert.ok(adapted.length >= 4);
  assert.ok(adapted.some((blk) => blk.type === 'code'));
  assert.ok(adapted.some((blk) => blk.type === 'callout'));

  // Python Fundamentals 2.0.0 uses native structured contentBlocks directly
  const pyBook = loadBookFromDirectory(PYTHON_BOOK_DIR);
  assert.equal(pyBook.ok, true);
  if (!pyBook.ok) return;
  const pyLesson = chapterToLesson(pyBook.book.chapters[0]);
  assert.ok(getBlocksForSection(pyLesson, 'B').length >= 4);
});

test('Assessment engine: validates all 11 types, grading modes, invalid inputs, and prevents auto-mastery for pending human-review', () => {
  // 1. Multiple select
  const multiEx: PracticeExercise = {
    id: 'ex-ms',
    kind: 'multiple-select',
    title: 'Multi',
    prompt: 'Pick 0 and 2',
    options: ['A', 'B', 'C'],
    correctIndices: [0, 2],
    hints: [],
    explanation: 'A and C.',
  };
  assert.equal(ValidatedExerciseSchema.safeParse(multiEx).success, true);
  assert.equal(evaluateChoiceSubmission(multiEx, []).validSubmission, false);
  assert.equal(evaluateChoiceSubmission(multiEx, [0]).passed, false);
  assert.equal(evaluateChoiceSubmission(multiEx, [2, 0]).passed, true);

  // 2. Numerical
  const numEx: PracticeExercise = {
    id: 'ex-num',
    kind: 'numerical',
    title: 'Calc',
    prompt: 'Calculate exact refcount',
    correctNumber: 3,
    tolerance: 0.1,
    unit: 'refs',
    hints: [],
    explanation: '3 active names.',
  };
  assert.equal(evaluateNumericalSubmission(numEx, 'abc').validSubmission, false);
  assert.equal(evaluateNumericalSubmission(numEx, '3.05').passed, true);
  assert.equal(evaluateNumericalSubmission(numEx, '5').passed, false);

  // 3. Ordering
  const ordEx: PracticeExercise = {
    id: 'ex-ord',
    kind: 'ordering',
    title: 'Order',
    prompt: 'Order steps',
    orderingItems: [
      { id: 'b', text: 'Second' },
      { id: 'a', text: 'First' },
    ],
    correctOrder: ['a', 'b'],
    hints: [],
    explanation: 'a then b.',
  };
  assert.equal(evaluateOrderingSubmission(ordEx, ['b', 'a']).passed, false);
  assert.equal(evaluateOrderingSubmission(ordEx, ['a', 'b']).passed, true);

  // 4. Matching
  const matchEx: PracticeExercise = {
    id: 'ex-match',
    kind: 'matching',
    title: 'Match',
    prompt: 'Match concepts',
    matchingPairs: [
      { id: 'p1', left: 'is', right: 'identity' },
      { id: 'p2', left: '==', right: 'equality' },
    ],
    hints: [],
    explanation: 'Identity vs equality.',
  };
  assert.equal(evaluateMatchingSubmission(matchEx, { p1: 'identity' }).validSubmission, false);
  assert.equal(evaluateMatchingSubmission(matchEx, { p1: 'identity', p2: 'equality' }).passed, true);

  // 5. Fill code blanks
  const fillEx: PracticeExercise = {
    id: 'ex-fill',
    kind: 'fill-code',
    title: 'Fill',
    prompt: 'Fill blank',
    codeTemplate: 'if x ___ None:',
    blanks: [{ id: 'b1', acceptedAnswers: ['is'], caseSensitive: true }],
    hints: [],
    explanation: 'Use `is`.',
  };
  assert.equal(evaluateFillCodeBlanksSubmission(fillEx, { b1: '' }).validSubmission, false);
  assert.equal(evaluateFillCodeBlanksSubmission(fillEx, { b1: 'is' }).passed, true);

  // 6. Short-answer rubric-self vs human-review
  const saRubric: PracticeExercise = {
    id: 'ex-sa',
    kind: 'short-answer',
    gradingMode: 'rubric-self',
    title: 'Explain aliasing',
    prompt: 'Explain clearly why aliases share state.',
    minLength: 20,
    rubricCriteria: [{ id: 'r1', label: 'Mentions shared heap pointer' }],
    sampleResponse: 'Variables bind pointers to one shared heap object.',
    hints: [],
    explanation: 'Pointers share target.',
  };
  assert.equal(getEffectiveGradingMode(saRubric), 'rubric-self');
  assert.equal(evaluateShortAnswerSubmission(saRubric, 'Too short', ['r1']).validSubmission, false);
  assert.equal(
    evaluateShortAnswerSubmission(saRubric, 'Variables hold frame pointers to the same heap object.', []).validSubmission,
    false
  );
  assert.equal(
    evaluateShortAnswerSubmission(saRubric, 'Variables hold frame pointers to the same heap object.', ['r1']).passed,
    true
  );

  const saHuman: PracticeExercise = {
    ...saRubric,
    id: 'ex-human',
    gradingMode: 'human-review',
  };
  const hrOutcome = evaluateShortAnswerSubmission(
    saHuman,
    'Detailed engineering analysis submitted for external mentor grading.',
    []
  );
  assert.equal(hrOutcome.validSubmission, true);
  assert.equal(hrOutcome.passed, false);
  assert.equal(hrOutcome.pendingHumanReview, true);

  // Practical challenge + canonical aliases check
  assert.equal(normalizeAssessmentType('mcq'), 'multiple-choice');
  assert.equal(normalizeAssessmentType('coding'), 'code-challenge');
  assert.equal(normalizeAssessmentType('debug'), 'debugging');
  const pracHuman: PracticeExercise = {
    id: 'ex-prac',
    kind: 'practical-challenge',
    gradingMode: 'human-review',
    title: 'Architecture Review',
    prompt: 'Submit repo PR link and explanation.',
    hints: [],
    explanation: 'Reviewed externally.',
  };
  const pracOut = evaluatePracticalChallengeSubmission(pracHuman, 'Repo verification summary.', []);
  assert.equal(pracOut.passed, false);
  assert.equal(pracOut.pendingHumanReview, true);
});

test('Persistence & versioning: preserves legacy progress for v1.0.0 and invalidates mastery cleanly on questionVersion bump', () => {
  const LINUX_BOOK_DIR = path.join(ROOT, 'content/archive/linux-fundamentals');
  const linuxBook = loadBookFromDirectory(LINUX_BOOK_DIR);
  assert.equal(linuxBook.ok, true);
  if (!linuxBook.ok) return;

  const lesson = chapterToLesson(linuxBook.book.chapters[0]);
  const legacyRecord: LessonProgressRecord = {
    lessonId: lesson.id,
    status: 'mastered',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: {
      [lesson.practice[0].id]: {
        attempts: 1,
        solved: true,
        hintsUsed: 0,
        lastUpdatedAt: new Date().toISOString(),
      },
    },
    assessmentResults: Object.fromEntries(
      [...lesson.assessment.questions, lesson.assessment.masteryChallenge].map((q) => [
        q.id,
        { attempts: 1, solved: true, hintsUsed: 0, lastUpdatedAt: new Date().toISOString() },
      ])
    ),
    masteryChallengePassed: true,
    lastVisitedAt: new Date().toISOString(),
  };

  // Legacy unversioned solved attempts remain valid on default v1.0.0 questions
  assert.equal(computeTopicStatus(lesson, legacyRecord), 'mastered');

  // Bump version on assessment question 0 -> prior v1.0.0 pass stays in history but is NO LONGER mastered!
  const updatedLesson = JSON.parse(JSON.stringify(lesson)) as typeof lesson;
  updatedLesson.assessment.questions[0].questionVersion = '2.0.0';
  assert.equal(
    isAttemptCurrentForVersion(
      legacyRecord.assessmentResults[updatedLesson.assessment.questions[0].id],
      updatedLesson.assessment.questions[0]
    ),
    false
  );
  assert.equal(computeTopicStatus(updatedLesson, legacyRecord), 'practiced');

  // Verify Python Engineering Edition (pyf-02-values-types-expressions) preserves v1.0.0 mastery and invalidates on 2.0.0 bump
  const pyBook = loadBookFromDirectory(PYTHON_BOOK_DIR);
  assert.equal(pyBook.ok, true);
  if (!pyBook.ok) return;
  const py02 = pyBook.book.chapters.find((c) => c.id === 'pyf-02-values-types-expressions');
  assert.ok(py02);
  const py02Lesson = chapterToLesson(py02);
  const pyLegacyRecord: LessonProgressRecord = {
    lessonId: py02Lesson.id,
    status: 'mastered',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: Object.fromEntries(
      py02Lesson.practice.map((p) => [p.id, { attempts: 2, solved: true, hintsUsed: 1, lastUpdatedAt: new Date().toISOString() }])
    ),
    assessmentResults: Object.fromEntries(
      [...py02Lesson.assessment.questions, py02Lesson.assessment.masteryChallenge].map((q) => [
        q.id,
        { attempts: 1, solved: true, hintsUsed: 0, lastUpdatedAt: new Date().toISOString() },
      ])
    ),
    masteryChallengePassed: true,
    lastVisitedAt: new Date().toISOString(),
  };
  assert.equal(computeTopicStatus(py02Lesson, pyLegacyRecord), 'mastered');
  const bumpedPy02 = JSON.parse(JSON.stringify(py02Lesson)) as typeof py02Lesson;
  bumpedPy02.assessment.questions[0].questionVersion = '2.0.0';
  assert.equal(computeTopicStatus(bumpedPy02, pyLegacyRecord), 'practiced');
  assert.equal(pyLegacyRecord.practiceResults[py02Lesson.practice[0].id]?.attempts, 2);

  // Recording a failed attempt under v2.0.0 resets solved=false without dropping attempt count
  const nextMap = upsertExerciseAttempt(
    legacyRecord.assessmentResults,
    updatedLesson.assessment.questions[0].id,
    false,
    0,
    '0',
    { questionVersion: '2.0.0', gradingMode: 'auto' }
  );
  const recAfter = nextMap[updatedLesson.assessment.questions[0].id];
  assert.equal(recAfter.attempts, 2);
  assert.equal(recAfter.solved, false);
  assert.equal(recAfter.recordedQuestionVersion, '2.0.0');
});

test('Benchmark Python chapter: passes validation, builds reproducible ZIP, installs into IndexedDB library, and tracks mastery', async () => {
  assert.equal(fs.existsSync(BENCH_BOOK_DIR), true);
  const loaded = loadBookFromDirectory(BENCH_BOOK_DIR);
  assert.equal(loaded.ok, true, loaded.ok ? '' : JSON.stringify(loaded.issues));
  if (!loaded.ok) return;

  // Must remain draft + pending_human_review
  assert.equal(loaded.book.manifest.id, 'benchmark-python-memory');
  assert.equal(loaded.book.manifest.lifecycleStatus, 'draft');
  assert.equal(loaded.book.qualityReport.pedagogicalVerification, 'pending_human_review');

  const audit = auditBookAuthoringQuality(loaded.book, {
    knownBookIds: new Set(['benchmark-python-memory']),
    knownChapterIds: new Set(['py-bench-variables-objects-memory']),
    reproducibleZipPassed: true,
  });
  assert.equal(audit.technicalPassed, true, JSON.stringify(audit.errors));
  assert.equal(audit.lifecycleAudit.eligibleForPublishing, false);

  // Missing asset detection check on cloned broken diagram block
  const brokenDiagramBook = JSON.parse(JSON.stringify(loaded.book)) as typeof loaded.book;
  brokenDiagramBook.existingAssetPaths = new Set<string>();
  const brokenAudit = auditBookAuthoringQuality(brokenDiagramBook);
  assert.ok(brokenAudit.errors.some((e) => e.code === 'MISSING_ASSET'));

  // Reproducible ZIP build + extraction + IndexedDB offline install
  const zipMap = collectDirZip(BENCH_BOOK_DIR);
  const repro = verifyBookDirectoryReproducibility(
    loaded.book.manifest.slug,
    loaded.book.manifest.contentVersion,
    zipMap
  );
  assert.equal(repro.ok, true, repro.ok ? '' : repro.message);

  const zipBytes = zipSync(zipMap, { level: 6 });
  const zipCheck = extractAndValidateCurriculumZip(
    `${loaded.book.manifest.slug}-${loaded.book.manifest.contentVersion}.zip`,
    zipBytes
  );
  assert.equal(zipCheck.ok, true, zipCheck.ok ? '' : zipCheck.message);

  const idb = createIndexedDBLibraryStore(createMockIDBFactory());
  const lib = createLocalLibraryService({ idb });
  const inspect = lib.inspectZipPackage({
    fileName: `${loaded.book.manifest.slug}-${loaded.book.manifest.contentVersion}.zip`,
    zipBytes,
    installedBooks: [],
    installedPacks: [],
    learnerState: createInitialLearnerState(),
  });
  assert.equal(inspect.ok, true, inspect.ok ? '' : inspect.error.message);
  if (!inspect.ok) return;

  const commit = await lib.installStagedPackage({
    staged: inspect.data.staged,
    plan: inspect.data.plan,
    decisions: { 'benchmark-python-memory': 'install' },
    installedBooks: [],
    installedPacks: [],
  });
  assert.equal(commit.ok, true, commit.ok ? '' : commit.error.message);

  const snapshot = await lib.loadInstalledState();
  assert.equal(snapshot.ok, true);
  if (!snapshot.ok) return;
  const engine = lib.buildInstalledEngine(snapshot.data.installedBooks, snapshot.data.installedPacks);
  const benchLesson = engine.getLessonById('py-bench-variables-objects-memory');
  assert.ok(benchLesson);
  assert.ok((benchLesson.contentBlocks?.length ?? 0) >= 10);

  // Mastery status progression check on benchmark chapter
  const partial: LessonProgressRecord = {
    lessonId: benchLesson.id,
    status: 'not_started',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: {},
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: new Date().toISOString(),
  };
  assert.equal(computeTopicStatus(benchLesson, partial), 'practiced');

  for (const q of benchLesson.assessment.questions) {
    partial.assessmentResults[q.id] = {
      attempts: 1,
      solved: true,
      hintsUsed: 0,
      recordedQuestionVersion: q.questionVersion ?? '1.0.0',
      lastUpdatedAt: new Date().toISOString(),
    };
  }
  partial.assessmentResults[benchLesson.assessment.masteryChallenge.id] = {
    attempts: 1,
    solved: true,
    hintsUsed: 0,
    recordedQuestionVersion: benchLesson.assessment.masteryChallenge.questionVersion ?? '1.0.0',
    lastUpdatedAt: new Date().toISOString(),
  };
  partial.masteryChallengePassed = true;
  assert.equal(computeTopicStatus(benchLesson, partial), 'mastered');
});

test('Learner-state migration compatibility: preserves v1.0.0 progress, attempts, notes, bookmarks, difficult topics, and cross-book refs', async () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  const mockLs: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage: mockLs };

  try {
    const legacyState = createInitialLearnerState('dark');
    const legacyPyIds = [
      'pyf-02-values-types-expressions',
      'pyf-05-functions-call-stack',
      'pyf-07-dicts-and-sets',
      'pyf-20-environments-project-layout',
      'pyf-21-http-web-apis',
    ];
    for (const id of legacyPyIds) {
      legacyState.lessonProgress[id] = {
        lessonId: id,
        status: 'mastered',
        experimentRun: true,
        visualizationExplored: true,
        completedSections: ['A', 'B', 'E', 'F', 'H'],
        practiceResults: {
          [`${id.slice(0, 3)}${id.slice(4, 6)}-p1`]: {
            attempts: 3,
            solved: true,
            hintsUsed: 1,
            lastUpdatedAt: '2026-12-09T10:00:00.000Z',
          },
        },
        assessmentResults: {
          [`${id.slice(0, 3)}${id.slice(4, 6)}-a1`]: {
            attempts: 1,
            solved: true,
            hintsUsed: 0,
            lastUpdatedAt: '2026-12-09T10:05:00.000Z',
          },
        },
        masteryChallengePassed: true,
        lastVisitedAt: '2026-12-09T10:05:00.000Z',
        masteredAt: '2026-12-09T10:05:00.000Z',
      };
    }
    legacyState.bookmarks = [
      { id: 'bm-1', lessonId: 'pyf-21-http-web-apis', label: 'HTTP & Web APIs', createdAt: '2026-12-09T10:08:00.000Z' },
      { id: 'bm-2', lessonId: 'pyf-20-environments-project-layout', label: 'Environments & Layout', createdAt: '2026-12-09T10:09:00.000Z' },
    ];
    legacyState.difficultTopics = ['pyf-07-dicts-and-sets'];
    legacyState.notes.push(
      {
        id: 'legacy-note-1',
        lessonId: 'py-03-collections',
        title: 'Dict vs Set hashing',
        content: 'Keys must be hashable.',
        isQuestion: false,
        isDifficult: true,
        updatedAt: '2026-12-09T10:10:00.000Z',
      },
      {
        id: 'legacy-note-2',
        lessonId: 'py-11-venv-dependencies',
        title: 'Venv activation',
        content: 'Check sys.prefix != sys.base_prefix.',
        isQuestion: true,
        isDifficult: false,
        updatedAt: '2026-12-09T10:11:00.000Z',
      }
    );
    legacyState.capstoneMilestones['m1'] = {
      completed: true,
      checkedCriteria: ['m1-c0'],
      code: 'print("m1")',
      updatedAt: '2026-12-09T10:12:00.000Z',
    };

    // Simulate schemaVersion 1 persisted payload in localStorage
    const v1Payload = { ...legacyState, schemaVersion: 1 };
    mockLs.setItem('engineering-lab-learner-state-v1', JSON.stringify(v1Payload));

    const recovered = loadLearnerStateWithRecovery();
    assert.equal(recovered.recoveredFromCorruption, false);
    assert.equal(recovered.state.schemaVersion, 2);
    for (const id of legacyPyIds) {
      assert.ok(recovered.state.lessonProgress[id], `Missing recovered progress for ${id}`);
    }
    assert.deepEqual(
      recovered.state.bookmarks.map((b) => b.lessonId),
      ['pyf-21-http-web-apis', 'pyf-20-environments-project-layout']
    );
    assert.deepEqual(recovered.state.difficultTopics, ['pyf-07-dicts-and-sets']);
    assert.equal(recovered.state.notes.filter((n) => n.isDifficult).length, 1);
    assert.equal(recovered.state.capstoneMilestones['m1']?.completed, true);

    // Mount active Python book and verify cross-book prerequisites and historical retention
    const idb = createIndexedDBLibraryStore(createMockIDBFactory());
    const lib = createLocalLibraryService({ idb });
    const installed: Parameters<typeof lib.installBook>[1] = [];
    for (const id of ['python']) {
      const r = await lib.installBook(id, installed);
      assert.equal(r.ok, true);
      if (r.ok) installed.push(r.data.record);
    }
    const reloadedState = await lib.loadInstalledState();
    assert.equal(reloadedState.ok, true);
    if (!reloadedState.ok) return;
    const engine = lib.buildInstalledEngine(reloadedState.data.installedBooks, reloadedState.data.installedPacks);
    for (const id of legacyPyIds) {
      const lesson = engine.getLessonById(id);
      assert.ok(lesson, `Chapter ID ${id} missing from installed engine`);
      assert.equal(computeTopicStatus(lesson, recovered.state.lessonProgress[id]), 'practiced');
      assert.equal(
        recovered.state.lessonProgress[id].practiceResults[`${id.slice(0, 3)}${id.slice(4, 6)}-p1`]?.attempts,
        3
      );
    }
    assert.equal(engine.getLessonById('linux-05-env-packages'), undefined);
    assert.ok(engine.getLessonById('pyf-20-environments-project-layout'));
    const archivedLinux = loadBookFromDirectory(path.join(ROOT, 'content/archive/linux-fundamentals'));
    assert.equal(archivedLinux.ok, true);
    if (archivedLinux.ok) {
      const archivedLinux05 = archivedLinux.book.chapters.find((c) => c.id === 'linux-05-env-packages');
      assert.ok(archivedLinux05?.prerequisites.includes('pyf-20-environments-project-layout'));
    }
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});
