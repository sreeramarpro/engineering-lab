import {
  ActivityEvent,
  BookmarkEntry,
  ExerciseAttemptRecord,
  LearnerBackupPayload,
  LearnerPreferences,
  LearnerState,
  Lesson,
  LessonProgressRecord,
  NoteDraft,
  NoteEntry,
  SaveErrorInfo,
  ThemePreference,
  TopicStatus,
} from '@/types/curriculum';
import type { GradingMode } from '@/types/assessment';
import { isAttemptCurrentForVersion } from '@/lib/assessment/evaluator';

export const CURRENT_SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'engineering-lab-learner-state-v1';
const BACKUP_MIRROR_KEY = 'engineering-lab-learner-state-v1:mirror';
const CORRUPTED_ARCHIVE_KEY = 'engineering-lab-learner-state-v1:corrupted';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialLearnerState(theme: ThemePreference = 'dark'): LearnerState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: { theme },
    lessonProgress: {},
    csProblemResults: {},
    capstoneMilestones: {},
    notes: [],
    noteDraft: null,
    bookmarks: [],
    difficultTopics: [],
    activityLog: [],
    weeklyActivity: {},
  };
}

function sanitizeExerciseResults(raw: unknown): Record<string, ExerciseAttemptRecord> {
  if (!isPlainObject(raw)) return {};
  const clean: Record<string, ExerciseAttemptRecord> = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!isPlainObject(entry)) continue;
    clean[id] = {
      attempts: typeof entry.attempts === 'number' && entry.attempts >= 0 ? entry.attempts : 0,
      solved: Boolean(entry.solved),
      hintsUsed: typeof entry.hintsUsed === 'number' && entry.hintsUsed >= 0 ? entry.hintsUsed : 0,
      lastAnswer: typeof entry.lastAnswer === 'string' ? entry.lastAnswer : undefined,
      recordedQuestionVersion:
        typeof entry.recordedQuestionVersion === 'string'
          ? entry.recordedQuestionVersion
          : undefined,
      gradingMode:
        entry.gradingMode === 'auto' ||
        entry.gradingMode === 'rubric-self' ||
        entry.gradingMode === 'human-review'
          ? entry.gradingMode
          : undefined,
      pendingHumanReview:
        typeof entry.pendingHumanReview === 'boolean' ? entry.pendingHumanReview : undefined,
      lastUpdatedAt:
        typeof entry.lastUpdatedAt === 'string' ? entry.lastUpdatedAt : new Date().toISOString(),
    };
  }
  return clean;
}

function sanitizeLessonProgress(raw: unknown): Record<string, LessonProgressRecord> {
  if (!isPlainObject(raw)) return {};
  const clean: Record<string, LessonProgressRecord> = {};
  for (const [lessonId, rec] of Object.entries(raw)) {
    if (!isPlainObject(rec)) continue;
    const status =
      rec.status === 'not_started' ||
      rec.status === 'in_progress' ||
      rec.status === 'practiced' ||
      rec.status === 'mastered'
        ? rec.status
        : 'not_started';

    clean[lessonId] = {
      lessonId: typeof rec.lessonId === 'string' ? rec.lessonId : lessonId,
      status,
      experimentRun: Boolean(rec.experimentRun),
      visualizationExplored: Boolean(rec.visualizationExplored),
      completedSections: Array.isArray(rec.completedSections)
        ? rec.completedSections.filter((s): s is string => typeof s === 'string')
        : undefined,
      experimentDraftCode:
        typeof rec.experimentDraftCode === 'string' ? rec.experimentDraftCode : undefined,
      practiceResults: sanitizeExerciseResults(rec.practiceResults),
      assessmentResults: sanitizeExerciseResults(rec.assessmentResults),
      masteryChallengePassed: Boolean(rec.masteryChallengePassed),
      lastVisitedAt:
        typeof rec.lastVisitedAt === 'string' ? rec.lastVisitedAt : new Date().toISOString(),
      masteredAt: typeof rec.masteredAt === 'string' ? rec.masteredAt : undefined,
    };
  }
  return clean;
}

function sanitizeCapstoneMilestones(raw: unknown): LearnerState['capstoneMilestones'] {
  if (!isPlainObject(raw)) return {};
  const clean: LearnerState['capstoneMilestones'] = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!isPlainObject(entry)) continue;
    clean[id] = {
      completed: Boolean(entry.completed),
      checkedCriteria: Array.isArray(entry.checkedCriteria)
        ? entry.checkedCriteria.filter((c): c is string => typeof c === 'string')
        : [],
      code: typeof entry.code === 'string' ? entry.code : '',
      updatedAt:
        typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
    };
  }
  return clean;
}

function sanitizePreferences(raw: unknown): LearnerPreferences {
  if (!isPlainObject(raw)) return { theme: 'dark' };
  const theme =
    raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'light dark'
      ? raw.theme
      : 'dark';
  return { theme };
}

function sanitizeNoteDraft(raw: unknown): NoteDraft | null {
  if (!isPlainObject(raw)) return null;
  return {
    lessonId: typeof raw.lessonId === 'string' ? raw.lessonId : undefined,
    title: typeof raw.title === 'string' ? raw.title : '',
    content: typeof raw.content === 'string' ? raw.content : '',
    isQuestion: Boolean(raw.isQuestion),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function migrateLearnerState(raw: unknown): {
  state: LearnerState;
  migratedFrom?: number;
} {
  if (!isPlainObject(raw)) {
    throw new Error('Stored learner state must be a JSON object.');
  }

  const rawVersion =
    typeof raw.schemaVersion === 'number' && Number.isInteger(raw.schemaVersion)
      ? raw.schemaVersion
      : 1;

  if (rawVersion < 1) {
    throw new Error(`Invalid schema version: ${rawVersion}`);
  }
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Backup uses newer schema version v${rawVersion} (this app supports up to v${CURRENT_SCHEMA_VERSION}).`
    );
  }

  const notes: NoteEntry[] = Array.isArray(raw.notes)
    ? raw.notes.filter(
        (n): n is NoteEntry =>
          isPlainObject(n) && typeof n.id === 'string' && typeof n.content === 'string'
      )
    : [];

  const bookmarks: BookmarkEntry[] = Array.isArray(raw.bookmarks)
    ? raw.bookmarks.filter(
        (b): b is BookmarkEntry =>
          isPlainObject(b) && typeof b.id === 'string' && typeof b.lessonId === 'string'
      )
    : [];

  const difficultTopics: string[] = Array.isArray(raw.difficultTopics)
    ? raw.difficultTopics.filter((id): id is string => typeof id === 'string')
    : [];

  const activityLog: ActivityEvent[] = Array.isArray(raw.activityLog)
    ? raw.activityLog.filter(
        (ev): ev is ActivityEvent =>
          isPlainObject(ev) && typeof ev.id === 'string' && typeof ev.title === 'string'
      )
    : [];

  const weeklyActivity: Record<string, number> = {};
  if (isPlainObject(raw.weeklyActivity)) {
    for (const [dateKey, count] of Object.entries(raw.weeklyActivity)) {
      if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
        weeklyActivity[dateKey] = count;
      }
    }
  }

  const state: LearnerState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastSavedAt: typeof raw.lastSavedAt === 'string' ? raw.lastSavedAt : undefined,
    preferences: sanitizePreferences(raw.preferences),
    lessonProgress: sanitizeLessonProgress(raw.lessonProgress),
    csProblemResults: sanitizeExerciseResults(raw.csProblemResults),
    capstoneMilestones: sanitizeCapstoneMilestones(raw.capstoneMilestones),
    notes,
    noteDraft: sanitizeNoteDraft(raw.noteDraft),
    bookmarks,
    difficultTopics,
    activityLog,
    weeklyActivity,
  };

  return {
    state,
    migratedFrom: rawVersion < CURRENT_SCHEMA_VERSION ? rawVersion : undefined,
  };
}

export interface LoadLearnerResult {
  state: LearnerState;
  hasStoredData: boolean;
  recoveredFromCorruption: boolean;
  migratedFromVersion?: number;
  error?: SaveErrorInfo;
}

export function loadLearnerStateWithRecovery(): LoadLearnerResult {
  if (typeof window === 'undefined') {
    return {
      state: createInitialLearnerState(),
      hasStoredData: false,
      recoveredFromCorruption: false,
    };
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return {
      state: createInitialLearnerState(),
      hasStoredData: false,
      recoveredFromCorruption: false,
      error: {
        type: 'access',
        message: 'Browser blocked read access to localStorage.',
        at: new Date().toISOString(),
      },
    };
  }

  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      const { state, migratedFrom } = migrateLearnerState(parsed);
      return {
        state,
        hasStoredData: true,
        recoveredFromCorruption: false,
        migratedFromVersion: migratedFrom,
      };
    } catch {
      // Preserve corrupted raw string so it is never silently wiped
      try {
        window.localStorage.setItem(CORRUPTED_ARCHIVE_KEY, raw);
      } catch {
        // Ignore archive write error
      }
    }
  }

  // Attempt recovery from secondary mirror if primary was missing or corrupted
  try {
    const mirrorRaw = window.localStorage.getItem(BACKUP_MIRROR_KEY);
    if (mirrorRaw) {
      const parsedMirror = JSON.parse(mirrorRaw) as unknown;
      const { state, migratedFrom } = migrateLearnerState(parsedMirror);
      return {
        state,
        hasStoredData: true,
        recoveredFromCorruption: raw !== null,
        migratedFromVersion: migratedFrom,
      };
    }
  } catch {
    // Mirror unavailable or also invalid
  }

  if (raw !== null) {
    return {
      state: createInitialLearnerState(),
      hasStoredData: false,
      recoveredFromCorruption: true,
      error: {
        type: 'corrupted',
        message:
          'Stored learner data appeared corrupted and was archived safely before starting clean.',
        at: new Date().toISOString(),
      },
    };
  }

  return {
    state: createInitialLearnerState(),
    hasStoredData: false,
    recoveredFromCorruption: false,
  };
}

export function loadLearnerState(): LearnerState {
  return loadLearnerStateWithRecovery().state;
}

export type SaveLearnerResult =
  | { ok: true; savedAt: string }
  | { ok: false; error: SaveErrorInfo };

function classifyStorageError(err: unknown): SaveErrorInfo {
  const at = new Date().toISOString();
  if (err instanceof DOMException) {
    if (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    ) {
      return {
        type: 'quota',
        message:
          'Local storage quota exceeded. Export a JSON backup in Settings and free browser storage.',
        at,
      };
    }
    if (err.name === 'SecurityError') {
      return {
        type: 'access',
        message: 'Local storage access is restricted by browser privacy settings.',
        at,
      };
    }
  }
  return {
    type: 'unknown',
    message: err instanceof Error ? err.message : 'Unable to persist learner state locally.',
    at,
  };
}

export function saveLearnerStateSafe(state: LearnerState): SaveLearnerResult {
  if (typeof window === 'undefined') {
    return { ok: true, savedAt: new Date().toISOString() };
  }

  const savedAt = new Date().toISOString();
  const payload: LearnerState = {
    ...state,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastSavedAt: savedAt,
  };

  let serialized = '';
  try {
    serialized = JSON.stringify(payload);
  } catch (err) {
    return { ok: false, error: classifyStorageError(err) };
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    // Best-effort secondary mirror for corruption recovery
    try {
      window.localStorage.setItem(BACKUP_MIRROR_KEY, serialized);
    } catch {
      // Do not fail primary save if mirror exceeds remaining quota
    }
    return { ok: true, savedAt };
  } catch (err) {
    const classified = classifyStorageError(err);
    if (classified.type === 'quota') {
      // Drop mirror copy to reclaim space and retry primary once
      try {
        window.localStorage.removeItem(BACKUP_MIRROR_KEY);
        window.localStorage.setItem(STORAGE_KEY, serialized);
        return { ok: true, savedAt };
      } catch (retryErr) {
        return { ok: false, error: classifyStorageError(retryErr) };
      }
    }
    return { ok: false, error: classified };
  }
}

export function saveLearnerState(state: LearnerState): void {
  saveLearnerStateSafe(state);
}

export function exportLearnerBackup(state: LearnerState): LearnerBackupPayload {
  return {
    app: 'engineering-lab',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state: {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  };
}

export type BackupImportValidation =
  | {
      ok: true;
      state: LearnerState;
      migratedFrom?: number;
      exportedAt?: string;
      summary: {
        lessonsTouched: number;
        notesCount: number;
        bookmarksCount: number;
        capstoneCompleted: number;
      };
    }
  | { ok: false; error: string };

export function validateAndParseBackup(jsonText: string): BackupImportValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Selected file is not valid JSON.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  let candidateState: unknown = parsed;
  let exportedAt: string | undefined;

  if ('state' in parsed) {
    if (parsed.app !== undefined && parsed.app !== 'engineering-lab') {
      return {
        ok: false,
        error: `Incompatible backup app identifier: ${String(parsed.app)}.`,
      };
    }
    if (
      typeof parsed.schemaVersion === 'number' &&
      parsed.schemaVersion > CURRENT_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: `Backup schema v${parsed.schemaVersion} is newer than supported v${CURRENT_SCHEMA_VERSION}.`,
      };
    }
    if (!isPlainObject(parsed.state)) {
      return { ok: false, error: 'Backup "state" field is missing or invalid.' };
    }
    exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined;
    candidateState = parsed.state;
  } else {
    // Reject arbitrary unrelated JSON objects that lack any recognizable learner-state keys
    const expectedKeys = [
      'lessonProgress',
      'csProblemResults',
      'capstoneMilestones',
      'notes',
      'bookmarks',
    ];
    if (!expectedKeys.some((k) => k in parsed)) {
      return {
        ok: false,
        error: 'JSON does not contain recognizable Engineering Lab learner progress fields.',
      };
    }
  }

  try {
    const { state, migratedFrom } = migrateLearnerState(candidateState);
    const lessonsTouched = Object.keys(state.lessonProgress).length;
    const notesCount = state.notes.length;
    const bookmarksCount = state.bookmarks.length;
    const capstoneCompleted = Object.values(state.capstoneMilestones).filter(
      (m) => m.completed
    ).length;

    return {
      ok: true,
      state,
      migratedFrom,
      exportedAt,
      summary: {
        lessonsTouched,
        notesCount,
        bookmarksCount,
        capstoneCompleted,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Backup validation failed.',
    };
  }
}

export function getStorageDiagnostics(): {
  primaryBytes: number;
  mirrorBytes: number;
  hasCorruptedArchive: boolean;
} {
  if (typeof window === 'undefined') {
    return { primaryBytes: 0, mirrorBytes: 0, hasCorruptedArchive: false };
  }
  try {
    const p = window.localStorage.getItem(STORAGE_KEY);
    const m = window.localStorage.getItem(BACKUP_MIRROR_KEY);
    const c = window.localStorage.getItem(CORRUPTED_ARCHIVE_KEY);
    return {
      primaryBytes: p ? new Blob([p]).size : 0,
      mirrorBytes: m ? new Blob([m]).size : 0,
      hasCorruptedArchive: Boolean(c),
    };
  } catch {
    return { primaryBytes: 0, mirrorBytes: 0, hasCorruptedArchive: false };
  }
}

export function clearCorruptedArchive(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CORRUPTED_ARCHIVE_KEY);
  } catch {
    // ignore
  }
}

export function computeTopicStatus(lesson: Lesson, record?: LessonProgressRecord): TopicStatus {
  if (!record) return 'not_started';

  const practiceCount = lesson.practice.length;
  const solvedPracticeCount = lesson.practice.filter((ex) => {
    const rec = record.practiceResults[ex.id];
    return Boolean(rec?.solved) && isAttemptCurrentForVersion(rec, ex);
  }).length;

  const assessmentQuestions = lesson.assessment.questions;
  const solvedAssessmentQs = assessmentQuestions.filter((q) => {
    const rec = record.assessmentResults[q.id];
    return Boolean(rec?.solved) && isAttemptCurrentForVersion(rec, q);
  }).length;

  const masteryChallenge = lesson.assessment.masteryChallenge;
  const masteryRec = record.assessmentResults[masteryChallenge.id];
  const masteryCurrentValid = masteryRec
    ? Boolean(masteryRec.solved) && isAttemptCurrentForVersion(masteryRec, masteryChallenge)
    : record.masteryChallengePassed && isAttemptCurrentForVersion({
        attempts: 1,
        solved: record.masteryChallengePassed,
        hintsUsed: 0,
        lastUpdatedAt: record.lastVisitedAt,
      }, masteryChallenge);

  const allAssessmentQuestionsPassed = solvedAssessmentQs >= assessmentQuestions.length;
  const masteryPassed = masteryCurrentValid;

  if (allAssessmentQuestionsPassed && masteryPassed) {
    return 'mastered';
  }

  const anyPendingHumanReview =
    Object.values(record.practiceResults).some((r) => r.pendingHumanReview) ||
    Object.values(record.assessmentResults).some((r) => r.pendingHumanReview);

  if (
    solvedPracticeCount >= Math.max(1, Math.ceil(practiceCount / 2)) ||
    record.experimentRun ||
    solvedAssessmentQs > 0 ||
    masteryPassed ||
    anyPendingHumanReview
  ) {
    return 'practiced';
  }

  if (
    record.visualizationExplored ||
    (record.completedSections && record.completedSections.length > 0) ||
    Object.keys(record.practiceResults).length > 0 ||
    Object.keys(record.assessmentResults).length > 0
  ) {
    return 'in_progress';
  }

  // Opening a lesson alone does NOT award progress!
  return 'not_started';
}

export function ensureLessonRecord(
  state: LearnerState,
  lessonId: string
): LessonProgressRecord {
  const existing = state.lessonProgress[lessonId];
  if (existing) return existing;
  return {
    lessonId,
    status: 'not_started',
    experimentRun: false,
    visualizationExplored: false,
    completedSections: [],
    practiceResults: {},
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: new Date().toISOString(),
  };
}

export function appendActivity(
  state: LearnerState,
  event: Omit<ActivityEvent, 'id' | 'timestamp'>,
  incrementDaily = true
): Pick<LearnerState, 'activityLog' | 'weeklyActivity'> {
  const newEvent: ActivityEvent = {
    ...event,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  const today = getTodayKey();
  const nextWeekly = { ...state.weeklyActivity };
  if (incrementDaily) {
    nextWeekly[today] = (nextWeekly[today] ?? 0) + 1;
  }
  return {
    activityLog: [newEvent, ...state.activityLog].slice(0, 40),
    weeklyActivity: nextWeekly,
  };
}

export function upsertExerciseAttempt(
  existing: Record<string, ExerciseAttemptRecord>,
  exerciseId: string,
  solved: boolean,
  hintsUsed: number,
  lastAnswer?: string,
  meta?: {
    questionVersion?: string;
    gradingMode?: GradingMode;
    pendingHumanReview?: boolean;
  }
): Record<string, ExerciseAttemptRecord> {
  const prev = existing[exerciseId];
  const nowMs = Date.now();
  const prevMs = prev?.lastUpdatedAt ? Date.parse(prev.lastUpdatedAt) : 0;

  const targetVersion = meta?.questionVersion?.trim() || '1.0.0';
  const prevVersionCompatible = prev
    ? !prev.recordedQuestionVersion
      ? targetVersion === '1.0.0'
      : prev.recordedQuestionVersion === targetVersion
    : true;

  // When a question version changes, do not carry forward old solved=true silently!
  const effectiveSolved = prevVersionCompatible
    ? Boolean(prev?.solved || solved)
    : Boolean(solved);

  const nextPendingReview = effectiveSolved ? false : Boolean(meta?.pendingHumanReview);

  // Guard against duplicate rapid-fire events (e.g. double click / strict-mode duplicate dispatch within 400ms)
  const isDuplicateEvent =
    Boolean(prev) &&
    prevVersionCompatible &&
    nowMs - prevMs < 400 &&
    prev.lastAnswer === lastAnswer &&
    prev.solved === effectiveSolved &&
    Boolean(prev.pendingHumanReview) === nextPendingReview;

  return {
    ...existing,
    [exerciseId]: {
      attempts: isDuplicateEvent ? prev.attempts : (prev?.attempts ?? 0) + 1,
      solved: effectiveSolved,
      hintsUsed: prevVersionCompatible ? Math.max(prev?.hintsUsed ?? 0, hintsUsed) : hintsUsed,
      lastAnswer: lastAnswer ?? prev?.lastAnswer,
      recordedQuestionVersion: meta?.questionVersion ?? prev?.recordedQuestionVersion ?? '1.0.0',
      gradingMode: meta?.gradingMode ?? prev?.gradingMode,
      pendingHumanReview: nextPendingReview,
      lastUpdatedAt: new Date().toISOString(),
    },
  };
}

export function createNoteEntry(params: {
  lessonId?: string;
  title: string;
  content: string;
  isQuestion: boolean;
  isDifficult: boolean;
}): NoteEntry {
  return {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lessonId: params.lessonId,
    title: params.title,
    content: params.content,
    isQuestion: params.isQuestion,
    isDifficult: params.isDifficult,
    updatedAt: new Date().toISOString(),
  };
}

export function createBookmarkEntry(
  lessonId: string,
  label: string,
  section?: string
): BookmarkEntry {
  return {
    id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lessonId,
    label,
    section,
    createdAt: new Date().toISOString(),
  };
}
