import { zipSync, Zippable } from 'fflate';
import {
  getEffectiveGradingMode,
  normalizeAssessmentType,
} from '@/lib/assessment/evaluator';
import {
  auditBookLifecycle,
  BookLifecycleAudit,
  evaluatePackPublishingEligibility,
  PackPublishingEligibility,
} from '@/lib/packages/lifecycle';
import type { LoadedBookPackage, LoadedPackBundle, ValidationIssue } from '@/lib/packages/validator';
import { extractAndValidateCurriculumZip } from '@/lib/packages/zipPackageLoader';
import type { ContentLifecycleStatus, Exercise } from '@/types/package';

export interface BookAuditResult {
  bookId: string;
  title: string;
  contentVersion: string;
  chapterCount: number;
  technicalPassed: boolean;
  reproducibleZipPassed: boolean;
  lifecycleAudit: BookLifecycleAudit;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface WorkspaceAuditReport {
  schemaVersion: '1.0.0';
  generatedAt: string;
  summary: {
    booksAudited: number;
    packsAudited: number;
    technicallyPassingBooks: number;
    pedagogicallyApprovedBooks: number;
    publishEligibleBooks: number;
    totalErrors: number;
    totalWarnings: number;
  };
  catalogPublicationNote: string;
  books: BookAuditResult[];
  packs: PackPublishingEligibility[];
}

function addIssue(
  list: ValidationIssue[],
  issue: ValidationIssue
): void {
  list.push(issue);
}

function validateExerciseAuthoring(
  bookId: string,
  chapterId: string,
  fieldPrefix: string,
  ex: Exercise,
  issues: ValidationIssue[]
): void {
  if (!ex.prompt || ex.prompt.trim().length < 12) {
    addIssue(issues, {
      level: 'error',
      code: 'INCOMPLETE_EXERCISE',
      scope: `book:${bookId}:chapter:${chapterId}`,
      bookId,
      chapterId,
      field: `${fieldPrefix}.prompt`,
      message: `Exercise "${ex.id}" needs a clear, actionable prompt (at least 12 characters).`,
    });
  }

  if (!ex.explanation || ex.explanation.trim().length < 10) {
    addIssue(issues, {
      level: 'error',
      code: 'INCOMPLETE_ASSESSMENT',
      scope: `book:${bookId}:chapter:${chapterId}`,
      bookId,
      chapterId,
      field: `${fieldPrefix}.explanation`,
      message: `Exercise "${ex.id}" requires an explanation of why the correct solution works.`,
    });
  }

  if (!ex.hints || ex.hints.length === 0) {
    addIssue(issues, {
      level: 'warning',
      code: 'INCOMPLETE_EXERCISE',
      scope: `book:${bookId}:chapter:${chapterId}`,
      bookId,
      chapterId,
      field: `${fieldPrefix}.hints`,
      message: `Exercise "${ex.id}" has no staged hints; learners benefit from 1–3 progressive hints before revealing the solution.`,
    });
  }

  const canonicalType = normalizeAssessmentType(ex.kind);
  const gradingMode = getEffectiveGradingMode(ex);

  if (canonicalType === 'multiple-choice' || canonicalType === 'predict-output') {
    if (!ex.options || ex.options.length < 2) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.options`,
        message: `${ex.kind} item "${ex.id}" must define at least 2 answer options.`,
      });
    } else if (
      typeof ex.correctAnswer !== 'number' ||
      !Number.isInteger(ex.correctAnswer) ||
      ex.correctAnswer < 0 ||
      ex.correctAnswer >= ex.options.length
    ) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.correctAnswer`,
        message: `${ex.kind} item "${ex.id}" must use a valid 0-based integer index for correctAnswer (0..${ex.options.length - 1}); found ${String(ex.correctAnswer)}.`,
      });
    }
  } else if (canonicalType === 'multiple-select') {
    if (!ex.options || ex.options.length < 2) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.options`,
        message: `multiple-select item "${ex.id}" must define at least 2 options.`,
      });
    } else if (
      !ex.correctIndices ||
      ex.correctIndices.length === 0 ||
      ex.correctIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= ex.options!.length)
    ) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.correctIndices`,
        message: `multiple-select item "${ex.id}" requires valid 0-based integer indices inside correctIndices.`,
      });
    }
  } else if (canonicalType === 'ordering') {
    if (!ex.orderingItems || ex.orderingItems.length < 2 || !ex.correctOrder || ex.correctOrder.length !== ex.orderingItems.length) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.orderingItems`,
        message: `ordering item "${ex.id}" must define orderingItems (min 2) and matching correctOrder IDs.`,
      });
    }
  } else if (canonicalType === 'matching') {
    if (!ex.matchingPairs || ex.matchingPairs.length < 2) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.matchingPairs`,
        message: `matching item "${ex.id}" must define at least 2 matchingPairs.`,
      });
    }
  } else if (canonicalType === 'numerical') {
    if (typeof ex.correctNumber !== 'number' || !Number.isFinite(ex.correctNumber)) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.correctNumber`,
        message: `numerical item "${ex.id}" must define a finite correctNumber.`,
      });
    }
  } else if (canonicalType === 'short-answer') {
    if (gradingMode === 'rubric-self' && (!ex.rubricCriteria || ex.rubricCriteria.length === 0)) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.rubricCriteria`,
        message: `short-answer item "${ex.id}" in rubric-self mode requires rubricCriteria.`,
      });
    }
  } else if (canonicalType === 'practical-challenge') {
    const hasSpec =
      Boolean(ex.checklistCriteria && ex.checklistCriteria.length > 0) ||
      Boolean(ex.starterCode && ex.pythonTestHarness) ||
      gradingMode === 'human-review';
    if (!hasSpec) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.checklistCriteria`,
        message: `practical-challenge "${ex.id}" requires checklistCriteria, starterCode+pythonTestHarness, or human-review mode.`,
      });
    }
  } else {
    // code-challenge, sql-challenge, fill-code, debugging
    const hasInteractiveCheck =
      Boolean(ex.pythonTestHarness?.trim()) ||
      Boolean(
        ex.sqlTestHarness &&
          (ex.sqlTestHarness.expectedSql?.trim() ||
            ex.sqlTestHarness.expectedRows ||
            ex.sqlTestHarness.assertionSql?.trim())
      ) ||
      Boolean(ex.expectedOutput?.trim()) ||
      Boolean(ex.requiredPatterns && ex.requiredPatterns.length > 0) ||
      Boolean(ex.blanks && ex.blanks.length > 0) ||
      Boolean(ex.options && typeof ex.correctAnswer === 'number');

    if (!ex.starterCode && !ex.options && !ex.codeSnippet && !ex.codeTemplate) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_EXERCISE',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.starterCode`,
        message: `${ex.kind} exercise "${ex.id}" must include starterCode, codeTemplate, codeSnippet, or interactive options.`,
      });
    }

    if (!hasInteractiveCheck) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${chapterId}`,
        bookId,
        chapterId,
        field: `${fieldPrefix}.pythonTestHarness`,
        message: `${ex.kind} item "${ex.id}" must define pythonTestHarness, blanks, expectedOutput, requiredPatterns, or options+correctAnswer so feedback can be verified.`,
      });
    }
  }
}

/**
 * Performs deep authoring & pedagogical-structure validation on a validated LoadedBookPackage,
 * identifying affected book, chapter, and field cleanly while never granting human pedagogical approval automatically.
 */
export function auditBookAuthoringQuality(
  book: LoadedBookPackage,
  context?: {
    knownBookIds?: Set<string>;
    knownChapterIds?: Set<string>;
    reproducibleZipPassed?: boolean;
    reproducibilityError?: string;
  }
): BookAuditResult {
  const issues: ValidationIssue[] = [];
  const bookId = book.manifest.id;
  const localChapterIds = new Set(book.chapters.map((c) => c.id));
  const knownChapters = context?.knownChapterIds ?? localChapterIds;

  // 1. Expected metadata checks on Book
  if (!book.manifest.learningOutcomes || book.manifest.learningOutcomes.length === 0) {
    addIssue(issues, {
      level: 'error',
      code: 'MISSING_METADATA',
      scope: `book:${bookId}:book.json`,
      bookId,
      field: 'learningOutcomes',
      message: 'Book must declare at least one learning outcome in book.json.',
    });
  }

  if (!book.curriculumMap.practicalCompetencies || book.curriculumMap.practicalCompetencies.length === 0) {
    addIssue(issues, {
      level: 'error',
      code: 'MISSING_METADATA',
      scope: `book:${bookId}:curriculum-map.json`,
      bookId,
      field: 'practicalCompetencies',
      message: 'curriculum-map.json must declare practicalCompetencies.',
    });
  }

  // 2. Check cross-book prerequisites when workspace book inventory is known
  const declaredExternalBookPrereqs = Array.from(
    new Set([...book.manifest.prerequisites, ...book.curriculumMap.bookPrerequisites])
  );
  if (context?.knownBookIds) {
    for (const reqBook of declaredExternalBookPrereqs) {
      if (!context.knownBookIds.has(reqBook)) {
        addIssue(issues, {
          level: 'error',
          code: 'BROKEN_PREREQUISITE',
          scope: `book:${bookId}`,
          bookId,
          field: 'prerequisites',
          message: `Unresolved cross-book dependency "${reqBook}" declared in book prerequisites.`,
        });
      }
    }
  }

  // Validate external chapter prerequisites declared in curriculumMap
  for (const extCh of book.curriculumMap.externalPrerequisites ?? []) {
    if (context?.knownChapterIds && !context.knownChapterIds.has(extCh)) {
      addIssue(issues, {
        level: 'error',
        code: 'BROKEN_PREREQUISITE',
        scope: `book:${bookId}:curriculum-map.json`,
        bookId,
        field: 'externalPrerequisites',
        message: `Unresolved cross-book chapter prerequisite "${extCh}" in curriculum-map.json.`,
      });
    }
  }

  // 3. Per-chapter authoring checks (objectives, sections, experiment, exercises, assessment, related refs)
  const outcomesByChapter = new Map(book.curriculumMap.chapterOutcomes.map((o) => [o.chapterId, o]));
  const coverageByChapter = new Map(book.curriculumMap.assessmentCoverage.map((a) => [a.chapterId, a]));

  const seenGlossaryIds = new Set<string>();
  const seenRefIds = new Set<string>();

  for (const ch of book.chapters) {
    const chObjIds = new Set(ch.learningObjectives.map((o) => o.id));
    if (ch.learningObjectives.length === 0 || ch.objectives.length === 0) {
      addIssue(issues, {
        level: 'error',
        code: 'MISSING_METADATA',
        scope: `book:${bookId}:chapter:${ch.id}`,
        bookId,
        chapterId: ch.id,
        field: 'learningObjectives',
        message: `Chapter "${ch.id}" must declare both learner-facing objectives and structured learningObjectives.`,
      });
    }

    for (const obj of ch.learningObjectives) {
      if (obj.assessedBy.length === 0) {
        addIssue(issues, {
          level: 'error',
          code: 'BROKEN_OBJECTIVE_LINK',
          scope: `book:${bookId}:chapter:${ch.id}`,
          bookId,
          chapterId: ch.id,
          field: `learningObjectives.${obj.id}.assessedBy`,
          message: `Learning objective "${obj.id}" has no mapped exercises or assessments in assessedBy.`,
        });
      }
    }

    // Related chapters must resolve in book or known workspace
    for (const relId of ch.relatedChapters) {
      if (!localChapterIds.has(relId) && !knownChapters.has(relId)) {
        addIssue(issues, {
          level: 'warning',
          code: 'INVALID_CHAPTER_REF',
          scope: `book:${bookId}:chapter:${ch.id}`,
          bookId,
          chapterId: ch.id,
          field: 'relatedChapters',
          message: `relatedChapters entry "${relId}" does not resolve to any loaded chapter.`,
        });
      }
    }

    // Required experiment fields
    if (!ch.experiment.instructions || ch.experiment.instructions.trim().length < 12) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_EXERCISE',
        scope: `book:${bookId}:chapter:${ch.id}`,
        bookId,
        chapterId: ch.id,
        field: 'experiment.instructions',
        message: `Chapter "${ch.id}" experiment needs clear learner instructions.`,
      });
    }
    if (!ch.experiment.localGuide.terminalCommands || ch.experiment.localGuide.terminalCommands.length === 0) {
      addIssue(issues, {
        level: 'warning',
        code: 'MISSING_METADATA',
        scope: `book:${bookId}:chapter:${ch.id}`,
        bookId,
        chapterId: ch.id,
        field: 'experiment.localGuide.terminalCommands',
        message: `Chapter "${ch.id}" experiment should include local terminal verification commands.`,
      });
    }

    // Practice & assessment completeness
    ch.practice.forEach((ex, idx) =>
      validateExerciseAuthoring(bookId, ch.id, `practice[${idx}]`, ex, issues)
    );
    if (!ch.assessment.passingDescription || ch.assessment.passingDescription.trim().length < 10) {
      addIssue(issues, {
        level: 'error',
        code: 'INCOMPLETE_ASSESSMENT',
        scope: `book:${bookId}:chapter:${ch.id}`,
        bookId,
        chapterId: ch.id,
        field: 'assessment.passingDescription',
        message: `Chapter "${ch.id}" assessment.passingDescription must describe passing requirements.`,
      });
    }
    ch.assessment.questions.forEach((q, idx) =>
      validateExerciseAuthoring(bookId, ch.id, `assessment.questions[${idx}]`, q, issues)
    );
    validateExerciseAuthoring(
      bookId,
      ch.id,
      'assessment.masteryChallenge',
      ch.assessment.masteryChallenge,
      issues
    );

    // Curriculum map alignment for every chapter
    const outcomeEntry = outcomesByChapter.get(ch.id);
    if (!outcomeEntry) {
      addIssue(issues, {
        level: 'error',
        code: 'COVERAGE_MISMATCH',
        scope: `book:${bookId}:curriculum-map.json`,
        bookId,
        chapterId: ch.id,
        field: 'chapterOutcomes',
        message: `curriculum-map.json is missing a chapterOutcomes entry for chapter "${ch.id}".`,
      });
    } else {
      if (outcomeEntry.order !== ch.order) {
        addIssue(issues, {
          level: 'error',
          code: 'ORDER_INVALID',
          scope: `book:${bookId}:curriculum-map.json`,
          bookId,
          chapterId: ch.id,
          field: 'chapterOutcomes.order',
          message: `curriculum-map chapterOutcomes order (${outcomeEntry.order}) disagrees with chapter "${ch.id}" order (${ch.order}).`,
        });
      }
      for (const oid of outcomeEntry.objectiveIds) {
        if (!chObjIds.has(oid)) {
          addIssue(issues, {
            level: 'error',
            code: 'BROKEN_OBJECTIVE_LINK',
            scope: `book:${bookId}:curriculum-map.json`,
            bookId,
            chapterId: ch.id,
            field: 'chapterOutcomes.objectiveIds',
            message: `curriculum-map references objective "${oid}" not defined in chapter "${ch.id}".`,
          });
        }
      }
    }

    const covEntry = coverageByChapter.get(ch.id);
    if (!covEntry) {
      addIssue(issues, {
        level: 'error',
        code: 'COVERAGE_MISMATCH',
        scope: `book:${bookId}:curriculum-map.json`,
        bookId,
        chapterId: ch.id,
        field: 'assessmentCoverage',
        message: `curriculum-map.json is missing assessmentCoverage for chapter "${ch.id}".`,
      });
    } else if (
      covEntry.practiceCount !== ch.practice.length ||
      covEntry.assessmentQuestionCount !== ch.assessment.questions.length
    ) {
      addIssue(issues, {
        level: 'warning',
        code: 'COVERAGE_MISMATCH',
        scope: `book:${bookId}:curriculum-map.json`,
        bookId,
        chapterId: ch.id,
        field: 'assessmentCoverage',
        message: `curriculum-map assessmentCoverage counts (practice=${covEntry.practiceCount}, questions=${covEntry.assessmentQuestionCount}) differ from chapter "${ch.id}" actual counts (${ch.practice.length}, ${ch.assessment.questions.length}).`,
      });
    }

    // Asset disk existence verification if inventory supplied
    if (book.existingAssetPaths) {
      for (const asset of ch.assets) {
        if (!book.existingAssetPaths.has(asset.relativePath)) {
          addIssue(issues, {
            level: 'error',
            code: 'MISSING_ASSET',
            scope: `book:${bookId}:chapter:${ch.id}`,
            bookId,
            chapterId: ch.id,
            field: `assets.${asset.id}.relativePath`,
            message: `Asset file "${asset.relativePath}" missing from package assets.`,
          });
        }
      }
      for (const blk of ch.contentBlocks ?? []) {
        if (blk.type === 'diagram' && blk.relativePath && !book.existingAssetPaths.has(blk.relativePath)) {
          addIssue(issues, {
            level: 'error',
            code: 'MISSING_ASSET',
            scope: `book:${bookId}:chapter:${ch.id}`,
            bookId,
            chapterId: ch.id,
            field: `contentBlocks.${blk.id ?? blk.title}.relativePath`,
            message: `Diagram content block "${blk.title}" references missing asset "${blk.relativePath}".`,
          });
        }
      }
    }
  }

  // 4. Glossary and reference integrity
  for (const term of book.glossary.terms) {
    if (seenGlossaryIds.has(term.id)) {
      addIssue(issues, {
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `book:${bookId}:glossary.json`,
        bookId,
        field: `terms.${term.id}`,
        message: `Duplicate glossary term ID "${term.id}".`,
      });
    }
    seenGlossaryIds.add(term.id);
    if (term.relatedLessonId && !localChapterIds.has(term.relatedLessonId) && !knownChapters.has(term.relatedLessonId)) {
      addIssue(issues, {
        level: 'error',
        code: 'INVALID_CHAPTER_REF',
        scope: `book:${bookId}:glossary.json`,
        bookId,
        field: `terms.${term.id}.relatedLessonId`,
        message: `Glossary term "${term.id}" references nonexistent chapter "${term.relatedLessonId}".`,
      });
    }
  }

  for (const ref of book.references.references) {
    if (seenRefIds.has(ref.id)) {
      addIssue(issues, {
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `book:${bookId}:references.json`,
        bookId,
        field: `references.${ref.id}`,
        message: `Duplicate reference ID "${ref.id}".`,
      });
    }
    seenRefIds.add(ref.id);
    for (const cid of ref.chapterIds ?? []) {
      if (!localChapterIds.has(cid)) {
        addIssue(issues, {
          level: 'error',
          code: 'INVALID_CHAPTER_REF',
          scope: `book:${bookId}:references.json`,
          bookId,
          field: `references.${ref.id}.chapterIds`,
          message: `Reference "${ref.id}" cites unknown chapter "${cid}".`,
        });
      }
    }
  }

  // 5. Reproducibility error if checked
  const reproducibleZipPassed = context?.reproducibleZipPassed ?? true;
  if (!reproducibleZipPassed) {
    addIssue(issues, {
      level: 'error',
      code: 'REPRODUCIBILITY_ERROR',
      scope: `book:${bookId}:package-zip`,
      bookId,
      field: 'zipArchive',
      message: context?.reproducibilityError ?? `Book "${bookId}" could not be reproducibly packaged into a valid ZIP.`,
    });
  }

  const errors = issues.filter((i) => i.level === 'error');
  const technicalPassed = errors.length === 0 && reproducibleZipPassed;
  const lifecycleAudit = auditBookLifecycle(book, technicalPassed);

  for (const lIssue of lifecycleAudit.issues) {
    if (lIssue.level === 'error') errors.push(lIssue);
  }

  const warnings = issues.filter((i) => i.level === 'warning');

  return {
    bookId,
    title: book.manifest.title,
    contentVersion: book.manifest.contentVersion,
    chapterCount: book.chapters.length,
    technicalPassed: errors.length === 0,
    reproducibleZipPassed,
    lifecycleAudit,
    errors,
    warnings,
  };
}

/**
 * Verifies in-memory reproducible ZIP build + extraction round-trip for a book directory payload.
 */
export function verifyBookDirectoryReproducibility(
  bookSlug: string,
  version: string,
  entries: Zippable
): { ok: true; sizeBytes: number } | { ok: false; message: string } {
  try {
    const fileName = `${bookSlug}-${version}.zip`;
    const bytes = zipSync(entries, { level: 6 });
    const res = extractAndValidateCurriculumZip(fileName, bytes);
    if (!res.ok) {
      return { ok: false, message: `Reproducible ZIP check failed for ${fileName}: ${res.message}` };
    }
    return { ok: true, sizeBytes: bytes.byteLength };
  } catch (err) {
    return {
      ok: false,
      message: `ZIP serialization threw for ${bookSlug}: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function buildWorkspaceAuditReport(params: {
  books: BookAuditResult[];
  bundles: LoadedPackBundle[];
  catalogPublicationNote: string;
}): WorkspaceAuditReport {
  const auditByBook = new Map(params.books.map((b) => [b.bookId, b.lifecycleAudit]));
  const packEligibilities: PackPublishingEligibility[] = params.bundles.map((bundle) => {
    const includedAudits = bundle.books
      .map((bk) => auditByBook.get(bk.manifest.id))
      .filter((a): a is BookLifecycleAudit => Boolean(a));
    return evaluatePackPublishingEligibility(bundle, includedAudits);
  });

  const totalErrors = params.books.reduce((s, b) => s + b.errors.length, 0);
  const totalWarnings = params.books.reduce((s, b) => s + b.warnings.length, 0);

  return {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    summary: {
      booksAudited: params.books.length,
      packsAudited: params.bundles.length,
      technicallyPassingBooks: params.books.filter((b) => b.technicalPassed).length,
      pedagogicallyApprovedBooks: params.books.filter(
        (b) => b.lifecycleAudit.pedagogicalVerification === 'verified'
      ).length,
      publishEligibleBooks: params.books.filter((b) => b.lifecycleAudit.eligibleForPublishing).length,
      totalErrors,
      totalWarnings,
    },
    catalogPublicationNote: params.catalogPublicationNote,
    books: params.books,
    packs: packEligibilities,
  };
}

function lifecycleLabel(status: ContentLifecycleStatus): string {
  return status.toUpperCase();
}

export function formatAuditReportMarkdown(report: WorkspaceAuditReport): string {
  const lines: string[] = [
    '# Engineering Lab — Curriculum Quality & Lifecycle Audit Report',
    '',
    `Generated: \`${report.generatedAt}\``,
    '',
    '## Executive Summary',
    '',
    `- **Books audited**: ${report.summary.booksAudited}`,
    `- **Packs audited**: ${report.summary.packsAudited}`,
    `- **Technical validation passing (schema, refs, exercises, reproducible ZIP)**: ${report.summary.technicallyPassingBooks}/${report.summary.booksAudited}`,
    `- **Human pedagogical review approved (\`pedagogicalVerification === "verified"\`)**: ${report.summary.pedagogicallyApprovedBooks}/${report.summary.booksAudited}`,
    `- **Eligible for strict public catalog publishing**: ${report.summary.publishEligibleBooks}/${report.summary.booksAudited}`,
    `- **Diagnostics**: ${report.summary.totalErrors} error(s), ${report.summary.totalWarnings} warning(s)`,
    '',
    `> **Lifecycle Policy Note**: ${report.catalogPublicationNote}`,
    '',
    '## Book Audit Table',
    '',
    '| Book ID | Title | Version | Chapters | Lifecycle | Pedagogical Review | Technical Checks | Strict Publish Eligible |',
    '|---|---|---|---|---|---|---|---|',
  ];

  for (const b of report.books) {
    lines.push(
      `| \`${b.bookId}\` | ${b.title} | \`${b.contentVersion}\` | ${b.chapterCount} | \`${lifecycleLabel(b.lifecycleAudit.qualityReportLifecycle)}\` | \`${b.lifecycleAudit.pedagogicalVerification}\` | ${b.technicalPassed ? 'PASSED' : `FAILED (${b.errors.length})`} | ${b.lifecycleAudit.eligibleForPublishing ? 'YES' : 'NO'} |`
    );
  }

  lines.push('', '## Detailed Book Findings', '');
  for (const b of report.books) {
    lines.push(`### ${b.title} (\`${b.bookId}\`)`);
    lines.push(
      `- **Manifest vs Quality Report**: \`book.json=${b.lifecycleAudit.manifestLifecycle}\`, \`quality-report.json=${b.lifecycleAudit.qualityReportLifecycle}\`, \`pedagogicalVerification=${b.lifecycleAudit.pedagogicalVerification}\``
    );
    lines.push(
      `- **Chapter Lifecycle Counts**: ${Object.entries(b.lifecycleAudit.chapterLifecycleSummary)
        .filter(([, cnt]) => cnt > 0)
        .map(([k, cnt]) => `${k}=${cnt}`)
        .join(', ')}`
    );
    lines.push(`- **Reproducible ZIP Build**: ${b.reproducibleZipPassed ? 'Passed' : 'Failed'}`);

    if (b.lifecycleAudit.blockingReasons.length > 0) {
      lines.push('- **Strict Publish Gate Blockers**:');
      for (const reason of b.lifecycleAudit.blockingReasons) {
        lines.push(`  - ${reason}`);
      }
    }
    if (b.errors.length > 0) {
      lines.push(`- **Errors (${b.errors.length})**:`);
      for (const err of b.errors) {
        lines.push(
          `  - \`[${err.code}]\` (${err.scope}${err.field ? ` -> ${err.field}` : ''}): ${err.message}`
        );
      }
    }
    if (b.warnings.length > 0) {
      lines.push(`- **Warnings (${b.warnings.length})**:`);
      for (const w of b.warnings) {
        lines.push(
          `  - \`[${w.code}]\` (${w.scope}${w.field ? ` -> ${w.field}` : ''}): ${w.message}`
        );
      }
    }
    lines.push('');
  }

  lines.push('## Pack Publishing Eligibility', '');
  for (const p of report.packs) {
    lines.push(
      `- **\`${p.packId}\`** (\`${p.packLifecycle}\`): Strict publish eligible = **${p.eligibleForPublishing ? 'YES' : 'NO'}**`
    );
    for (const r of p.blockingReasons) {
      lines.push(`  - ${r}`);
    }
  }

  return `${lines.join('\n')}\n`;
}
