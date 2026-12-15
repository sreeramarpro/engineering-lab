'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Cpu, FolderKanban, Lock } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function LearningPathsPage() {
  const { getLessonStatus } = useLearner();
  const { installedEngine, catalogPacks, findCatalogBookForChapter } = useLibrary();

  const weeks =
    installedEngine.learningPathWeeks.length > 0
      ? installedEngine.learningPathWeeks
      : catalogPacks[0]?.pack.learningPath ?? [];

  return (
    <AppShell currentCourseLabel="LEARNING PATHS">
      <div className="mx-auto min-w-0 max-w-5xl space-y-8 overflow-x-hidden">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Phase 1 · Integrated Python Sequence</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Phase 1 Learning Path: Become Technically Independent
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Structured week-by-week progression through Python Fundamentals: Engineering Edition—connecting memory models, collections, OOP, file I/O, testing, CLI design, and HTTP clients into the Personal Data Collector capstone.
          </p>
        </header>

        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {weeks.map((wk) => {
            const installedLessons = wk.lessonIds
              .map((id) => installedEngine.getLessonById(id))
              .filter(Boolean);
            const masteredCount = installedLessons.filter(
              (l) => l && getLessonStatus(l) === 'mastered'
            ).length;

            return (
              <section key={wk.week} className="py-6 first:pt-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">{wk.title}</h2>
                    <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {wk.focus}
                    </p>
                  </div>
                  {wk.lessonIds.length > 0 && (
                    <span className="font-mono text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                      {masteredCount}/{wk.lessonIds.length} mastered ({installedLessons.length} installed)
                    </span>
                  )}
                </div>

                <div
                  className="mt-3 flex items-start gap-2 border-l-2 py-1.5 pl-3 text-xs"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>CS Integration: </strong>
                    {wk.csTopicNote}
                  </span>
                </div>

                {wk.lessonIds.length > 0 ? (
                  <div className="mt-4 grid gap-2.5 md:grid-cols-2">
                    {wk.lessonIds.map((lid) => {
                      const lesson = installedEngine.getLessonById(lid);
                      if (lesson) {
                        const course = installedEngine.getCourseById(lesson.courseId);
                        const lessonStatus = getLessonStatus(lesson);
                        const unmetPrereqs = lesson.prerequisites.filter((pid) => {
                          const p = installedEngine.getLessonById(pid);
                          if (!p) return true;
                          const ps = getLessonStatus(p);
                          return ps !== 'practiced' && ps !== 'mastered';
                        });
                        return (
                          <Link
                            key={lesson.id}
                            href={`/lessons/${lesson.id}`}
                            className="flex items-center justify-between gap-2 rounded-md border p-3 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              backgroundColor: 'var(--bg-surface)',
                            }}
                          >
                            <div className="min-w-0">
                              <div
                                className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <span>{course?.shortTitle}</span>
                                {lesson.prerequisites.length > 0 && (
                                  <span>
                                    ·{' '}
                                    {unmetPrereqs.length === 0
                                      ? 'Prereqs met'
                                      : `${unmetPrereqs.length} prereq${unmetPrereqs.length > 1 ? 's' : ''} pending`}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-sm font-medium">{lesson.title}</div>
                            </div>
                            <StatusBadge status={lessonStatus} />
                          </Link>
                        );
                      }

                      const ownerBook = findCatalogBookForChapter(lid);
                      return (
                        <Link
                          key={lid}
                          href={
                            ownerBook
                              ? `/library#book-${ownerBook.bookId}`
                              : '/library#available-books'
                          }
                          className="flex items-center justify-between gap-2 rounded-md border border-dashed p-3 transition-colors hover:bg-[var(--bg-elevated)]"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[10px] uppercase">
                              {ownerBook?.shortTitle ?? 'Library'} · Not installed
                            </div>
                            <div className="truncate text-sm font-medium">{lid}</div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px]" style={{ borderColor: 'var(--border-subtle)' }}>
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            View book to install
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4">
                    <Link
                      href="/projects"
                      className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      <FolderKanban className="h-4 w-4" aria-hidden="true" />
                      Launch Personal Data Collector Capstone Workspace
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
