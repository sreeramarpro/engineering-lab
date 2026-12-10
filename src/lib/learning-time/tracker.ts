import type {
  LearningActivityType,
  LearningSessionRecord,
  LearningTimeState,
} from '@/types/curriculum';

export const INACTIVITY_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
export const LEASE_TTL_MS = 15 * 1000; // 15 seconds for stale/crashed tab recovery
export const LEARNING_LEASE_STORAGE_KEY = 'engineering-lab-active-learning-lease-v1';
export const LEARNING_CHANNEL_NAME = 'engineering-lab-learning-time-v1';
const MAX_STORED_SESSIONS = 100;

export const ELIGIBLE_LEARNING_ACTIVITIES: readonly LearningActivityType[] = [
  'reading',
  'coding',
  'experiment',
  'assessment',
  'project',
] as const;

export function createEmptyLearningTimeState(): LearningTimeState {
  return {
    totalActiveSeconds: 0,
    dailySeconds: {},
    byBookSeconds: {},
    byChapterSeconds: {},
    byActivitySeconds: {
      reading: 0,
      coding: 0,
      experiment: 0,
      assessment: 0,
      project: 0,
    },
    sessions: [],
  };
}

export function isEligibleLearningRoute(pathname: string): boolean {
  if (!pathname) return false;
  if (pathname.startsWith('/lessons/')) return true;
  if (pathname.startsWith('/projects')) return true;
  return false;
}

export function getDateKeyFromMs(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface ActiveLearningSession {
  id: string;
  activityType: LearningActivityType;
  bookId?: string;
  chapterId?: string;
  title?: string;
  startedAtMs: number;
  lastInteractionMs: number;
  lastAccountedMs: number;
  accumulatedSeconds: number;
  paused: boolean;
}

export interface LearningLease {
  tabId: string;
  sessionId: string;
  heartbeatAtMs: number;
}

export function createActiveLearningSession(params: {
  id: string;
  activityType: LearningActivityType;
  bookId?: string;
  chapterId?: string;
  title?: string;
  nowMs: number;
}): ActiveLearningSession {
  return {
    id: params.id,
    activityType: params.activityType,
    bookId: params.bookId,
    chapterId: params.chapterId,
    title: params.title,
    startedAtMs: params.nowMs,
    lastInteractionMs: params.nowMs,
    lastAccountedMs: params.nowMs,
    accumulatedSeconds: 0,
    paused: false,
  };
}

/**
 * Computes elapsed active seconds using timestamps only, clamping any gap
 * beyond INACTIVITY_TIMEOUT_MS (sleep, tab backgrounding, suspension, idle).
 */
export function advanceActiveLearningSession(
  session: ActiveLearningSession,
  nowMs: number,
  isTabVisible: boolean
): {
  nextSession: ActiveLearningSession;
  deltaSeconds: number;
  dateKey: string;
} {
  if (session.paused) {
    return {
      nextSession: { ...session, lastAccountedMs: nowMs },
      deltaSeconds: 0,
      dateKey: getDateKeyFromMs(nowMs),
    };
  }

  const inactivityDeadlineMs = session.lastInteractionMs + INACTIVITY_TIMEOUT_MS;
  const effectiveEndMs = Math.min(nowMs, inactivityDeadlineMs);
  const rawDeltaMs = Math.max(0, effectiveEndMs - session.lastAccountedMs);
  const deltaSeconds = Math.floor(rawDeltaMs / 1000);
  const accountedAdvanceMs = deltaSeconds * 1000;
  const shouldPause = !isTabVisible || nowMs >= inactivityDeadlineMs;

  const nextAccountedMs = shouldPause
    ? effectiveEndMs
    : session.lastAccountedMs + accountedAdvanceMs;

  return {
    nextSession: {
      ...session,
      lastAccountedMs: nextAccountedMs,
      accumulatedSeconds: session.accumulatedSeconds + deltaSeconds,
      paused: shouldPause,
    },
    deltaSeconds,
    dateKey: getDateKeyFromMs(effectiveEndMs),
  };
}

export function applyLearningDelta(
  prev: LearningTimeState | undefined,
  params: {
    session: ActiveLearningSession;
    deltaSeconds: number;
    dateKey: string;
    endedAtMs: number;
  }
): LearningTimeState {
  const base = prev ?? createEmptyLearningTimeState();
  if (params.deltaSeconds <= 0) return base;

  const dailySeconds = {
    ...base.dailySeconds,
    [params.dateKey]: (base.dailySeconds[params.dateKey] ?? 0) + params.deltaSeconds,
  };

  const byBookSeconds = { ...base.byBookSeconds };
  if (params.session.bookId) {
    byBookSeconds[params.session.bookId] =
      (byBookSeconds[params.session.bookId] ?? 0) + params.deltaSeconds;
  }

  const byChapterSeconds = { ...base.byChapterSeconds };
  if (params.session.chapterId) {
    byChapterSeconds[params.session.chapterId] =
      (byChapterSeconds[params.session.chapterId] ?? 0) + params.deltaSeconds;
  }

  const byActivitySeconds = {
    ...base.byActivitySeconds,
    [params.session.activityType]:
      (base.byActivitySeconds[params.session.activityType] ?? 0) + params.deltaSeconds,
  };

  const existingIdx = base.sessions.findIndex((s) => s.id === params.session.id);
  const updatedRecord: LearningSessionRecord = {
    id: params.session.id,
    activityType: params.session.activityType,
    bookId: params.session.bookId,
    chapterId: params.session.chapterId,
    title: params.session.title,
    startedAt: new Date(params.session.startedAtMs).toISOString(),
    endedAt: new Date(params.endedAtMs).toISOString(),
    activeSeconds:
      (existingIdx >= 0 ? base.sessions[existingIdx].activeSeconds : 0) + params.deltaSeconds,
  };

  const nextSessions =
    existingIdx >= 0
      ? base.sessions.map((s, idx) => (idx === existingIdx ? updatedRecord : s))
      : [updatedRecord, ...base.sessions].slice(0, MAX_STORED_SESSIONS);

  return {
    totalActiveSeconds: base.totalActiveSeconds + params.deltaSeconds,
    dailySeconds,
    byBookSeconds,
    byChapterSeconds,
    byActivitySeconds,
    sessions: nextSessions,
  };
}

export function getWeeklyLearningSeconds(
  learningTime: LearningTimeState | undefined,
  nowMs: number = Date.now()
): number {
  if (!learningTime) return 0;
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(nowMs);
    d.setDate(d.getDate() - i);
    const key = getDateKeyFromMs(d.getTime());
    total += learningTime.dailySeconds[key] ?? 0;
  }
  return total;
}

export function getTodayLearningSeconds(
  learningTime: LearningTimeState | undefined,
  nowMs: number = Date.now()
): number {
  if (!learningTime) return 0;
  return learningTime.dailySeconds[getDateKeyFromMs(nowMs)] ?? 0;
}

export function formatDurationCompact(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${remSecs}s`;
}

export function canAcquireOrHoldLease(
  currentLease: LearningLease | null,
  tabId: string,
  nowMs: number,
  forceClaim = false
): boolean {
  if (forceClaim) return true;
  if (!currentLease) return true;
  if (currentLease.tabId === tabId) return true;
  // Stale/crashed tab lease expires deterministically after LEASE_TTL_MS
  return nowMs - currentLease.heartbeatAtMs > LEASE_TTL_MS;
}
