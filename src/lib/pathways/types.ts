export type AcademicLifecycleStatus =
  | 'published'
  | 'draft'
  | 'blueprint-approved'
  | 'blueprint-under-review'
  | 'authoring-planned'
  | 'authoring-in-progress'
  | 'proposed'
  | 'optional'
  | 'planned-future-work';

export type RoleId =
  | 'role-analytics-engineer'
  | 'role-data-engineer'
  | 'role-data-platform-engineer'
  | 'role-aiml-engineer'
  | 'role-applied-ai-engineer'
  | 'role-ai-platform-engineer';

export type RelevanceLevel = 'essential' | 'essential-prereq' | 'recommended' | 'optional';

export interface CurriculumPackSpec {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  academicPurpose: string;
  domains: string[];
  bookIds: string[];
  estimatedHours: number;
  optionalExtensionHours?: number;
  dependsOnPackIds: string[];
  supportedRoleIds: RoleId[];
  status: AcademicLifecycleStatus;
  hasCatalogPackPage: boolean;
}

export interface CurriculumBookSpec {
  id: string;
  shortCode: string;
  title: string;
  packId: string | 'standalone';
  estimatedHours: number;
  optionalExtensionHours?: number;
  optionalExtensionNote?: string;
  description: string;
  learningOutcomes: string[];
  prerequisites: string[];
  recommendedPrerequisites: string[];
  competencies: string[];
  defaultStatus: AcademicLifecycleStatus;
  hasCatalogPage: boolean;
  /** True if this Book is one of the 31 Core Books counted in the 727.1h core sum. */
  isCoreBook: boolean;
  notes?: string;
}

export interface DsaTierSpec {
  id: 'dsa-tier-1' | 'dsa-tier-2' | 'dsa-tier-3';
  tier: 1 | 2 | 3;
  title: string;
  estimatedHours: number;
  chapterRange: string;
  focus: string;
  relevanceSummary: string;
  status: AcademicLifecycleStatus;
}

export interface MilestoneSpec {
  id: 'n1-rag-milestone' | 'ai1-m3-stats';
  title: string;
  parentBookId: string;
  requiredChapterIds: string[];
  estimatedHours: number;
  description: string;
}

export interface ProjectSpec {
  id: string;
  title: string;
  estimatedHours: number;
  prerequisites: string[];
  description: string;
  deliverableSummary: string;
}

export interface PlacementAssessmentSpec {
  id: 'PA-1' | 'PA-2' | 'PA-3';
  title: string;
  durationHours: number;
  targetRoleIds: RoleId[];
  formatSummary: string;
  criticalFloors: string[];
  overallThreshold: string;
}

export interface RoleBookRelevanceEntry {
  unitId: string; // bookId or 'n1-rag-milestone' | 'n1-remainder'
  relevance: RelevanceLevel;
  rationale: string;
  waivableByDiagnostic?: boolean;
}

export interface RoleSequenceStage {
  stageNumber: number;
  title: string;
  description: string;
  unitIds: string[]; // books or milestones
  projectIds: string[];
  assessmentIds: ('PA-1' | 'PA-2' | 'PA-3')[];
  parallelNote?: string;
  stageOutcomeSummary: string;
  competenciesGained: string[];
}

export interface CareerRoleSpec {
  id: RoleId;
  title: string;
  shortTitle: string;
  mission: string;
  coreResponsibilities: string[];
  competencyExpectations: string[];
  essentialBookHours: number;
  essentialMilestoneHours: number;
  essentialProjectHours: number;
  essentialAssessmentHours: number;
  verifiedTotalHours: number;
  essentialBookCount: number;
  requiredProjectIds: string[];
  optionalProjectIds: string[];
  requiredAssessmentIds: ('PA-1' | 'PA-2' | 'PA-3')[];
  relevanceEntries: RoleBookRelevanceEntry[];
  sequenceStages: RoleSequenceStage[];
  safelySkippedSummary: string;
  readinessEvidenceSummary: string;
  externalEnvNote?: string;
}

export type DiagnosticDomainId = 'D1' | 'D2' | 'D3' | 'D4';
export type DiagnosticOutcome = 'passed-full' | 'passed-dl-prereq' | 'failed';
export type DiagnosticWaiverScope = 'full-ai1' | 'dl-prereq-only' | 'none';

export interface DiagnosticDomainResult {
  score: number;
  passed: boolean;
}

export interface DiagnosticAttemptRecord {
  attemptId: string;
  diagnosticId: 'diag-ml-math';
  diagnosticVersion: string;
  attemptedAt: string;
  domainResults: Record<DiagnosticDomainId, DiagnosticDomainResult>;
  failedDomains: DiagnosticDomainId[];
  overallScore: number;
  overallOutcome: DiagnosticOutcome;
}

export interface BookProgressRecord {
  bookId: string;
  bookVersion: string;
  completedChapterIds: string[];
  masteredChapterIds: string[];
  completedAt?: string;
}

export interface MilestoneCompletionRecord {
  milestoneId: string;
  parentBookId: string;
  requiredChapterIds: string[];
  achievedAt: string;
}

export interface ProjectDeliveryRecord {
  projectId: string;
  projectVersion: string;
  roleTrackContext?: string;
  passed: boolean;
  verifiedAt: string;
}

export interface AssessmentAttemptRecord {
  assessmentId: 'PA-1' | 'PA-2' | 'PA-3';
  assessmentVersion: string;
  roleContext: RoleId;
  trackVariant?: 'data' | 'ai';
  attemptNumber: number;
  score: number;
  domainScores: Record<string, number>;
  passedAllFloors: boolean;
  passedOverall: boolean;
  remediationLockChapters: string[];
  attemptedAt: string;
}

export interface LearnerRoleSelection {
  schemaVersion: 2;
  curriculumVersion: string;
  primaryRoleId: RoleId;
  secondaryFocusRoleId?: RoleId;
  bookProgress: Record<string, BookProgressRecord>;
  completedMilestones: Record<string, MilestoneCompletionRecord>;
  diagnosticAttempts: DiagnosticAttemptRecord[];
  completedProjects: Record<string, ProjectDeliveryRecord>;
  assessmentAttempts: AssessmentAttemptRecord[];
}
