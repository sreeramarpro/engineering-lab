export const ONBOARDING_ACK_KEY = 'engineering-lab-onboarding-ack-v1';
export const FIRST_BOOK_STARTED_AT_KEY = 'engineering-lab-first-book-started-at-v1';
export const STORAGE_REMINDER_DISMISSED_AT_KEY = 'engineering-lab-storage-reminder-dismissed-at-v1';
export const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;

export function readOnboardingAcknowledged(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_ACK_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeOnboardingAcknowledged(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(ONBOARDING_ACK_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

function readTimestampKey(key: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function recordFirstBookStartedIfNeeded(
  hasStartedBook: boolean,
  nowMs: number = Date.now()
): number | null {
  if (!hasStartedBook || typeof window === 'undefined') return null;
  const existing = readTimestampKey(FIRST_BOOK_STARTED_AT_KEY);
  if (existing !== null) return existing;
  try {
    window.localStorage.setItem(FIRST_BOOK_STARTED_AT_KEY, String(nowMs));
    return nowMs;
  } catch {
    return null;
  }
}

export function shouldShowFiveDayStorageReminder(nowMs: number = Date.now()): boolean {
  const startedAt = readTimestampKey(FIRST_BOOK_STARTED_AT_KEY);
  if (startedAt === null) return false;
  if (nowMs - startedAt < FIVE_DAYS_MS) return false;

  const dismissedAt = readTimestampKey(STORAGE_REMINDER_DISMISSED_AT_KEY);
  if (dismissedAt !== null && nowMs - dismissedAt < FIVE_DAYS_MS) {
    return false;
  }
  return true;
}

export function dismissFiveDayStorageReminder(nowMs: number = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_REMINDER_DISMISSED_AT_KEY, String(nowMs));
    return true;
  } catch {
    return false;
  }
}
