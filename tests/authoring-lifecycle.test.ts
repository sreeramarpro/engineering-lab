import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { Zippable } from 'fflate';
import {
  auditBookAuthoringQuality,
  buildWorkspaceAuditReport,
  formatAuditReportMarkdown,
  verifyBookDirectoryReproducibility,
} from '../src/lib/packages/authoringAudit';
import { loadBookFromDirectory } from '../src/lib/packages/fsLoader';
import {
  auditBookLifecycle,
  evaluatePackPublishingEligibility,
  validateLifecycleTransition,
} from '../src/lib/packages/lifecycle';
import { LoadedBookPackage, validateBookPackage } from '../src/lib/packages/validator';

const ROOT = path.resolve(__dirname, '..');
const SAMPLE_BOOK_DIR = path.join(ROOT, 'content/samples/authoring-sample-book');
const PYTHON_BOOK_DIR = path.join(ROOT, 'content/books/python-fundamentals');

function cloneLoadedBook(book: LoadedBookPackage): LoadedBookPackage {
  const cloned = JSON.parse(JSON.stringify(book)) as LoadedBookPackage;
  if (book.existingAssetPaths) {
    cloned.existingAssetPaths = new Set(book.existingAssetPaths);
  }
  return cloned;
}

function collectDirZipEntries(dir: string, prefix = '', out: Zippable = {}): Zippable {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      collectDirZipEntries(abs, rel, out);
    } else if (entry.isFile()) {
      out[rel] = new Uint8Array(fs.readFileSync(abs));
    }
  }
  return out;
}

test('Lifecycle state machine: enforces valid steps and separates technical validation from human pedagogical approval', () => {
  // Cannot jump draft -> verified or draft -> published
  const skipToVerified = validateLifecycleTransition('draft', 'verified', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'verified',
    reviewedBy: 'Senior Reviewer',
  });
  assert.equal(skipToVerified.allowed, false);

  const skipToPublished = validateLifecycleTransition('draft', 'published', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'verified',
    reviewedBy: 'Senior Reviewer',
    reproduciblePackageVerified: true,
  });
  assert.equal(skipToPublished.allowed, false);

  // Technical validation passing alone cannot promote reviewed -> verified when pedagogicalVerification is pending
  const unreviewedVerified = validateLifecycleTransition('reviewed', 'verified', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'pending_human_review',
    reviewedBy: 'Editorial Reviewer',
  });
  assert.equal(unreviewedVerified.allowed, false);
  assert.ok(unreviewedVerified.reasons.some((r) => r.includes('pedagogicalVerification')));

  // Reviewed -> verified succeeds only with technical pass + human verified sign-off + reviewedBy
  const validVerify = validateLifecycleTransition('reviewed', 'verified', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'verified',
    reviewedBy: 'Domain Maintainer',
  });
  assert.equal(validVerify.allowed, true);

  // Verified -> published succeeds when reproducible ZIP also passes
  const validPublish = validateLifecycleTransition('verified', 'published', {
    technicalChecksPassed: true,
    pedagogicalVerification: 'verified',
    reviewedBy: 'Domain Maintainer',
    reproduciblePackageVerified: true,
  });
  assert.equal(validPublish.allowed, true);
});

test('Lifecycle enforcement: rejects book claiming verified/published without pedagogical approval or reviewer, and keeps Phase 1 books in draft', () => {
  const pyRes = loadBookFromDirectory(PYTHON_BOOK_DIR);
  assert.equal(pyRes.ok, true);
  if (!pyRes.ok) return;

  // Verify Phase 1 canonical Python book is published with human verification sign-off
  assert.equal(pyRes.book.manifest.lifecycleStatus, 'published');
  assert.equal(pyRes.book.qualityReport.lifecycleStatus, 'published');
  assert.equal(pyRes.book.qualityReport.pedagogicalVerification, 'verified');

  const phase1LifecycleAudit = auditBookLifecycle(pyRes.book, true);
  assert.equal(phase1LifecycleAudit.eligibleForPublishing, true);
  assert.equal(phase1LifecycleAudit.blockingReasons.length, 0);

  // Attempt to publish a book with pending_human_review must fail validator + lifecycle audit
  const tampered = cloneLoadedBook(pyRes.book);
  tampered.manifest.lifecycleStatus = 'published';
  tampered.qualityReport.lifecycleStatus = 'published';
  tampered.qualityReport.pedagogicalVerification = 'pending_human_review';
  delete tampered.qualityReport.reviewedBy;
  const rawCheck = validateBookPackage({
    manifest: tampered.manifest,
    curriculumMap: tampered.curriculumMap,
    chapters: tampered.chapters,
    glossary: tampered.glossary,
    references: tampered.references,
    qualityReport: tampered.qualityReport,
    projects: tampered.projects,
    weeklyProblems: tampered.weeklyProblems,
    existingAssetPaths: tampered.existingAssetPaths,
  });
  assert.equal(rawCheck.ok, false);

  const tamperedAudit = auditBookLifecycle(tampered, true);
  assert.equal(tamperedAudit.eligibleForPublishing, false);
  assert.ok(tamperedAudit.issues.some((i) => i.code === 'INVALID_LIFECYCLE'));
});

test('Authoring quality validator: catches actionable chapter/field diagnostics (missing coverage, bad MCQ answer, broken glossary/ref, unresolved cross-book prereq)', () => {
  const sampleRes = loadBookFromDirectory(SAMPLE_BOOK_DIR);
  assert.equal(sampleRes.ok, true);
  if (!sampleRes.ok) return;

  const broken = cloneLoadedBook(sampleRes.book);
  // 1. Out-of-bounds MCQ correctAnswer on chapter 1 practice[0]
  broken.chapters[0].practice[0].correctAnswer = 99;
  // 2. Unmapped objective (assessedBy: [])
  broken.chapters[0].learningObjectives[0].assessedBy = [];
  // 3. Broken glossary relatedLessonId
  broken.glossary.terms[0].relatedLessonId = 'missing-chapter-id';
  // 4. Broken reference chapterIds
  broken.references.references[0].chapterIds = ['missing-ref-chapter'];
  // 5. Missing curriculumMap chapterOutcomes entry
  broken.curriculumMap.chapterOutcomes = [];
  // 6. Unresolved cross-book prerequisite when workspace knownBookIds excludes "python"
  const audit = auditBookAuthoringQuality(broken, {
    knownBookIds: new Set(['sample-resilient-http-clients']),
    knownChapterIds: new Set(['sample-http-01-timeouts-retries']),
    reproducibleZipPassed: false,
    reproducibilityError: 'Simulated packaging failure',
  });

  assert.equal(audit.technicalPassed, false);
  assert.ok(audit.errors.some((e) => e.code === 'INCOMPLETE_ASSESSMENT' && e.chapterId === 'sample-http-01-timeouts-retries' && e.field === 'practice[0].correctAnswer'));
  assert.ok(audit.errors.some((e) => e.code === 'BROKEN_OBJECTIVE_LINK' && e.chapterId === 'sample-http-01-timeouts-retries'));
  assert.ok(audit.errors.some((e) => e.code === 'INVALID_CHAPTER_REF' && e.field?.includes('relatedLessonId')));
  assert.ok(audit.errors.some((e) => e.code === 'INVALID_CHAPTER_REF' && e.field?.includes('chapterIds')));
  assert.ok(audit.errors.some((e) => e.code === 'COVERAGE_MISMATCH' && e.field === 'chapterOutcomes'));
  assert.ok(audit.errors.some((e) => e.code === 'BROKEN_PREREQUISITE' && e.field === 'prerequisites'));
  assert.ok(audit.errors.some((e) => e.code === 'REPRODUCIBILITY_ERROR'));
});

test('Sample chapter fixture: passes schema + authoring + reproducible ZIP validation cleanly while remaining unapproved draft', () => {
  assert.equal(fs.existsSync(SAMPLE_BOOK_DIR), true);
  const res = loadBookFromDirectory(SAMPLE_BOOK_DIR);
  assert.equal(res.ok, true, res.ok ? '' : JSON.stringify(res.issues));
  if (!res.ok) return;

  assert.equal(res.book.manifest.id, 'sample-resilient-http-clients');
  assert.equal(res.book.manifest.lifecycleStatus, 'draft');
  assert.equal(res.book.qualityReport.pedagogicalVerification, 'pending_human_review');
  assert.equal(res.book.chapters.length, 1);
  assert.equal(res.book.chapters[0].assets.length, 1);
  assert.ok(res.book.existingAssetPaths?.has('assets/sample-http-retry-timeline.svg'));

  const zipEntries = collectDirZipEntries(SAMPLE_BOOK_DIR);
  const repro = verifyBookDirectoryReproducibility(
    res.book.manifest.slug,
    res.book.manifest.contentVersion,
    zipEntries
  );
  assert.equal(repro.ok, true, repro.ok ? '' : repro.message);

  const audit = auditBookAuthoringQuality(res.book, {
    knownBookIds: new Set(['python', 'networking', 'sample-resilient-http-clients']),
    knownChapterIds: new Set([
      'sample-http-01-timeouts-retries',
      'net-04-http-methods-status',
      'pyf-21-http-web-apis',
    ]),
    reproducibleZipPassed: repro.ok,
  });

  assert.equal(audit.technicalPassed, true, JSON.stringify(audit.errors));
  assert.equal(audit.errors.length, 0);
  // Technical validation passed, yet strict publishing MUST stay blocked until human review!
  assert.equal(audit.lifecycleAudit.eligibleForPublishing, false);

  const report = buildWorkspaceAuditReport({
    books: [audit],
    bundles: [],
    catalogPublicationNote: 'Sample fixture audit verification.',
  });
  assert.equal(report.summary.technicallyPassingBooks, 1);
  assert.equal(report.summary.pedagogicallyApprovedBooks, 0);
  assert.equal(report.summary.publishEligibleBooks, 0);

  const md = formatAuditReportMarkdown(report);
  assert.ok(md.includes('sample-resilient-http-clients'));
  assert.ok(md.includes('pending_human_review'));
});

test('Pack publishing gate: blocks pack publication when any included book is draft or pending pedagogical review', () => {
  const sampleRes = loadBookFromDirectory(SAMPLE_BOOK_DIR);
  assert.equal(sampleRes.ok, true);
  if (!sampleRes.ok) return;

  const bookAudit = auditBookLifecycle(sampleRes.book, true);
  const packEligibility = evaluatePackPublishingEligibility(
    {
      pack: {
        schemaVersion: '1.0.0',
        id: 'sample-pack',
        slug: 'sample-pack',
        title: 'Sample Pack',
        description: 'Sample pack',
        packageVersion: '1.0.0',
        lifecycleStatus: 'verified',
        authors: [{ name: 'Author' }],
        license: 'MIT',
        tags: ['sample'],
        books: [
          {
            bookId: 'sample-resilient-http-clients',
            slug: 'sample-resilient-http-clients',
            path: 'books/sample-resilient-http-clients',
            versionConstraint: '^1.0.0',
            required: true,
            order: 1,
          },
        ],
        learningPath: [],
        metadata: {
          targetAudience: 'Engineers',
          estimatedWeeks: 1,
          createdAt: '2026-12-09T00:00:00.000Z',
          updatedAt: '2026-12-09T00:00:00.000Z',
        },
      },
      books: [sampleRes.book],
    },
    [bookAudit]
  );

  assert.equal(packEligibility.eligibleForPublishing, false);
  assert.ok(packEligibility.blockingReasons.some((r) => r.includes('not eligible for publishing')));
});
