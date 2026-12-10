import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  CAPSTONE_MILESTONES as SRC_CAPSTONE,
  COURSES as SRC_COURSES,
  GLOSSARY_TERMS as SRC_GLOSSARY,
  LEARNING_PATH_WEEKS as SRC_WEEKS,
} from '../src/data/courses';
import { CS_LESSONS, WEEKLY_CS_PROBLEMS as SRC_CS_PROBLEMS } from '../src/data/lessons/cs';
import { GIT_LESSONS } from '../src/data/lessons/git';
import { LINUX_LESSONS } from '../src/data/lessons/linux';
import { NETWORKING_LESSONS } from '../src/data/lessons/networking';
import { PYTHON_FUNDAMENTALS_LESSONS } from '../src/data/lessons/python-fundamentals';
import { PYTHON_REAL_APPS_LESSONS } from '../src/data/lessons/python-real-apps';
import {
  ALL_LESSONS as ENGINE_LESSONS,
  BOOKS as ENGINE_BOOKS,
  CAPSTONE_MILESTONES as ENGINE_CAPSTONE,
  COURSES as ENGINE_COURSES,
  GLOSSARY_TERMS as ENGINE_GLOSSARY,
  LEARNING_PATH_WEEKS as ENGINE_WEEKS,
  PACKS as ENGINE_PACKS,
  WEEKLY_CS_PROBLEMS as ENGINE_CS_PROBLEMS,
} from '../src/data/curriculum';
import { createCurriculumEngine } from '../src/lib/curriculum/engine';
import { loadBookFromDirectory, loadPackFromDirectory } from '../src/lib/packages/fsLoader';
import {
  AssetReferenceSchema,
  BookManifestSchema,
  PackManifestSchema,
  migratePackageSchema,
} from '../src/lib/packages/schemas';
import { validateBookPackage, validatePackBundle } from '../src/lib/packages/validator';
import { loadLearnerStateWithRecovery } from '../src/lib/storage/learnerStore';
import { BUILTIN_PACK_BUNDLES_RAW } from '../content/generated/bundle';
import type {
  BookGlossaryFile,
  BookManifest,
  BookProjectsFile,
  BookReferencesFile,
  BookWeeklyProblemsFile,
  Chapter,
  CurriculumMap,
  PackManifest,
  QualityReport,
} from '../src/types/package';

interface TypedRawBook {
  manifest: BookManifest;
  curriculumMap: CurriculumMap;
  chapters: Chapter[];
  glossary: BookGlossaryFile;
  references: BookReferencesFile;
  qualityReport: QualityReport;
  projects?: BookProjectsFile;
  weeklyProblems?: BookWeeklyProblemsFile;
}

const ROOT = path.resolve(__dirname, '..');
const PACK_DIR = path.join(ROOT, 'content/packs/programming-foundations');
const BOOKS_DIR = path.join(ROOT, 'content/books');

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function getSampleRawBook(index = 0): TypedRawBook {
  return deepClone(BUILTIN_PACK_BUNDLES_RAW[0].books[index]) as unknown as TypedRawBook;
}

function getSampleRawPack(): PackManifest {
  return deepClone(BUILTIN_PACK_BUNDLES_RAW[0].pack) as unknown as PackManifest;
}

test('1. Valid Pack & all 5 Books load cleanly from content/ disk directory', () => {
  const packResult = loadPackFromDirectory(PACK_DIR);
  assert.equal(packResult.ok, true, `Expected valid pack, got: ${JSON.stringify(packResult)}`);
  if (!packResult.ok) return;

  assert.equal(packResult.bundle.pack.id, 'programming-foundations');
  assert.equal(packResult.bundle.pack.packageVersion, '1.0.0');
  assert.equal(packResult.bundle.books.length, 5);
  assert.deepEqual(
    packResult.bundle.books.map((b) => b.manifest.id),
    ['python', 'linux', 'git', 'networking', 'cs']
  );

  // Also test standalone validation of each of the 5 book directories
  const bookDirs = [
    'python-fundamentals',
    'linux-fundamentals',
    'git-and-github',
    'networking-fundamentals',
    'computer-science-fundamentals',
  ];
  for (const dir of bookDirs) {
    const res = loadBookFromDirectory(path.join(BOOKS_DIR, dir));
    assert.equal(res.ok, true, `Standalone load failed for ${dir}: ${JSON.stringify(res)}`);
    if (res.ok) {
      assert.equal(res.book.qualityReport.lifecycleStatus, 'draft');
      assert.equal(res.book.qualityReport.pedagogicalVerification, 'pending_human_review');
    }
  }
});

test('2. Invalid Pack manifest & missing required fields are rejected', () => {
  const badPack = PackManifestSchema.safeParse({
    schemaVersion: '1.0.0',
    id: 'broken-pack',
    // missing slug, title, description, books, etc.
  });
  assert.equal(badPack.success, false);

  const rawBook = getSampleRawBook(0) as unknown as Record<string, unknown>;
  const manifest = rawBook.manifest as Record<string, unknown>;
  delete manifest.title;
  delete manifest.modules;

  const bookRes = BookManifestSchema.safeParse(manifest);
  assert.equal(bookRes.success, false);

  const valRes = validateBookPackage(rawBook as Parameters<typeof validateBookPackage>[0]);
  assert.equal(valRes.ok, false);
  if (!valRes.ok) {
    assert.ok(valRes.issues.some((i) => i.code === 'SCHEMA_INVALID'));
  }
});

test('3. Unsupported schema versions are rejected and 0.9.x legacy manifests migrate cleanly', () => {
  const unsupportedPack = getSampleRawPack() as unknown as Record<string, unknown>;
  unsupportedPack.schemaVersion = '2.0.0';
  const badRes = PackManifestSchema.safeParse(migratePackageSchema(unsupportedPack).data);
  assert.equal(badRes.success, false);

  const valRes = validatePackBundle(unsupportedPack, deepClone(BUILTIN_PACK_BUNDLES_RAW[0].books));
  assert.equal(valRes.ok, false);
  if (!valRes.ok) {
    assert.ok(valRes.issues.some((i) => i.code === 'UNSUPPORTED_SCHEMA'));
  }

  // Verify forward migration from 0.9.2 -> 1.0.0
  const legacyPack = getSampleRawPack() as unknown as Record<string, unknown>;
  legacyPack.schemaVersion = '0.9.2';
  delete legacyPack.packageVersion;
  delete legacyPack.lifecycleStatus;
  legacyPack.version = '1.2.0';
  const migrated = migratePackageSchema(legacyPack);
  assert.equal(migrated.migratedFrom, '0.9.2');
  const parsedLegacy = PackManifestSchema.safeParse(migrated.data);
  assert.equal(parsedLegacy.success, true);
  if (parsedLegacy.success) {
    assert.equal(parsedLegacy.data.schemaVersion, '1.0.0');
    assert.equal(parsedLegacy.data.packageVersion, '1.2.0');
    assert.equal(parsedLegacy.data.lifecycleStatus, 'draft');
  }
});

test('4. Duplicate IDs (book, chapter, exercise, learning objective) are rejected', () => {
  // Duplicate book in pack
  const packDup = getSampleRawPack();
  packDup.books.push({ ...packDup.books[0], order: 6 });
  const packRes = validatePackBundle(packDup, deepClone(BUILTIN_PACK_BUNDLES_RAW[0].books));
  assert.equal(packRes.ok, false);
  if (!packRes.ok) {
    assert.ok(packRes.issues.some((i) => i.code === 'DUPLICATE_ID'));
  }

  // Duplicate chapter ID inside book
  const rawBook = getSampleRawBook(2); // git (5 chapters)
  const dupCh = deepClone(rawBook.chapters[0]);
  dupCh.order = 6;
  rawBook.chapters.push(dupCh);
  rawBook.manifest.modules[0].chapterIds.push(dupCh.id);
  const chDupRes = validateBookPackage(rawBook);
  assert.equal(chDupRes.ok, false);
  if (!chDupRes.ok) {
    assert.ok(chDupRes.issues.some((i) => i.code === 'DUPLICATE_ID'));
  }

  // Duplicate exercise ID inside chapter
  const rawBookEx = getSampleRawBook(2);
  rawBookEx.chapters[1].practice[0].id = rawBookEx.chapters[0].practice[0].id;
  const exDupRes = validateBookPackage(rawBookEx);
  assert.equal(exDupRes.ok, false);
  if (!exDupRes.ok) {
    assert.ok(exDupRes.issues.some((i) => i.code === 'DUPLICATE_ID'));
  }
});

test('5. Invalid chapter references and orphan chapters fail validation', () => {
  const rawBook = getSampleRawBook(2);
  rawBook.manifest.modules[0].chapterIds.push('nonexistent-chapter-999');
  const modRefRes = validateBookPackage(rawBook);
  assert.equal(modRefRes.ok, false);
  if (!modRefRes.ok) {
    assert.ok(modRefRes.issues.some((i) => i.code === 'INVALID_CHAPTER_REF'));
  }

  // Invalid learningPath chapter reference in pack
  const rawPack = getSampleRawPack();
  rawPack.learningPath[0].lessonIds.push('missing-chapter-id');
  const lpRes = validatePackBundle(rawPack, deepClone(BUILTIN_PACK_BUNDLES_RAW[0].books));
  assert.equal(lpRes.ok, false);
  if (!lpRes.ok) {
    assert.ok(lpRes.issues.some((i) => i.code === 'INVALID_CHAPTER_REF'));
  }
});

test('6. Broken prerequisite references & broken learning objective assessment links fail', () => {
  const rawBook = getSampleRawBook(2);
  rawBook.chapters[0].prerequisites.push('totally-nonexistent-prereq');
  const preRes = validateBookPackage(rawBook);
  assert.equal(preRes.ok, false);
  if (!preRes.ok) {
    assert.ok(preRes.issues.some((i) => i.code === 'BROKEN_PREREQUISITE'));
  }

  const rawBookObj = getSampleRawBook(2);
  rawBookObj.chapters[0].learningObjectives[0].assessedBy.push('missing-exercise-id');
  const objRes = validateBookPackage(rawBookObj);
  assert.equal(objRes.ok, false);
  if (!objRes.ok) {
    assert.ok(objRes.issues.some((i) => i.code === 'BROKEN_OBJECTIVE_LINK'));
  }
});

test('7. Missing assets on disk and unsafe absolute/traversal/URL asset paths are rejected', () => {
  const unsafePaths = [
    '/etc/passwd',
    'C:\\Windows\\system32\\cmd.exe',
    '../../secret.svg',
    'https://evil.example.com/payload.svg',
    'javascript:alert(1)',
  ];
  for (const p of unsafePaths) {
    const parsed = AssetReferenceSchema.safeParse({
      id: 'bad-asset',
      type: 'diagram',
      title: 'Bad',
      relativePath: p,
      mimeType: 'image/svg+xml',
    });
    assert.equal(parsed.success, false, `Expected unsafe asset path "${p}" to be rejected`);
  }

  // Missing asset check via existingAssetPaths inventory
  const rawBook = getSampleRawBook(0);
  const missingAssetRes = validateBookPackage({
    ...rawBook,
    existingAssetPaths: new Set(['assets/different-file.svg']),
  });
  assert.equal(missingAssetRes.ok, false);
  if (!missingAssetRes.ok) {
    assert.ok(missingAssetRes.issues.some((i) => i.code === 'MISSING_ASSET'));
  }
});

test('8. Curriculum ordering errors (gaps, duplicate order, prerequisite ordering) are rejected', () => {
  const rawBookGap = getSampleRawBook(2);
  rawBookGap.chapters[4].order = 9;
  const gapRes = validateBookPackage(rawBookGap);
  assert.equal(gapRes.ok, false);
  if (!gapRes.ok) {
    assert.ok(gapRes.issues.some((i) => i.code === 'ORDER_INVALID'));
  }

  // Prerequisite chapter ordered AFTER dependent chapter in same week
  const rawBookPrereqOrder = getSampleRawBook(2);
  // In git, git-02 (week 4, order 2) depends on git-01 (week 3, order 1).
  // Reverse: make git-01 depend on git-02
  rawBookPrereqOrder.chapters[0].prerequisites = [rawBookPrereqOrder.chapters[1].id];
  const revRes = validateBookPackage(rawBookPrereqOrder);
  assert.equal(revRes.ok, false);
  if (!revRes.ok) {
    assert.ok(revRes.issues.some((i) => i.code === 'ORDER_INVALID'));
  }
});

test('9. Pack-to-book integrity, auto-verified guard, and multi-pack book reuse work without duplication', () => {
  // Missing referenced book in bundle
  const rawPack = getSampleRawPack();
  const resMissingBook = validatePackBundle(
    rawPack,
    deepClone(BUILTIN_PACK_BUNDLES_RAW[0].books.slice(0, 4))
  );
  assert.equal(resMissingBook.ok, false);
  if (!resMissingBook.ok) {
    assert.ok(resMissingBook.issues.some((i) => i.code === 'MISSING_BOOK'));
  }

  // Quality policy guard: cannot mark verified without verified pedagogicalVerification
  const rawBookBadQuality = getSampleRawBook(0);
  rawBookBadQuality.qualityReport.lifecycleStatus = 'verified';
  rawBookBadQuality.qualityReport.pedagogicalVerification = 'pending_human_review';
  const qrRes = validateBookPackage(rawBookBadQuality);
  assert.equal(qrRes.ok, false);
  if (!qrRes.ok) {
    assert.ok(qrRes.issues.some((i) => i.code === 'QUALITY_POLICY_WARNING'));
  }

  // Multi-pack book reuse: create a temporary second pack on disk referencing canonical content/books/* without duplicating them
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'eng-lab-pack-reuse-'));
  try {
    const devopsPackDir = path.join(tmpRoot, 'devops-foundations');
    fs.mkdirSync(devopsPackDir, { recursive: true });
    const rel = (dirName: string) =>
      path.relative(devopsPackDir, path.join(BOOKS_DIR, dirName)).split(path.sep).join('/');

    const devopsPack = {
      schemaVersion: '1.0.0',
      id: 'devops-foundations',
      slug: 'devops-foundations',
      title: 'DevOps & Automation Foundations Pack',
      description: 'Reuses canonical books from content/books without duplicating book directories.',
      packageVersion: '1.0.0',
      lifecycleStatus: 'draft',
      authors: [{ name: 'Engineering Lab Authoring' }],
      license: 'MIT',
      tags: ['devops', 'linux', 'python'],
      books: [
        {
          bookId: 'linux',
          slug: 'linux-fundamentals',
          path: rel('linux-fundamentals'),
          versionConstraint: '^1.0.0',
          required: true,
          order: 1,
        },
        {
          bookId: 'python',
          slug: 'python-programming',
          path: rel('python-fundamentals'),
          versionConstraint: '^1.0.0',
          required: true,
          order: 2,
        },
        {
          bookId: 'networking',
          slug: 'networking-fundamentals',
          path: rel('networking-fundamentals'),
          versionConstraint: '^1.0.0',
          required: true,
          order: 3,
        },
        {
          bookId: 'cs',
          slug: 'computer-science-fundamentals',
          path: rel('computer-science-fundamentals'),
          versionConstraint: '^1.0.0',
          required: true,
          order: 4,
        },
      ],
      learningPath: [
        {
          week: 1,
          title: 'Linux, Python & Systems Foundations',
          focus: 'POSIX environment and automation',
          lessonIds: ['linux-01-wsl2-ubuntu', 'py-01-variables-types'],
          csTopicNote: 'Systems and memory fundamentals',
        },
      ],
      metadata: {
        targetAudience: 'Platform engineering beginners',
        estimatedWeeks: 4,
        createdAt: '2026-12-09T10:00:00.000Z',
        updatedAt: '2026-12-09T10:00:00.000Z',
      },
    };
    fs.writeFileSync(path.join(devopsPackDir, 'pack.json'), JSON.stringify(devopsPack, null, 2));

    const progRes = loadPackFromDirectory(PACK_DIR);
    assert.equal(progRes.ok, true);
    if (!progRes.ok) return;

    const devopsDiskRes = loadPackFromDirectory(devopsPackDir);
    assert.equal(devopsDiskRes.ok, true, `DevOps disk pack failed: ${JSON.stringify(devopsDiskRes)}`);
    if (!devopsDiskRes.ok) return;

    const multiEngine = createCurriculumEngine([progRes.bundle, devopsDiskRes.bundle]);
    assert.equal(multiEngine.packs.length, 2);
    // Shared books appear ONCE cleanly without duplicate chapters or courses!
    assert.equal(multiEngine.books.length, 5);
    assert.equal(multiEngine.lessons.length, 45);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('10. Custom new book (without modifying UI/code) mounts cleanly in engine with declarative fallback visualization', () => {
  const customBook = getSampleRawBook(0);
  customBook.manifest.id = 'rust-systems';
  customBook.manifest.slug = 'rust-systems';
  customBook.manifest.title = 'Course 6 — Rust Systems Programming';
  customBook.manifest.shortTitle = 'Rust';
  customBook.manifest.iconKey = 'rust-gear';
  customBook.manifest.projectsPath = undefined;
  customBook.projects = undefined;
  customBook.curriculumMap.bookId = 'rust-systems';
  customBook.curriculumMap.externalPrerequisites = [];
  customBook.glossary.bookId = 'rust-systems';
  customBook.references.bookId = 'rust-systems';
  customBook.qualityReport.bookId = 'rust-systems';

  const ch = customBook.chapters[0];
  ch.id = 'rust-01-ownership';
  ch.slug = 'ownership-borrowing';
  ch.bookId = 'rust-systems';
  ch.moduleId = 'rust-core';
  ch.moduleTitle = 'Ownership & Lifetimes';
  ch.order = 1;
  ch.week = 1;
  ch.prerequisites = [];
  ch.relatedChapters = [];
  ch.assets = [];
  ch.visualization.id = 'rust-borrow-checker-diagram'; // deliberately unregistered visualization ID!
  ch.experiment.runtime = 'declarative';

  customBook.chapters = [ch];
  customBook.manifest.chapterFiles = ['chapters/01-rust-01-ownership.json'];
  customBook.manifest.modules = [
    {
      id: 'rust-core',
      title: 'Ownership & Lifetimes',
      description: 'Borrow checker fundamentals',
      chapterIds: ['rust-01-ownership'],
    },
  ];
  customBook.curriculumMap.chapterOutcomes = [
    {
      chapterId: 'rust-01-ownership',
      order: 1,
      objectiveIds: ch.learningObjectives.map((o) => o.id),
      prerequisites: [],
    },
  ];
  customBook.curriculumMap.assessmentCoverage = [
    {
      chapterId: 'rust-01-ownership',
      practiceCount: ch.practice.length,
      assessmentQuestionCount: ch.assessment.questions.length,
      hasMasteryChallenge: true,
      coveredObjectiveIds: ch.learningObjectives.map((o) => o.id),
    },
  ];

  const customPack = {
    schemaVersion: '1.0.0',
    id: 'systems-pack',
    slug: 'systems-pack',
    title: 'Systems Pack',
    description: 'Standalone systems book test',
    packageVersion: '1.0.0',
    lifecycleStatus: 'draft',
    authors: [{ name: 'Test Author' }],
    license: 'MIT',
    tags: ['rust'],
    books: [
      {
        bookId: 'rust-systems',
        slug: 'rust-systems',
        path: 'books/rust-systems',
        versionConstraint: '^1.0.0',
        required: true,
        order: 1,
      },
    ],
    learningPath: [],
    metadata: {
      targetAudience: 'Systems learners',
      estimatedWeeks: 1,
      createdAt: '2026-12-09T10:00:00.000Z',
      updatedAt: '2026-12-09T10:00:00.000Z',
    },
  };

  const bundleRes = validatePackBundle(customPack, [customBook]);
  assert.equal(bundleRes.ok, true, `Custom book failed: ${JSON.stringify(bundleRes)}`);
  if (!bundleRes.ok) return;

  const engine = createCurriculumEngine([bundleRes.bundle]);
  assert.equal(engine.courses[0].id, 'rust-systems');
  assert.equal(engine.getLessonById('rust-01-ownership')?.visualization.id, 'rust-borrow-checker-diagram');
});

test('11. Full Phase 1 migration equivalence & learner progress compatibility check', () => {
  const SRC_NON_PYTHON = [
    ...LINUX_LESSONS,
    ...GIT_LESSONS,
    ...NETWORKING_LESSONS,
    ...CS_LESSONS,
  ];
  const LEGACY_PYTHON_IDS = [
    ...PYTHON_FUNDAMENTALS_LESSONS,
    ...PYTHON_REAL_APPS_LESSONS,
  ].map((l) => l.id);

  assert.equal(ENGINE_PACKS.length, 1);
  assert.equal(ENGINE_BOOKS.length, 5);
  assert.equal(ENGINE_COURSES.length, SRC_COURSES.length);
  assert.equal(ENGINE_LESSONS.length, 21 + SRC_NON_PYTHON.length);
  assert.equal(ENGINE_CS_PROBLEMS.length, SRC_CS_PROBLEMS.length);
  assert.equal(ENGINE_CAPSTONE.length, SRC_CAPSTONE.length);
  assert.deepEqual(ENGINE_WEEKS, SRC_WEEKS);

  // All 12 legacy Python IDs remain intact inside the 21-chapter Python Fundamentals 2.0.0 book
  for (const pyId of LEGACY_PYTHON_IDS) {
    const pyEng = ENGINE_LESSONS.find((l) => l.id === pyId);
    assert.ok(pyEng, `Missing preserved legacy Python lesson ${pyId}`);
    assert.equal(pyEng.courseId, 'python');
  }
  assert.ok(ENGINE_GLOSSARY.length >= SRC_GLOSSARY.length);

  // Verify every non-Python migrated lesson preserves exact educational content, exercises, harnesses, and order
  for (const src of SRC_NON_PYTHON) {
    const eng = ENGINE_LESSONS.find((l) => l.id === src.id);
    assert.ok(eng, `Missing migrated lesson ${src.id}`);
    assert.equal(eng.courseId, src.courseId);
    assert.equal(eng.order, src.order);
    assert.equal(eng.week, src.week);
    assert.equal(eng.title, src.title);
    assert.deepEqual(eng.objectives, src.objectives);
    assert.deepEqual(eng.explanation, src.explanation);
    assert.deepEqual(eng.internals, src.internals);
    assert.deepEqual(eng.visualization, src.visualization);
    assert.deepEqual(eng.experiment, src.experiment);
    assert.deepEqual(eng.practice, src.practice);
    assert.deepEqual(eng.practicalApplication, src.practicalApplication);
    assert.deepEqual(eng.assessment, src.assessment);
  }

  // Verify learner state loader works without losing existing v1/v2 lesson progress keys
  const recovery = loadLearnerStateWithRecovery();
  assert.equal(recovery.state.schemaVersion, 2);
});
