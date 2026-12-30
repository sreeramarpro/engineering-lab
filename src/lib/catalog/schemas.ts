import { z } from 'zod';
import {
  ContentLifecycleStatusSchema,
  LearningObjectiveSchema,
  SchemaVersionSchema,
  SemverStringSchema,
} from '@/lib/packages/schemas';

export const SHA256_REGEX = /^[a-f0-9]{64}$/;

export const PackageArtifactRefSchema = z
  .object({
    fileName: z.string().min(1),
    downloadPath: z.string().startsWith('/downloads/'),
    sizeBytes: z.number().int().nonnegative(),
    sha256: z.string().regex(SHA256_REGEX, 'sha256 must be a 64-char lowercase hex digest'),
    downloadAvailable: z.boolean(),
  })
  .superRefine((val, ctx) => {
    if (val.downloadAvailable && val.sizeBytes <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sizeBytes'],
        message: 'Available package artifact must have positive sizeBytes.',
      });
    }
  });

export const CatalogCompatibilitySchema = z.object({
  minAppVersion: SemverStringSchema,
  packageSchemaVersion: SchemaVersionSchema,
  offlineSupported: z.boolean(),
});

export const CatalogChapterSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  order: z.number().int().positive(),
  week: z.number().int().positive(),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  practiceCount: z.number().int().nonnegative(),
  assessmentQuestionCount: z.number().int().nonnegative(),
  experimentTitle: z.string().min(1),
  experimentRuntime: z.string().min(1),
  keywords: z.array(z.string()),
});

export const CatalogProjectSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  milestoneCount: z.number().int().positive().optional(),
  problemCount: z.number().int().positive().optional(),
});

export const CatalogSubjectSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().positive(),
  bookIds: z.array(z.string().min(1)),
  packIds: z.array(z.string().min(1)),
  estimatedHours: z.number().nonnegative(),
});

export const CatalogBookEntrySchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  shortDescription: z.string().min(1),
  detailedDescription: z.string().min(1),
  subjectId: z.string().min(1),
  subjectTitle: z.string().min(1),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']),
  estimatedHours: z.number().nonnegative(),
  intendedAudience: z.string().min(1),
  prerequisites: z.array(z.string()),
  learningOutcomes: z.array(LearningObjectiveSchema),
  chapterCount: z.number().int().nonnegative(),
  chapters: z.array(CatalogChapterSummarySchema),
  practicalExercisesCount: z.number().int().nonnegative(),
  interactiveExperimentsCount: z.number().int().nonnegative(),
  assessmentQuestionsCount: z.number().int().nonnegative(),
  glossaryTermsCount: z.number().int().nonnegative(),
  projects: z.array(CatalogProjectSummarySchema),
  keywords: z.array(z.string()),
  version: SemverStringSchema,
  compatibility: CatalogCompatibilitySchema,
  publicationStatus: ContentLifecycleStatusSchema,
  curriculumLifecycleStatus: ContentLifecycleStatusSchema,
  technicalVerification: z.enum(['passed', 'failed']),
  pedagogicalVerification: z.enum(['pending_human_review', 'verified']),
  includedInPackIds: z.array(z.string().min(1)),
  packageArtifact: PackageArtifactRefSchema,
  lastUpdated: z.string().min(1),
  purpose: z.string().min(1).optional(),
  topicCoverage: z.array(z.string().min(1)).optional(),
  proposedChapters: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        description: z.string().min(1),
        estimatedHours: z.number().positive(),
        concepts: z.array(z.string().min(1)).optional(),
        practicalApplication: z.string().min(1).optional(),
      })
    )
    .optional(),
  proposedModules: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        estimatedHours: z.number().positive(),
        overview: z.string().min(1),
        mainConcepts: z.array(z.string().min(1)),
        chapterIds: z.array(z.string().min(1)),
      })
    )
    .optional(),
  proposedCapstone: z
    .object({
      id: z.string().min(1),
      title: z.string().min(1),
      estimatedHours: z.number().positive(),
      summary: z.string().min(1),
      plannedIntegrations: z.array(z.string().min(1)),
    })
    .optional(),
  planningStatusTitle: z.string().min(1).optional(),
  planningStatusDescription: z.string().min(1).optional(),
  practicalLearningApproach: z.array(z.string().min(1)).optional(),
  assessmentApproach: z.array(z.string().min(1)).optional(),
  supportedCompetencies: z
    .array(
      z.object({
        id: z.string().min(1),
        description: z.string().min(1),
      })
    )
    .optional(),
  projectRelationship: z.string().min(1).optional(),
  difficultyProgression: z.string().min(1).optional(),
  scopeBoundaries: z
    .object({
      inScope: z.array(z.string().min(1)),
      outOfScope: z.array(z.string().min(1)),
    })
    .optional(),
}).superRefine((val, ctx) => {
  if (val.publicationStatus === 'proposed') {
    if (val.curriculumLifecycleStatus !== 'proposed') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['curriculumLifecycleStatus'],
        message: 'Proposed upcoming books must have curriculumLifecycleStatus="proposed".',
      });
    }
    if (val.packageArtifact.downloadAvailable || val.packageArtifact.sizeBytes > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['packageArtifact'],
        message: 'Proposed upcoming books must not have downloadable or non-zero package artifacts.',
      });
    }
    return;
  }

  if (val.estimatedHours <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['estimatedHours'],
      message: 'Non-proposed books must have positive estimatedHours.',
    });
  }
  if (val.learningOutcomes.length < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['learningOutcomes'],
      message: 'Non-proposed books must define at least one learning outcome.',
    });
  }
  if (val.chapterCount < 1 || val.chapters.length < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['chapters'],
      message: 'Non-proposed books must include at least one chapter.',
    });
  }
});

export const CatalogPackEntrySchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  shortDescription: z.string().min(1),
  detailedDescription: z.string().min(1),
  educationalPurpose: z.string().min(1),
  intendedAudience: z.string().min(1),
  subjectIds: z.array(z.string().min(1)).min(1),
  subjectTitles: z.array(z.string().min(1)).min(1),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']),
  bookIds: z.array(z.string().min(1)).min(1),
  totalBooks: z.number().int().positive(),
  totalChapters: z.number().int().positive(),
  estimatedTotalHours: z.number().positive(),
  releasedHours: z.number().nonnegative().optional(),
  releasedProjectHours: z.number().nonnegative().optional(),
  expandingHours: z.number().nonnegative().optional(),
  estimatedWeeks: z.number().int().positive(),
  prerequisites: z.array(z.string()),
  learningOutcomes: z.array(z.string().min(1)).min(1),
  learningSequence: z.array(
    z.object({
      week: z.number().int().positive(),
      title: z.string().min(1),
      focus: z.string().min(1),
      chapterCount: z.number().int().nonnegative(),
      availability: z.enum(['released', 'in-development', 'upcoming']).optional(),
      note: z.string().min(1).optional(),
    })
  ),
  practicalProjects: z.array(CatalogProjectSummarySchema),
  keywords: z.array(z.string()),
  version: SemverStringSchema,
  compatibility: CatalogCompatibilitySchema,
  publicationStatus: ContentLifecycleStatusSchema,
  curriculumLifecycleStatus: ContentLifecycleStatusSchema,
  technicalVerification: z.enum(['passed', 'failed']),
  pedagogicalVerification: z.enum(['pending_human_review', 'verified']),
  packageArtifact: PackageArtifactRefSchema,
  lastUpdated: z.string().min(1),
  extendedPacingNote: z.string().min(1).optional(),
});

export const PublicCatalogManifestSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  catalogVersion: SemverStringSchema,
  generatedAt: z.string().min(1),
  downloadBaseUrl: z.string().min(1),
  subjects: z.array(CatalogSubjectSchema),
  packs: z.array(CatalogPackEntrySchema),
  books: z.array(CatalogBookEntrySchema),
});
