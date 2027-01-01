import { z } from 'zod';

export const LegacyExerciseKindSchema = z.enum([
  'mcq',
  'predict-output',
  'fill-code',
  'debug',
  'coding',
]);

export const CanonicalAssessmentTypeSchema = z.enum([
  'multiple-choice',
  'multiple-select',
  'predict-output',
  'fill-code',
  'code-challenge',
  'sql-challenge',
  'debugging',
  'ordering',
  'matching',
  'numerical',
  'short-answer',
  'practical-challenge',
]);

export const ExerciseKindSchema = z.union([
  LegacyExerciseKindSchema,
  CanonicalAssessmentTypeSchema,
]);

export const GradingModeSchema = z.enum(['auto', 'rubric-self', 'human-review']);

export const FillCodeBlankSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  caseSensitive: z.boolean().optional(),
});

export const OrderingItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const MatchingPairSchema = z.object({
  id: z.string().min(1),
  left: z.string().min(1),
  right: z.string().min(1),
});

export const RubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean().optional(),
});

export const SqlTestHarnessSchema = z.object({
  datasetId: z.string().min(1).optional(),
  seedSql: z.string().optional(),
  expectedSql: z.string().optional(),
  expectedColumns: z.array(z.string().min(1)).optional(),
  expectedRows: z.array(z.array(z.unknown())).optional(),
  orderMatters: z.boolean().optional(),
  floatTolerance: z.number().nonnegative().optional(),
  readOnly: z.boolean().optional(),
  assertionSql: z.string().optional(),
  timeoutMs: z.number().int().min(500).max(30000).optional(),
});

export const ExerciseBaseObjectSchema = z.object({
  id: z.string().min(1),
  kind: ExerciseKindSchema,
  title: z.string().min(1),
  prompt: z.string().min(1),
  assessmentSchemaVersion: z.string().min(1).optional(),
  questionVersion: z.string().min(1).optional(),
  gradingMode: GradingModeSchema.optional(),
  allowRetry: z.boolean().optional(),
  maxAttempts: z.number().int().positive().optional(),
  timeoutMs: z.number().int().min(500).max(30000).optional(),

  options: z.array(z.string()).optional(),
  correctAnswer: z.union([z.string(), z.number()]).optional(),
  correctIndices: z.array(z.number().int().nonnegative()).optional(),

  codeSnippet: z.string().optional(),
  starterCode: z.string().optional(),
  pythonTestHarness: z.string().optional(),
  expectedOutput: z.string().optional(),
  requiredPatterns: z.array(z.string()).optional(),
  solutionCode: z.string().optional(),

  codeTemplate: z.string().optional(),
  blanks: z.array(FillCodeBlankSchema).optional(),

  orderingItems: z.array(OrderingItemSchema).optional(),
  correctOrder: z.array(z.string().min(1)).optional(),

  matchingPairs: z.array(MatchingPairSchema).optional(),

  correctNumber: z.number().finite().optional(),
  tolerance: z.number().nonnegative().optional(),
  unit: z.string().optional(),

  rubricCriteria: z.array(RubricCriterionSchema).optional(),
  sampleResponse: z.string().optional(),
  minLength: z.number().int().nonnegative().optional(),
  expectedKeywords: z.array(z.string().min(1)).optional(),
  humanReviewPrompt: z.string().optional(),

  checklistCriteria: z.array(z.string().min(1)).optional(),
  localCommands: z.array(z.string().min(1)).optional(),

  datasetId: z.string().min(1).optional(),
  sqlTestHarness: SqlTestHarnessSchema.optional(),

  hints: z.array(z.string()),
  explanation: z.string().min(1),
  difficulty: z.enum(['beginner', 'developing', 'intermediate']).optional(),
  objectiveIds: z.array(z.string().min(1)).optional(),
});

/**
 * Validates type-specific grading contract invariants while preserving backwards-compatibility
 * with existing Phase 1 exercises.
 */
export const ValidatedExerciseSchema = ExerciseBaseObjectSchema.superRefine((ex, ctx) => {
  const mode = ex.gradingMode;

  if (ex.kind === 'multiple-select') {
    if (!ex.options || ex.options.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: 'multiple-select requires at least 2 options',
      });
    }
    if (!ex.correctIndices || ex.correctIndices.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctIndices'],
        message: 'multiple-select requires non-empty correctIndices',
      });
    } else if (ex.options) {
      for (const idx of ex.correctIndices) {
        if (idx >= ex.options.length) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['correctIndices'],
            message: `correctIndices index ${idx} exceeds options length ${ex.options.length}`,
          });
        }
      }
    }
  }

  if (ex.kind === 'ordering') {
    if (!ex.orderingItems || ex.orderingItems.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['orderingItems'],
        message: 'ordering requires at least 2 orderingItems',
      });
    }
    if (!ex.correctOrder || ex.correctOrder.length !== (ex.orderingItems?.length ?? 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctOrder'],
        message: 'ordering requires correctOrder covering every orderingItem id',
      });
    }
  }

  if (ex.kind === 'matching') {
    if (!ex.matchingPairs || ex.matchingPairs.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['matchingPairs'],
        message: 'matching requires at least 2 matchingPairs',
      });
    }
  }

  if (ex.kind === 'numerical') {
    if (typeof ex.correctNumber !== 'number' || Number.isNaN(ex.correctNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctNumber'],
        message: 'numerical requires a finite numeric correctNumber',
      });
    }
  }

  if (ex.kind === 'short-answer' && mode === 'auto') {
    if (!ex.expectedKeywords || ex.expectedKeywords.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expectedKeywords'],
        message: 'short-answer with auto grading requires expectedKeywords (or use rubric-self / human-review)',
      });
    }
  }

  if (ex.kind === 'short-answer' && (mode ?? 'rubric-self') === 'rubric-self') {
    if (!ex.rubricCriteria || ex.rubricCriteria.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rubricCriteria'],
        message: 'short-answer with rubric-self mode requires rubricCriteria',
      });
    }
  }
});
