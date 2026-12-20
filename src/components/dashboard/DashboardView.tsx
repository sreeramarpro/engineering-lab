'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Database, Library } from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { AppShell } from '@/components/shell/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  formatDurationCompact,
  getTodayLearningSeconds,
  getWeeklyLearningSeconds,
} from '@/lib/learning-time/tracker';

export function DashboardView() {
  const { state, getLessonStatus } = useLearner();
  const { libraryHydrated, installedBooks, catalogBooks, installedEngine } = useLibrary();

  const installedCourses = installedEngine.courses;
  const installedLessons = installedEngine.lessons;
  const learningWeeks = installedEngine.learningPathWeeks;
  const bookProblems = installedEngine.weeklyProblems;
  const milestoneEntries = useMemo(
    () =>
      installedEngine.books
        .flatMap((book) =>
          book.projects.map((m) => ({
            bookId: book.manifest.id,
            bookShortTitle: book.manifest.shortTitle,
            storageKey: book.manifest.id === 'python' ? m.id : `${book.manifest.id}:${m.id}`,
            milestone: m,
          }))
        )
        .sort((a, b) => a.milestone.number - b.milestone.number),
    [installedEngine.books]
  );
  const hasMultipleCapstoneBooks =
    installedEngine.books.filter((b) => b.projects.length > 0).length > 1;

  const stats = useMemo(() => {
    const totalLessons = installedLessons.length;
    const mastered = installedLessons.filter((l) => getLessonStatus(l) === 'mastered').length;
    const practiced = installedLessons.filter((l) => getLessonStatus(l) === 'practiced').length;
    const inProgress = installedLessons.filter((l) => getLessonStatus(l) === 'in_progress').length;
    const overallPct = totalLessons > 0 ? Math.round((mastered / totalLessons) * 100) : 0;

    const orderedByWeek = [...installedLessons].sort(
      (a, b) => a.week - b.week || a.order - b.order
    );
    const activeLesson =
      orderedByWeek.find((l) => {
        const s = getLessonStatus(l);
        return s === 'in_progress' || s === 'practiced';
      }) ?? null;

    const prereqsMet = (l: (typeof orderedByWeek)[number]) =>
      l.prerequisites.every((pid) => {
        const p = installedEngine.getLessonById(pid);
        if (!p) return false;
        const ps = getLessonStatus(p);
        return ps === 'practiced' || ps === 'mastered';
      });

    const recommendedNext =
      orderedByWeek.find((l) => getLessonStatus(l) !== 'mastered' && prereqsMet(l)) ??
      orderedByWeek.find((l) => getLessonStatus(l) !== 'mastered') ??
      orderedByWeek[0] ??
      null;

    const recommendedReason = recommendedNext
      ? getLessonStatus(recommendedNext) === 'practiced'
        ? 'Practice started — complete Mastery Challenge'
        : getLessonStatus(recommendedNext) === 'in_progress'
          ? 'In progress — continue where you left off'
          : recommendedNext.prerequisites.length > 0 && prereqsMet(recommendedNext)
            ? 'All prerequisites satisfied'
            : 'Next in sequence'
      : '';

    const currentWeekObj = recommendedNext
      ? learningWeeks.find((w) => w.week === recommendedNext.week) ?? learningWeeks[0] ?? null
      : learningWeeks[0] ?? null;

    const capstoneDone = milestoneEntries.filter(
      (entry) => state.capstoneMilestones[entry.storageKey]?.completed
    ).length;

    const csSolved = bookProblems.filter((p) => state.csProblemResults[p.id]?.solved).length;

    const last7Days: { date: string; label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      last7Days.push({
        date: key,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count: state.weeklyActivity[key] ?? 0,
      });
    }

    const attentionItems = installedLessons
      .filter((l) => getLessonStatus(l) !== 'mastered')
      .map((l) => {
        const rec = state.lessonProgress[l.id];
        const isDiff = state.difficultTopics.includes(l.id);
        const hasUnsolvedAttempt =
          Object.values(rec?.practiceResults ?? {}).some((r) => r.attempts > 0 && !r.solved) ||
          Object.values(rec?.assessmentResults ?? {}).some((r) => r.attempts > 0 && !r.solved);
        const status = getLessonStatus(l);
        const priority = isDiff ? 0 : hasUnsolvedAttempt ? 1 : status === 'practiced' ? 2 : status === 'in_progress' ? 3 : 4;
        const reason = isDiff
          ? 'Flagged difficult'
          : hasUnsolvedAttempt
            ? 'Needs retry'
            : status === 'practiced'
              ? 'Mastery pending'
              : status === 'in_progress'
                ? 'In progress'
                : 'Not started';
        return { lesson: l, priority, reason };
      })
      .sort((a, b) => a.priority - b.priority || a.lesson.order - b.lesson.order)
      .slice(0, 6);

    const practiceTotal = installedLessons.reduce((sum, l) => sum + l.practice.length, 0);
    const practiceSolved = installedLessons.reduce((sum, l) => {
      const results = state.lessonProgress[l.id]?.practiceResults ?? {};
      return sum + l.practice.filter((p) => results[p.id]?.solved === true).length;
    }, 0);

    return {
      totalLessons,
      mastered,
      practiced,
      inProgress,
      overallPct,
      activeLesson,
      recommendedNext,
      recommendedReason,
      currentWeekObj,
      capstoneDone,
      csSolved,
      practiceTotal,
      practiceSolved,
      last7Days,
      attentionItems,
    };
  }, [
    bookProblems,
    getLessonStatus,
    installedEngine,
    installedLessons,
    learningWeeks,
    milestoneEntries,
    state.capstoneMilestones,
    state.csProblemResults,
    state.difficultTopics,
    state.lessonProgress,
    state.weeklyActivity,
  ]);

  const maxWeeklyCount = Math.max(1, ...stats.last7Days.map((d) => d.count));
  const progressSummary = (
    <section
      aria-label="Progress and active learning summary"
      className="overflow-hidden rounded-lg border"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <MetricCell
          label="Installed Mastery"
          value={`${stats.overallPct}%`}
          detail={`${stats.mastered}/${stats.totalLessons} mastered · ${stats.practiced} practiced · ${stats.inProgress} active`}
        />
        <MetricCell
          label="Bookshelf"
          value={`${installedBooks.length}/${catalogBooks.length}`}
          detail={
            stats.currentWeekObj
              ? `Active focus: Week ${stats.currentWeekObj.week}`
              : 'Manage in Library'
          }
        />
        <MetricCell
          label="Capstone Milestones"
          value={
            milestoneEntries.length > 0
              ? `${stats.capstoneDone}/${milestoneEntries.length}`
              : 'Python book'
          }
          detail={
            milestoneEntries.length > 0
              ? hasMultipleCapstoneBooks
                ? 'Installed book capstones'
                : 'Personal Data Collector'
              : 'Install Python book to unlock'
          }
        />
        <MetricCell
          label="Practice Problems"
          value={
            bookProblems.length > 0
              ? `${stats.csSolved}/${bookProblems.length}`
              : stats.practiceTotal > 0
                ? `${stats.practiceSolved}/${stats.practiceTotal}`
                : 'Python book'
          }
          detail={
            bookProblems.length > 0
              ? 'Algorithms & systems drills'
              : stats.practiceTotal > 0
                ? `Guided exercises · ${stats.totalLessons} chapters`
                : 'Install Python book to unlock'
          }
        />
      </div>
      <div
        className="grid divide-y border-t sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <MetricCell
          label="Active Learning · Today"
          value={formatDurationCompact(getTodayLearningSeconds(state.learningTime))}
          detail="Active study today"
        />
        <MetricCell
          label="Active Learning · 7 Days"
          value={formatDurationCompact(getWeeklyLearningSeconds(state.learningTime))}
          detail="Rolling weekly total"
        />
        <MetricCell
          label="Active Learning · Lifetime"
          value={formatDurationCompact(state.learningTime?.totalActiveSeconds ?? 0)}
          detail={`${state.learningTime?.sessions.length ?? 0} recorded sessions`}
        />
      </div>
    </section>
  );

  return (
    <AppShell currentCourseLabel="DASHBOARD">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Editorial Hero Header */}
        <header
          className="flex flex-wrap items-end justify-between gap-6 border-b pb-6"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="space-y-2">
            <div
              className="font-mono text-xs uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Personal Library · Engineering Workstation
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Become Technically Independent
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Progress advances from <code className="font-mono">not_started</code> to{' '}
              <code className="font-mono">mastered</code> only after completing required exercises
              and implementation challenges. All work saves locally automatically.
            </p>
          </div>
          {stats.recommendedNext ? (
            <Link
              data-tour-id="dashboard-primary-action"
              href={`/lessons/${stats.recommendedNext.id}`}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <span>Continue: {stats.recommendedNext.title}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              data-tour-id="dashboard-primary-action"
              href="/library"
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Library className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Bookshelf &amp; Install Books</span>
            </Link>
          )}
        </header>

        {progressSummary}

        {/* Empty Library Onboarding State */}
        {libraryHydrated && installedCourses.length === 0 ? (
          <section
            className="space-y-4 rounded-lg border border-dashed p-6"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              <Library className="h-4 w-4" aria-hidden="true" />
              <span>Empty Personal Bookshelf (0 of {catalogBooks.length} catalog books installed)</span>
            </div>
            <h2 className="text-xl font-semibold">Install your first engineering book</h2>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Engineering Lab separates the reader application from installed curriculum packages. Visit the Bookshelf to install the active Python Fundamentals: Engineering Edition book—individually or via a curriculum pack.
            </p>
            {Object.keys(state.lessonProgress).length > 0 && (
              <p className="text-xs" style={{ color: 'var(--text-primary)' }}>
                Saved learner progress detected for {Object.keys(state.lessonProgress).length} chapter(s) in browser localStorage—installing a book restores access without losing your history.
              </p>
            )}
            <div className="pt-1">
              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                Browse Available Books
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Current Focus & Recommended Next */}
            {stats.recommendedNext && (
              <section
                className="grid gap-8 border-b pb-8 md:grid-cols-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2
                      className="font-mono text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Current Lesson
                    </h2>
                    {stats.activeLesson && <StatusBadge status={getLessonStatus(stats.activeLesson)} />}
                  </div>
                  {stats.activeLesson ? (
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">{stats.activeLesson.title}</h3>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {stats.activeLesson.shortDescription}
                      </p>
                      <Link
                        href={`/lessons/${stats.activeLesson.id}`}
                        className="inline-flex items-center gap-1.5 pt-1 font-mono text-xs font-semibold underline-offset-4 hover:underline"
                      >
                        Resume lesson <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">Start Your Next Chapter</h3>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        Opening a lesson does not award progress—run experiments and complete exercises
                        to advance.
                      </p>
                      <Link
                        href={`/lessons/${stats.recommendedNext.id}`}
                        className="inline-flex items-center gap-1.5 pt-1 font-mono text-xs font-semibold underline-offset-4 hover:underline"
                      >
                        Start {stats.recommendedNext.title}{' '}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>

                <div
                  className="space-y-3 rounded-lg border p-5"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-semibold uppercase tracking-wider">Recommended Next</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Week {stats.recommendedNext.week} · {stats.recommendedNext.estimatedMinutes}m
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{stats.recommendedNext.title}</h3>
                  {stats.recommendedReason && (
                    <div className="font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                      {stats.recommendedReason}
                    </div>
                  )}
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {stats.recommendedNext.shortDescription}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href={`/lessons/${stats.recommendedNext.id}`}
                      className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      Open Lesson Lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/learning-paths"
                      className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      View Learning Path
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Installed Books Progress (Editorial Rows) */}
            <section className="space-y-4 border-b pb-8" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">Installed Books Progress</h2>
                <Link
                  href="/library"
                  className="font-mono text-xs underline-offset-4 hover:underline"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {installedCourses.length}/{catalogBooks.length} installed · Manage Bookshelf →
                </Link>
              </div>

              <div
                className="divide-y rounded-lg border"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                {installedCourses.map((course) => {
                  const lessons = installedLessons.filter((l) => l.courseId === course.id);
                  const mastered = lessons.filter((l) => getLessonStatus(l) === 'mastered').length;
                  const practiced = lessons.filter((l) => getLessonStatus(l) === 'practiced').length;
                  const inProg = lessons.filter((l) => getLessonStatus(l) === 'in_progress').length;
                  const pct = lessons.length > 0 ? Math.round((mastered / lessons.length) * 100) : 0;
                  return (
                    <Link
                      key={course.id}
                      href={`/courses/${course.id}`}
                      className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)] sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {course.accentLabel}
                          </span>
                          <h3 className="text-sm font-semibold">{course.title}</h3>
                        </div>
                        <p className="line-clamp-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {course.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 sm:w-56">
                        <div className="flex-1 space-y-1">
                          <div
                            className="h-1.5 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: 'var(--progress-track)' }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: 'var(--progress-fill)',
                              }}
                            />
                          </div>
                          <div
                            className="flex justify-between font-mono text-[11px]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span>
                              {mastered}/{lessons.length} mastered
                            </span>
                            <span>
                              {practiced} practiced{inProg > 0 ? ` · ${inProg} active` : ''}
                            </span>
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* Bottom Editorial Grid: Pending Exercises, Capstone Milestones, Weekly Stats + Activity */}
        <section className="grid gap-8 lg:grid-cols-3">
          {/* Pending Exercises & Areas Requiring Attention */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold">Needs Attention &amp; Mastery</h2>
              <Link
                href="/notes?tab=revision"
                className="font-mono text-[11px] underline-offset-4 hover:underline"
                style={{ color: 'var(--text-secondary)' }}
              >
                Revision Queue →
              </Link>
            </div>
            {stats.attentionItems.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {installedCourses.length === 0
                  ? 'Install a book from the Bookshelf to see chapter exercises.'
                  : 'All chapters in your installed books are mastered.'}
              </p>
            ) : (
              <ul
                className="divide-y border-t border-b"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {stats.attentionItems.map(({ lesson: l, reason }) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <Link
                      href={`/lessons/${l.id}`}
                      className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {l.title}
                    </Link>
                    <span className="shrink-0 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      {reason}
                    </span>
                    <StatusBadge status={getLessonStatus(l)} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Capstone Milestones */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Capstone Milestones</h2>
              <Link
                href="/projects"
                className="font-mono text-xs underline-offset-4 hover:underline"
                style={{ color: 'var(--text-secondary)' }}
              >
                Workspace →
              </Link>
            </div>
            {milestoneEntries.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Install the Python Programming book to view capstone milestones. Saved milestone state: {Object.values(state.capstoneMilestones).filter((m) => m.completed).length} completed.
              </p>
            ) : (
              <ul
                className="divide-y border-t border-b"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {milestoneEntries.map((entry, idx) => {
                  const done = Boolean(state.capstoneMilestones[entry.storageKey]?.completed);
                  return (
                    <li
                      key={`${entry.bookId}:${entry.milestone.id}:${idx}`}
                      className="flex items-center gap-2.5 py-2 text-xs"
                    >
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                        style={{
                          borderColor: done ? 'var(--status-success)' : 'var(--border-strong)',
                          backgroundColor: done ? 'var(--status-success-bg)' : 'transparent',
                          color: done ? 'var(--status-success)' : 'transparent',
                        }}
                      >
                        {done && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                      <span
                        className="truncate"
                        style={{ color: done ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                      >
                        {hasMultipleCapstoneBooks ? `${entry.bookShortTitle}: ` : ''}
                        {entry.milestone.title}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Weekly Stats & Recent Activity */}
          <div className="space-y-6">
            <div>
              <h2 className="mb-3 text-base font-semibold">Weekly Learning Statistics</h2>
              <div
                className="flex h-24 items-end gap-2 rounded-lg border p-3"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                {stats.last7Days.map((d) => {
                  const barH = Math.max(8, Math.round((d.count / maxWeeklyCount) * 100));
                  return (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                      <span
                        className="font-mono text-[10px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {d.count}
                      </span>
                      <div
                        className="w-full rounded-sm"
                        style={{
                          height: `${barH}%`,
                          backgroundColor:
                            d.count > 0 ? 'var(--chart-1)' : 'var(--bg-elevated)',
                        }}
                      />
                      <span
                        className="font-mono text-[10px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Recent Activity</h3>
              {state.activityLog.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  No verified lab runs or solved exercises yet.
                </p>
              ) : (
                <ul
                  className="divide-y border-t border-b text-xs"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {state.activityLog.slice(0, 4).map((ev) => (
                    <li
                      key={ev.id}
                      className="truncate py-2"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {ev.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Active learning detail */}
        {(state.learningTime?.totalActiveSeconds ?? 0) > 0 && (
          <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h2 className="text-base font-semibold">Study Time Breakdown</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Active study is counted inside lessons, labs, and capstone exercises only; it pauses on tab hide, after 2 minutes idle, and while browsing.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div
                className="space-y-2 rounded-lg border p-4 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  By Book &amp; Top Chapters
                </div>
                <ul className="space-y-1.5">
                  {Object.entries(state.learningTime?.byBookSeconds ?? {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([bookId, secs]) => (
                      <li key={bookId} className="flex items-center justify-between gap-2">
                        <span className="font-medium uppercase">{installedEngine.getCourseById(bookId)?.shortTitle ?? bookId}</span>
                        <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {formatDurationCompact(secs)}
                        </span>
                      </li>
                    ))}
                  {Object.entries(state.learningTime?.byChapterSeconds ?? {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([chapId, secs]) => (
                      <li key={chapId} className="flex items-center justify-between gap-2 pl-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        <span className="truncate">
                          {installedEngine.getLessonById(chapId)?.title ?? chapId}
                        </span>
                        <span className="shrink-0 font-mono">{formatDurationCompact(secs)}</span>
                      </li>
                    ))}
                </ul>
              </div>

              <div
                className="space-y-2 rounded-lg border p-4 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Recent Study Sessions
                </div>
                <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {(state.learningTime?.sessions ?? []).slice(0, 4).map((sess) => (
                    <li key={sess.id} className="flex items-center justify-between gap-2 py-1.5">
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {sess.title ?? sess.chapterId ?? sess.activityType}
                        </div>
                        <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          {sess.activityType}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono" style={{ color: 'var(--text-primary)' }}>
                        {formatDurationCompact(sess.activeSeconds)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        <footer
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          <span>Progress is automatically saved locally in this browser.</span>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 font-mono underline-offset-4 hover:underline"
            style={{ color: 'var(--text-primary)' }}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Manage Backups &amp; Storage
          </Link>
        </footer>
      </div>
    </AppShell>
  );
}

function MetricCell({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="p-4" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </div>
      <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 truncate text-xs" style={{ color: 'var(--text-secondary)' }}>
        {detail}
      </div>
    </div>
  );
}
