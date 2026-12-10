import type {
  CapstoneMilestone,
  CodeBlock,
  CommandBreakdown,
  ConceptCallout,
  ExerciseKind,
  InternalStep,
  LabExperiment,
  LessonSectionB,
  LessonSectionC,
  Misconception,
  PracticeExercise,
  WeeklyCSProblem,
} from '@/types/curriculum';
import type { ContentBlock } from '@/types/contentBlocks';

export type SchemaSemver = `${number}.${number}.${number}`;

export type ContentLifecycleStatus = 'draft' | 'reviewed' | 'verified' | 'published';

export type BloomLevel =
  | 'remember'
  | 'understand'
  | 'apply'
  | 'analyze'
  | 'evaluate'
  | 'create';

export interface LearningObjective {
  id: string;
  statement: string;
  bloomLevel: BloomLevel;
  /** IDs of practice exercises, assessments, or challenges measuring this objective */
  assessedBy: string[];
}

export type AssetKind = 'diagram' | 'image' | 'data' | 'code-sample' | 'document';

export interface AssetReference {
  id: string;
  type: AssetKind;
  title: string;
  /** Safe relative POSIX path rooted inside the book directory (no leading slash, URL scheme, or `..`) */
  relativePath: string;
  mimeType: string;
  altText?: string;
  caption?: string;
}

export type LessonSectionType =
  | 'introduction'
  | 'explanation'
  | 'internals'
  | 'visualization'
  | 'experiment'
  | 'practice'
  | 'troubleshooting'
  | 'application'
  | 'assessment';

export interface LessonSection {
  id: string;
  key: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'T';
  type: LessonSectionType;
  title: string;
  summary?: string;
  requiredForCompletion: boolean;
}

export type Exercise = PracticeExercise & {
  difficulty?: 'beginner' | 'developing' | 'intermediate';
  objectiveIds?: string[];
};

export interface Assessment {
  passingDescription: string;
  questions: Exercise[];
  masteryChallenge: Exercise;
}

export interface TroubleshootingItem {
  symptom: string;
  cause: string;
  fix: string;
}

export interface Chapter {
  schemaVersion: string;
  id: string;
  slug: string;
  bookId: string;
  moduleId: string;
  moduleTitle: string;
  order: number;
  week: number;
  title: string;
  shortDescription: string;
  estimatedMinutes: number;
  prerequisites: string[];
  prerequisiteConcepts: string[];
  relatedChapters: string[];
  keywords: string[];
  commands?: string[];
  objectives: string[];
  learningObjectives: LearningObjective[];
  sections: LessonSection[];
  explanation: LessonSectionB & {
    overview: string[];
    codeExamples: CodeBlock[];
    commandExamples?: CommandBreakdown[];
    definitions: ConceptCallout[];
    misconceptions: Misconception[];
  };
  internals: LessonSectionC & {
    mechanismSteps: InternalStep[];
  };
  assets: AssetReference[];
  visualization: {
    id: string;
    title: string;
    description: string;
    whatYouAreSeeing: string;
  };
  experiment: LabExperiment;
  practice: Exercise[];
  troubleshooting: TroubleshootingItem[];
  practicalApplication: {
    summary: string;
    useCases: { role: string; scenario: string }[];
  };
  assessment: Assessment;
  contentSchemaVersion?: string;
  contentBlocks?: ContentBlock[];
  lifecycleStatus: ContentLifecycleStatus;
}

export interface BookProjectsFile {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  milestones: CapstoneMilestone[];
}

export interface BookWeeklyProblemsFile {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  problems: (WeeklyCSProblem & { kind?: ExerciseKind })[];
}

export interface BookReferenceEntry {
  id: string;
  title: string;
  url?: string;
  kind: 'official-docs' | 'specification' | 'book' | 'article' | 'tool';
  notes: string;
  chapterIds?: string[];
}

export interface BookReferencesFile {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  references: BookReferenceEntry[];
}

export interface BookGlossaryFile {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  terms: {
    id: string;
    term: string;
    courseId: string;
    shortDef: string;
    engineeringContext: string;
    relatedLessonId?: string;
  }[];
}

export interface CurriculumConceptEdge {
  fromConcept: string;
  toConcept: string;
  relation: 'prerequisite' | 'builds-on' | 'contrasts-with';
  chapterId?: string;
}

export interface CurriculumMap {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  subjectObjectives: LearningObjective[];
  bookPrerequisites: string[];
  /** Declared chapter IDs residing in other books that this book builds upon */
  externalPrerequisites?: string[];
  conceptDependencies: CurriculumConceptEdge[];
  chapterOutcomes: {
    chapterId: string;
    order: number;
    objectiveIds: string[];
    prerequisites: string[];
  }[];
  assessmentCoverage: {
    chapterId: string;
    practiceCount: number;
    assessmentQuestionCount: number;
    hasMasteryChallenge: boolean;
    coveredObjectiveIds: string[];
  }[];
  practicalCompetencies: string[];
  completionCriteria: {
    minimumPracticeSolvedRatio: number;
    requireAllAssessmentQuestions: boolean;
    requireMasteryChallenge: boolean;
    requireExperimentRun: boolean;
    description: string;
  };
}

export interface QualityCheckRecord {
  name: string;
  status: 'passed' | 'pending' | 'failed';
  notes: string;
}

export interface QualityReport {
  schemaVersion: string;
  bookId: string;
  contentVersion: string;
  lifecycleStatus: ContentLifecycleStatus;
  lastUpdatedAt: string;
  reviewedBy?: string;
  pedagogicalVerification: 'pending_human_review' | 'verified';
  checks: QualityCheckRecord[];
  notes: string;
}

export interface BookModuleDefinition {
  id: string;
  title: string;
  description: string;
  chapterIds: string[];
}

export interface BookManifest {
  schemaVersion: string;
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  accentLabel: string;
  iconKey: string;
  contentVersion: string;
  subject: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedHours: number;
  prerequisites: string[];
  learningOutcomes: LearningObjective[];
  modules: BookModuleDefinition[];
  chapterFiles: string[];
  curriculumMapPath: string;
  glossaryPath: string;
  referencesPath: string;
  qualityReportPath: string;
  projectsPath?: string;
  weeklyProblemsPath?: string;
  assetsDir: string;
  lifecycleStatus: ContentLifecycleStatus;
}

export interface PackBookReference {
  bookId: string;
  slug: string;
  /** Relative path to the book directory (e.g., `../../books/python-fundamentals` or `books/python-fundamentals`) */
  path: string;
  versionConstraint: string;
  required: boolean;
  order: number;
}

export interface PackLearningWeek {
  week: number;
  title: string;
  focus: string;
  lessonIds: string[];
  csTopicNote: string;
}

export interface PackManifest {
  schemaVersion: string;
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  packageVersion: string;
  lifecycleStatus: ContentLifecycleStatus;
  authors: { name: string; role?: string }[];
  license: string;
  tags: string[];
  books: PackBookReference[];
  learningPath: PackLearningWeek[];
  capstoneProjectPath?: string;
  metadata: {
    targetAudience: string;
    estimatedWeeks: number;
    createdAt: string;
    updatedAt: string;
    minAppVersion?: string;
  };
}
