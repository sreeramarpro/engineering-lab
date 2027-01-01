export const CURRENT_ASSESSMENT_SCHEMA_VERSION = '1.0.0' as const;

export type CanonicalAssessmentType =
  | 'multiple-choice'
  | 'multiple-select'
  | 'predict-output'
  | 'fill-code'
  | 'code-challenge'
  | 'sql-challenge'
  | 'debugging'
  | 'ordering'
  | 'matching'
  | 'numerical'
  | 'short-answer'
  | 'practical-challenge';

export type LegacyExerciseKind = 'mcq' | 'predict-output' | 'fill-code' | 'debug' | 'coding';

export type ExerciseKind = LegacyExerciseKind | CanonicalAssessmentType;

export type GradingMode = 'auto' | 'rubric-self' | 'human-review';

export interface FillCodeBlank {
  id: string;
  label?: string;
  acceptedAnswers: string[];
  caseSensitive?: boolean;
}

export interface OrderingItem {
  id: string;
  text: string;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface RubricCriterion {
  id: string;
  label: string;
  required?: boolean;
}

export interface ExtendedAssessmentFields {
  assessmentSchemaVersion?: string;
  questionVersion?: string;
  gradingMode?: GradingMode;
  allowRetry?: boolean;
  maxAttempts?: number;
  timeoutMs?: number;

  // multiple-select
  correctIndices?: number[];

  // fill-code (declarative blank mode; starterCode + pythonTestHarness also supported)
  codeTemplate?: string;
  blanks?: FillCodeBlank[];

  // ordering
  orderingItems?: OrderingItem[];
  correctOrder?: string[];

  // matching
  matchingPairs?: MatchingPair[];

  // numerical
  correctNumber?: number;
  tolerance?: number;
  unit?: string;

  // short-answer & rubric-self / human-review
  rubricCriteria?: RubricCriterion[];
  sampleResponse?: string;
  minLength?: number;
  expectedKeywords?: string[];
  humanReviewPrompt?: string;

  // practical-challenge
  checklistCriteria?: string[];
  localCommands?: string[];

  // sql-challenge
  datasetId?: string;
  sqlTestHarness?: import('@/lib/sql/sqlGrader').SqlTestHarnessConfig;
}
