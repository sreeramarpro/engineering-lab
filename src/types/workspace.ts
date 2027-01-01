export type WorkspaceSaveStatus = 'saved' | 'saving' | 'error';

export type WorkspaceErrorCode =
  | 'IDB_UNAVAILABLE'
  | 'IDB_QUOTA'
  | 'IDB_ABORTED'
  | 'VALIDATION_FAILED'
  | 'CONFLICT'
  | 'NOT_FOUND'
  | 'UNKNOWN';

export interface WorkspaceErrorInfo {
  code: WorkspaceErrorCode;
  message: string;
  at: string;
}

export type WorkspaceActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: WorkspaceErrorInfo };

export type DraftScope =
  | 'exercise'
  | 'assessment'
  | 'mastery'
  | 'experiment'
  | 'short-answer'
  | 'capstone';

export interface EditorDraftRecord {
  draftId: string;
  scope: DraftScope;
  bookId?: string;
  lessonId?: string;
  exerciseId?: string;
  milestoneId?: string;
  content: string;
  isEmptyIntentional: boolean;
  revision: number;
  updatedAt: string;
}

export interface WorkspaceRecord {
  workspaceId: string;
  kind: 'capstone-milestone' | 'experiment' | 'project';
  title: string;
  bookId?: string;
  lessonId?: string;
  milestoneId?: string;
  entryFile: string;
  activeFile: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceFileRecord {
  fileKey: string; // `${workspaceId}::${relativePath}`
  workspaceId: string;
  relativePath: string;
  content: string;
  sizeBytes: number;
  revision: number;
  updatedAt: string;
}

export interface SubmissionRecord {
  submissionId: string;
  targetKey: string; // e.g. `lesson:${lessonId}::${exerciseId}` or `capstone:${milestoneId}`
  attemptNumber: number;
  answer: string;
  filesSnapshot?: { relativePath: string; content: string }[];
  passed: boolean;
  feedback: string;
  hintsUsed: number;
  questionVersion?: string;
  gradingMode?: 'auto' | 'rubric-self' | 'human-review';
  pendingHumanReview?: boolean;
  submittedAt: string;
}

export interface ExecutionHistoryRecord {
  execId: string;
  targetKey: string;
  runtime: 'pyodide' | 'pglite' | 'simulation' | 'local-cli';
  stdout: string;
  stderr: string;
  testsPassed: boolean | null;
  testError: string | null;
  durationMs: number;
  timedOut?: boolean;
  cancelled?: boolean;
  initFailed?: boolean;
  sourceRevision?: number;
  executedAt: string;
}

export interface MigrationCheckpointRecord {
  key: string;
  version: number;
  completedAt: string;
  migratedDrafts: number;
  migratedWorkspaces: number;
  migratedSubmissions: number;
}

export interface WorkspaceConflictInfo {
  entityKind: 'draft' | 'workspace';
  entityId: string;
  localContent?: string;
  remoteContent?: string;
  localRevision: number;
  remoteRevision: number;
  detectedAt: string;
}

export interface RuntimeFileEntry {
  relativePath: string;
  content: string;
}
