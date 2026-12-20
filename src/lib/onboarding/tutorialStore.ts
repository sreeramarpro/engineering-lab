export const TUTORIAL_STATE_KEY = 'engineering-lab-getting-started-v1';
export const TUTORIAL_UPDATED_EVENT = 'engineering-lab-tutorial-updated';
export const TOTAL_QUICK_TOUR_STEPS = 6;

export interface TutorialProgressState {
  welcomeDismissed: boolean;
  tourActive: boolean;
  tourCompleted: boolean;
  currentStepIndex: number;
  updatedAt: string;
}

export function createDefaultTutorialState(): TutorialProgressState {
  return {
    welcomeDismissed: false,
    tourActive: false,
    tourCompleted: false,
    currentStepIndex: 0,
    updatedAt: new Date(0).toISOString(),
  };
}

function clampStepIndex(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(TOTAL_QUICK_TOUR_STEPS - 1, Math.floor(raw)));
}

export function loadTutorialState(): TutorialProgressState {
  if (typeof window === 'undefined') return createDefaultTutorialState();
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STATE_KEY);
    if (!raw) return createDefaultTutorialState();
    const parsed = JSON.parse(raw) as Partial<TutorialProgressState> | null;
    if (!parsed || typeof parsed !== 'object') return createDefaultTutorialState();
    return {
      welcomeDismissed: Boolean(parsed.welcomeDismissed),
      tourActive: Boolean(parsed.tourActive),
      tourCompleted: Boolean(parsed.tourCompleted),
      currentStepIndex: clampStepIndex(parsed.currentStepIndex),
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return createDefaultTutorialState();
  }
}

export function saveTutorialState(next: TutorialProgressState): TutorialProgressState {
  const normalized: TutorialProgressState = {
    ...next,
    currentStepIndex: clampStepIndex(next.currentStepIndex),
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TUTORIAL_STATE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(TUTORIAL_UPDATED_EVENT));
    } catch {
      // Ignore storage quota errors for optional tutorial UI state
    }
  }
  return normalized;
}

export function startQuickTour(): TutorialProgressState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    welcomeDismissed: true,
    tourActive: true,
    currentStepIndex: 0,
  });
}

export function setQuickTourStep(stepIndex: number): TutorialProgressState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    tourActive: true,
    currentStepIndex: clampStepIndex(stepIndex),
  });
}

export function completeQuickTour(): TutorialProgressState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    welcomeDismissed: true,
    tourActive: false,
    tourCompleted: true,
    currentStepIndex: TOTAL_QUICK_TOUR_STEPS - 1,
  });
}

export function skipQuickTour(): TutorialProgressState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    welcomeDismissed: true,
    tourActive: false,
  });
}

export function dismissWelcomePrompt(): TutorialProgressState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    welcomeDismissed: true,
  });
}
