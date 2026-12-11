'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  BookmarkEntry,
  ColorThemeId,
  LearnerState,
  Lesson,
  NoteDraft,
  NoteEntry,
  RevisionConfidence,
  SaveErrorInfo,
  SaveStatus,
  ThemePreference,
  TopicStatus,
} from '@/types/curriculum';
import {
  APPEARANCE_STORAGE_KEY,
  applyThemeRootAttributes,
  COLOR_THEME_STORAGE_KEY,
  DEFAULT_COLOR_THEME,
  isValidColorTheme,
  resolveColorTheme,
} from '@/lib/theme/themes';
import {
  appendActivity,
  appendChapterNotePoint,
  computeTopicStatus,
  createBookmarkEntry,
  createInitialLearnerState,
  createNoteEntry,
  ensureLessonRecord,
  LearnerDirtyMask,
  loadLearnerStateWithRecovery,
  mergeLearnerStates,
  migrateLearnerState,
  saveLearnerStateMergedSafe,
  saveLearnerStateSafe,
  STORAGE_KEY,
  upsertExerciseAttempt,
} from '@/lib/storage/learnerStore';
import {
  getEffectiveGradingMode,
  getQuestionVersion,
  isAttemptCurrentForVersion,
} from '@/lib/assessment/evaluator';
import { useOptionalLibrary } from '@/context/LibraryContext';
import {
  ActiveLearningSession,
  applyLearningDelta,
} from '@/lib/learning-time/tracker';
import { deferReviewByDays, scheduleNextReview } from '@/lib/revision/scheduler';

const TEXT_DEBOUNCE_MS = 350;

interface LearnerContextValue {
  state: LearnerState;
  hydrated: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  saveError: SaveErrorInfo | null;
  recoveryNotice: string | null;
  dismissRecoveryNotice: () => void;
  retrySave: () => boolean;
  flushPendingSave: () => void;
  getLessonStatus: (lesson: Lesson) => TopicStatus;
  markVisited: (lessonId: string) => void;
  toggleSectionCompleted: (lesson: Lesson, sectionTag: string) => void;
  markVisualizationExplored: (lessonId: string, title: string, lesson?: Lesson) => void;
  markExperimentRun: (lessonId: string, title: string, code?: string, lesson?: Lesson) => void;
  saveExperimentDraft: (lessonId: string, code: string) => void;
  recordPracticeAttempt: (
    lesson: Lesson,
    exerciseId: string,
    solved: boolean,
    hintsUsed: number,
    lastAnswer?: string,
    extra?: { pendingHumanReview?: boolean }
  ) => void;
  saveExerciseDraft: (lessonId: string, exerciseId: string, code: string, isAssessment?: boolean) => void;
  recordAssessmentAttempt: (
    lesson: Lesson,
    questionId: string,
    solved: boolean,
    hintsUsed: number,
    lastAnswer?: string,
    extra?: { pendingHumanReview?: boolean }
  ) => void;
  recordMasteryChallenge: (
    lesson: Lesson,
    passed: boolean,
    hintsUsed: number,
    code?: string,
    extra?: { pendingHumanReview?: boolean }
  ) => void;
  recordCSProblemAttempt: (
    problemId: string,
    title: string,
    solved: boolean,
    hintsUsed: number,
    code?: string
  ) => void;
  saveCSProblemDraft: (problemId: string, code: string) => void;
  toggleCapstoneCriterion: (
    milestoneId: string,
    criterion: string,
    totalCriteria: number
  ) => void;
  saveCapstoneCode: (milestoneId: string, code: string) => void;
  addNote: (params: {
    lessonId?: string;
    title: string;
    content: string;
    isQuestion: boolean;
    isDifficult: boolean;
    preserveDraft?: boolean;
  }) => void;
  updateNote: (id: string, patch: Partial<NoteEntry>) => void;
  deleteNote: (id: string) => void;
  saveNoteDraft: (draft: NoteDraft | null) => void;
  toggleBookmark: (lessonId: string, label: string, section?: string) => void;
  isBookmarked: (lessonId: string) => boolean;
  toggleDifficultTopic: (lessonId: string) => void;
  recordLearningTimeDelta: (params: {
    session: ActiveLearningSession;
    deltaSeconds: number;
    dateKey: string;
    endedAtMs: number;
  }) => void;
  recordRevisionReview: (lessonId: string, confidence: RevisionConfidence) => void;
  deferRevisionReview: (lessonId: string, days: number) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setColorThemePreference: (colorTheme: ColorThemeId) => void;
  importLearnerState: (nextState: LearnerState) => boolean;
  resetAllProgress: () => boolean;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

function syncThemeDom(theme: ThemePreference, colorTheme?: ColorThemeId) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;
  if (meta) {
    meta.content = theme;
  }
  const resolvedColorTheme = resolveColorTheme(colorTheme);
  applyThemeRootAttributes(document.documentElement, theme, resolvedColorTheme);
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, theme);
    if (colorTheme !== undefined) {
      window.localStorage.setItem(COLOR_THEME_STORAGE_KEY, resolvedColorTheme);
    }
  } catch {
    // Theme still applies visually even if storage is blocked
  }
}

interface MutableDirtyMask {
  noteDraftDirty: boolean;
  experimentDraftLessonIds: Set<string>;
  practiceDraftKeys: Set<string>;
  assessmentDraftKeys: Set<string>;
  csProblemDraftIds: Set<string>;
  capstoneCodeDraftIds: Set<string>;
  deletedNoteIds: Set<string>;
  deletedBookmarkLessonIds: Set<string>;
  removedDifficultTopicIds: Set<string>;
  themeChanged: boolean;
}

function createEmptyDirtyMask(): MutableDirtyMask {
  return {
    noteDraftDirty: false,
    experimentDraftLessonIds: new Set<string>(),
    practiceDraftKeys: new Set<string>(),
    assessmentDraftKeys: new Set<string>(),
    csProblemDraftIds: new Set<string>(),
    capstoneCodeDraftIds: new Set<string>(),
    deletedNoteIds: new Set<string>(),
    deletedBookmarkLessonIds: new Set<string>(),
    removedDifficultTopicIds: new Set<string>(),
    themeChanged: false,
  };
}

export function LearnerProvider({ children }: { children: React.ReactNode }) {
  const library = useOptionalLibrary();
  const [state, setState] = useState<LearnerState>(createInitialLearnerState);
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<SaveErrorInfo | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  const latestStateRef = useRef<LearnerState>(state);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingWriteRef = useRef(false);
  const hydratedRef = useRef(false);
  const lastSyncedAtRef = useRef<string | null>(null);
  const dirtyMaskRef = useRef<MutableDirtyMask>(createEmptyDirtyMask());

  const clearDirtyMask = useCallback(() => {
    dirtyMaskRef.current = createEmptyDirtyMask();
  }, []);

  const getDirtySnapshot = useCallback((): LearnerDirtyMask => {
    const d = dirtyMaskRef.current;
    return {
      noteDraftDirty: d.noteDraftDirty,
      experimentDraftLessonIds: Array.from(d.experimentDraftLessonIds),
      practiceDraftKeys: Array.from(d.practiceDraftKeys),
      assessmentDraftKeys: Array.from(d.assessmentDraftKeys),
      csProblemDraftIds: Array.from(d.csProblemDraftIds),
      capstoneCodeDraftIds: Array.from(d.capstoneCodeDraftIds),
      deletedNoteIds: Array.from(d.deletedNoteIds),
      deletedBookmarkLessonIds: Array.from(d.deletedBookmarkLessonIds),
      removedDifficultTopicIds: Array.from(d.removedDifficultTopicIds),
      themeChanged: d.themeChanged,
    };
  }, []);

  const resolveLesson = useCallback(
    (lessonId: string, explicit?: Lesson): Lesson | null => {
      return explicit ?? library?.installedEngine.getLessonById(lessonId) ?? null;
    },
    [library]
  );

  const persistNow = useCallback(
    (targetState: LearnerState, options?: { bypassMerge?: boolean }): boolean => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      hasPendingWriteRef.current = false;
      setSaveStatus('saving');

      if (options?.bypassMerge) {
        const res = saveLearnerStateSafe(targetState);
        if (res.ok) {
          clearDirtyMask();
          const committed: LearnerState = {
            ...targetState,
            lastSavedAt: res.savedAt,
          };
          latestStateRef.current = committed;
          lastSyncedAtRef.current = res.savedAt;
          setState(committed);
          setSaveStatus('saved');
          setLastSavedAt(res.savedAt);
          setSaveError(null);
          return true;
        }
        setSaveStatus('error');
        setSaveError(res.error);
        return false;
      }

      const res = saveLearnerStateMergedSafe(
        targetState,
        getDirtySnapshot(),
        lastSyncedAtRef.current
      );
      if (res.ok) {
        clearDirtyMask();
        latestStateRef.current = res.state;
        lastSyncedAtRef.current = res.savedAt;
        setState(res.state);
        setSaveStatus('saved');
        setLastSavedAt(res.savedAt);
        setSaveError(null);
        return true;
      }

      setSaveStatus('error');
      setSaveError(res.error);
      return false;
    },
    [clearDirtyMask, getDirtySnapshot]
  );

  const ensureHydratedSync = useCallback(() => {
    if (hydratedRef.current || typeof window === 'undefined') return;
    const loaded = loadLearnerStateWithRecovery();
    let initialState = loaded.state;

    // If no stored learner record yet, adopt any existing DOM/localStorage color-scheme & colorTheme
    if (!loaded.hasStoredData) {
      try {
        const savedTheme = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
        const savedColorTheme = window.localStorage.getItem(COLOR_THEME_STORAGE_KEY);
        const nextTheme =
          savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'light dark'
            ? savedTheme
            : initialState.preferences.theme;
        const nextColorTheme = isValidColorTheme(savedColorTheme)
          ? savedColorTheme
          : initialState.preferences.colorTheme ?? DEFAULT_COLOR_THEME;
        initialState = {
          ...initialState,
          preferences: {
            ...initialState.preferences,
            theme: nextTheme,
            colorTheme: nextColorTheme,
          },
        };
        syncThemeDom(nextTheme, nextColorTheme);
      } catch {
        // Ignore storage read error
      }
    } else if (initialState.preferences) {
      syncThemeDom(
        initialState.preferences.theme,
        resolveColorTheme(initialState.preferences.colorTheme)
      );
    }

    latestStateRef.current = initialState;
    lastSyncedAtRef.current = initialState.lastSavedAt ?? null;
    setState(initialState);
    setLastSavedAt(initialState.lastSavedAt ?? null);
    hydratedRef.current = true;
    setHydrated(true);

    if (loaded.recoveredFromCorruption) {
      setRecoveryNotice(
        loaded.error
          ? loaded.error.message
          : 'Corrupted primary storage was detected; state was recovered from your local backup copy.'
      );
      if (loaded.error) {
        setSaveStatus('error');
        setSaveError(loaded.error);
      }
    } else if (loaded.error) {
      setSaveStatus('error');
      setSaveError(loaded.error);
    } else if (loaded.migratedFromVersion) {
      // Persist upgraded schema cleanly without overwriting user data
      persistNow(initialState, { bypassMerge: true });
    }
  }, [persistNow]);

  const flushPendingSave = useCallback(() => {
    if (!hydratedRef.current) return;
    if (hasPendingWriteRef.current || debounceTimerRef.current) {
      persistNow(latestStateRef.current);
    }
  }, [persistNow]);

  // Initial load with schema migration & corruption recovery
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        ensureHydratedSync();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ensureHydratedSync]);

  // Flush pending debounced edits when navigating away, hiding tab, or closing browser
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };
    const onPageHide = () => flushPendingSave();
    const onBeforeUnload = () => flushPendingSave();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  // Sync changes made in other browser tabs safely without overwriting uncommitted local drafts
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === COLOR_THEME_STORAGE_KEY) {
        const nextColorTheme = resolveColorTheme(e.newValue);
        if (typeof document !== 'undefined') {
          document.documentElement.dataset.colorTheme = nextColorTheme;
        }
        return;
      }
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        hasPendingWriteRef.current = false;
        clearDirtyMask();
        const theme = latestStateRef.current.preferences?.theme ?? 'dark';
        const colorTheme = resolveColorTheme(latestStateRef.current.preferences?.colorTheme);
        const resetState = createInitialLearnerState(theme, colorTheme);
        latestStateRef.current = resetState;
        lastSyncedAtRef.current = null;
        setState(resetState);
        setLastSavedAt(null);
        setSaveStatus('saved');
        setSaveError(null);
        return;
      }
      try {
        const parsed = JSON.parse(e.newValue) as unknown;
        const { state: incoming } = migrateLearnerState(parsed);
        const curTime = latestStateRef.current.lastSavedAt
          ? Date.parse(latestStateRef.current.lastSavedAt)
          : 0;
        const nextTime = incoming.lastSavedAt ? Date.parse(incoming.lastSavedAt) : 0;

        if (hasPendingWriteRef.current) {
          const merged = mergeLearnerStates(
            incoming,
            latestStateRef.current,
            getDirtySnapshot()
          );
          latestStateRef.current = merged;
          lastSyncedAtRef.current = incoming.lastSavedAt ?? lastSyncedAtRef.current;
          setState(merged);
          setLastSavedAt(incoming.lastSavedAt ?? null);
          return;
        }

        if (nextTime >= curTime) {
          latestStateRef.current = incoming;
          lastSyncedAtRef.current = incoming.lastSavedAt ?? null;
          setState(incoming);
          setLastSavedAt(incoming.lastSavedAt ?? null);
          setSaveStatus('saved');
          setSaveError(null);
          if (incoming.preferences?.theme) {
            syncThemeDom(
              incoming.preferences.theme,
              resolveColorTheme(incoming.preferences.colorTheme)
            );
          }
        }
      } catch {
        // Ignore invalid cross-tab storage event
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clearDirtyMask, getDirtySnapshot]);

  const commitImmediate = useCallback(
    (updater: (prev: LearnerState) => LearnerState) => {
      ensureHydratedSync();
      const next = updater(latestStateRef.current);
      if (next === latestStateRef.current) return;
      latestStateRef.current = next;
      setState(next);
      persistNow(next);
    },
    [ensureHydratedSync, persistNow]
  );

  const commitDebounced = useCallback(
    (updater: (prev: LearnerState) => LearnerState) => {
      ensureHydratedSync();
      const next = updater(latestStateRef.current);
      if (next === latestStateRef.current) return;
      latestStateRef.current = next;
      setState(next);
      hasPendingWriteRef.current = true;
      setSaveStatus('saving');

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        persistNow(latestStateRef.current);
      }, TEXT_DEBOUNCE_MS);
    },
    [ensureHydratedSync, persistNow]
  );

  const retrySave = useCallback(() => {
    return persistNow(latestStateRef.current);
  }, [persistNow]);

  const dismissRecoveryNotice = useCallback(() => {
    setRecoveryNotice(null);
  }, []);

  const getLessonStatus = useCallback(
    (lesson: Lesson): TopicStatus => {
      return computeTopicStatus(lesson, state.lessonProgress[lesson.id]);
    },
    [state.lessonProgress]
  );

  const markVisited = useCallback(
    (lessonId: string) => {
      commitImmediate((prev) => {
        const existing = prev.lessonProgress[lessonId];
        const now = Date.now();
        const prevVisit = existing?.lastVisitedAt ? Date.parse(existing.lastVisitedAt) : 0;
        if (existing && now - prevVisit < 30_000) {
          return prev;
        }
        const rec = ensureLessonRecord(prev, lessonId);
        // Opening a lesson updates lastVisitedAt ONLY — status stays not_started until interaction
        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: {
              ...rec,
              lastVisitedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commitImmediate]
  );

  const toggleSectionCompleted = useCallback(
    (lesson: Lesson, sectionTag: string) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lesson.id);
        const current = rec.completedSections ?? [];
        const exists = current.includes(sectionTag);
        const nextSections = exists
          ? current.filter((s) => s !== sectionTag)
          : [...current, sectionTag];

        const updatedRec = {
          ...rec,
          completedSections: nextSections,
          lastVisitedAt: new Date().toISOString(),
        };
        updatedRec.status = computeTopicStatus(lesson, updatedRec);

        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lesson.id]: updatedRec,
          },
        };
      });
    },
    [commitImmediate]
  );

  const markVisualizationExplored = useCallback(
    (lessonId: string, title: string, explicitLesson?: Lesson) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lessonId);
        if (rec.visualizationExplored) return prev;
        const lesson = resolveLesson(lessonId, explicitLesson);
        const sections = new Set(rec.completedSections ?? []);
        sections.add('D');
        const updatedRec = {
          ...rec,
          visualizationExplored: true,
          completedSections: Array.from(sections),
          lastVisitedAt: new Date().toISOString(),
        };
        if (lesson) {
          updatedRec.status = computeTopicStatus(lesson, updatedRec);
        }
        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: updatedRec,
          },
          ...appendActivity(prev, {
            type: 'experiment',
            title: `Explored interactive visual: ${title}`,
            lessonId,
          }),
        };
      });
    },
    [commitImmediate, resolveLesson]
  );

  const markExperimentRun = useCallback(
    (lessonId: string, title: string, code?: string, explicitLesson?: Lesson) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lessonId);
        const lesson = resolveLesson(lessonId, explicitLesson);
        const sections = new Set(rec.completedSections ?? []);
        sections.add('E');
        if (code !== undefined) {
          dirtyMaskRef.current.experimentDraftLessonIds.add(lessonId);
        }
        const updatedRec = {
          ...rec,
          experimentRun: true,
          completedSections: Array.from(sections),
          experimentDraftCode: code !== undefined ? code : rec.experimentDraftCode,
          lastVisitedAt: new Date().toISOString(),
        };
        if (lesson) {
          updatedRec.status = computeTopicStatus(lesson, updatedRec);
        }
        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: updatedRec,
          },
          ...appendActivity(
            prev,
            {
              type: 'experiment',
              title: `Ran lab experiment: ${title}`,
              lessonId,
            },
            !rec.experimentRun
          ),
        };
      });
    },
    [commitImmediate, resolveLesson]
  );

  const saveExperimentDraft = useCallback(
    (lessonId: string, code: string) => {
      dirtyMaskRef.current.experimentDraftLessonIds.add(lessonId);
      commitDebounced((prev) => {
        const rec = ensureLessonRecord(prev, lessonId);
        if (rec.experimentDraftCode === code) return prev;
        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: {
              ...rec,
              experimentDraftCode: code,
              lastVisitedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commitDebounced]
  );

  const saveExerciseDraft = useCallback(
    (lessonId: string, exerciseId: string, code: string, isAssessment = false) => {
      if (isAssessment) {
        dirtyMaskRef.current.assessmentDraftKeys.add(`${lessonId}::${exerciseId}`);
      } else {
        dirtyMaskRef.current.practiceDraftKeys.add(`${lessonId}::${exerciseId}`);
      }
      commitDebounced((prev) => {
        const rec = ensureLessonRecord(prev, lessonId);
        const map = isAssessment ? rec.assessmentResults : rec.practiceResults;
        const existing = map[exerciseId];
        if (existing?.lastAnswer === code) return prev;
        const nextMap = {
          ...map,
          [exerciseId]: {
            attempts: existing?.attempts ?? 0,
            solved: Boolean(existing?.solved),
            hintsUsed: existing?.hintsUsed ?? 0,
            ...(existing?.recordedQuestionVersion
              ? { recordedQuestionVersion: existing.recordedQuestionVersion }
              : {}),
            ...(existing?.gradingMode ? { gradingMode: existing.gradingMode } : {}),
            ...(existing?.pendingHumanReview !== undefined
              ? { pendingHumanReview: existing.pendingHumanReview }
              : {}),
            lastAnswer: code,
            lastUpdatedAt: new Date().toISOString(),
          },
        };
        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: {
              ...rec,
              ...(isAssessment ? { assessmentResults: nextMap } : { practiceResults: nextMap }),
            },
          },
        };
      });
    },
    [commitDebounced]
  );

  const recordPracticeAttempt = useCallback(
    (
      lesson: Lesson,
      exerciseId: string,
      solved: boolean,
      hintsUsed: number,
      lastAnswer?: string,
      extra?: { pendingHumanReview?: boolean }
    ) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lesson.id);
        const targetEx = lesson.practice.find((p) => p.id === exerciseId);
        const wasSolved =
          Boolean(rec.practiceResults[exerciseId]?.solved) &&
          (!targetEx || isAttemptCurrentForVersion(rec.practiceResults[exerciseId], targetEx));
        const nextPractice = upsertExerciseAttempt(
          rec.practiceResults,
          exerciseId,
          solved,
          hintsUsed,
          lastAnswer,
          targetEx
            ? {
                questionVersion: getQuestionVersion(targetEx),
                gradingMode: getEffectiveGradingMode(targetEx),
                pendingHumanReview: extra?.pendingHumanReview,
              }
            : { pendingHumanReview: extra?.pendingHumanReview }
        );
        const sections = new Set(rec.completedSections ?? []);
        if (lesson.practice.every((p) => nextPractice[p.id]?.solved)) {
          sections.add('F');
        }
        const updatedRec = {
          ...rec,
          practiceResults: nextPractice,
          completedSections: Array.from(sections),
          lastVisitedAt: new Date().toISOString(),
        };
        updatedRec.status = computeTopicStatus(lesson, updatedRec);

        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lesson.id]: updatedRec,
          },
          ...(solved && !wasSolved
            ? appendActivity(prev, {
                type: 'practice',
                title: `Solved practice exercise in ${lesson.title}`,
                lessonId: lesson.id,
              })
            : {}),
        };
      });
    },
    [commitImmediate]
  );

  const recordAssessmentAttempt = useCallback(
    (
      lesson: Lesson,
      questionId: string,
      solved: boolean,
      hintsUsed: number,
      lastAnswer?: string,
      extra?: { pendingHumanReview?: boolean }
    ) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lesson.id);
        const targetQ = lesson.assessment.questions.find((q) => q.id === questionId);
        const wasSolved =
          Boolean(rec.assessmentResults[questionId]?.solved) &&
          (!targetQ || isAttemptCurrentForVersion(rec.assessmentResults[questionId], targetQ));
        const nextAssessment = upsertExerciseAttempt(
          rec.assessmentResults,
          questionId,
          solved,
          hintsUsed,
          lastAnswer,
          targetQ
            ? {
                questionVersion: getQuestionVersion(targetQ),
                gradingMode: getEffectiveGradingMode(targetQ),
                pendingHumanReview: extra?.pendingHumanReview,
              }
            : { pendingHumanReview: extra?.pendingHumanReview }
        );
        const updatedRec = {
          ...rec,
          assessmentResults: nextAssessment,
          lastVisitedAt: new Date().toISOString(),
        };
        const nextStatus = computeTopicStatus(lesson, updatedRec);
        const justMastered = nextStatus === 'mastered' && rec.status !== 'mastered';
        updatedRec.status = nextStatus;
        if (justMastered) {
          updatedRec.masteredAt = new Date().toISOString();
          const sections = new Set(updatedRec.completedSections ?? []);
          sections.add('H');
          updatedRec.completedSections = Array.from(sections);
        }

        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lesson.id]: updatedRec,
          },
          ...(justMastered
            ? appendActivity(prev, {
                type: 'mastered',
                title: `Mastered ${lesson.title}`,
                lessonId: lesson.id,
              })
            : solved && !wasSolved
              ? appendActivity(prev, {
                  type: 'assessment',
                  title: `Passed assessment check in ${lesson.title}`,
                  lessonId: lesson.id,
                })
              : {}),
        };
      });
    },
    [commitImmediate]
  );

  const recordMasteryChallenge = useCallback(
    (
      lesson: Lesson,
      passed: boolean,
      hintsUsed: number,
      code?: string,
      extra?: { pendingHumanReview?: boolean }
    ) => {
      commitImmediate((prev) => {
        const rec = ensureLessonRecord(prev, lesson.id);
        const challenge = lesson.assessment.masteryChallenge;
        const wasSolved =
          Boolean(rec.assessmentResults[challenge.id]?.solved) &&
          isAttemptCurrentForVersion(rec.assessmentResults[challenge.id], challenge);
        const nextAssessment = upsertExerciseAttempt(
          rec.assessmentResults,
          challenge.id,
          passed,
          hintsUsed,
          code,
          {
            questionVersion: getQuestionVersion(challenge),
            gradingMode: getEffectiveGradingMode(challenge),
            pendingHumanReview: extra?.pendingHumanReview,
          }
        );
        const nextMasteryCurrent =
          Boolean(nextAssessment[challenge.id]?.solved) &&
          isAttemptCurrentForVersion(nextAssessment[challenge.id], challenge);
        const updatedRec = {
          ...rec,
          assessmentResults: nextAssessment,
          masteryChallengePassed: nextMasteryCurrent,
          lastVisitedAt: new Date().toISOString(),
        };
        const nextStatus = computeTopicStatus(lesson, updatedRec);
        const justMastered = nextStatus === 'mastered' && rec.status !== 'mastered';
        updatedRec.status = nextStatus;
        if (justMastered) {
          updatedRec.masteredAt = new Date().toISOString();
          const sections = new Set(updatedRec.completedSections ?? []);
          sections.add('H');
          updatedRec.completedSections = Array.from(sections);
        }

        return {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lesson.id]: updatedRec,
          },
          ...(justMastered
            ? appendActivity(prev, {
                type: 'mastered',
                title: `Mastered ${lesson.title}`,
                lessonId: lesson.id,
              })
            : passed && !wasSolved
              ? appendActivity(prev, {
                  type: 'assessment',
                  title: `Completed mastery challenge for ${lesson.title}`,
                  lessonId: lesson.id,
                })
              : {}),
        };
      });
    },
    [commitImmediate]
  );

  const recordCSProblemAttempt = useCallback(
    (
      problemId: string,
      title: string,
      solved: boolean,
      hintsUsed: number,
      code?: string
    ) => {
      commitImmediate((prev) => {
        const wasSolved = prev.csProblemResults[problemId]?.solved;
        return {
          ...prev,
          csProblemResults: upsertExerciseAttempt(
            prev.csProblemResults,
            problemId,
            solved,
            hintsUsed,
            code
          ),
          ...(solved && !wasSolved
            ? appendActivity(prev, {
                type: 'cs-problem',
                title: `Solved CS problem: ${title}`,
              })
            : {}),
        };
      });
    },
    [commitImmediate]
  );

  const saveCSProblemDraft = useCallback(
    (problemId: string, code: string) => {
      dirtyMaskRef.current.csProblemDraftIds.add(problemId);
      commitDebounced((prev) => {
        const existing = prev.csProblemResults[problemId];
        if (existing?.lastAnswer === code) return prev;
        return {
          ...prev,
          csProblemResults: {
            ...prev.csProblemResults,
            [problemId]: {
              attempts: existing?.attempts ?? 0,
              solved: Boolean(existing?.solved),
              hintsUsed: existing?.hintsUsed ?? 0,
              ...(existing?.recordedQuestionVersion
                ? { recordedQuestionVersion: existing.recordedQuestionVersion }
                : {}),
              ...(existing?.gradingMode ? { gradingMode: existing.gradingMode } : {}),
              ...(existing?.pendingHumanReview !== undefined
                ? { pendingHumanReview: existing.pendingHumanReview }
                : {}),
              lastAnswer: code,
              lastUpdatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commitDebounced]
  );

  const toggleCapstoneCriterion = useCallback(
    (milestoneId: string, criterion: string, totalCriteria: number) => {
      commitImmediate((prev) => {
        const existing = prev.capstoneMilestones[milestoneId] ?? {
          completed: false,
          checkedCriteria: [],
          code: '',
          updatedAt: new Date().toISOString(),
        };
        const has = existing.checkedCriteria.includes(criterion);
        const nextCriteria = has
          ? existing.checkedCriteria.filter((c) => c !== criterion)
          : [...existing.checkedCriteria, criterion];
        const completed = nextCriteria.length >= totalCriteria;
        const justCompleted = completed && !existing.completed;

        return {
          ...prev,
          capstoneMilestones: {
            ...prev.capstoneMilestones,
            [milestoneId]: {
              ...existing,
              checkedCriteria: nextCriteria,
              completed,
              updatedAt: new Date().toISOString(),
            },
          },
          ...(justCompleted
            ? appendActivity(prev, {
                type: 'capstone',
                title: `Completed Capstone ${milestoneId.toUpperCase()}`,
              })
            : {}),
        };
      });
    },
    [commitImmediate]
  );

  const saveCapstoneCode = useCallback(
    (milestoneId: string, code: string) => {
      dirtyMaskRef.current.capstoneCodeDraftIds.add(milestoneId);
      commitDebounced((prev) => {
        const existing = prev.capstoneMilestones[milestoneId] ?? {
          completed: false,
          checkedCriteria: [],
          code: '',
          updatedAt: new Date().toISOString(),
        };
        if (existing.code === code) return prev;
        return {
          ...prev,
          capstoneMilestones: {
            ...prev.capstoneMilestones,
            [milestoneId]: {
              ...existing,
              code,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commitDebounced]
  );

  const addNote = useCallback(
    (params: {
      lessonId?: string;
      title: string;
      content: string;
      isQuestion: boolean;
      isDifficult: boolean;
      preserveDraft?: boolean;
    }) => {
      commitImmediate((prev) => {
        const chapterResult = params.lessonId
          ? appendChapterNotePoint(prev.notes, {
              lessonId: params.lessonId,
              title: params.title,
              content: params.content,
              isQuestion: params.isQuestion,
              isDifficult: params.isDifficult,
            })
          : null;
        const notes = chapterResult?.notes ?? [createNoteEntry(params), ...prev.notes];
        for (const id of chapterResult?.removedIds ?? []) {
          dirtyMaskRef.current.deletedNoteIds.add(id);
        }
        if (!params.preserveDraft) {
          dirtyMaskRef.current.noteDraftDirty = false;
        }
        return {
          ...prev,
          notes,
          noteDraft: params.preserveDraft ? prev.noteDraft : null,
          ...appendActivity(
            prev,
            {
              type: 'note',
              title: `Added note: ${params.title}`,
              lessonId: params.lessonId,
            },
            false
          ),
        };
      });
    },
    [commitImmediate]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<NoteEntry>) => {
      dirtyMaskRef.current.deletedNoteIds.delete(id);
      commitDebounced((prev) => {
        const current = prev.notes.find((note) => note.id === id);
        if (!current) return prev;
        const consolidateChapterNotes =
          Boolean(current.lessonId) && patch.points !== undefined;
        const duplicateNotes = consolidateChapterNotes
          ? prev.notes.filter(
              (note) => note.lessonId === current.lessonId && note.id !== current.id
            )
          : [];
        for (const note of duplicateNotes) {
          dirtyMaskRef.current.deletedNoteIds.add(note.id);
        }
        const updatedNote: NoteEntry = {
          ...current,
          ...patch,
          ...(patch.points !== undefined ? { content: patch.points.join('\n') } : {}),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          notes: consolidateChapterNotes
            ? [
                updatedNote,
                ...prev.notes.filter(
                  (note) =>
                    note.id !== current.id && note.lessonId !== current.lessonId
                ),
              ]
            : prev.notes.map((note) => (note.id === id ? updatedNote : note)),
        };
      });
    },
    [commitDebounced]
  );

  const deleteNote = useCallback(
    (id: string) => {
      dirtyMaskRef.current.deletedNoteIds.add(id);
      commitImmediate((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [commitImmediate]
  );

  const saveNoteDraft = useCallback(
    (draft: NoteDraft | null) => {
      dirtyMaskRef.current.noteDraftDirty = true;
      commitDebounced((prev) => ({
        ...prev,
        noteDraft: draft,
      }));
    },
    [commitDebounced]
  );

  const toggleBookmark = useCallback(
    (lessonId: string, label: string, section?: string) => {
      commitImmediate((prev) => {
        const exists = prev.bookmarks.some((b) => b.lessonId === lessonId);
        if (exists) {
          dirtyMaskRef.current.deletedBookmarkLessonIds.add(lessonId);
        } else {
          dirtyMaskRef.current.deletedBookmarkLessonIds.delete(lessonId);
        }
        const nextBookmarks: BookmarkEntry[] = exists
          ? prev.bookmarks.filter((b) => b.lessonId !== lessonId)
          : [createBookmarkEntry(lessonId, label, section), ...prev.bookmarks];
        return {
          ...prev,
          bookmarks: nextBookmarks,
        };
      });
    },
    [commitImmediate]
  );

  const isBookmarked = useCallback(
    (lessonId: string) => state.bookmarks.some((b) => b.lessonId === lessonId),
    [state.bookmarks]
  );

  const toggleDifficultTopic = useCallback(
    (lessonId: string) => {
      commitImmediate((prev) => {
        const exists = prev.difficultTopics.includes(lessonId);
        if (exists) {
          dirtyMaskRef.current.removedDifficultTopicIds.add(lessonId);
        } else {
          dirtyMaskRef.current.removedDifficultTopicIds.delete(lessonId);
        }
        return {
          ...prev,
          difficultTopics: exists
            ? prev.difficultTopics.filter((id) => id !== lessonId)
            : [...prev.difficultTopics, lessonId],
        };
      });
    },
    [commitImmediate]
  );

  const setThemePreference = useCallback(
    (theme: ThemePreference) => {
      dirtyMaskRef.current.themeChanged = true;
      const colorTheme = resolveColorTheme(latestStateRef.current.preferences?.colorTheme);
      syncThemeDom(theme, colorTheme);
      commitImmediate((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, theme },
      }));
    },
    [commitImmediate]
  );

  const setColorThemePreference = useCallback(
    (colorTheme: ColorThemeId) => {
      const resolved = resolveColorTheme(colorTheme);
      dirtyMaskRef.current.themeChanged = true;
      const theme = latestStateRef.current.preferences?.theme ?? 'dark';
      syncThemeDom(theme, resolved);
      commitImmediate((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, colorTheme: resolved },
      }));
    },
    [commitImmediate]
  );

  const recordLearningTimeDelta = useCallback(
    (params: {
      session: ActiveLearningSession;
      deltaSeconds: number;
      dateKey: string;
      endedAtMs: number;
    }) => {
      if (params.deltaSeconds <= 0) return;
      commitImmediate((prev) => ({
        ...prev,
        learningTime: applyLearningDelta(prev.learningTime, params),
      }));
    },
    [commitImmediate]
  );

  const recordRevisionReview = useCallback(
    (lessonId: string, confidence: RevisionConfidence) => {
      commitImmediate((prev) => {
        const prevSched = prev.revisionSchedules?.[lessonId];
        const nextSched = scheduleNextReview(prevSched, lessonId, confidence);
        return {
          ...prev,
          revisionSchedules: {
            ...(prev.revisionSchedules ?? {}),
            [lessonId]: nextSched,
          },
        };
      });
    },
    [commitImmediate]
  );

  const deferRevisionReview = useCallback(
    (lessonId: string, days: number) => {
      commitImmediate((prev) => {
        const prevSched = prev.revisionSchedules?.[lessonId];
        const nextSched = deferReviewByDays(prevSched, lessonId, days);
        return {
          ...prev,
          revisionSchedules: {
            ...(prev.revisionSchedules ?? {}),
            [lessonId]: nextSched,
          },
        };
      });
    },
    [commitImmediate]
  );

  const importLearnerState = useCallback(
    (nextState: LearnerState): boolean => {
      ensureHydratedSync();
      latestStateRef.current = nextState;
      setState(nextState);
      setRecoveryNotice(null);
      syncThemeDom(
        nextState.preferences?.theme ?? 'dark',
        resolveColorTheme(nextState.preferences?.colorTheme)
      );
      return persistNow(nextState, { bypassMerge: true });
    },
    [ensureHydratedSync, persistNow]
  );

  const resetAllProgress = useCallback((): boolean => {
    ensureHydratedSync();
    const theme = latestStateRef.current.preferences?.theme ?? 'dark';
    const colorTheme = resolveColorTheme(latestStateRef.current.preferences?.colorTheme);
    const empty = createInitialLearnerState(theme, colorTheme);
    latestStateRef.current = empty;
    setState(empty);
    setRecoveryNotice(null);
    syncThemeDom(theme, colorTheme);
    return persistNow(empty, { bypassMerge: true });
  }, [ensureHydratedSync, persistNow]);

  return (
    <LearnerContext.Provider
      value={{
        state,
        hydrated,
        saveStatus,
        lastSavedAt,
        saveError,
        recoveryNotice,
        dismissRecoveryNotice,
        retrySave,
        flushPendingSave,
        getLessonStatus,
        markVisited,
        toggleSectionCompleted,
        markVisualizationExplored,
        markExperimentRun,
        saveExperimentDraft,
        recordPracticeAttempt,
        saveExerciseDraft,
        recordAssessmentAttempt,
        recordMasteryChallenge,
        recordCSProblemAttempt,
        saveCSProblemDraft,
        toggleCapstoneCriterion,
        saveCapstoneCode,
        addNote,
        updateNote,
        deleteNote,
        saveNoteDraft,
        toggleBookmark,
        isBookmarked,
        toggleDifficultTopic,
        recordLearningTimeDelta,
        recordRevisionReview,
        deferRevisionReview,
        setThemePreference,
        setColorThemePreference,
        importLearnerState,
        resetAllProgress,
      }}
    >
      {children}
    </LearnerContext.Provider>
  );
}

export function useLearner() {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error('useLearner must be used within LearnerProvider');
  return ctx;
}
