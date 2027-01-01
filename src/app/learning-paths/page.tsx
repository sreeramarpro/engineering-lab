'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, FolderKanban, Library } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { LearningPathwaysClient } from '@/components/pathways/LearningPathwaysClient';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import { useOptionalWorkspace } from '@/context/WorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { buildPackProgressionSummary } from '@/lib/packages/competencyEngine';
import { BUILTIN_COMPETENCIES_RAW, BUILTIN_PROJECTS_RAW } from '../../../content/generated/projects';

export default function LearningPathsPage() {
  const { state, getLessonStatus } = useLearner();
  const { libraryHydrated, installedEngine, catalogBooks } = useLibrary();
  const workspace = useOptionalWorkspace();

  const installedBooks = installedEngine.books;
  const catalogLifecycles: Record<string, string> = {};
  for (const cb of catalogBooks) {
    catalogLifecycles[cb.bookId] = cb.lifecycleStatus;
  }
  const allSubmissions = workspace
    ? BUILTIN_PROJECTS_RAW.flatMap((p) => workspace.getCachedSubmissions(`project:${p.id}`))
    : [];
  const packSummaries =
    installedBooks.length > 0
      ? installedEngine.packs.map((pack) =>
          buildPackProgressionSummary({
            pack,
            installedBooks,
            catalogBookLifecycles: catalogLifecycles,
            competencies: BUILTIN_COMPETENCIES_RAW,
            projects: BUILTIN_PROJECTS_RAW,
            learnerState: state,
            projectSubmissions: allSubmissions,
          })
        )
      : [];

  return (
    <AppShell currentCourseLabel="LEARNING PATHS">
      <div className="mx-auto min-w-0 max-w-5xl space-y-8 overflow-x-hidden">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Dynamic Learning Path</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Your Installed Learning Path
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Choose a professional career goal, explore dependency-aware roadmaps across all 10
            Packs, switch roles without losing completed progress, and track installed bookshelf
            progression.
          </p>
        </header>

        <LearningPathwaysClient />

        <div className="border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="mb-4 text-lg font-semibold">Installed Bookshelf Progression</h2>
        </div>

        {libraryHydrated && installedBooks.length === 0 ? (
          <section
            data-tour-id="learning-paths-content"
            className="space-y-4 rounded-lg border border-dashed p-6"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div
              className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Library className="h-4 w-4" aria-hidden="true" />
              <span>No Books Installed</span>
            </div>
            <h2 className="text-lg font-semibold">Install a book to populate your learning path</h2>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Your learning path starts empty until you install a book. Visit the Bookshelf or
              Public Catalog to install a released book and unlock its module sequence.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <Library className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Bookshelf</span>
              </Link>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>Browse Public Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : (
          <div data-tour-id="learning-paths-content" className="space-y-10">
            {installedBooks.map((bookEntry) => {
              const bookLessons = installedEngine.getLessonsForCourse(bookEntry.manifest.id);
              const bookMastered = bookLessons.filter(
                (l) => getLessonStatus(l) === 'mastered'
              ).length;

              return (
                <section
                  key={bookEntry.manifest.id}
                  className="space-y-6 rounded-lg border p-5 sm:p-6"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div
                    className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="space-y-1">
                      <div
                        className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {bookEntry.manifest.subject} · v{bookEntry.manifest.contentVersion}
                        </span>
                      </div>
                      <h2 className="text-xl font-semibold">
                        <Link
                          href={`/courses/${bookEntry.manifest.id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {bookEntry.manifest.title}
                        </Link>
                      </h2>
                    </div>
                    <span className="font-mono text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                      {bookMastered}/{bookLessons.length} mastered
                    </span>
                  </div>

                  <div className="space-y-6">
                    {bookEntry.manifest.modules.map((mod, idx) => {
                      const modLessons = mod.chapterIds
                        .map((cid) => installedEngine.getLessonById(cid))
                        .filter((l): l is NonNullable<typeof l> => Boolean(l));
                      const modMastered = modLessons.filter(
                        (l) => getLessonStatus(l) === 'mastered'
                      ).length;

                      return (
                        <div key={mod.id} className="space-y-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold">
                                {String(idx + 1).padStart(2, '0')} · {mod.title}
                              </h3>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {mod.description}
                              </p>
                            </div>
                            <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                              {modMastered}/{modLessons.length} mastered
                            </span>
                          </div>

                          <div className="grid gap-2.5 md:grid-cols-2">
                            {modLessons.map((lesson) => {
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
                                    backgroundColor: 'var(--bg-canvas)',
                                  }}
                                >
                                  <div className="min-w-0">
                                    <div
                                      className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      <span>Ch {String(lesson.order).padStart(2, '0')}</span>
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
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {bookEntry.projects.length > 0 && (
                    <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                      <Link
                        href={`/projects?book=${bookEntry.manifest.id}`}
                        className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-fg)',
                        }}
                      >
                        <FolderKanban className="h-4 w-4" aria-hidden="true" />
                        <span>
                          Open {bookEntry.manifest.shortTitle} Capstone ({bookEntry.projects.length}{' '}
                          milestones)
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </section>
              );
            })}

            {packSummaries.map((summary) => (
              <section
                key={summary.packId}
                className="space-y-4 rounded-lg border p-5 sm:p-6"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Pack Progression {summary.isExpanding ? '· Expanding' : ''}
                    </div>
                    <h2 className="text-base font-semibold">{summary.title}</h2>
                  </div>
                  <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {summary.achievedCompetencyCount}/{summary.competencies.length} competencies achieved
                  </div>
                </div>
                {summary.competencies.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {summary.competencies.map((comp) => (
                      <div
                        key={comp.competencyId}
                        className="space-y-1 rounded border p-3 text-xs"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          backgroundColor: 'var(--bg-elevated)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium">{comp.name}</span>
                          <span
                            className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                          >
                            {comp.status}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {comp.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
