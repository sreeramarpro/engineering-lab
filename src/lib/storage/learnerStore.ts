import {
  ActivityEvent,
  BookmarkEntry,
  ColorThemeId,
  ExerciseAttemptRecord,
  LearnerBackupPayload,
  LearnerPreferences,
  LearnerState,
  LearningActivityType,
  LearningSessionRecord,
  LearningTimeState,
  Lesson,
  LessonProgressRecord,
  NoteDraft,
  NoteEntry,
  RevisionScheduleRecord,
  SaveErrorInfo,
  ThemePreference,
  TopicStatus,
} from '@/types/curriculum';
import { DEFAULT_COLOR_THEME, resolveColorTheme } from '@/lib/theme/themes';
import type { GradingMode } from '@/types/assessment';
import { isAttemptCurrentForVersion } from '@/lib/assessment/evaluator';
import { createEmptyLearningTimeState, ELIGIBLE_LEARNING_ACTIVITIES } from '@/lib/learning-time/tracker';

export const CURRENT_SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'engineering-lab-learner-state-v1';
export const BACKUP_MIRROR_KEY = 'engineering-lab-learner-state-v1:mirror';
export const CORRUPTED_ARCHIVE_KEY = 'engineering-lab-learner-state-v1:corrupted';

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

export function createInitialLearnerState(
  theme: ThemePreference = 'dark',
  colorTheme: ColorThemeId = DEFAULT_COLOR_THEME
): LearnerState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: { theme, colorTheme },
    lessonProgress: {},
    csProblemResults: {},
    capstoneMilestones: {},
    notes: [],
    noteDraft: null,
    bookmarks: [],
    difficultTopics: [],
    activityLog: [],
    weeklyActivity: {},
    learningTime: createEmptyLearningTimeState(),
    revisionSchedules: {},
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
  if (!isPlainObject(raw)) return { theme: 'dark', colorTheme: DEFAULT_COLOR_THEME };
  const theme =
    raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'light dark'
      ? raw.theme
      : 'dark';
  const colorTheme = resolveColorTheme(raw.colorTheme);
  return { theme, colorTheme };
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

function sanitizeNotes(raw: unknown): NoteEntry[] {
  if (!Array.isArray(raw)) return [];
  const clean: NoteEntry[] = [];
  for (const item of raw) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || typeof item.content !== 'string') {
      continue;
    }
    clean.push({
      id: item.id,
      lessonId: typeof item.lessonId === 'string' ? item.lessonId : undefined,
      title: typeof item.title === 'string' ? item.title : 'Note',
      content: item.content,
      points: Array.isArray(item.points)
        ? item.points.filter((point): point is string => typeof point === 'string')
        : undefined,
      isQuestion: Boolean(item.isQuestion),
      isDifficult: Boolean(item.isDifficult),
      updatedAt:
        typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    });
  }
  return clean;
}

function sanitizeBookmarks(raw: unknown): BookmarkEntry[] {
  if (!Array.isArray(raw)) return [];
  const clean: BookmarkEntry[] = [];
  for (const item of raw) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || typeof item.lessonId !== 'string') {
      continue;
    }
    clean.push({
      id: item.id,
      lessonId: item.lessonId,
      label: typeof item.label === 'string' ? item.label : item.lessonId,
      section: typeof item.section === 'string' ? item.section : undefined,
      createdAt:
        typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    });
  }
  return clean;
}

function sanitizeActivityLog(raw: unknown): ActivityEvent[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set(['practice', 'assessment', 'mastered', 'experiment', 'capstone', 'note', 'cs-problem']);
  const clean: ActivityEvent[] = [];
  for (const item of raw) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || typeof item.title !== 'string') {
      continue;
    }
    const type =
      typeof item.type === 'string' && validTypes.has(item.type)
        ? (item.type as ActivityEvent['type'])
        : 'practice';
    clean.push({
      id: item.id,
      type,
      title: item.title,
      lessonId: typeof item.lessonId === 'string' ? item.lessonId : undefined,
      timestamp:
        typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
    });
  }
  return clean;
}

function sanitizeSecondsMap(raw: unknown): Record<string, number> {
  if (!isPlainObject(raw)) return {};
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      clean[k] = Math.floor(v);
    }
  }
  return clean;
}

function sanitizeLearningTime(raw: unknown): LearningTimeState {
  const empty = createEmptyLearningTimeState();
  if (!isPlainObject(raw)) return empty;
  const dailySeconds = sanitizeSecondsMap(raw.dailySeconds);
  const byBookSeconds = sanitizeSecondsMap(raw.byBookSeconds);
  const byChapterSeconds = sanitizeSecondsMap(raw.byChapterSeconds);
  const byActivitySeconds: Record<LearningActivityType, number> = { ...empty.byActivitySeconds };
  if (isPlainObject(raw.byActivitySeconds)) {
    for (const act of ELIGIBLE_LEARNING_ACTIVITIES) {
      const val = raw.byActivitySeconds[act];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        byActivitySeconds[act] = Math.floor(val);
      }
    }
  }
  const sessions: LearningSessionRecord[] = [];
  if (Array.isArray(raw.sessions)) {
    for (const s of raw.sessions.slice(0, 100)) {
      if (
        !isPlainObject(s) ||
        typeof s.id !== 'string' ||
        typeof s.activityType !== 'string' ||
        !ELIGIBLE_LEARNING_ACTIVITIES.includes(s.activityType as LearningActivityType) ||
        typeof s.activeSeconds !== 'number' ||
        !Number.isFinite(s.activeSeconds)
      ) {
        continue;
      }
      sessions.push({
        id: s.id,
        activityType: s.activityType as LearningActivityType,
        bookId: typeof s.bookId === 'string' ? s.bookId : undefined,
        chapterId: typeof s.chapterId === 'string' ? s.chapterId : undefined,
        title: typeof s.title === 'string' ? s.title : undefined,
        startedAt: typeof s.startedAt === 'string' ? s.startedAt : new Date().toISOString(),
        endedAt: typeof s.endedAt === 'string' ? s.endedAt : new Date().toISOString(),
        activeSeconds: Math.max(0, Math.floor(s.activeSeconds)),
      });
    }
  }
  const rawTotal =
    typeof raw.totalActiveSeconds === 'number' && Number.isFinite(raw.totalActiveSeconds)
      ? Math.max(0, Math.floor(raw.totalActiveSeconds))
      : 0;
  const dailySum = Object.values(dailySeconds).reduce((a, b) => a + b, 0);
  return {
    totalActiveSeconds: Math.max(rawTotal, dailySum),
    dailySeconds,
    byBookSeconds,
    byChapterSeconds,
    byActivitySeconds,
    sessions,
  };
}

function sanitizeRevisionSchedules(raw: unknown): Record<string, RevisionScheduleRecord> {
  if (!isPlainObject(raw)) return {};
  const clean: Record<string, RevisionScheduleRecord> = {};
  for (const [lessonId, rec] of Object.entries(raw)) {
    if (!isPlainObject(rec) || typeof rec.dueAt !== 'string') continue;
    const conf =
      rec.lastConfidence === 'again' ||
      rec.lastConfidence === 'hard' ||
      rec.lastConfidence === 'good' ||
      rec.lastConfidence === 'easy'
        ? rec.lastConfidence
        : 'good';
    clean[lessonId] = {
      lessonId: typeof rec.lessonId === 'string' ? rec.lessonId : lessonId,
      intervalDays:
        typeof rec.intervalDays === 'number' && Number.isFinite(rec.intervalDays) && rec.intervalDays >= 1
          ? Math.round(rec.intervalDays)
          : 1,
      repetitions:
        typeof rec.repetitions === 'number' && Number.isFinite(rec.repetitions) && rec.repetitions >= 0
          ? Math.floor(rec.repetitions)
          : 0,
      easeFactor:
        typeof rec.easeFactor === 'number' && Number.isFinite(rec.easeFactor) && rec.easeFactor >= 1.3
          ? rec.easeFactor
          : 2.5,
      dueAt: rec.dueAt,
      lastReviewedAt:
        typeof rec.lastReviewedAt === 'string' ? rec.lastReviewedAt : new Date().toISOString(),
      lastConfidence: conf,
    };
  }
  return clean;
}

export function migrateLearnerState(raw: unknown): {
  state: LearnerState;
  migratedFrom?: number;
} {
  if (!isPlainObject(raw)) {
    throw new Error('Stored learner state must be a JSON object.');
  }

  let rawVersion = 1;
  if ('schemaVersion' in raw && raw.schemaVersion !== undefined) {
    if (typeof raw.schemaVersion !== 'number' || !Number.isInteger(raw.schemaVersion)) {
      throw new Error(`Invalid schema version: ${String(raw.schemaVersion)}`);
    }
    rawVersion = raw.schemaVersion;
  }

  if (rawVersion < 1) {
    throw new Error(`Invalid schema version: ${rawVersion}`);
  }
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Backup uses newer schema version v${rawVersion} (this app supports up to v${CURRENT_SCHEMA_VERSION}).`
    );
  }

  const notes: NoteEntry[] = sanitizeNotes(raw.notes);
  const bookmarks: BookmarkEntry[] = sanitizeBookmarks(raw.bookmarks);

  const difficultTopics: string[] = Array.isArray(raw.difficultTopics)
    ? raw.difficultTopics.filter((id): id is string => typeof id === 'string')
    : [];

  const activityLog: ActivityEvent[] = sanitizeActivityLog(raw.activityLog);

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
    learningTime: sanitizeLearningTime(raw.learningTime),
    revisionSchedules: sanitizeRevisionSchedules(raw.revisionSchedules),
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
      if (raw !== null) {
        // Best-effort repair of corrupted primary key from valid mirror
        try {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...state, schemaVersion: CURRENT_SCHEMA_VERSION })
          );
        } catch {
          // Ignore repair quota/access error
        }
      }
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

export interface LearnerDirtyMask {
  noteDraftDirty?: boolean;
  experimentDraftLessonIds?: Iterable<string>;
  practiceDraftKeys?: Iterable<string>;
  assessmentDraftKeys?: Iterable<string>;
  csProblemDraftIds?: Iterable<string>;
  capstoneCodeDraftIds?: Iterable<string>;
  deletedNoteIds?: Iterable<string>;
  deletedBookmarkLessonIds?: Iterable<string>;
  removedDifficultTopicIds?: Iterable<string>;
  themeChanged?: boolean;
}

const TOPIC_STATUS_RANK: Record<TopicStatus, number> = {
  not_started: 0,
  in_progress: 1,
  practiced: 2,
  mastered: 3,
};

function parseIsoMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function mergeAttemptRecord(
  diskRec: ExerciseAttemptRecord | undefined,
  localRec: ExerciseAttemptRecord | undefined,
  keepLocalDraftAnswer: boolean
): ExerciseAttemptRecord {
  if (!diskRec && !localRec) {
    return { attempts: 0, solved: false, hintsUsed: 0, lastUpdatedAt: new Date().toISOString() };
  }
  if (!diskRec) return localRec!;
  if (!localRec) return diskRec;

  const diskMs = parseIsoMs(diskRec.lastUpdatedAt);
  const localMs = parseIsoMs(localRec.lastUpdatedAt);
  const newer = localMs >= diskMs ? localRec : diskRec;
  const older = localMs >= diskMs ? diskRec : localRec;

  const sameVersion =
    (diskRec.recordedQuestionVersion ?? '1.0.0') ===
    (localRec.recordedQuestionVersion ?? '1.0.0');

  const solved = sameVersion ? Boolean(diskRec.solved || localRec.solved) : Boolean(newer.solved);

  return {
    attempts: Math.max(diskRec.attempts, localRec.attempts),
    solved,
    hintsUsed: sameVersion ? Math.max(diskRec.hintsUsed, localRec.hintsUsed) : newer.hintsUsed,
    lastAnswer: keepLocalDraftAnswer
      ? (localRec.lastAnswer ?? diskRec.lastAnswer)
      : (newer.lastAnswer ?? older.lastAnswer),
    recordedQuestionVersion:
      newer.recordedQuestionVersion ?? older.recordedQuestionVersion,
    gradingMode: newer.gradingMode ?? older.gradingMode,
    pendingHumanReview: solved
      ? false
      : localMs >= diskMs
        ? localRec.pendingHumanReview
        : diskRec.pendingHumanReview,
    lastUpdatedAt:
      keepLocalDraftAnswer || localMs >= diskMs
        ? localRec.lastUpdatedAt
        : diskRec.lastUpdatedAt,
  };
}

function mergeExerciseResultMaps(
  diskMap: Record<string, ExerciseAttemptRecord>,
  localMap: Record<string, ExerciseAttemptRecord>,
  dirtyKeys: Set<string>,
  lessonPrefix = ''
): Record<string, ExerciseAttemptRecord> {
  const keys = new Set([...Object.keys(diskMap), ...Object.keys(localMap)]);
  const merged: Record<string, ExerciseAttemptRecord> = {};
  for (const k of keys) {
    const dirtyId = lessonPrefix ? `${lessonPrefix}::${k}` : k;
    merged[k] = mergeAttemptRecord(diskMap[k], localMap[k], dirtyKeys.has(dirtyId));
  }
  return merged;
}

/**
 * Merges concurrent multi-tab LearnerState snapshots without losing either tab's
 * saved progress, active uncommitted drafts, or assessment/version metadata.
 */
export function mergeLearnerStates(
  diskState: LearnerState,
  localState: LearnerState,
  dirty: LearnerDirtyMask = {}
): LearnerState {
  const dirtyExp = new Set(dirty.experimentDraftLessonIds ?? []);
  const dirtyPractice = new Set(dirty.practiceDraftKeys ?? []);
  const dirtyAssessment = new Set(dirty.assessmentDraftKeys ?? []);
  const dirtyCs = new Set(dirty.csProblemDraftIds ?? []);
  const dirtyCapstone = new Set(dirty.capstoneCodeDraftIds ?? []);
  const deletedNotes = new Set(dirty.deletedNoteIds ?? []);
  const deletedBookmarks = new Set(dirty.deletedBookmarkLessonIds ?? []);
  const removedDifficult = new Set(dirty.removedDifficultTopicIds ?? []);

  // 1. Lesson progress merge
  const allLessonIds = new Set([
    ...Object.keys(diskState.lessonProgress),
    ...Object.keys(localState.lessonProgress),
  ]);
  const lessonProgress: Record<string, LessonProgressRecord> = {};
  for (const lid of allLessonIds) {
    const d = diskState.lessonProgress[lid];
    const l = localState.lessonProgress[lid];
    if (!d) {
      lessonProgress[lid] = l!;
      continue;
    }
    if (!l) {
      lessonProgress[lid] = d;
      continue;
    }
    const dVisit = parseIsoMs(d.lastVisitedAt);
    const lVisit = parseIsoMs(l.lastVisitedAt);
    const newerVisit = lVisit >= dVisit ? l.lastVisitedAt : d.lastVisitedAt;

    const completedSections = Array.from(
      new Set([...(d.completedSections ?? []), ...(l.completedSections ?? [])])
    );

    const experimentDraftCode = dirtyExp.has(lid)
      ? (l.experimentDraftCode ?? d.experimentDraftCode)
      : lVisit >= dVisit
        ? (l.experimentDraftCode ?? d.experimentDraftCode)
        : (d.experimentDraftCode ?? l.experimentDraftCode);

    const status =
      TOPIC_STATUS_RANK[l.status] >= TOPIC_STATUS_RANK[d.status] ? l.status : d.status;

    lessonProgress[lid] = {
      lessonId: lid,
      status,
      experimentRun: d.experimentRun || l.experimentRun,
      visualizationExplored: d.visualizationExplored || l.visualizationExplored,
      completedSections,
      experimentDraftCode,
      practiceResults: mergeExerciseResultMaps(d.practiceResults, l.practiceResults, dirtyPractice, lid),
      assessmentResults: mergeExerciseResultMaps(
        d.assessmentResults,
        l.assessmentResults,
        dirtyAssessment,
        lid
      ),
      masteryChallengePassed: d.masteryChallengePassed || l.masteryChallengePassed,
      lastVisitedAt: newerVisit,
      masteredAt: d.masteredAt ?? l.masteredAt,
    };
  }

  // 2. CS problem results
  const csProblemResults = mergeExerciseResultMaps(
    diskState.csProblemResults,
    localState.csProblemResults,
    dirtyCs
  );

  // 3. Capstone milestones
  const allMilestoneIds = new Set([
    ...Object.keys(diskState.capstoneMilestones),
    ...Object.keys(localState.capstoneMilestones),
  ]);
  const capstoneMilestones: LearnerState['capstoneMilestones'] = {};
  for (const mid of allMilestoneIds) {
    const d = diskState.capstoneMilestones[mid];
    const l = localState.capstoneMilestones[mid];
    if (!d) {
      capstoneMilestones[mid] = l!;
      continue;
    }
    if (!l) {
      capstoneMilestones[mid] = d;
      continue;
    }
    const dMs = parseIsoMs(d.updatedAt);
    const lMs = parseIsoMs(l.updatedAt);
    const newer = lMs >= dMs ? l : d;
    capstoneMilestones[mid] = {
      completed: newer.completed,
      checkedCriteria: newer.checkedCriteria,
      code: dirtyCapstone.has(mid) ? l.code : newer.code,
      updatedAt: dirtyCapstone.has(mid) || lMs >= dMs ? l.updatedAt : d.updatedAt,
    };
  }

  // 4. Notes
  const notesById = new Map<string, NoteEntry>();
  for (const n of diskState.notes) {
    if (!deletedNotes.has(n.id)) notesById.set(n.id, n);
  }
  for (const n of localState.notes) {
    if (deletedNotes.has(n.id)) continue;
    const prev = notesById.get(n.id);
    if (!prev || parseIsoMs(n.updatedAt) >= parseIsoMs(prev.updatedAt)) {
      notesById.set(n.id, n);
    }
  }
  const notes = Array.from(notesById.values()).sort(
    (a, b) => parseIsoMs(b.updatedAt) - parseIsoMs(a.updatedAt)
  );

  // 5. Note draft
  let noteDraft: NoteDraft | null = null;
  if (dirty.noteDraftDirty) {
    noteDraft = localState.noteDraft ?? null;
  } else if (diskState.noteDraft && localState.noteDraft) {
    noteDraft =
      parseIsoMs(localState.noteDraft.updatedAt) >= parseIsoMs(diskState.noteDraft.updatedAt)
        ? localState.noteDraft
        : diskState.noteDraft;
  } else {
    noteDraft = localState.noteDraft ?? diskState.noteDraft ?? null;
  }

  // 6. Bookmarks
  const bmByLesson = new Map<string, BookmarkEntry>();
  for (const bm of diskState.bookmarks) {
    if (!deletedBookmarks.has(bm.lessonId)) bmByLesson.set(bm.lessonId, bm);
  }
  for (const bm of localState.bookmarks) {
    if (deletedBookmarks.has(bm.lessonId)) continue;
    const prev = bmByLesson.get(bm.lessonId);
    if (!prev || parseIsoMs(bm.createdAt) >= parseIsoMs(prev.createdAt)) {
      bmByLesson.set(bm.lessonId, bm);
    }
  }
  const bookmarks = Array.from(bmByLesson.values()).sort(
    (a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt)
  );

  // 7. Difficult topics
  const difficultTopics = Array.from(
    new Set([...diskState.difficultTopics, ...localState.difficultTopics])
  ).filter((id) => !removedDifficult.has(id));

  // 8. Activity log & weekly activity
  const actMap = new Map<string, ActivityEvent>();
  for (const ev of [...localState.activityLog, ...diskState.activityLog]) {
    if (!actMap.has(ev.id)) actMap.set(ev.id, ev);
  }
  const activityLog = Array.from(actMap.values())
    .sort((a, b) => parseIsoMs(b.timestamp) - parseIsoMs(a.timestamp))
    .slice(0, 40);

  const weeklyActivity: Record<string, number> = { ...diskState.weeklyActivity };
  for (const [day, count] of Object.entries(localState.weeklyActivity)) {
    weeklyActivity[day] = Math.max(weeklyActivity[day] ?? 0, count);
  }

  // 9. Preferences
  const diskSavedMs = parseIsoMs(diskState.lastSavedAt);
  const localSavedMs = parseIsoMs(localState.lastSavedAt);
  const preferences = dirty.themeChanged
    ? localState.preferences
    : diskSavedMs > localSavedMs
      ? diskState.preferences
      : localState.preferences;

  const dTime = diskState.learningTime ?? createEmptyLearningTimeState();
  const lTime = localState.learningTime ?? createEmptyLearningTimeState();
  const sessionMap = new Map<string, LearningSessionRecord>();
  for (const s of [...dTime.sessions, ...lTime.sessions]) {
    const existing = sessionMap.get(s.id);
    if (!existing || s.activeSeconds >= existing.activeSeconds) {
      sessionMap.set(s.id, s);
    }
  }
  const mergedSessions = Array.from(sessionMap.values())
    .sort((a, b) => parseIsoMs(b.endedAt) - parseIsoMs(a.endedAt))
    .slice(0, 100);
  const mergeMaxMap = (a: Record<string, number>, b: Record<string, number>) => {
    const out: Record<string, number> = { ...a };
    for (const [k, v] of Object.entries(b)) {
      out[k] = Math.max(out[k] ?? 0, v);
    }
    return out;
  };
  const mergedDailySeconds = mergeMaxMap(dTime.dailySeconds, lTime.dailySeconds);
  const mergedByActivity = { ...dTime.byActivitySeconds };
  for (const act of ELIGIBLE_LEARNING_ACTIVITIES) {
    mergedByActivity[act] = Math.max(
      dTime.byActivitySeconds[act] ?? 0,
      lTime.byActivitySeconds[act] ?? 0
    );
  }
  const mergedLearningTime: LearningTimeState = {
    totalActiveSeconds: Math.max(
      dTime.totalActiveSeconds,
      lTime.totalActiveSeconds,
      Object.values(mergedDailySeconds).reduce((a, b) => a + b, 0)
    ),
    dailySeconds: mergedDailySeconds,
    byBookSeconds: mergeMaxMap(dTime.byBookSeconds, lTime.byBookSeconds),
    byChapterSeconds: mergeMaxMap(dTime.byChapterSeconds, lTime.byChapterSeconds),
    byActivitySeconds: mergedByActivity,
    sessions: mergedSessions,
  };

  const dRevs = diskState.revisionSchedules ?? {};
  const lRevs = localState.revisionSchedules ?? {};
  const revisionSchedules: Record<string, RevisionScheduleRecord> = { ...dRevs };
  for (const [lid, rec] of Object.entries(lRevs)) {
    const existing = revisionSchedules[lid];
    if (!existing || parseIsoMs(rec.lastReviewedAt) >= parseIsoMs(existing.lastReviewedAt)) {
      revisionSchedules[lid] = rec;
    }
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastSavedAt: localState.lastSavedAt ?? diskState.lastSavedAt,
    preferences,
    lessonProgress,
    csProblemResults,
    capstoneMilestones,
    notes,
    noteDraft,
    bookmarks,
    difficultTopics,
    activityLog,
    weeklyActivity,
    learningTime: mergedLearningTime,
    revisionSchedules,
  };
}

export type SaveMergedLearnerResult =
  | { ok: true; savedAt: string; state: LearnerState }
  | { ok: false; error: SaveErrorInfo };

/**
 * Re-reads current localStorage right before writing so concurrent saves from another tab are
 * merged cleanly instead of silently clobbered.
 */
export function saveLearnerStateMergedSafe(
  localState: LearnerState,
  dirty: LearnerDirtyMask,
  lastKnownDiskSavedAt: string | null
): SaveMergedLearnerResult {
  let targetToWrite = localState;
  if (typeof window !== 'undefined') {
    try {
      const currentRaw = window.localStorage.getItem(STORAGE_KEY);
      if (currentRaw) {
        const parsed = JSON.parse(currentRaw) as unknown;
        const { state: diskState } = migrateLearnerState(parsed);
        const diskSavedAt = diskState.lastSavedAt ?? null;
        if (diskSavedAt && diskSavedAt !== lastKnownDiskSavedAt) {
          targetToWrite = mergeLearnerStates(diskState, localState, dirty);
        }
      }
    } catch {
      // If disk raw was unreadable or inaccessible, proceed safely with localState
    }
  }

  const res = saveLearnerStateSafe(targetToWrite);
  if (!res.ok) {
    return res;
  }
  return {
    ok: true,
    savedAt: res.savedAt,
    state: {
      ...targetToWrite,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastSavedAt: res.savedAt,
    },
  };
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

export function appendChapterNotePoint(
  notes: NoteEntry[],
  params: {
    lessonId: string;
    title: string;
    content: string;
    isQuestion: boolean;
    isDifficult: boolean;
  }
): { notes: NoteEntry[]; removedIds: string[] } {
  const chapterNotes = notes.filter((note) => note.lessonId === params.lessonId);
  if (chapterNotes.length === 0) {
    const note = createNoteEntry(params);
    return {
      notes: [{ ...note, points: [params.content] }, ...notes],
      removedIds: [],
    };
  }

  const orderedNotes = [...chapterNotes].sort((a, b) =>
    a.updatedAt.localeCompare(b.updatedAt)
  );
  const points = orderedNotes.flatMap((note) =>
    note.points ?? (note.content ? [note.content] : [])
  );
  points.push(params.content);

  const primaryNote = chapterNotes[0];
  const mergedNote: NoteEntry = {
    ...primaryNote,
    points,
    content: points.join('\n'),
    isQuestion: chapterNotes.some((note) => note.isQuestion) || params.isQuestion,
    isDifficult: chapterNotes.some((note) => note.isDifficult) || params.isDifficult,
    updatedAt: new Date().toISOString(),
  };
  const removedIds = chapterNotes
    .filter((note) => note.id !== primaryNote.id)
    .map((note) => note.id);

  return {
    notes: [mergedNote, ...notes.filter((note) => note.lessonId !== params.lessonId)],
    removedIds,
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
