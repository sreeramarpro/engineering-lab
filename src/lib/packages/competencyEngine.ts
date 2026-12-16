import type { LearnerState } from '@/types/curriculum';
import type {
  BookManifest,
  Chapter,
  CompetencyDefinition,
  PackManifest,
  ProjectManifest,
} from '@/types/package';
import type { SubmissionRecord } from '@/types/workspace';

export type CompetencyStatus = 'not-started' | 'in-progress' | 'achieved';

export interface CompetencyEvidenceRecord {
  kind: 'chapter-assessment' | 'exercise' | 'project-milestone' | 'project-submission';
  sourceId: string;
  provenanceLabel: string;
  verifiedAt?: string;
}

export interface CompetencyAttainment {
  competencyId: string;
  name: string;
  domain: string;
  status: CompetencyStatus;
  evidence: CompetencyEvidenceRecord[];
  missingExpectations: string[];
  explanation: string;
}

export interface PackBookStatusSummary {
  bookId: string;
  slug: string;
  required: boolean;
  installed: boolean;
  lifecycleStatus: string;
  chaptersTotal: number;
  chaptersMastered: number;
}

export interface PackProgressionSummary {
  packId: string;
  title: string;
  isExpanding: boolean;
  installedBookIds: string[];
  availableReleasedBookIds: string[];
  upcomingProposedBookIds: string[];
  bookStatuses: PackBookStatusSummary[];
  competencies: CompetencyAttainment[];
  achievedCompetencyCount: number;
  /** Only defined when every book in the pack is released & installed; never fabricated for expanding packs. */
  releasedBooksMasteredCount: number;
  releasedBooksCount: number;
  recommendedNextSteps: string[];
}

function getBookChaptersForCompetency(
  competencyId: string,
  books: { manifest: BookManifest; chapters: Chapter[] }[]
): Chapter[] {
  const matched: Chapter[] = [];
  for (const b of books) {
    const bookTagsCompetency = (b.manifest.competencyIds ?? []).includes(competencyId);
    for (const ch of b.chapters) {
      const chapterTags = (ch.competencyIds ?? []).includes(competencyId);
      const objTags = ch.learningObjectives.some((o) =>
        (o.competencyIds ?? []).includes(competencyId)
      );
      if (chapterTags || objTags || (bookTagsCompetency && ch.assessment)) {
        matched.push(ch);
      }
    }
  }
  return matched;
}

export function evaluateCompetencyAttainment({
  competency,
  learnerState,
  installedBooks,
  projects,
  projectSubmissions,
}: {
  competency: CompetencyDefinition;
  learnerState: LearnerState;
  installedBooks: { manifest: BookManifest; chapters: Chapter[] }[];
  projects: ProjectManifest[];
  projectSubmissions: SubmissionRecord[];
}): CompetencyAttainment {
  const evidence: CompetencyEvidenceRecord[] = [];
  const missingExpectations: string[] = [];

  // 1. Chapter assessment mastery evidence (never inferred from visits or time spent)
  const linkedChapters = getBookChaptersForCompetency(competency.id, installedBooks);
  const masteredChapters = linkedChapters.filter(
    (ch) => learnerState.lessonProgress[ch.id]?.status === 'mastered'
  );
  for (const ch of masteredChapters) {
    const lp = learnerState.lessonProgress[ch.id];
    evidence.push({
      kind: 'chapter-assessment',
      sourceId: ch.id,
      provenanceLabel: `Mastered chapter "${ch.title}" (${ch.bookId})`,
      verifiedAt: lp?.masteredAt,
    });
  }

  // 2. Solved practice & assessment exercises inside linked chapters
  for (const ch of linkedChapters) {
    const lp = learnerState.lessonProgress[ch.id];
    if (!lp) continue;
    const allAttempts = [
      ...Object.entries(lp.practiceResults),
      ...Object.entries(lp.assessmentResults),
    ];
    for (const [exId, attempt] of allAttempts) {
      if (attempt.solved && !attempt.pendingHumanReview) {
        evidence.push({
          kind: 'exercise',
          sourceId: exId,
          provenanceLabel: `Solved exercise "${exId}" in ${ch.id}`,
          verifiedAt: attempt.lastUpdatedAt,
        });
      }
    }
  }

  // 3. Project milestones & verified Project submissions
  const linkedProjects = projects.filter((p) => p.competencyIds.includes(competency.id));
  for (const proj of linkedProjects) {
    for (const m of proj.milestones) {
      const scopedKey =
        proj.compatibility?.legacyCapstoneBookId && proj.compatibility.legacyCapstoneBookId !== 'python'
          ? `${proj.compatibility.legacyCapstoneBookId}:${m.id}`
          : m.id;
      const ms = learnerState.capstoneMilestones[scopedKey];
      if (ms?.completed) {
        evidence.push({
          kind: 'project-milestone',
          sourceId: `${proj.id}:${m.id}`,
          provenanceLabel: `Completed milestone "${m.title}" in project "${proj.title}"`,
        });
      }
    }

    const passingSub = projectSubmissions.find(
      (s) => s.targetKey === `project:${proj.id}` && s.passed && !s.pendingHumanReview
    );
    if (passingSub) {
      evidence.push({
        kind: 'project-submission',
        sourceId: passingSub.submissionId,
        provenanceLabel: `Verified submission #${passingSub.attemptNumber} for "${proj.title}"`,
        verifiedAt: passingSub.submittedAt,
      });
    }
  }

  // Check evidence expectations
  for (const exp of competency.evidenceExpectations) {
    const matching = evidence.filter((e) => e.kind === exp.kind);
    const requiredCount = exp.minCount ?? 1;
    if (matching.length < requiredCount) {
      missingExpectations.push(
        `${exp.description} (${matching.length}/${requiredCount} verified)`
      );
    }
  }

  let status: CompetencyStatus = 'not-started';
  if (missingExpectations.length === 0 && evidence.length > 0) {
    status = 'achieved';
  } else if (evidence.length > 0) {
    status = 'in-progress';
  }

  const explanation =
    status === 'achieved'
      ? `Achieved with ${evidence.length} verified evidence record(s).`
      : status === 'in-progress'
      ? `In progress (${evidence.length} evidence record(s)); remaining: ${missingExpectations.join('; ')}.`
      : `No verified evidence yet. Required: ${missingExpectations.join('; ') || 'complete linked assessments or projects'}.`;

  return {
    competencyId: competency.id,
    name: competency.name,
    domain: competency.domain,
    status,
    evidence,
    missingExpectations,
    explanation,
  };
}

export function buildPackProgressionSummary({
  pack,
  installedBooks,
  catalogBookLifecycles,
  competencies,
  projects,
  learnerState,
  projectSubmissions,
}: {
  pack: PackManifest;
  installedBooks: { manifest: BookManifest; chapters: Chapter[] }[];
  catalogBookLifecycles: Record<string, string>;
  competencies: CompetencyDefinition[];
  projects: ProjectManifest[];
  learnerState: LearnerState;
  projectSubmissions: SubmissionRecord[];
}): PackProgressionSummary {
  const installedById = new Map(installedBooks.map((b) => [b.manifest.id, b]));
  const availableReleasedBookIds: string[] = [];
  const upcomingProposedBookIds: string[] = [];
  const installedBookIds: string[] = [];

  const bookStatuses: PackBookStatusSummary[] = pack.books
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((ref) => {
      const installed = installedById.get(ref.bookId);
      const lifecycle =
        installed?.manifest.lifecycleStatus ??
        catalogBookLifecycles[ref.bookId] ??
        ref.lifecycleHint ??
        'proposed';

      if (installed) installedBookIds.push(ref.bookId);
      if (lifecycle === 'published') availableReleasedBookIds.push(ref.bookId);
      if (lifecycle === 'proposed') upcomingProposedBookIds.push(ref.bookId);

      const chaptersTotal = installed?.chapters.length ?? 0;
      const chaptersMastered = installed
        ? installed.chapters.filter((c) => learnerState.lessonProgress[c.id]?.status === 'mastered').length
        : 0;

      return {
        bookId: ref.bookId,
        slug: ref.slug,
        required: ref.required,
        installed: Boolean(installed),
        lifecycleStatus: lifecycle,
        chaptersTotal,
        chaptersMastered,
      };
    });

  const packCompetencyIds = new Set(pack.competencyIds ?? []);
  const relevantCompetencies =
    packCompetencyIds.size > 0
      ? competencies.filter((c) => packCompetencyIds.has(c.id))
      : competencies.filter((c) => {
          const bookIdsInPack = new Set(pack.books.map((b) => b.bookId));
          const matchedProject = projects.some(
            (p) =>
              p.competencyIds.includes(c.id) &&
              (p.referencedByBooks?.some((bid) => bookIdsInPack.has(bid)) ||
                p.referencedByPacks?.includes(pack.id))
          );
          const matchedBook = installedBooks.some(
            (b) =>
              bookIdsInPack.has(b.manifest.id) &&
              (b.manifest.competencyIds ?? []).includes(c.id)
          );
          return matchedProject || matchedBook;
        });
  const competencyResults = relevantCompetencies.map((comp) =>
    evaluateCompetencyAttainment({
      competency: comp,
      learnerState,
      installedBooks,
      projects,
      projectSubmissions,
    })
  );

  const releasedBooksMasteredCount = bookStatuses.filter(
    (b) =>
      b.lifecycleStatus === 'published' &&
      b.installed &&
      b.chaptersTotal > 0 &&
      b.chaptersMastered === b.chaptersTotal
  ).length;

  const recommendedNextSteps: string[] = [];
  for (const bs of bookStatuses) {
    if (bs.lifecycleStatus === 'published' && !bs.installed) {
      recommendedNextSteps.push(`Install released book "${bs.bookId}" from the Bookshelf.`);
    } else if (bs.installed && bs.chaptersMastered < bs.chaptersTotal) {
      recommendedNextSteps.push(
        `Continue "${bs.bookId}" (${bs.chaptersMastered}/${bs.chaptersTotal} chapters mastered).`
      );
    }
  }

  return {
    packId: pack.id,
    title: pack.title,
    isExpanding: upcomingProposedBookIds.length > 0 || pack.lifecycleStatus !== 'published',
    installedBookIds,
    availableReleasedBookIds,
    upcomingProposedBookIds,
    bookStatuses,
    competencies: competencyResults,
    achievedCompetencyCount: competencyResults.filter((c) => c.status === 'achieved').length,
    releasedBooksMasteredCount,
    releasedBooksCount: availableReleasedBookIds.length,
    recommendedNextSteps,
  };
}
