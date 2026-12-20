export const SESSION_TIMER_STORAGE_KEY = 'engineering-lab-session-timer-v1';
export const SESSION_TIMER_UPDATED_EVENT = 'engineering-lab-session-timer-updated';

export const PRESET_SESSION_MINUTES = [15, 25, 30, 45, 60] as const;
export const MIN_CUSTOM_SESSION_MINUTES = 1;
export const MAX_CUSTOM_SESSION_MINUTES = 240;

export type SessionTimerStatus =
  | 'idle'
  | 'configured'
  | 'running'
  | 'paused'
  | 'completed';

export interface SessionTimerState {
  status: SessionTimerStatus;
  durationMs: number;
  deadlineMs: number | null;
  remainingMs: number;
  updatedAt: number;
}

export function createIdleSessionTimerState(now: number = Date.now()): SessionTimerState {
  return {
    status: 'idle',
    durationMs: 0,
    deadlineMs: null,
    remainingMs: 0,
    updatedAt: now,
  };
}

export function validateCustomMinutes(
  raw: string | number
): { ok: true; minutes: number } | { ok: false; error: string } {
  const trimmed = typeof raw === 'number' ? String(raw) : raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a duration in minutes.' };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return { ok: false, error: 'Enter a whole number of minutes.' };
  }
  if (parsed < MIN_CUSTOM_SESSION_MINUTES) {
    return { ok: false, error: `Duration must be at least ${MIN_CUSTOM_SESSION_MINUTES} minute.` };
  }
  if (parsed > MAX_CUSTOM_SESSION_MINUTES) {
    return { ok: false, error: `Duration must be ${MAX_CUSTOM_SESSION_MINUTES} minutes or less.` };
  }
  return { ok: true, minutes: parsed };
}

export function getRemainingMs(state: SessionTimerState, now: number = Date.now()): number {
  if (state.status === 'running' && state.deadlineMs !== null) {
    return Math.max(0, state.deadlineMs - now);
  }
  if (state.status === 'configured' || state.status === 'paused') {
    return Math.max(0, state.remainingMs);
  }
  return 0;
}

export function reconcileTimerState(
  state: SessionTimerState,
  now: number = Date.now()
): SessionTimerState {
  if (state.status === 'running') {
    if (state.deadlineMs === null || state.durationMs <= 0) {
      return createIdleSessionTimerState(now);
    }
    const remaining = state.deadlineMs - now;
    if (remaining <= 0) {
      return {
        status: 'completed',
        durationMs: state.durationMs,
        deadlineMs: null,
        remainingMs: 0,
        updatedAt: now,
      };
    }
    return state;
  }
  return state;
}

export function configureSessionGoal(
  minutes: number,
  now: number = Date.now()
): SessionTimerState {
  const check = validateCustomMinutes(minutes);
  if (!check.ok) {
    return createIdleSessionTimerState(now);
  }
  const durationMs = check.minutes * 60_000;
  return {
    status: 'configured',
    durationMs,
    deadlineMs: null,
    remainingMs: durationMs,
    updatedAt: now,
  };
}

export function startSessionTimer(
  state: SessionTimerState,
  now: number = Date.now()
): SessionTimerState {
  if (state.status === 'running') {
    return reconcileTimerState(state, now);
  }
  if (state.status !== 'configured' && state.status !== 'paused') {
    return state;
  }
  const remaining = Math.max(0, state.remainingMs);
  if (remaining === 0) {
    return createIdleSessionTimerState(now);
  }
  return {
    status: 'running',
    durationMs: state.durationMs,
    deadlineMs: now + remaining,
    remainingMs: remaining,
    updatedAt: now,
  };
}

export function pauseSessionTimer(
  state: SessionTimerState,
  now: number = Date.now()
): SessionTimerState {
  if (state.status !== 'running' || state.deadlineMs === null) {
    return state;
  }
  const remaining = Math.max(0, state.deadlineMs - now);
  if (remaining === 0) {
    return {
      status: 'completed',
      durationMs: state.durationMs,
      deadlineMs: null,
      remainingMs: 0,
      updatedAt: now,
    };
  }
  return {
    status: 'paused',
    durationMs: state.durationMs,
    deadlineMs: null,
    remainingMs: remaining,
    updatedAt: now,
  };
}

export function resumeSessionTimer(
  state: SessionTimerState,
  now: number = Date.now()
): SessionTimerState {
  if (state.status !== 'paused') {
    return state;
  }
  const remaining = Math.max(0, state.remainingMs);
  if (remaining === 0) {
    return {
      status: 'completed',
      durationMs: state.durationMs,
      deadlineMs: null,
      remainingMs: 0,
      updatedAt: now,
    };
  }
  return {
    status: 'running',
    durationMs: state.durationMs,
    deadlineMs: now + remaining,
    remainingMs: remaining,
    updatedAt: now,
  };
}

export function endSessionTimer(now: number = Date.now()): SessionTimerState {
  return createIdleSessionTimerState(now);
}

export function dismissCompletedSession(now: number = Date.now()): SessionTimerState {
  return createIdleSessionTimerState(now);
}

export function formatCountdown(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds = safeMs === 0 ? 0 : Math.ceil(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

function sanitizeSessionTimerState(raw: unknown, now: number): SessionTimerState {
  if (!raw || typeof raw !== 'object') {
    return createIdleSessionTimerState(now);
  }
  const obj = raw as Partial<SessionTimerState>;
  const validStatuses: SessionTimerStatus[] = [
    'idle',
    'configured',
    'running',
    'paused',
    'completed',
  ];
  const status = validStatuses.includes(obj.status as SessionTimerStatus)
    ? (obj.status as SessionTimerStatus)
    : 'idle';
  const durationMs =
    typeof obj.durationMs === 'number' && Number.isFinite(obj.durationMs) && obj.durationMs >= 0
      ? obj.durationMs
      : 0;
  const remainingMs =
    typeof obj.remainingMs === 'number' && Number.isFinite(obj.remainingMs) && obj.remainingMs >= 0
      ? obj.remainingMs
      : 0;
  const deadlineMs =
    typeof obj.deadlineMs === 'number' && Number.isFinite(obj.deadlineMs)
      ? obj.deadlineMs
      : null;
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : now;

  return reconcileTimerState(
    {
      status,
      durationMs,
      deadlineMs,
      remainingMs,
      updatedAt,
    },
    now
  );
}

export function loadSessionTimerState(now: number = Date.now()): SessionTimerState {
  if (typeof window === 'undefined') {
    return createIdleSessionTimerState(now);
  }
  try {
    const raw = window.localStorage.getItem(SESSION_TIMER_STORAGE_KEY);
    if (!raw) return createIdleSessionTimerState(now);
    const parsed = JSON.parse(raw);
    const reconciled = sanitizeSessionTimerState(parsed, now);
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as Partial<SessionTimerState>).status === 'running' &&
      reconciled.status === 'completed'
    ) {
      saveSessionTimerState(reconciled);
    }
    return reconciled;
  } catch {
    return createIdleSessionTimerState(now);
  }
}

export function saveSessionTimerState(next: SessionTimerState): SessionTimerState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SESSION_TIMER_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(SESSION_TIMER_UPDATED_EVENT));
    } catch {
      // Ignore storage quota errors for optional session timer state
    }
  }
  return next;
}
