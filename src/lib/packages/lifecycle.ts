import type {
  BookManifest,
  Chapter,
  CompetencyDefinition,
  ContentLifecycleStatus,
  PackManifest,
  ProjectManifest,
  QualityReport,
} from '@/types/package';
import type { LoadedBookPackage, LoadedPackBundle, ValidationIssue } from '@/lib/packages/validator';

export const LIFECYCLE_ORDER: readonly ContentLifecycleStatus[] = [
  'proposed',
  'draft',
  'reviewed',
  'verified',
  'published',
] as const;

export interface LifecycleTransitionEvidence {
  technicalChecksPassed: boolean;
  pedagogicalVerification: QualityReport['pedagogicalVerification'];
  reviewedBy?: string;
  reproduciblePackageVerified?: boolean;
}

export interface LifecycleTransitionResult {
  allowed: boolean;
  fromStatus: ContentLifecycleStatus;
  toStatus: ContentLifecycleStatus;
  reasons: string[];
}

const ALLOWED_TRANSITIONS: Record<ContentLifecycleStatus, readonly ContentLifecycleStatus[]> = {
  proposed: ['proposed', 'draft'],
  draft: ['draft', 'reviewed'],
  reviewed: ['draft', 'reviewed', 'verified'],
  verified: ['draft', 'reviewed', 'verified', 'published'],
  published: ['draft', 'reviewed', 'published'],
};

/**
 * Evaluates whether transitioning a package between two curriculum lifecycle states
 * satisfies Milestone 5 editorial, technical, and human approval requirements.
 */
export function validateLifecycleTransition(
  fromStatus: ContentLifecycleStatus,
  toStatus: ContentLifecycleStatus,
  evidence: LifecycleTransitionEvidence
): LifecycleTransitionResult {
  const reasons: string[] = [];

  if (!ALLOWED_TRANSITIONS[fromStatus].includes(toStatus)) {
    reasons.push(
      `Invalid lifecycle transition "${fromStatus}" -> "${toStatus}". Allowed targets from "${fromStatus}": ${ALLOWED_TRANSITIONS[fromStatus].join(', ')}.`
    );
  }

  const hasReviewer = Boolean(evidence.reviewedBy && evidence.reviewedBy.trim().length > 0);

  if (toStatus === 'reviewed' && !hasReviewer) {
    reasons.push('Promoting to "reviewed" requires a named human reviewer in qualityReport.reviewedBy.');
  }

  if (toStatus === 'verified') {
    if (!evidence.technicalChecksPassed) {
      reasons.push('Promoting to "verified" requires passing technical schema and integrity checks.');
    }
    if (evidence.pedagogicalVerification !== 'verified') {
      reasons.push(
        'Promoting to "verified" requires qualityReport.pedagogicalVerification === "verified" (human sign-off).'
      );
    }
    if (!hasReviewer) {
      reasons.push('Promoting to "verified" requires qualityReport.reviewedBy attribution.');
    }
  }

  if (toStatus === 'published') {
    if (fromStatus !== 'verified' && fromStatus !== 'published') {
      reasons.push(
        `Only "verified" packages may transition to "published" (current state is "${fromStatus}").`
      );
    }
    if (!evidence.technicalChecksPassed) {
      reasons.push('Publishing requires passing technical schema, referential integrity, and package validation.');
    }
    if (evidence.pedagogicalVerification !== 'verified') {
      reasons.push(
        'Publishing requires qualityReport.pedagogicalVerification === "verified". Technical validation alone cannot publish unreviewed content.'
      );
    }
    if (!hasReviewer) {
      reasons.push('Publishing requires a recorded human reviewer in qualityReport.reviewedBy.');
    }
    if (evidence.reproduciblePackageVerified === false) {
      reasons.push('Publishing requires verified reproducible ZIP package generation.');
    }
  }

  return {
    allowed: reasons.length === 0,
    fromStatus,
    toStatus,
    reasons,
  };
}

export interface BookLifecycleAudit {
  bookId: string;
  title: string;
  manifestLifecycle: ContentLifecycleStatus;
  qualityReportLifecycle: ContentLifecycleStatus;
  pedagogicalVerification: QualityReport['pedagogicalVerification'];
  reviewedBy?: string;
  chapterLifecycleSummary: Record<ContentLifecycleStatus, number>;
  eligibleForPublishing: boolean;
  blockingReasons: string[];
  issues: ValidationIssue[];
}

/**
 * Audits lifecycle state consistency across book.json, quality-report.json, and all chapters,
 * and determines strictly whether the book is eligible for public catalog publication.
 */
export function auditBookLifecycle(
  book: LoadedBookPackage,
  technicalChecksPassed: boolean
): BookLifecycleAudit {
  const issues: ValidationIssue[] = [];
  const blockingReasons: string[] = [];

  const chapterSummary: Record<ContentLifecycleStatus, number> = {
    proposed: 0,
    draft: 0,
    reviewed: 0,
    verified: 0,
    published: 0,
  };
  for (const ch of book.chapters) {
    chapterSummary[ch.lifecycleStatus] += 1;
  }

  if (book.manifest.lifecycleStatus !== book.qualityReport.lifecycleStatus) {
    const msg = `book.json lifecycleStatus ("${book.manifest.lifecycleStatus}") disagrees with quality-report.json lifecycleStatus ("${book.qualityReport.lifecycleStatus}").`;
    issues.push({
      level: 'error',
      code: 'INVALID_LIFECYCLE',
      scope: `book:${book.manifest.id}`,
      field: 'lifecycleStatus',
      message: msg,
    });
    blockingReasons.push(msg);
  }

  const effectiveStatus = book.qualityReport.lifecycleStatus;
  const hasReviewer = Boolean(book.qualityReport.reviewedBy?.trim());

  if (
    (effectiveStatus === 'verified' || effectiveStatus === 'published') &&
    book.qualityReport.pedagogicalVerification !== 'verified'
  ) {
    const msg = `Book "${book.manifest.id}" claims lifecycleStatus "${effectiveStatus}" while pedagogicalVerification is "${book.qualityReport.pedagogicalVerification}".`;
    issues.push({
      level: 'error',
      code: 'INVALID_LIFECYCLE',
      scope: `book:${book.manifest.id}:quality-report.json`,
      field: 'pedagogicalVerification',
      message: msg,
    });
    blockingReasons.push(msg);
  }

  if (
    (effectiveStatus === 'reviewed' || effectiveStatus === 'verified' || effectiveStatus === 'published') &&
    !hasReviewer
  ) {
    const msg = `Book "${book.manifest.id}" has lifecycleStatus "${effectiveStatus}" without qualityReport.reviewedBy human attribution.`;
    issues.push({
      level: 'error',
      code: 'INVALID_LIFECYCLE',
      scope: `book:${book.manifest.id}:quality-report.json`,
      field: 'reviewedBy',
      message: msg,
    });
    blockingReasons.push(msg);
  }

  // Verified/published books cannot silently ship draft chapters
  if (effectiveStatus === 'verified' || effectiveStatus === 'published') {
    for (const ch of book.chapters) {
      if (ch.lifecycleStatus === 'draft' || ch.lifecycleStatus === 'reviewed') {
        const msg = `Chapter "${ch.id}" is still "${ch.lifecycleStatus}" inside a book marked "${effectiveStatus}".`;
        issues.push({
          level: 'error',
          code: 'INVALID_LIFECYCLE',
          scope: `book:${book.manifest.id}:chapter:${ch.id}`,
          field: 'lifecycleStatus',
          message: msg,
        });
        blockingReasons.push(msg);
      }
    }
  }

  if (!technicalChecksPassed) {
    blockingReasons.push('Book has unresolved technical or authoring validation errors.');
  }
  if (effectiveStatus !== 'verified' && effectiveStatus !== 'published') {
    blockingReasons.push(
      `Current lifecycleStatus is "${effectiveStatus}" (must reach "verified" with human sign-off before publishing).`
    );
  }
  if (book.qualityReport.pedagogicalVerification !== 'verified') {
    blockingReasons.push(
      `pedagogicalVerification is "${book.qualityReport.pedagogicalVerification}" (requires human pedagogical review).`
    );
  }

  const eligibleForPublishing =
    technicalChecksPassed &&
    issues.every((i) => i.level !== 'error') &&
    (effectiveStatus === 'verified' || effectiveStatus === 'published') &&
    book.qualityReport.pedagogicalVerification === 'verified' &&
    hasReviewer;

  return {
    bookId: book.manifest.id,
    title: book.manifest.title,
    manifestLifecycle: book.manifest.lifecycleStatus,
    qualityReportLifecycle: book.qualityReport.lifecycleStatus,
    pedagogicalVerification: book.qualityReport.pedagogicalVerification,
    reviewedBy: book.qualityReport.reviewedBy,
    chapterLifecycleSummary: chapterSummary,
    eligibleForPublishing,
    blockingReasons: Array.from(new Set(blockingReasons)),
    issues,
  };
}

export interface PackPublishingEligibility {
  packId: string;
  packLifecycle: ContentLifecycleStatus;
  eligibleForPublishing: boolean;
  blockingReasons: string[];
  bookAudits: BookLifecycleAudit[];
}

export function evaluatePackPublishingEligibility(
  bundle: LoadedPackBundle,
  bookAudits: BookLifecycleAudit[]
): PackPublishingEligibility {
  const reasons: string[] = [];
  const pStatus = bundle.pack.lifecycleStatus;

  if (pStatus !== 'verified' && pStatus !== 'published') {
    reasons.push(
      `Pack "${bundle.pack.id}" has lifecycleStatus "${pStatus}" (requires "verified" before publishing).`
    );
  }

  for (const audit of bookAudits) {
    if (!audit.eligibleForPublishing) {
      reasons.push(
        `Included book "${audit.bookId}" is not eligible for publishing: ${audit.blockingReasons.join(' ')}`
      );
    }
  }

  return {
    packId: bundle.pack.id,
    packLifecycle: pStatus,
    eligibleForPublishing: reasons.length === 0,
    blockingReasons: reasons,
    bookAudits,
  };
}

export function auditProjectLifecycle(project: ProjectManifest): {
  eligibleForPublishing: boolean;
  blockingReasons: string[];
} {
  const blockingReasons: string[] = [];
  if (project.lifecycleStatus !== 'verified' && project.lifecycleStatus !== 'published') {
    blockingReasons.push(
      `Project "${project.id}" has lifecycleStatus "${project.lifecycleStatus}" (requires "verified" or "published").`
    );
  }
  if (project.milestones.length === 0) {
    blockingReasons.push(`Project "${project.id}" must declare at least one milestone.`);
  }
  return {
    eligibleForPublishing: blockingReasons.length === 0,
    blockingReasons,
  };
}

export function auditCompetencyLifecycle(competency: CompetencyDefinition): {
  valid: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (competency.observableOutcomes.length === 0) {
    reasons.push(`Competency "${competency.id}" has no observableOutcomes.`);
  }
  if (competency.evidenceExpectations.length === 0) {
    reasons.push(`Competency "${competency.id}" has no evidenceExpectations.`);
  }
  return {
    valid: reasons.length === 0,
    reasons,
  };
}

export function isStrictLifecycleConsistent(
  manifest: BookManifest,
  chapters: Chapter[],
  qualityReport: QualityReport,
  pack?: PackManifest
): ValidationIssue[] {
  const dummyBook: LoadedBookPackage = {
    manifest,
    chapters,
    qualityReport,
    curriculumMap: {
      schemaVersion: manifest.schemaVersion,
      bookId: manifest.id,
      contentVersion: manifest.contentVersion,
      subjectObjectives: manifest.learningOutcomes,
      bookPrerequisites: manifest.prerequisites,
      conceptDependencies: [],
      chapterOutcomes: [],
      assessmentCoverage: [],
      practicalCompetencies: ['n/a'],
      completionCriteria: {
        minimumPracticeSolvedRatio: 1,
        requireAllAssessmentQuestions: true,
        requireMasteryChallenge: true,
        requireExperimentRun: true,
        description: 'n/a',
      },
    },
    glossary: { schemaVersion: manifest.schemaVersion, bookId: manifest.id, contentVersion: manifest.contentVersion, terms: [] },
    references: { schemaVersion: manifest.schemaVersion, bookId: manifest.id, contentVersion: manifest.contentVersion, references: [] },
  };
  const audit = auditBookLifecycle(dummyBook, true);
  const issues = [...audit.issues];

  if (pack && (pack.lifecycleStatus === 'verified' || pack.lifecycleStatus === 'published')) {
    if (manifest.lifecycleStatus !== 'verified' && manifest.lifecycleStatus !== 'published') {
      issues.push({
        level: 'error',
        code: 'INVALID_LIFECYCLE',
        scope: `pack:${pack.id}:book:${manifest.id}`,
        field: 'lifecycleStatus',
        message: `Pack "${pack.id}" is "${pack.lifecycleStatus}" while included book "${manifest.id}" is still "${manifest.lifecycleStatus}".`,
      });
    }
  }

  return issues;
}
