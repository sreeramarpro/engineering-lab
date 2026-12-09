export type OperationStatusKind =
  | 'idle'
  | 'loading'
  | 'initializing'
  | 'validating'
  | 'installing'
  | 'executing'
  | 'saving'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface StartupChecklistItem {
  id: string;
  label: string;
  state: 'pending' | 'active' | 'done' | 'failed';
}

export interface StartupReadinessSummary {
  ready: boolean;
  hasBlockingError: boolean;
  headline: string;
  detail: string;
  steps: StartupChecklistItem[];
}

export function deriveStartupReadiness(params: {
  learnerHydrated: boolean;
  libraryHydrated: boolean;
  libraryErrorMessage?: string | null;
  storageAvailable: boolean;
}): StartupReadinessSummary {
  const learnerDone = params.learnerHydrated;
  const libraryDone = params.libraryHydrated;
  const libraryFailed = Boolean(params.libraryHydrated && params.libraryErrorMessage && !params.storageAvailable);

  const steps: StartupChecklistItem[] = [
    {
      id: 'learner',
      label: learnerDone
        ? 'Learner progress & preferences restored'
        : 'Restoring learner progress from browser storage…',
      state: learnerDone ? 'done' : 'active',
    },
    {
      id: 'library',
      label: libraryFailed
        ? `IndexedDB initialization failed: ${params.libraryErrorMessage}`
        : libraryDone
          ? 'Local curriculum library ready'
          : 'Opening IndexedDB curriculum library…',
      state: libraryFailed ? 'failed' : libraryDone ? 'done' : learnerDone ? 'active' : 'pending',
    },
  ];

  if (libraryFailed) {
    return {
      ready: false,
      hasBlockingError: true,
      headline: 'Local Library Initialization Issue',
      detail: params.libraryErrorMessage ?? 'Browser IndexedDB storage could not be opened.',
      steps,
    };
  }

  if (!learnerDone || !libraryDone) {
    return {
      ready: false,
      hasBlockingError: false,
      headline: 'Initializing Engineering Lab',
      detail: !learnerDone
        ? 'Loading saved local state and workspace theme…'
        : 'Mounting installed curriculum books from IndexedDB…',
      steps,
    };
  }

  return {
    ready: true,
    hasBlockingError: false,
    headline: 'Workspace Ready',
    detail: 'All local storage and curriculum modules initialized.',
    steps,
  };
}
