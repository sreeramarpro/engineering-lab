'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Clock, Code2 } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { AppShell } from '@/components/shell/AppShell';
import { BookNotInstalledGate } from '@/components/library/BookGate';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useLearner } from '@/context/LearnerContext';
import { ExerciseCard } from '@/components/lesson/AssessmentEngine';

export default function CoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const { installedEngine, catalogBooks, libraryHydrated, isBookInstalled } = useLibrary();
  const { state, getLessonStatus, recordCSProblemAttempt, saveCSProblemDraft } = useLearner();
  const [selectedWeek, setSelectedWeek] = useState<number>(0);

  const existsInCatalog = catalogBooks.some((b) => b.bookId === courseId);
  const installed = libraryHydrated && isBookInstalled(courseId);
  if (libraryHydrated && !existsInCatalog && !installed) {
    notFound();
  }

  const course = installedEngine.getCourseById(courseId);
  const book = installedEngine.getBookById(courseId);
  const bookProblems = installedEngine.getProblemsForBook(courseId);
  const problemWeeks = Array.from(new Set(bookProblems.map((p) => p.week))).sort((a, b) => a - b);
  const filteredProblems =
    selectedWeek === 0
      ? bookProblems
      : bookProblems.filter((p) => p.week === selectedWeek);

  return (
    <BookNotInstalledGate bookId={courseId}>
      {course && (
        <AppShell currentCourseLabel={course.shortTitle.toUpperCase()}>
          <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              {course.accentLabel}
            </span>
            {book && (
              <span
                className="rounded border px-2 py-0.5 font-mono text-[10px] uppercase"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                v{book.manifest.contentVersion} · {book.qualityReport.lifecycleStatus}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{course.title}</h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {course.description}
          </p>
          {(() => {
            const allLessons = course.modules.flatMap((m) =>
              m.lessonIds.map((lid) => installedEngine.getLessonById(lid)).filter(Boolean)
            );
            const mastered = allLessons.filter((l) => l && getLessonStatus(l) === 'mastered').length;
            const practiced = allLessons.filter((l) => l && getLessonStatus(l) === 'practiced').length;
            const inProg = allLessons.filter((l) => l && getLessonStatus(l) === 'in_progress').length;
            const notStarted = Math.max(0, allLessons.length - mastered - practiced - inProg);
            const pct = allLessons.length > 0 ? Math.round((mastered / allLessons.length) * 100) : 0;
            return (
              <div className="space-y-2 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span style={{ color: 'var(--text-primary)' }}>
                    <strong>{pct}% mastered</strong> · {mastered}/{allLessons.length} chapters
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {practiced} practiced · {inProg} in progress · {notStarted} not started
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--progress-track)' }}>
                  <div
                    className="h-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--progress-fill)' }}
                  />
                </div>
              </div>
            );
          })()}
        </header>

        <div className="space-y-8">
          {course.modules.map((mod) => {
            const modLessons = mod.lessonIds
              .map((lid) => installedEngine.getLessonById(lid))
              .filter(Boolean);
            const modMastered = modLessons.filter((l) => l && getLessonStatus(l) === 'mastered').length;
            const modStarted = modLessons.filter((l) => l && getLessonStatus(l) !== 'not_started').length;
            return (
            <section key={mod.id} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{mod.title}</h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {mod.description}
                  </p>
                </div>
                <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {modMastered}/{modLessons.length} mastered
                  {modStarted > modMastered ? ` · ${modStarted - modMastered} active` : ''}
                </span>
              </div>

              <div
                className="divide-y rounded-lg border"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                {mod.lessonIds.map((lid) => {
                  const lesson = installedEngine.getLessonById(lid);
                  if (!lesson) return null;
                  const status = getLessonStatus(lesson);
                  return (
                    <Link
                      key={lesson.id}
                      href={`/lessons/${lesson.id}`}
                      className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)]"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className="font-mono text-xs font-semibold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {String(lesson.order).padStart(2, '0')}
                          </span>
                          <h3 className="text-base font-semibold">{lesson.title}</h3>
                        </div>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {lesson.shortDescription}
                        </p>
                        <div
                          className="flex flex-wrap items-center gap-3 font-mono text-[11px]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {lesson.estimatedMinutes}m
                          </span>
                          <span>Week {lesson.week}</span>
                          <span>{lesson.practice.length} practice + mastery challenge</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <StatusBadge status={status} />
                        <ArrowRight
                          className="h-4 w-4"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
            );
          })}
        </div>

        {/* Book Practice Problem Bank (when book provides weekly/integrated problems) */}
        {bookProblems.length > 0 && (
          <section
            id="weekly-problems"
            className="space-y-4 border-t pt-8"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Code2 className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-xl font-semibold">Weekly Programming Problems (Weeks 1–8)</h2>
                </div>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  2 problems per week integrated alongside Python, Linux, Git, and Networking—gradually increasing from beginner fundamentals to intermediate DAGs and LRU caches.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedWeek(0)}
                className="rounded border px-3 py-1 font-mono text-xs"
                style={{
                  borderColor: selectedWeek === 0 ? 'var(--text-primary)' : 'var(--border-subtle)',
                  backgroundColor: selectedWeek === 0 ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
                  color: selectedWeek === 0 ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
                }}
              >
                All Weeks ({bookProblems.length})
              </button>
              {problemWeeks.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setSelectedWeek(w)}
                  className="rounded border px-2.5 py-1 font-mono text-xs"
                  style={{
                    borderColor: selectedWeek === w ? 'var(--text-primary)' : 'var(--border-subtle)',
                    backgroundColor: selectedWeek === w ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
                    color: selectedWeek === w ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  Week {w}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {filteredProblems.map((prob) => (
                <ExerciseCard
                  key={prob.id}
                  badgeLabel={`Week ${prob.week} · ${prob.difficulty} · ${prob.conceptTag}`}
                  exercise={{
                    id: prob.id,
                    kind: 'coding',
                    title: prob.title,
                    prompt: prob.prompt,
                    starterCode: prob.starterCode,
                    pythonTestHarness: prob.pythonTestHarness,
                    hints: prob.hints,
                    solutionCode: prob.solutionCode,
                    explanation: prob.explanation,
                  }}
                  record={state.csProblemResults[prob.id]}
                  onDraftChange={(id, code) => saveCSProblemDraft(id, code)}
                  onResult={(_, solved, hintsUsed, code) =>
                    recordCSProblemAttempt(prob.id, prob.title, solved, hintsUsed, code)
                  }
                />
              ))}
            </div>
          </section>
        )}

        {/* Book Curriculum Map & Quality Metadata */}
        {book && (
          <section
            className="space-y-4 border-t pt-8"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Curriculum Map &amp; Quality Metadata</h2>
              <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                Schema v{book.manifest.schemaVersion} · Status: {book.qualityReport.lifecycleStatus}
              </span>
            </div>

            <div
              className="grid gap-6 rounded-lg border p-5 sm:grid-cols-2"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="space-y-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Practical Competencies
                </h3>
                <ul className="space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {book.curriculumMap.practicalCompetencies.map((comp, idx) => (
                    <li key={idx}>• {comp}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  References &amp; Completion Criteria
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {book.curriculumMap.completionCriteria.description}
                </p>
                {book.references.references.length > 0 && (
                  <ul className="space-y-1 pt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {book.references.references.map((r) => (
                      <li key={r.id}>
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {r.title}
                        </span>
                        {r.notes ? ` — ${r.notes}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}
          </div>
        </AppShell>
      )}
    </BookNotInstalledGate>
  );
}
