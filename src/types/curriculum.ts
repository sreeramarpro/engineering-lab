import type {
  AssetReference,
  ContentLifecycleStatus,
  TroubleshootingItem,
} from '@/types/package';
import type { ContentBlock } from '@/types/contentBlocks';
import type {
  ExerciseKind as AssessmentExerciseKind,
  ExtendedAssessmentFields,
  GradingMode,
} from '@/types/assessment';

/** Subject/book identifier (open string so independently installed books do not require code changes). */
export type CourseId = string;

export type CoreCourseId = 'python' | 'linux' | 'git' | 'networking' | 'cs';

export type TopicStatus = 'not_started' | 'in_progress' | 'practiced' | 'mastered';

export type RuntimeEnvironment = 'pyodide' | 'pglite' | 'wsl-local' | 'git-sim' | 'network-sim' | 'declarative';

/** Registered visualization widget ID or custom declarative diagram key. */
export type VisualizationId = string;

export type KnownVisualizationId =
  | 'python-variables'
  | 'python-control-flow'
  | 'python-collections'
  | 'python-strings-slicing'
  | 'python-modules'
  | 'python-oop'
  | 'python-files'
  | 'python-http-api'
  | 'python-exceptions'
  | 'python-logging-debug'
  | 'python-venv'
  | 'python-typing-pytest'
  | 'linux-wsl-bridge'
  | 'linux-filesystem'
  | 'linux-permissions'
  | 'linux-processes'
  | 'linux-env-packages'
  | 'linux-cli-pipeline'
  | 'git-commit-graph'
  | 'git-merge-rebase'
  | 'git-pr-review'
  | 'git-hygiene'
  | 'git-actions'
  | 'net-ip-subnet'
  | 'net-tcp-udp'
  | 'net-dns'
  | 'net-http'
  | 'net-tls'
  | 'net-firewall-lb'
  | 'cs-arrays-lists'
  | 'cs-hash-maps'
  | 'cs-stacks-queues'
  | 'cs-algorithms'
  | 'cs-big-o'
  | 'cs-memory-cpu'
  | 'cs-concurrency';

export interface CodeBlock {
  title?: string;
  language: 'python' | 'bash' | 'json' | 'yaml' | 'text' | 'ini';
  code: string;
  caption?: string;
}

export interface CommandBreakdown {
  command: string;
  summary: string;
  parts: { token: string; meaning: string }[];
  sampleOutput?: string;
}

export interface Misconception {
  myth: string;
  reality: string;
}

export interface ConceptCallout {
  term: string;
  definition: string;
  analogy?: string;
}

export interface InternalStep {
  step: number;
  title: string;
  detail: string;
  memoryOrStateNote?: string;
}

export interface LocalExecutionGuide {
  environmentLabel: string;
  filename: string;
  terminalCommands: string[];
  comparisonNote: string;
}

export interface LabExperiment {
  title: string;
  instructions: string;
  runtime: RuntimeEnvironment;
  datasetId?: string;
  seedSql?: string;
  timeoutMs?: number;
  readOnly?: boolean;
  starterCode: string;
  suggestedTweaks: string[];
  whyItHappens: string;
  localGuide: LocalExecutionGuide;
}

export type ExerciseKind = AssessmentExerciseKind;

export interface PracticeExercise extends ExtendedAssessmentFields {
  id: string;
  kind: ExerciseKind;
  title: string;
  prompt: string;
  options?: string[];
  correctAnswer?: string | number;
  codeSnippet?: string;
  starterCode?: string;
  /** Python test assertions appended after learner code in Pyodide */
  pythonTestHarness?: string;
  /** Expected substring/exact stdout match if using stdout verification */
  expectedOutput?: string;
  /** Required patterns for non-Pyodide command/fill checks */
  requiredPatterns?: string[];
  hints: string[];
  explanation: string;
  solutionCode?: string;
}

export interface LessonSectionB {
  overview: string[];
  whyItExists: string;
  problemItSolves: string;
  definitions: ConceptCallout[];
  realWorldExamples: string[];
  codeExamples: CodeBlock[];
  commandExamples?: CommandBreakdown[];
  misconceptions: Misconception[];
}

export interface LessonSectionC {
  summary: string;
  mechanismSteps: InternalStep[];
  deepDiveNote: string;
}

export interface Lesson {
  id: string;
  slug: string;
  courseId: CourseId;
  moduleId: string;
  moduleTitle: string;
  order: number;
  week: number;
  title: string;
  shortDescription: string;
  estimatedMinutes: number;
  prerequisites: string[];
  relatedLessons: string[];
  keywords: string[];
  commands?: string[];
  // A. Introduction
  objectives: string[];
  // B. Explanation
  explanation: LessonSectionB;
  // C. How it works
  internals: LessonSectionC;
  // D. Visual exploration
  visualization: {
    id: VisualizationId;
    title: string;
    description: string;
    whatYouAreSeeing: string;
  };
  // E. Experiment
  experiment: LabExperiment;
  // F. Practice
  practice: PracticeExercise[];
  // Optional troubleshooting & local package assets
  troubleshooting?: TroubleshootingItem[];
  assets?: AssetReference[];
  lifecycleStatus?: ContentLifecycleStatus;
  contentSchemaVersion?: string;
  contentBlocks?: ContentBlock[];
  // G. Practical application
  practicalApplication: {
    summary: string;
    useCases: { role: string; scenario: string }[];
  };
  // H. Completion assessment
  assessment: {
    passingDescription: string;
    questions: PracticeExercise[];
    masteryChallenge: PracticeExercise;
  };
}

export interface Course {
  id: CourseId;
  title: string;
  shortTitle: string;
  description: string;
  accentLabel: string;
  iconKey?: string;
  contentVersion?: string;
  lifecycleStatus?: ContentLifecycleStatus;
  modules: {
    id: string;
    title: string;
    description: string;
    lessonIds: string[];
  }[];
}

export interface WeeklyCSProblem {
  id: string;
  week: number;
  difficulty: 'Beginner' | 'Developing' | 'Intermediate';
  title: string;
  conceptTag: string;
  prompt: string;
  starterCode: string;
  pythonTestHarness: string;
  hints: string[];
  solutionCode: string;
  explanation: string;
}

export interface CapstoneMilestone {
  id: string;
  number: number;
  title: string;
  summary: string;
  instructions: string[];
  acceptanceCriteria: string[];
  practicalTask: {
    prompt: string;
    runtime: 'pyodide' | 'local-cli';
    starterCode: string;
    testHarness?: string;
    localCommands: string[];
    filename: string;
  };
}

export interface GlossaryTerm {
  id: string;
  term: string;
  courseId: CourseId;
  shortDef: string;
  engineeringContext: string;
  relatedLessonId?: string;
}

export interface ExerciseAttemptRecord {
  attempts: number;
  solved: boolean;
  hintsUsed: number;
  lastAnswer?: string;
  recordedQuestionVersion?: string;
  gradingMode?: GradingMode;
  pendingHumanReview?: boolean;
  lastUpdatedAt: string;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

export type SaveErrorType = 'quota' | 'access' | 'corrupted' | 'unknown';

export interface SaveErrorInfo {
  type: SaveErrorType;
  message: string;
  at: string;
}

export type ThemePreference = 'dark' | 'light' | 'light dark';

export type ColorThemeId =
  | 'midnight-observatory'
  | 'nordic-earth'
  | 'kyoto-after-rain'
  | 'mediterranean-studio'
  | 'electric-blueprint'
  | 'tokyo-nights'
  | 'miami-vice'
  | 'obsidian-gold'
  | 'monochrome-pop'
  | 'volcanic-ember'
  | 'blue-hour'
  | 'alpine-frost'
  | 'terracotta-bloom'
  | 'acid-theory'
  | 'retro-future'
  | 'desert-mirage'
  | 'northern-forest'
  | 'black-and-white'
  | 'abomination';

export interface LearnerPreferences {
  theme: ThemePreference;
  colorTheme?: ColorThemeId;
}

export interface NoteDraft {
  lessonId?: string;
  title: string;
  content: string;
  isQuestion: boolean;
  updatedAt: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  status: TopicStatus;
  experimentRun: boolean;
  visualizationExplored: boolean;
  completedSections?: string[];
  experimentDraftCode?: string;
  practiceResults: Record<string, ExerciseAttemptRecord>;
  assessmentResults: Record<string, ExerciseAttemptRecord>;
  masteryChallengePassed: boolean;
  lastVisitedAt: string;
  masteredAt?: string;
}

export interface NoteEntry {
  id: string;
  lessonId?: string;
  title: string;
  content: string;
  points?: string[];
  isQuestion: boolean;
  isDifficult: boolean;
  updatedAt: string;
}

export interface BookmarkEntry {
  id: string;
  lessonId: string;
  label: string;
  section?: string;
  createdAt: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: 'experiment' | 'practice' | 'assessment' | 'mastered' | 'capstone' | 'note' | 'cs-problem';
  title: string;
  lessonId?: string;
}

export type LearningActivityType =
  | 'reading'
  | 'coding'
  | 'experiment'
  | 'assessment'
  | 'project';

export interface LearningSessionRecord {
  id: string;
  activityType: LearningActivityType;
  bookId?: string;
  chapterId?: string;
  title?: string;
  startedAt: string;
  endedAt: string;
  activeSeconds: number;
}

export interface LearningTimeState {
  totalActiveSeconds: number;
  dailySeconds: Record<string, number>; // YYYY-MM-DD -> active seconds
  byBookSeconds: Record<string, number>; // bookId -> active seconds
  byChapterSeconds: Record<string, number>; // chapterId/lessonId -> active seconds
  byActivitySeconds: Record<LearningActivityType, number>;
  sessions: LearningSessionRecord[];
}

export type RevisionConfidence = 'again' | 'hard' | 'good' | 'easy';

export interface RevisionScheduleRecord {
  lessonId: string;
  intervalDays: number;
  repetitions: number;
  easeFactor: number;
  dueAt: string;
  lastReviewedAt: string;
  lastConfidence: RevisionConfidence;
}

export interface LearnerState {
  schemaVersion: number;
  lastSavedAt?: string;
  preferences: LearnerPreferences;
  lessonProgress: Record<string, LessonProgressRecord>;
  csProblemResults: Record<string, ExerciseAttemptRecord>;
  capstoneMilestones: Record<
    string,
    {
      completed: boolean;
      checkedCriteria: string[];
      code: string;
      updatedAt: string;
    }
  >;
  notes: NoteEntry[];
  noteDraft?: NoteDraft | null;
  bookmarks: BookmarkEntry[];
  difficultTopics: string[];
  activityLog: ActivityEvent[];
  weeklyActivity: Record<string, number>; // YYYY-MM-DD -> completed exercises/events count
  learningTime?: LearningTimeState;
  revisionSchedules?: Record<string, RevisionScheduleRecord>;
}

export interface LearnerBackupPayload {
  app: 'engineering-lab';
  schemaVersion: number;
  exportedAt: string;
  state: LearnerState;
}
