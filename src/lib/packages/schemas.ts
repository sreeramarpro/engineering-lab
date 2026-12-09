import { z } from 'zod';

export const CURRENT_PACKAGE_SCHEMA_VERSION = '1.0.0' as const;
export const SUPPORTED_SCHEMA_MAJORS = new Set<number>([1]);

const SEMVER_REGEX = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseSemver(version: string): { major: number; minor: number; patch: number } | null {
  const m = SEMVER_REGEX.exec(version.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
  };
}

export function isSupportedSchemaVersion(version: string): boolean {
  const parsed = parseSemver(version);
  if (!parsed) return false;
  return SUPPORTED_SCHEMA_MAJORS.has(parsed.major);
}

/** Strict book-internal relative POSIX path (rejects `/`, `\`, drive letters, URLs, and `..`). */
export function isSafeBookRelativePath(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  if (value.includes('\0') || value.includes('\\')) return false;
  if (value.startsWith('/') || value.startsWith('~')) return false;
  if (/^[a-zA-Z]:/.test(value)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const segments = value.split('/');
  if (segments.some((s) => s === '..' || s === '')) return false;
  return true;
}

/** Pack-to-book relative reference path (allows relative `../` to shared canonical `books/` dir, forbids absolute/URL). */
export function isSafePackBookRefPath(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  if (value.includes('\0') || value.includes('\\')) return false;
  if (value.startsWith('/') || value.startsWith('~')) return false;
  if (/^[a-zA-Z]:/.test(value)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const segments = value.split('/');
  if (segments.some((s) => s === '')) return false;
  return true;
}

export const SchemaVersionSchema = z
  .string()
  .regex(SEMVER_REGEX, 'schemaVersion must be a valid SemVer string (e.g. 1.0.0)')
  .refine(isSupportedSchemaVersion, {
    message: 'Unsupported package schemaVersion; supported major version is 1.x.x',
  });

export const SemverStringSchema = z
  .string()
  .regex(SEMVER_REGEX, 'Version must follow SemVer format (e.g. 1.0.0)');

export const ContentLifecycleStatusSchema = z.enum([
  'draft',
  'reviewed',
  'verified',
  'published',
]);

export const BloomLevelSchema = z.enum([
  'remember',
  'understand',
  'apply',
  'analyze',
  'evaluate',
  'create',
]);

export const LearningObjectiveSchema = z.object({
  id: z.string().min(1),
  statement: z.string().min(1),
  bloomLevel: BloomLevelSchema,
  assessedBy: z.array(z.string().min(1)),
});

export const SafeBookRelativePathSchema = z
  .string()
  .min(1)
  .refine(isSafeBookRelativePath, {
    message: 'Must be a safe relative POSIX path within the book directory (no leading slash, URL, or ..)',
  });

export const AssetReferenceSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['diagram', 'image', 'data', 'code-sample', 'document']),
  title: z.string().min(1),
  relativePath: SafeBookRelativePathSchema,
  mimeType: z.string().min(1),
  altText: z.string().optional(),
  caption: z.string().optional(),
});

export const LessonSectionSchema = z.object({
  id: z.string().min(1),
  key: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'T']),
  type: z.enum([
    'introduction',
    'explanation',
    'internals',
    'visualization',
    'experiment',
    'practice',
    'troubleshooting',
    'application',
    'assessment',
  ]),
  title: z.string().min(1),
  summary: z.string().optional(),
  requiredForCompletion: z.boolean(),
});

export const ExerciseSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['mcq', 'predict-output', 'fill-code', 'debug', 'coding']),
  title: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.string()).optional(),
  correctAnswer: z.union([z.string(), z.number()]).optional(),
  codeSnippet: z.string().optional(),
  starterCode: z.string().optional(),
  pythonTestHarness: z.string().optional(),
  expectedOutput: z.string().optional(),
  requiredPatterns: z.array(z.string()).optional(),
  hints: z.array(z.string()),
  explanation: z.string().min(1),
  solutionCode: z.string().optional(),
  difficulty: z.enum(['beginner', 'developing', 'intermediate']).optional(),
  objectiveIds: z.array(z.string().min(1)).optional(),
});

export const AssessmentSchema = z.object({
  passingDescription: z.string().min(1),
  questions: z.array(ExerciseSchema),
  masteryChallenge: ExerciseSchema,
});

export const CodeBlockSchema = z.object({
  title: z.string().optional(),
  language: z.enum(['python', 'bash', 'json', 'yaml', 'text', 'ini']),
  code: z.string(),
  caption: z.string().optional(),
});

export const CommandBreakdownSchema = z.object({
  command: z.string().min(1),
  summary: z.string().min(1),
  parts: z.array(
    z.object({
      token: z.string(),
      meaning: z.string(),
    })
  ),
  sampleOutput: z.string().optional(),
});

export const ConceptCalloutSchema = z.object({
  term: z.string().min(1),
  definition: z.string().min(1),
  analogy: z.string().optional(),
});

export const MisconceptionSchema = z.object({
  myth: z.string().min(1),
  reality: z.string().min(1),
});

export const InternalStepSchema = z.object({
  step: z.number().int().positive(),
  title: z.string().min(1),
  detail: z.string().min(1),
  memoryOrStateNote: z.string().optional(),
});

export const TroubleshootingItemSchema = z.object({
  symptom: z.string().min(1),
  cause: z.string().min(1),
  fix: z.string().min(1),
});

export const LabExperimentSchema = z.object({
  title: z.string().min(1),
  instructions: z.string().min(1),
  runtime: z.enum(['pyodide', 'wsl-local', 'git-sim', 'network-sim', 'declarative']),
  starterCode: z.string(),
  suggestedTweaks: z.array(z.string()),
  whyItHappens: z.string().min(1),
  localGuide: z.object({
    environmentLabel: z.string().min(1),
    filename: z.string().min(1),
    terminalCommands: z.array(z.string()),
    comparisonNote: z.string().min(1),
  }),
});

export const ChapterSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: z.string().min(1),
  slug: z.string().min(1),
  bookId: z.string().min(1),
  moduleId: z.string().min(1),
  moduleTitle: z.string().min(1),
  order: z.number().int().positive(),
  week: z.number().int().positive(),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  prerequisites: z.array(z.string().min(1)),
  prerequisiteConcepts: z.array(z.string().min(1)),
  relatedChapters: z.array(z.string().min(1)),
  keywords: z.array(z.string()),
  commands: z.array(z.string()).optional(),
  objectives: z.array(z.string().min(1)).min(1),
  learningObjectives: z.array(LearningObjectiveSchema).min(1),
  sections: z.array(LessonSectionSchema).min(1),
  explanation: z.object({
    overview: z.array(z.string().min(1)).min(1),
    whyItExists: z.string().min(1),
    problemItSolves: z.string().min(1),
    definitions: z.array(ConceptCalloutSchema),
    realWorldExamples: z.array(z.string().min(1)),
    codeExamples: z.array(CodeBlockSchema),
    commandExamples: z.array(CommandBreakdownSchema).optional(),
    misconceptions: z.array(MisconceptionSchema),
  }),
  internals: z.object({
    summary: z.string().min(1),
    mechanismSteps: z.array(InternalStepSchema).min(1),
    deepDiveNote: z.string().min(1),
  }),
  assets: z.array(AssetReferenceSchema),
  visualization: z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    whatYouAreSeeing: z.string().min(1),
  }),
  experiment: LabExperimentSchema,
  practice: z.array(ExerciseSchema).min(1),
  troubleshooting: z.array(TroubleshootingItemSchema),
  practicalApplication: z.object({
    summary: z.string().min(1),
    useCases: z
      .array(
        z.object({
          role: z.string().min(1),
          scenario: z.string().min(1),
        })
      )
      .min(1),
  }),
  assessment: AssessmentSchema,
  lifecycleStatus: ContentLifecycleStatusSchema,
});

export const CurriculumMapSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  subjectObjectives: z.array(LearningObjectiveSchema).min(1),
  bookPrerequisites: z.array(z.string().min(1)),
  externalPrerequisites: z.array(z.string().min(1)).optional(),
  conceptDependencies: z.array(
    z.object({
      fromConcept: z.string().min(1),
      toConcept: z.string().min(1),
      relation: z.enum(['prerequisite', 'builds-on', 'contrasts-with']),
      chapterId: z.string().min(1).optional(),
    })
  ),
  chapterOutcomes: z
    .array(
      z.object({
        chapterId: z.string().min(1),
        order: z.number().int().positive(),
        objectiveIds: z.array(z.string().min(1)).min(1),
        prerequisites: z.array(z.string().min(1)),
      })
    )
    .min(1),
  assessmentCoverage: z
    .array(
      z.object({
        chapterId: z.string().min(1),
        practiceCount: z.number().int().nonnegative(),
        assessmentQuestionCount: z.number().int().nonnegative(),
        hasMasteryChallenge: z.boolean(),
        coveredObjectiveIds: z.array(z.string().min(1)),
      })
    )
    .min(1),
  practicalCompetencies: z.array(z.string().min(1)).min(1),
  completionCriteria: z.object({
    minimumPracticeSolvedRatio: z.number().min(0).max(1),
    requireAllAssessmentQuestions: z.boolean(),
    requireMasteryChallenge: z.boolean(),
    requireExperimentRun: z.boolean(),
    description: z.string().min(1),
  }),
});

export const QualityReportSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  lifecycleStatus: ContentLifecycleStatusSchema,
  lastUpdatedAt: z.string().min(1),
  reviewedBy: z.string().optional(),
  pedagogicalVerification: z.enum(['pending_human_review', 'verified']),
  checks: z.array(
    z.object({
      name: z.string().min(1),
      status: z.enum(['passed', 'pending', 'failed']),
      notes: z.string().min(1),
    })
  ),
  notes: z.string().min(1),
});

export const BookManifestSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  description: z.string().min(1),
  accentLabel: z.string().min(1),
  iconKey: z.string().min(1),
  contentVersion: SemverStringSchema,
  subject: z.string().min(1),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']),
  estimatedHours: z.number().positive(),
  prerequisites: z.array(z.string().min(1)),
  learningOutcomes: z.array(LearningObjectiveSchema).min(1),
  modules: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        description: z.string().min(1),
        chapterIds: z.array(z.string().min(1)).min(1),
      })
    )
    .min(1),
  chapterFiles: z.array(SafeBookRelativePathSchema).min(1),
  curriculumMapPath: SafeBookRelativePathSchema,
  glossaryPath: SafeBookRelativePathSchema,
  referencesPath: SafeBookRelativePathSchema,
  qualityReportPath: SafeBookRelativePathSchema,
  projectsPath: SafeBookRelativePathSchema.optional(),
  weeklyProblemsPath: SafeBookRelativePathSchema.optional(),
  assetsDir: SafeBookRelativePathSchema,
  lifecycleStatus: ContentLifecycleStatusSchema,
});

export const PackManifestSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  description: z.string().min(1),
  packageVersion: SemverStringSchema,
  lifecycleStatus: ContentLifecycleStatusSchema,
  authors: z
    .array(
      z.object({
        name: z.string().min(1),
        role: z.string().optional(),
      })
    )
    .min(1),
  license: z.string().min(1),
  tags: z.array(z.string().min(1)),
  books: z
    .array(
      z.object({
        bookId: z.string().min(1),
        slug: z.string().min(1),
        path: z.string().min(1).refine(isSafePackBookRefPath, {
          message: 'Book path must be a safe relative POSIX path',
        }),
        versionConstraint: z.string().min(1),
        required: z.boolean(),
        order: z.number().int().positive(),
      })
    )
    .min(1),
  learningPath: z.array(
    z.object({
      week: z.number().int().positive(),
      title: z.string().min(1),
      focus: z.string().min(1),
      lessonIds: z.array(z.string().min(1)),
      csTopicNote: z.string().min(1),
    })
  ),
  capstoneProjectPath: z
    .string()
    .min(1)
    .refine(isSafePackBookRefPath, {
      message: 'capstoneProjectPath must be a safe relative POSIX path',
    })
    .optional(),
  metadata: z.object({
    targetAudience: z.string().min(1),
    estimatedWeeks: z.number().int().positive(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
    minAppVersion: SemverStringSchema.optional(),
  }),
});

export const BookGlossaryFileSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  terms: z.array(
    z.object({
      id: z.string().min(1),
      term: z.string().min(1),
      courseId: z.string().min(1),
      shortDef: z.string().min(1),
      engineeringContext: z.string().min(1),
      relatedLessonId: z.string().min(1).optional(),
    })
  ),
});

export const BookReferencesFileSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  references: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1),
      url: z
        .string()
        .url()
        .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
          message: 'Reference URLs must use http:// or https://',
        })
        .optional(),
      kind: z.enum(['official-docs', 'specification', 'book', 'article', 'tool']),
      notes: z.string().min(1),
      chapterIds: z.array(z.string().min(1)).optional(),
    })
  ),
});

export const BookProjectsFileSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  milestones: z.array(
    z.object({
      id: z.string().min(1),
      number: z.number().int().positive(),
      title: z.string().min(1),
      summary: z.string().min(1),
      instructions: z.array(z.string().min(1)).min(1),
      acceptanceCriteria: z.array(z.string().min(1)).min(1),
      practicalTask: z.object({
        prompt: z.string().min(1),
        runtime: z.enum(['pyodide', 'local-cli']),
        starterCode: z.string(),
        testHarness: z.string().optional(),
        localCommands: z.array(z.string()),
        filename: z.string().min(1),
      }),
    })
  ),
});

export const BookWeeklyProblemsFileSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  bookId: z.string().min(1),
  contentVersion: SemverStringSchema,
  problems: z.array(
    z.object({
      id: z.string().min(1),
      week: z.number().int().positive(),
      difficulty: z.enum(['Beginner', 'Developing', 'Intermediate']),
      title: z.string().min(1),
      conceptTag: z.string().min(1),
      prompt: z.string().min(1),
      starterCode: z.string(),
      pythonTestHarness: z.string().min(1),
      hints: z.array(z.string()),
      solutionCode: z.string().min(1),
      explanation: z.string().min(1),
    })
  ),
});

/**
 * Forward migration hook for legacy `0.9.x` manifests/chapters before v1.0.0 schema validation.
 * Unsupported major versions (for example `2.0.0`) are intentionally returned untouched so schema validation rejects them explicitly.
 */
export function migratePackageSchema(raw: unknown): {
  migratedFrom: string | null;
  data: unknown;
} {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { migratedFrom: null, data: raw };
  }
  const obj = raw as Record<string, unknown>;
  const ver = typeof obj.schemaVersion === 'string' ? obj.schemaVersion.trim() : '';

  if (ver.startsWith('0.9.')) {
    const cloned: Record<string, unknown> = { ...obj, schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION };
    if (!cloned.lifecycleStatus) {
      cloned.lifecycleStatus = 'draft';
    }
    if (typeof cloned.version === 'string' && !cloned.packageVersion && !cloned.contentVersion) {
      if (Array.isArray(cloned.books)) {
        cloned.packageVersion = cloned.version;
      } else {
        cloned.contentVersion = cloned.version;
      }
      delete cloned.version;
    }
    return { migratedFrom: ver, data: cloned };
  }

  return { migratedFrom: null, data: raw };
}
