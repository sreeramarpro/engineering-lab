import type { ContentLifecycleStatus, LearningObjective } from '@/types/package';

export const CURRENT_CATALOG_SCHEMA_VERSION = '1.0.0' as const;

export type VerificationState = 'passed' | 'pending_human_review' | 'verified';

export interface PackageArtifactRef {
  fileName: string;
  /** Public static download URL path, e.g. `/downloads/programming-foundations-1.0.0.zip` */
  downloadPath: string;
  sizeBytes: number;
  sha256: string;
  downloadAvailable: boolean;
}

export interface CatalogChapterSummary {
  id: string;
  slug: string;
  order: number;
  week: number;
  title: string;
  shortDescription: string;
  estimatedMinutes: number;
  practiceCount: number;
  assessmentQuestionCount: number;
  experimentTitle: string;
  experimentRuntime: string;
  keywords: string[];
}

export interface CatalogProjectSummary {
  id: string;
  title: string;
  summary: string;
  milestoneCount?: number;
  problemCount?: number;
}

export interface CatalogCompatibility {
  minAppVersion: string;
  packageSchemaVersion: string;
  offlineSupported: boolean;
}

export interface CatalogSubjectEntry {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
  bookIds: string[];
  packIds: string[];
  estimatedHours: number;
}

export interface CatalogProposedChapterOutline {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  concepts?: string[];
  practicalApplication?: string;
}

export interface CatalogProposedModule {
  id: string;
  title: string;
  estimatedHours: number;
  overview: string;
  mainConcepts: string[];
  chapterIds: string[];
}

export interface CatalogProposedCapstone {
  id: string;
  title: string;
  estimatedHours: number;
  summary: string;
  plannedIntegrations: string[];
}

export interface CatalogScopeBoundaries {
  inScope: string[];
  outOfScope: string[];
}

export interface CatalogSupportedCompetency {
  id: string;
  description: string;
}

export interface CatalogBookEntry {
  schemaVersion: string;
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  shortDescription: string;
  detailedDescription: string;
  subjectId: string;
  subjectTitle: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedHours: number;
  intendedAudience: string;
  prerequisites: string[];
  learningOutcomes: LearningObjective[];
  chapterCount: number;
  chapters: CatalogChapterSummary[];
  practicalExercisesCount: number;
  interactiveExperimentsCount: number;
  assessmentQuestionsCount: number;
  glossaryTermsCount: number;
  projects: CatalogProjectSummary[];
  keywords: string[];
  version: string;
  compatibility: CatalogCompatibility;
  publicationStatus: ContentLifecycleStatus;
  curriculumLifecycleStatus: ContentLifecycleStatus;
  technicalVerification: 'passed' | 'failed';
  pedagogicalVerification: 'pending_human_review' | 'verified';
  includedInPackIds: string[];
  packageArtifact: PackageArtifactRef;
  lastUpdated: string;
  purpose?: string;
  topicCoverage?: string[];
  proposedChapters?: CatalogProposedChapterOutline[];
  proposedModules?: CatalogProposedModule[];
  proposedCapstone?: CatalogProposedCapstone;
  planningStatusTitle?: string;
  planningStatusDescription?: string;
  practicalLearningApproach?: string[];
  assessmentApproach?: string[];
  supportedCompetencies?: CatalogSupportedCompetency[];
  projectRelationship?: string;
  difficultyProgression?: string;
  scopeBoundaries?: CatalogScopeBoundaries;
}

export interface CatalogPackEntry {
  schemaVersion: string;
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  shortDescription: string;
  detailedDescription: string;
  educationalPurpose: string;
  intendedAudience: string;
  subjectIds: string[];
  subjectTitles: string[];
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  bookIds: string[];
  totalBooks: number;
  totalChapters: number;
  estimatedTotalHours: number;
  releasedHours?: number;
  releasedProjectHours?: number;
  expandingHours?: number;
  estimatedWeeks: number;
  prerequisites: string[];
  learningOutcomes: string[];
  learningSequence: {
    week: number;
    title: string;
    focus: string;
    chapterCount: number;
    availability?: 'released' | 'in-development' | 'upcoming';
    note?: string;
  }[];
  practicalProjects: CatalogProjectSummary[];
  keywords: string[];
  version: string;
  compatibility: CatalogCompatibility;
  publicationStatus: ContentLifecycleStatus;
  curriculumLifecycleStatus: ContentLifecycleStatus;
  technicalVerification: 'passed' | 'failed';
  pedagogicalVerification: 'pending_human_review' | 'verified';
  packageArtifact: PackageArtifactRef;
  lastUpdated: string;
  extendedPacingNote?: string;
}

export interface PublicCatalogManifest {
  schemaVersion: string;
  catalogVersion: string;
  generatedAt: string;
  downloadBaseUrl: string;
  subjects: CatalogSubjectEntry[];
  packs: CatalogPackEntry[];
  books: CatalogBookEntry[];
}
