'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Compass,
  Cpu,
  FolderGit2,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Library,
  Menu,
  Search,
  Settings,
  Terminal,
  Code2,
  X,
} from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { SearchDialog } from '@/components/shell/SearchDialog';
import { SaveStatusIndicator } from '@/components/shell/SaveStatusIndicator';
import { StartupLoadingScreen } from '@/components/ui/LoadingFeedback';
import { deriveStartupReadiness } from '@/lib/loading/loadingState';
import { registerEngineeringLabSW } from '@/lib/pyodide/runtimeCache';

interface AppShellProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  currentCourseLabel?: string;
}

const BOOK_ICONS: Record<string, React.ReactNode> = {
  code: <Code2 className="h-4 w-4" aria-hidden="true" />,
  python: <Code2 className="h-4 w-4" aria-hidden="true" />,
  terminal: <Terminal className="h-4 w-4" aria-hidden="true" />,
  linux: <Terminal className="h-4 w-4" aria-hidden="true" />,
  git: <FolderGit2 className="h-4 w-4" aria-hidden="true" />,
  globe: <Globe className="h-4 w-4" aria-hidden="true" />,
  networking: <Globe className="h-4 w-4" aria-hidden="true" />,
  cpu: <Cpu className="h-4 w-4" aria-hidden="true" />,
  cs: <Cpu className="h-4 w-4" aria-hidden="true" />,
};

function getBookIcon(iconKey?: string, id?: string): React.ReactNode {
  if (iconKey && BOOK_ICONS[iconKey]) return BOOK_ICONS[iconKey];
  if (id && BOOK_ICONS[id]) return BOOK_ICONS[id];
  return <BookOpen className="h-4 w-4" aria-hidden="true" />;
}

export function AppShell({ children, rightPanel, currentCourseLabel }: AppShellProps) {
  const pathname = usePathname();
  const { hydrated: learnerHydrated, getLessonStatus, recoveryNotice, dismissRecoveryNotice } =
    useLearner();
  const {
    libraryHydrated,
    storageAvailable,
    libraryError,
    refreshLibrary,
    installedBooks,
    catalogBooks,
    installedEngine,
  } = useLibrary();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavPath, setMobileNavPath] = useState<string | null>(null);
  const [bypassStartupError, setBypassStartupError] = useState(false);
  const mobileNavOpen = mobileNavPath === pathname;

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

  const installedCourses = installedEngine.courses;
  const installedLessons = installedEngine.lessons;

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
    <div className="flex h-full flex-col justify-between p-3">
      <div className="space-y-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-[var(--bg-elevated)]"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded border font-mono text-xs font-bold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            EL
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight">Engineering Lab</div>
            <div className="truncate font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              PHASE 1 · WORKSTATION
            </div>
          </div>
        </Link>

        <nav aria-label="Primary workspace navigation" className="space-y-0.5">
          <SidebarLink
            href="/"
            active={pathname === '/'}
            icon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
            label="Dashboard"
          />
          <SidebarLink
            href="/library"
            active={pathname.startsWith('/library')}
            icon={<Library className="h-4 w-4" aria-hidden="true" />}
            label="Bookshelf"
            badge={libraryHydrated ? `${installedBooks.length}/${catalogBooks.length}` : undefined}
          />
          <SidebarLink
            href="/catalog"
            active={pathname.startsWith('/catalog')}
            icon={<Globe className="h-4 w-4" aria-hidden="true" />}
            label="Public catalog"
          />
          <SidebarLink
            href="/learning-paths"
            active={pathname.startsWith('/learning-paths')}
            icon={<Compass className="h-4 w-4" aria-hidden="true" />}
            label="Learning paths"
          />
        </nav>

        <div className="space-y-1.5">
          <div
            className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            My Bookshelf
          </div>
          {installedCourses.length === 0 ? (
            <Link
              href="/library"
              className="block rounded-md border border-dashed px-2.5 py-2 text-xs transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {libraryHydrated ? 'No books installed — browse library →' : 'Loading library…'}
            </Link>
          ) : (
            <nav aria-label="Installed books navigation" className="space-y-0.5">
              {installedCourses.map((course) => {
                const active =
                  pathname === `/courses/${course.id}` ||
                  (pathname.startsWith('/lessons/') &&
                    installedLessons.some(
                      (l) => pathname === `/lessons/${l.id}` && l.courseId === course.id
                    ));
                const courseLessons = installedLessons.filter((l) => l.courseId === course.id);
                const done = courseLessons.filter((l) => getLessonStatus(l) === 'mastered').length;
                return (
                  <SidebarLink
                    key={course.id}
                    href={`/courses/${course.id}`}
                    active={active}
                    icon={getBookIcon(course.iconKey, course.id)}
                    label={course.shortTitle}
                    badge={`${done}/${courseLessons.length}`}
                  />
                );
              })}
            </nav>
          )}
        </div>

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
            />
          </nav>
        </div>
      </div>

      <div
        className="mt-6 border-t pt-3.5 text-xs"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span style={{ color: 'var(--text-secondary)' }}>Phase 1 Mastery</span>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {masteryStats.mastered}/{masteryStats.total}
          </span>
        </div>
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--progress-track)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${masteryStats.pct}%`,
              backgroundColor: 'var(--progress-fill)',
            }}
          />
        </div>
        <p className="mt-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Earned by passing exercises &amp; mastery coding challenges.
        </p>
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
        className="sticky top-0 z-30 border-b px-2.5 py-2.5 sm:px-4"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavPath(pathname)}
              aria-label="Open navigation menu"
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md border sm:min-h-[34px] sm:min-w-[34px] lg:hidden"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="max-w-[84px] truncate font-mono text-xs font-semibold tracking-tight sm:max-w-none"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentCourseLabel ?? 'PHASE 1'}
              </span>
              <span
                className="hidden whitespace-nowrap text-xs md:inline"
                style={{ color: 'var(--text-secondary)' }}
              >
                · Python 3.14 · WSL2 · Git
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search curriculum"
              className="flex min-h-[32px] w-8 shrink-0 items-center justify-center rounded-md border px-0 text-xs transition-colors hover:border-[var(--border-strong)] sm:w-full sm:max-w-[260px] sm:shrink sm:justify-between sm:gap-2 sm:px-2.5"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden truncate sm:inline">Search…</span>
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

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Three-Column Workspace */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        {/* Desktop Sidebar */}
        <aside
          className="custom-scroll hidden w-60 shrink-0 border-r lg:block"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            height: 'calc(100dvh - 53px)',
            position: 'sticky',
            top: '53px',
            overflowY: 'auto',
          }}
        >
          {navContent}
        </aside>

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
              height: 'calc(100dvh - 53px)',
              position: 'sticky',
              top: '53px',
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
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}) {
  return (
    <Link
      href={href}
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
