'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  Award,
  Bookmark,
  BookOpen,
  Bug,
  Compass,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Library,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react';
import {
  dismissWelcomePrompt,
  loadTutorialState,
  startQuickTour,
  TUTORIAL_UPDATED_EVENT,
  TutorialProgressState,
} from '@/lib/onboarding/tutorialStore';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { SearchDialog } from '@/components/shell/SearchDialog';
import { SaveStatusIndicator } from '@/components/shell/SaveStatusIndicator';
import { FloatingSessionTimer } from '@/components/shell/FloatingSessionTimer';
import { StartupLoadingScreen } from '@/components/ui/LoadingFeedback';
import { deriveStartupReadiness } from '@/lib/loading/loadingState';
import { registerEngineeringLabSW } from '@/lib/pyodide/runtimeCache';
import {
  dismissFiveDayStorageReminder,
  readOnboardingAcknowledged,
  recordFirstBookStartedIfNeeded,
  shouldShowFiveDayStorageReminder,
  writeOnboardingAcknowledged,
} from '@/lib/onboarding/acknowledgement';

interface AppShellProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  currentCourseLabel?: string;
}

export function AppShell({ children, rightPanel, currentCourseLabel }: AppShellProps) {
  const pathname = usePathname();
  const {
    state,
    hydrated: learnerHydrated,
    getLessonStatus,
    recoveryNotice,
    dismissRecoveryNotice,
  } = useLearner();
  const {
    libraryHydrated,
    storageAvailable,
    libraryError,
    refreshLibrary,
    installedBooks,
    installedEngine,
  } = useLibrary();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavPath, setMobileNavPath] = useState<string | null>(null);
  const [bypassStartupError, setBypassStartupError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [onboardingAck, setOnboardingAck] = useState(true);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [fiveDayReminderOpen, setFiveDayReminderOpen] = useState(false);
  const [tutorialState, setTutorialState] = useState<TutorialProgressState | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate client-only onboarding acknowledgement flag.
    setOnboardingAck(readOnboardingAcknowledged());
    const syncTutorial = () => setTutorialState(loadTutorialState());
    syncTutorial();
    window.addEventListener(TUTORIAL_UPDATED_EVENT, syncTutorial);
    return () => window.removeEventListener(TUTORIAL_UPDATED_EVENT, syncTutorial);
  }, []);

  const hasStartedBook =
    installedBooks.length > 0 || Object.keys(state.lessonProgress).length > 0;

  useEffect(() => {
    if (!learnerHydrated || !libraryHydrated) return;
    if (hasStartedBook) {
      recordFirstBookStartedIfNeeded(true);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Evaluate client-only 5-day reminder schedule.
    setFiveDayReminderOpen(shouldShowFiveDayStorageReminder());
  }, [learnerHydrated, libraryHydrated, hasStartedBook]);

  const showFirstRunNotice =
    learnerHydrated &&
    libraryHydrated &&
    !onboardingAck &&
    installedBooks.length === 0 &&
    Object.keys(state.lessonProgress).length === 0 &&
    !pathname.startsWith('/catalog') &&
    !pathname.startsWith('/settings');
  const mobileNavOpen = mobileNavPath === pathname;
  const mobileNavButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileNavDrawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mobileNavPath !== null && mobileNavPath !== pathname) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset route-scoped drawer state after navigation.
      setMobileNavPath(null);
    }
  }, [mobileNavPath, pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const drawer = mobileNavDrawerRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusableElements = () =>
      Array.from(drawer?.querySelectorAll<HTMLElement>(focusableSelector) ?? []);

    (focusableElements()[0] ?? drawer)?.focus();

    const handleDrawerKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavPath(null);
        return;
      }
      if (event.key !== 'Tab' || !drawer) return;

      const elements = focusableElements();
      if (elements.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      const focusIsOutside = !drawer.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || focusIsOutside)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleDrawerKeyDown);
    const openButton = mobileNavButtonRef.current;
    return () => {
      document.removeEventListener('keydown', handleDrawerKeyDown);
      if (openButton?.isConnected && openButton.getClientRects().length > 0) {
        openButton.focus();
      }
    };
  }, [mobileNavOpen, setMobileNavPath]);

  const startupSummary = useMemo(
    () =>
      deriveStartupReadiness({
        learnerHydrated,
        libraryHydrated,
        libraryErrorMessage: libraryError?.message ?? null,
        storageAvailable,
      }),
    [learnerHydrated, libraryHydrated, libraryError?.message, storageAvailable]
  );

  const installedLessons = installedEngine.lessons;
  const activeWindow =
    currentCourseLabel ??
    (pathname === '/dashboard'
      ? 'DASHBOARD'
      : pathname.startsWith('/catalog')
        ? 'PUBLIC CATALOG'
        : pathname.startsWith('/library')
          ? 'BOOKSHELF'
          : pathname.startsWith('/learning-paths')
            ? 'LEARNING PATHS'
            : pathname.startsWith('/certifications')
              ? 'CERTIFICATION LAB'
              : pathname.startsWith('/projects')
              ? 'PROJECTS'
              : pathname.startsWith('/notes')
                ? 'NOTES & BOOKMARKS'
                : pathname.startsWith('/settings')
                  ? 'SETTINGS & DATA'
                  : 'ENGINEERING LAB');

  const masteryStats = useMemo(() => {
    const total = installedLessons.length;
    const mastered = installedLessons.filter((l) => getLessonStatus(l) === 'mastered').length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, pct };
  }, [getLessonStatus, installedLessons]);

  useEffect(() => {
    void registerEngineeringLabSW();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-3 lg:pt-14">
      <div className="space-y-5">
        <nav aria-label="Primary workspace navigation" className="space-y-0.5">
          <SidebarLink
            href="/dashboard"
            active={pathname.startsWith('/dashboard')}
            icon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
            label="Dashboard"
            tourId="nav-dashboard"
          />
          <SidebarLink
            href="/library"
            active={pathname.startsWith('/library')}
            icon={<Library className="h-4 w-4" aria-hidden="true" />}
            label="Bookshelf"
            badge={libraryHydrated ? String(installedBooks.length) : undefined}
            tourId="nav-library"
          />
          <SidebarLink
            href="/catalog"
            active={pathname.startsWith('/catalog')}
            icon={<Globe className="h-4 w-4" aria-hidden="true" />}
            label="Public catalog"
            tourId="nav-catalog"
          />
          <SidebarLink
            href="/learning-paths"
            active={pathname.startsWith('/learning-paths')}
            icon={<Compass className="h-4 w-4" aria-hidden="true" />}
            label="Learning paths"
            tourId="nav-learning-paths"
          />
          <SidebarLink
            href="/certifications"
            active={pathname.startsWith('/certifications')}
            icon={<Award className="h-4 w-4" aria-hidden="true" />}
            label="Certification Lab"
            badge="Soon"
          />
        </nav>

        <div className="space-y-1.5">
          <div
            className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            Build &amp; Workspace
          </div>
          <nav aria-label="Projects, notes, and settings navigation" className="space-y-0.5">
            <SidebarLink
              href="/projects"
              active={pathname.startsWith('/projects')}
              icon={<FolderKanban className="h-4 w-4" aria-hidden="true" />}
              label="Projects"
              tourId="nav-projects"
            />
            <SidebarLink
              href="/notes"
              active={pathname.startsWith('/notes')}
              icon={<Bookmark className="h-4 w-4" aria-hidden="true" />}
              label="Notes & bookmarks"
            />
            <SidebarLink
              href="/settings"
              active={pathname.startsWith('/settings')}
              icon={<Settings className="h-4 w-4" aria-hidden="true" />}
              label="Settings & data"
              tourId="nav-settings"
            />
            <SidebarLink
              href="/guide"
              active={pathname.startsWith('/guide')}
              icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
              label="Getting started"
            />
          </nav>
        </div>
      </div>
    </div>
  );

  const isSettingsRecoveryRoute = pathname.startsWith('/settings');
  if (!startupSummary.ready && !bypassStartupError && !(startupSummary.hasBlockingError && isSettingsRecoveryRoute)) {
    return (
      <StartupLoadingScreen
        summary={startupSummary}
        onRetry={() => void refreshLibrary()}
        onContinueLimited={() => setBypassStartupError(true)}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 min-h-[68px] border-b px-3 py-3 sm:px-5"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 sm:flex sm:min-h-10 sm:justify-between sm:gap-3">
          <div className="col-start-1 row-span-2 flex min-w-0 shrink-0 flex-col justify-center gap-1 sm:flex-row sm:items-center sm:gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-md border font-mono text-xs font-bold"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                EL
              </span>
              <span
                className="font-sans text-base font-bold tracking-[-0.035em] sm:text-xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Engineering Lab
              </span>
            </Link>
            <span
              className="hidden h-7 w-px shrink-0 sm:block"
              style={{ backgroundColor: 'var(--border-subtle)' }}
            />
            <span
              className="min-w-0 truncate font-mono text-[10px] font-semibold tracking-wide sm:text-xs"
              style={{ color: 'var(--text-secondary)' }}
              aria-live="polite"
            >
              {activeWindow}
            </span>
          </div>

          {/* Centered Enlarged Search Bar */}
          <div className="col-start-2 flex items-center justify-end sm:flex-1 sm:justify-center sm:px-4">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search curriculum"
              className="flex min-h-[34px] w-8 shrink-0 items-center justify-center rounded-md border px-0 text-xs transition-colors hover:border-[var(--border-strong)] sm:min-h-[38px] sm:w-full sm:max-w-md sm:justify-between sm:gap-2 sm:px-3.5"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden truncate sm:inline">Search curriculum, lessons, commands…</span>
              </span>
              <kbd
                className="hidden whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="col-start-2 flex shrink-0 items-center justify-end gap-1.5 sm:gap-2.5">
            <SaveStatusIndicator />
            <div
              className="hidden items-center gap-1.5 rounded border px-2 py-1 font-mono text-[11px] lg:flex"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Mastery</span>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {masteryStats.pct}%
              </span>
            </div>
            <Link
              href="/settings#report-issue"
              className="hidden items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] md:inline-flex"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Bug className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Report an Issue</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <FloatingSessionTimer />

      <button
        type="button"
        ref={mobileNavButtonRef}
        onClick={() => setMobileNavPath(pathname)}
        aria-label="Open navigation menu"
        aria-expanded={mobileNavOpen}
        className="fixed left-3 top-[100px] z-40 inline-flex h-9 w-9 items-center justify-center rounded-lg border shadow-md transition-colors hover:bg-[var(--bg-elevated)] sm:top-[76px] lg:hidden"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setSidebarOpen((open) => !open)}
        aria-label={sidebarOpen ? 'Hide navigation menu' : 'Show navigation menu'}
        aria-expanded={sidebarOpen}
        className="fixed left-3 top-[76px] z-40 hidden h-9 w-9 items-center justify-center rounded-lg border shadow-md transition-colors hover:bg-[var(--bg-elevated)] lg:inline-flex"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Main Three-Column Workspace */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        {/* Desktop Sidebar */}
        {sidebarOpen && (
          <aside
            className="custom-scroll hidden w-60 shrink-0 border-r lg:block"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              height: 'calc(100dvh - 68px)',
              position: 'sticky',
              top: '68px',
              overflowY: 'auto',
            }}
          >
            {navContent}
          </aside>
        )}

        {/* Central Content */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
          {recoveryNotice && (
            <div
              role="alert"
              className="mx-auto mb-6 flex max-w-5xl items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs"
              style={{
                borderColor: 'var(--status-warning)',
                backgroundColor: 'var(--status-warning-bg)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{recoveryNotice}</span>
              </div>
              <button
                type="button"
                onClick={dismissRecoveryNotice}
                aria-label="Dismiss storage recovery notice"
                className="rounded border px-2 py-0.5 font-mono text-[11px]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                Dismiss
              </button>
            </div>
          )}
          {showFirstRunNotice && (
            <section
              aria-labelledby="first-run-storage-heading"
              className="mx-auto mb-6 max-w-5xl rounded-lg border p-4 sm:p-5"
              style={{
                borderColor: 'var(--status-warning)',
                backgroundColor: 'var(--status-warning-bg)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div
                    className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--status-warning)' }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>First-Time Local Workspace Notice</span>
                  </div>
                  <h2 id="first-run-storage-heading" className="text-sm font-semibold">
                    Your progress and code are stored locally in this browser
                  </h2>
                  <p className="max-w-2xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Engineering Lab has no cloud account or automatic sync. Clearing site data or
                    using incognito mode can erase local progress, notes, and workspace files, and
                    other browsers/devices start with a separate workspace.{' '}
                    <Link href="/#data-protection" className="underline" style={{ color: 'var(--text-primary)' }}>
                      Read the full data-protection guide
                    </Link>
                    .
                  </p>
                  <label className="flex cursor-pointer items-start gap-2 pt-1 text-xs">
                    <input
                      type="checkbox"
                      checked={onboardingChecked}
                      onChange={(e) => setOnboardingChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-current"
                    />
                    <span>
                      I understand my progress lives locally in this browser profile and is not
                      cloud-synced.
                    </span>
                  </label>
                </div>
                <button
                  type="button"
                  disabled={!onboardingChecked}
                  onClick={() => {
                    if (!onboardingChecked) return;
                    writeOnboardingAcknowledged();
                    setOnboardingAck(true);
                  }}
                  className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-fg)',
                  }}
                >
                  Acknowledge &amp; continue
                </button>
              </div>
            </section>
          )}
          {tutorialState &&
            learnerHydrated &&
            libraryHydrated &&
            !tutorialState.welcomeDismissed &&
            !tutorialState.tourActive &&
            !tutorialState.tourCompleted &&
            !pathname.startsWith('/catalog') &&
            !pathname.startsWith('/guide') && (
              <section
                aria-labelledby="first-run-tutorial-heading"
                className="mx-auto mb-6 max-w-5xl rounded-lg border p-4 sm:p-5"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div
                      className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>First-Time Getting Started Tutorial</span>
                    </div>
                    <h2 id="first-run-tutorial-heading" className="text-sm font-semibold">
                      New to Engineering Lab? Take the interactive walkthrough
                    </h2>
                    <p
                      className="max-w-2xl text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Step into each window—Public Catalog, Bookshelf, Learning Paths, Lessons,
                      Projects, and Settings—to see exactly what to do to get started. Click
                      anywhere on a window to advance, or read the{' '}
                      <Link href="/guide" className="underline" style={{ color: 'var(--text-primary)' }}>
                        full Getting Started Guide
                      </Link>
                      .
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTutorialState(startQuickTour())}
                      className="inline-flex min-h-9 items-center justify-center rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      Start walkthrough
                    </button>
                    <button
                      type="button"
                      onClick={() => setTutorialState(dismissWelcomePrompt())}
                      className="inline-flex min-h-9 items-center justify-center rounded-md border px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Maybe later
                    </button>
                  </div>
                </div>
              </section>
            )}
          {fiveDayReminderOpen &&
            !showFirstRunNotice &&
            !pathname.startsWith('/catalog') && (
              <aside
                aria-label="Local browser storage reminder"
                className="mx-auto mb-5 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p className="min-w-0 flex-1 leading-relaxed">
                  <strong className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    5-day local backup check-in:
                  </strong>{' '}
                  Your books, code, and progress are stored privately in this browser. Export a
                  backup anytime to keep a copy safe across devices or browser resets.
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href="/settings"
                    className="rounded border px-2.5 py-1 font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Export backup
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      dismissFiveDayStorageReminder();
                      setFiveDayReminderOpen(false);
                    }}
                    className="rounded px-2 py-1 text-xs underline underline-offset-4 hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Remind in 5 days
                  </button>
                </div>
              </aside>
            )}
          {children}
        </main>

        {/* Optional Contextual Right Panel */}
        {rightPanel && (
          <aside
            aria-label="Lesson context and notes"
            className="custom-scroll hidden w-76 shrink-0 border-l xl:block"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              height: 'calc(100dvh - 68px)',
              position: 'sticky',
              top: '68px',
              overflowY: 'auto',
            }}
          >
            {rightPanel}
          </aside>
        )}
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileNavPath(null)}
            aria-hidden="true"
          />
          <div
            ref={mobileNavDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="custom-scroll relative z-10 flex h-full w-72 flex-col overflow-y-auto border-r"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileNavPath(null)}
                aria-label="Close navigation menu"
                className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {navContent}
          </div>
        </div>
      )}

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

function SidebarLink({
  href,
  active,
  icon,
  label,
  badge,
  tourId,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  tourId?: string;
}) {
  return (
    <Link
      href={href}
      data-tour-id={tourId}
      aria-current={active ? 'page' : undefined}
      className="flex min-h-[34px] items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-sm transition-colors hover:bg-[var(--bg-elevated)]"
      style={{
        borderColor: active ? 'var(--border-strong)' : 'transparent',
        backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        fontWeight: active ? 600 : 400,
      }}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </span>
      {badge && (
        <span
          className="shrink-0 font-mono text-[11px]"
          style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
