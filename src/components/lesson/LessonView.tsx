'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Layers,
  Link2,
  Plus,
  Terminal,
} from 'lucide-react';
import { Lesson } from '@/types/curriculum';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { AppShell } from '@/components/shell/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { VisualizationHost } from '@/components/visualizations/VisualizationHost';
import { CodeLab } from '@/components/lab/CodeLab';
import { ExerciseCard } from '@/components/lesson/AssessmentEngine';
import { ChapterAssetsSection } from '@/components/lesson/ChapterAssetsSection';
import { RichContentRenderer } from '@/components/content/RichContentRenderer';
import { getBlocksForSection } from '@/lib/content/legacyAdapter';
import { isAttemptCurrentForVersion } from '@/lib/assessment/evaluator';

export function LessonView({ lesson }: { lesson: Lesson }) {
  const {
    state,
    hydrated,
    getLessonStatus,
    markVisited,
    toggleSectionCompleted,
    markVisualizationExplored,
    markExperimentRun,
    saveExperimentDraft,
    recordPracticeAttempt,
    saveExerciseDraft,
    recordAssessmentAttempt,
    recordMasteryChallenge,
    toggleBookmark,
    isBookmarked,
    toggleDifficultTopic,
    addNote,
    saveNoteDraft,
  } = useLearner();

  const { installedEngine } = useLibrary();
  const { getAdjacentLessons, getCourseById, getLessonById } = installedEngine;

  const matchingDraft =
    hydrated && state.noteDraft && state.noteDraft.lessonId === lesson.id ? state.noteDraft : null;
  const [titleOverride, setTitleOverride] = useState<string | null>(null);
  const [bodyOverride, setBodyOverride] = useState<string | null>(null);
  const [questionOverride, setQuestionOverride] = useState<boolean | null>(null);

  const noteTitle = titleOverride ?? matchingDraft?.title ?? '';
  const noteBody = bodyOverride ?? matchingDraft?.content ?? '';
  const isQuestion = questionOverride ?? matchingDraft?.isQuestion ?? false;

  useEffect(() => {
    if (!hydrated) return;
    markVisited(lesson.id);
  }, [hydrated, lesson.id, markVisited]);

  const status = getLessonStatus(lesson);
  const record = state.lessonProgress[lesson.id];
  const course = getCourseById(lesson.courseId);
  const { prev, next } = getAdjacentLessons(lesson.id);
  const bookmarked = isBookmarked(lesson.id);
  const isDifficult = state.difficultTopics.includes(lesson.id);
  const lessonNotes = state.notes.filter((n) => n.lessonId === lesson.id);
  const completedSections = record?.completedSections ?? [];

  const solvedPractice = lesson.practice.filter((p) =>
    isAttemptCurrentForVersion(record?.practiceResults[p.id], p) &&
    record?.practiceResults[p.id]?.solved
  ).length;
  const solvedAssessQs = lesson.assessment.questions.filter(
    (q) =>
      isAttemptCurrentForVersion(record?.assessmentResults[q.id], q) &&
      record?.assessmentResults[q.id]?.solved
  ).length;
  const masteryRec = record?.assessmentResults[lesson.assessment.masteryChallenge.id];
  const masteryPassed = Boolean(
    masteryRec
      ? masteryRec.solved && isAttemptCurrentForVersion(masteryRec, lesson.assessment.masteryChallenge)
      : record?.masteryChallengePassed
  );

  const sectionBBlocks = getBlocksForSection(lesson, 'B');
  const sectionCBlocks = getBlocksForSection(lesson, 'C');
  const sectionGBlocks = getBlocksForSection(lesson, 'G');

  const handleDraftUpdate = (nextTitle: string, nextBody: string, nextQ: boolean) => {
    setTitleOverride(nextTitle);
    setBodyOverride(nextBody);
    setQuestionOverride(nextQ);
    if (!nextTitle.trim() && !nextBody.trim()) {
      saveNoteDraft(null);
    } else {
      saveNoteDraft({
        lessonId: lesson.id,
        title: nextTitle,
        content: nextBody,
        isQuestion: nextQ,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    addNote({
      lessonId: lesson.id,
      title: noteTitle.trim() || `${lesson.title} note`,
      content: noteBody.trim(),
      isQuestion,
      isDifficult,
    });
    setTitleOverride(null);
    setBodyOverride(null);
    setQuestionOverride(null);
  };

  const rightPanel = (
    <div className="space-y-6 p-4 text-xs">
      {/* Mastery Checklist */}
      <div className="space-y-3 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center justify-between">
          <span
            className="font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            Mastery Requirements
          </span>
          <StatusBadge status={status} />
        </div>
        <ul className="space-y-2 text-xs">
          <ChecklistRow done={Boolean(record?.visualizationExplored)} label="Explore visual lab" />
          <ChecklistRow done={Boolean(record?.experimentRun)} label="Run experiment" />
          <ChecklistRow
            done={solvedPractice === lesson.practice.length}
            label={`Practice (${solvedPractice}/${lesson.practice.length})`}
          />
          <ChecklistRow
            done={solvedAssessQs === lesson.assessment.questions.length}
            label={`Assessment checks (${solvedAssessQs}/${lesson.assessment.questions.length})`}
          />
          <ChecklistRow done={masteryPassed} label="Mastery coding challenge" />
        </ul>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => toggleBookmark(lesson.id, lesson.title, course?.shortTitle)}
          className="flex items-center justify-center gap-2 rounded-md border px-3 py-2 font-medium transition-colors hover:bg-[var(--bg-elevated)]"
          style={{
            borderColor: bookmarked ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: bookmarked ? 'var(--bg-elevated)' : 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          {bookmarked ? 'Bookmarked' : 'Bookmark Concept'}
        </button>
        <button
          type="button"
          onClick={() => toggleDifficultTopic(lesson.id)}
          className="flex items-center justify-center gap-2 rounded-md border px-3 py-2 font-medium transition-colors hover:bg-[var(--bg-elevated)]"
          style={{
            borderColor: isDifficult ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: isDifficult ? 'var(--bg-elevated)' : 'var(--bg-surface)',
            color: isDifficult ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          {isDifficult ? 'Marked as Difficult' : 'Mark as Difficult Topic'}
        </button>
      </div>

      {/* Prerequisites & Related */}
      {(lesson.prerequisites.length > 0 || lesson.relatedLessons.length > 0) && (
        <div className="space-y-4 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
          {lesson.prerequisites.length > 0 && (
            <div>
              <div
                className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Prerequisites
              </div>
              <ul className="space-y-1.5">
                {lesson.prerequisites.map((pid) => {
                  const p = getLessonById(pid);
                  if (!p) return null;
                  return (
                    <li key={pid}>
                      <Link
                        href={`/lessons/${pid}`}
                        className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{p.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {lesson.relatedLessons.length > 0 && (
            <div>
              <div
                className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Related Concepts
              </div>
              <ul className="space-y-1.5">
                {lesson.relatedLessons.map((rid) => {
                  const r = getLessonById(rid);
                  if (!r) return null;
                  return (
                    <li key={rid}>
                      <Link
                        href={`/lessons/${rid}`}
                        className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{r.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Quick Lesson Notes */}
      <div className="space-y-2.5">
        <div
          className="font-mono text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          Lesson Notes ({lessonNotes.length})
        </div>
        <form onSubmit={handleSaveNote} className="space-y-2">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => handleDraftUpdate(e.target.value, noteBody, isQuestion)}
            placeholder="Note title (optional)"
            aria-label="Note title"
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
          <textarea
            value={noteBody}
            onChange={(e) => handleDraftUpdate(noteTitle, e.target.value, isQuestion)}
            rows={3}
            placeholder="Write a summary, insight, or question (autosaves draft)…"
            aria-label="Lesson note content"
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
          <label
            className="flex items-center gap-1.5 text-[11px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <input
              type="checkbox"
              checked={isQuestion}
              onChange={(e) => handleDraftUpdate(noteTitle, noteBody, e.target.checked)}
            />
            <span>Tag as open question</span>
          </label>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Save Note
          </button>
        </form>
        {lessonNotes.length > 0 && (
          <ul className="mt-3 space-y-2">
            {lessonNotes.slice(0, 3).map((n) => (
              <li
                key={n.id}
                className="rounded border p-2.5 text-[11px]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div className="font-semibold">{n.title}</div>
                <p className="mt-0.5 line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                  {n.content}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <AppShell
      currentCourseLabel={`${course?.shortTitle ?? lesson.courseId} · Week ${lesson.week}`}
      rightPanel={rightPanel}
    >
      <article className="mx-auto max-w-4xl space-y-10">
        {/* A. Introduction */}
        <header className="space-y-4 border-b pb-7" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={`/courses/${lesson.courseId}`}
              className="font-mono font-medium underline-offset-4 hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              {course?.title}
            </Link>
            <span style={{ color: 'var(--text-secondary)' }}>/</span>
            <span style={{ color: 'var(--text-secondary)' }}>{lesson.moduleTitle}</span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{lesson.title}</h1>
            <StatusBadge status={status} />
          </div>

          <p className="max-w-[72ch] text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lesson.shortDescription}
          </p>

          <div
            className="flex flex-wrap items-center gap-4 font-mono text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Est. {lesson.estimatedMinutes} min
            </span>
            <span>Week {lesson.week}</span>
            {lesson.prerequisites.length > 0 && (
              <span>
                Prerequisites:{' '}
                {lesson.prerequisites
                  .map((pid) => getLessonById(pid)?.title)
                  .filter(Boolean)
                  .join(', ')}
              </span>
            )}
          </div>

          <div
            className="border-l-2 pl-4 pt-1"
            style={{ borderColor: 'var(--text-primary)' }}
          >
            <h2 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider">
              A. Learning Objectives
            </h2>
            <ul
              className="max-w-[70ch] list-disc space-y-1.5 pl-5 text-sm leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            >
              {lesson.objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </div>
        </header>

        {/* B. The Explanation */}
        <section className="space-y-6">
          <SectionHeading
            tag="B"
            title="The Explanation"
            completed={completedSections.includes('B')}
            onToggleComplete={() => toggleSectionCompleted(lesson, 'B')}
          />

          {sectionBBlocks.length > 0 && (
            <RichContentRenderer
              blocks={sectionBBlocks}
              bookId={lesson.courseId}
              assets={lesson.assets}
              onExploreVisualization={() => markVisualizationExplored(lesson.id, lesson.title, lesson)}
            />
          )}

          {sectionBBlocks.length === 0 && (
            <>
              <div
                className="max-w-[72ch] space-y-4 text-[15px] leading-relaxed"
                style={{ color: 'var(--text-primary)' }}
              >
                {lesson.explanation.overview.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

          <div
            className="grid gap-6 border-y py-5 md:grid-cols-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <h3 className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                Why does it exist?
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lesson.explanation.whyItExists}
              </p>
            </div>
            <div>
              <h3 className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                What problem does it solve?
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lesson.explanation.problemItSolves}
              </p>
            </div>
          </div>

          {/* Definitions */}
          {lesson.explanation.definitions.length > 0 && (
            <div className="space-y-3">
              <h3
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Key Concepts &amp; Definitions
              </h3>
              <div
                className="divide-y rounded-lg border"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                {lesson.explanation.definitions.map((def, i) => (
                  <div key={i} className="p-4">
                    <div className="font-mono text-xs font-semibold">{def.term}</div>
                    <p className="mt-1 max-w-[70ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {def.definition}
                    </p>
                    {def.analogy && (
                      <p className="mt-1.5 max-w-[70ch] text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Analogy:</strong> {def.analogy}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code Examples */}
          {lesson.explanation.codeExamples.map((block, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-lg border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {block.title && (
                <div
                  className="flex items-center justify-between border-b px-4 py-2 font-mono text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>{block.title}</span>
                  <span className="uppercase">{block.language}</span>
                </div>
              )}
              <pre
                className="overflow-x-auto p-4 font-mono text-xs leading-relaxed"
                style={{ backgroundColor: 'var(--bg-code)', color: '#f5f5f5' }}
              >
                {block.code}
              </pre>
            </div>
          ))}

          {/* Terminal Command Breakdowns */}
          {lesson.explanation.commandExamples && lesson.explanation.commandExamples.length > 0 && (
            <div className="space-y-3">
              <h3
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Command-by-Command Breakdown
              </h3>
              {lesson.explanation.commandExamples.map((cmd, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border p-4"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div
                    className="flex items-center gap-2 rounded border px-3 py-2 font-mono text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-code)',
                      color: '#f5f5f5',
                    }}
                  >
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-[#a3a3a3]" aria-hidden="true" />
                    <span>{cmd.command}</span>
                  </div>
                  <p className="mt-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {cmd.summary}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs">
                    {cmd.parts.map((part, pIdx) => (
                      <li key={pIdx} className="flex flex-wrap gap-2">
                        <code
                          className="rounded border px-1.5 py-0.5 font-mono"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {part.token}
                        </code>
                        <span style={{ color: 'var(--text-secondary)' }}>— {part.meaning}</span>
                      </li>
                    ))}
                  </ul>
                  {cmd.sampleOutput && (
                    <pre
                      className="mt-3 overflow-x-auto rounded border p-3 font-mono text-xs"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-code)',
                        color: '#f5f5f5',
                      }}
                    >
                      {cmd.sampleOutput}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Common Misconceptions */}
          {lesson.explanation.misconceptions.length > 0 && (
            <div className="space-y-3">
              <h3
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Common Misconceptions
              </h3>
              {lesson.explanation.misconceptions.map((m, i) => (
                <div
                  key={i}
                  className="border-l-2 py-1 pl-4 text-sm"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex items-start gap-2 pr-3 font-medium">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Misconception: {m.myth}</span>
                  </div>
                  <p className="mt-1.5 max-w-[70ch] pl-6 pr-3" style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Reality: </strong>
                    {m.reality}
                  </p>
                </div>
              ))}
            </div>
          )}
            </>
          )}
        </section>

        {/* C. How It Works Internally */}
        <section
          className="space-y-5 border-t pt-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <SectionHeading
            tag="C"
            title="How It Works Internally"
            completed={completedSections.includes('C')}
            onToggleComplete={() => toggleSectionCompleted(lesson, 'C')}
          />
          {sectionCBlocks.length > 0 && (
            <RichContentRenderer
              blocks={sectionCBlocks}
              bookId={lesson.courseId}
              assets={lesson.assets}
              onExploreVisualization={() => markVisualizationExplored(lesson.id, lesson.title, lesson)}
            />
          )}
          <p className="max-w-[72ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lesson.internals.summary}
          </p>
          <div
            className="divide-y rounded-lg border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            {lesson.internals.mechanismSteps.map((st) => (
              <div key={st.step} className="flex gap-3.5 p-4">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-semibold"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {st.step}
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-semibold">{st.title}</h3>
                  <p className="max-w-[68ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {st.detail}
                  </p>
                  {st.memoryOrStateNote && (
                    <code
                      className="mt-1 inline-block rounded border px-2 py-0.5 font-mono text-xs"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-code)',
                        color: '#f5f5f5',
                      }}
                    >
                      {st.memoryOrStateNote}
                    </code>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div
            className="border-l-2 py-2 pl-4 text-xs leading-relaxed"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>Engineering Deep Note: </strong>
            {lesson.internals.deepDiveNote}
          </div>
        </section>

        {/* D. Visual Exploration */}
        <section
          className="space-y-4 border-t pt-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <SectionHeading
            tag="D"
            title="Visual Exploration"
            completed={Boolean(record?.visualizationExplored)}
          />
          <VisualizationHost
            id={lesson.visualization.id}
            title={lesson.visualization.title}
            description={lesson.visualization.description}
            whatYouAreSeeing={lesson.visualization.whatYouAreSeeing}
            onExplore={() => markVisualizationExplored(lesson.id, lesson.title, lesson)}
          />
          <ChapterAssetsSection bookId={lesson.courseId} assets={lesson.assets} />
        </section>

        {/* E. Experiment */}
        <section
          className="space-y-4 border-t pt-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <SectionHeading
            tag="E"
            title="Interactive Experiment"
            completed={Boolean(record?.experimentRun)}
          />
          <CodeLab
            title={lesson.experiment.title}
            instructions={lesson.experiment.instructions}
            starterCode={lesson.experiment.starterCode}
            value={record?.experimentDraftCode ?? lesson.experiment.starterCode}
            onChange={(code) => saveExperimentDraft(lesson.id, code)}
            runtime={lesson.experiment.runtime}
            localGuide={lesson.experiment.localGuide}
            onRunComplete={(res, code) => {
              if (!res.cancelled && !res.initFailed) {
                markExperimentRun(lesson.id, lesson.title, code, lesson);
              }
            }}
          />
          <div
            className="grid gap-6 border-y py-4 text-xs md:grid-cols-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <h3 className="mb-2 font-mono font-semibold uppercase tracking-wider">
                Try Modifying
              </h3>
              <ul className="list-disc space-y-1 pl-4" style={{ color: 'var(--text-secondary)' }}>
                {lesson.experiment.suggestedTweaks.map((tw, i) => (
                  <li key={i}>{tw}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 font-mono font-semibold uppercase tracking-wider">
                Why That Output Occurs
              </h3>
              <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lesson.experiment.whyItHappens}
              </p>
            </div>
          </div>
        </section>

        {/* F. Practice */}
        <section
          className="space-y-4 border-t pt-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <SectionHeading
            tag="F"
            title="Guided Practice"
            completed={solvedPractice === lesson.practice.length}
          />
          <div className="space-y-4">
            {lesson.practice.map((ex) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                record={record?.practiceResults[ex.id]}
                onDraftChange={(exId, code) => saveExerciseDraft(lesson.id, exId, code, false)}
                onResult={(exId, solved, hintsUsed, lastAnswer, extra) =>
                  recordPracticeAttempt(lesson, exId, solved, hintsUsed, lastAnswer, extra)
                }
              />
            ))}
          </div>
        </section>

        {/* Troubleshooting & Debugging */}
        {lesson.troubleshooting && lesson.troubleshooting.length > 0 && (
          <section
            className="space-y-4 border-t pt-8"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <SectionHeading tag="T" title="Debugging & Troubleshooting" />
            <div className="space-y-3">
              {lesson.troubleshooting.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-lg border p-4 text-sm"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="font-semibold">Symptom: {item.symptom}</div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Root Cause: </strong>
                    {item.cause}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Fix: </strong>
                    {item.fix}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* G. Practical Application */}
        <section
          className="space-y-4 border-t pt-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <SectionHeading
            tag="G"
            title="Practical Engineering Application"
            completed={completedSections.includes('G')}
            onToggleComplete={() => toggleSectionCompleted(lesson, 'G')}
          />
          {sectionGBlocks.length > 0 && (
            <RichContentRenderer
              blocks={sectionGBlocks}
              bookId={lesson.courseId}
              assets={lesson.assets}
              onExploreVisualization={() => markVisualizationExplored(lesson.id, lesson.title, lesson)}
            />
          )}
          <p className="max-w-[72ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lesson.practicalApplication.summary}
          </p>
          <div
            className="divide-y rounded-lg border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            {lesson.practicalApplication.useCases.map((uc, i) => (
              <div key={i} className="p-4">
                <div className="font-mono text-xs font-semibold">{uc.role}</div>
                <p className="mt-1 max-w-[70ch] text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {uc.scenario}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* H. Completion Assessment */}
        <section
          className="space-y-4 rounded-lg border p-5 sm:p-6"
          style={{
            borderColor: status === 'mastered' ? 'var(--status-success)' : 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionHeading
              tag="H"
              title="Completion & Mastery Assessment"
              completed={status === 'mastered'}
            />
            <StatusBadge status={status} />
          </div>
          <p className="max-w-[70ch] text-sm" style={{ color: 'var(--text-secondary)' }}>
            {lesson.assessment.passingDescription}
          </p>

          <div className="space-y-4">
            {lesson.assessment.questions.map((q) => (
              <ExerciseCard
                key={q.id}
                exercise={q}
                badgeLabel="Assessment Check"
                record={record?.assessmentResults[q.id]}
                onDraftChange={(qId, code) => saveExerciseDraft(lesson.id, qId, code, true)}
                onResult={(qId, solved, hintsUsed, lastAnswer, extra) =>
                  recordAssessmentAttempt(lesson, qId, solved, hintsUsed, lastAnswer, extra)
                }
              />
            ))}

            <ExerciseCard
              exercise={lesson.assessment.masteryChallenge}
              badgeLabel="Mastery Implementation Challenge"
              record={record?.assessmentResults[lesson.assessment.masteryChallenge.id]}
              onDraftChange={(mId, code) => saveExerciseDraft(lesson.id, mId, code, true)}
              onResult={(_, passed, hintsUsed, code, extra) =>
                recordMasteryChallenge(lesson, passed, hintsUsed, code, extra)
              }
            />
          </div>
        </section>

        {/* Next / Previous Lesson Navigation */}
        <nav
          aria-label="Lesson pagination"
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-6"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {prev ? (
            <Link
              href={`/lessons/${prev.id}`}
              className="flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm transition-colors hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <div>
                <div
                  className="font-mono text-[10px] uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Previous
                </div>
                <div className="font-medium">{prev.title}</div>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {next && (
            <Link
              href={`/lessons/${next.id}`}
              className="flex items-center gap-2 rounded-md border px-4 py-2.5 text-right text-sm transition-colors hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div>
                <div
                  className="font-mono text-[10px] uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Next Lesson
                </div>
                <div className="font-medium">{next.title}</div>
              </div>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </nav>
      </article>
    </AppShell>
  );
}

function SectionHeading({
  tag,
  title,
  completed,
  onToggleComplete,
}: {
  tag: string;
  title: string;
  completed?: boolean;
  onToggleComplete?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-6 w-6 items-center justify-center rounded border font-mono text-xs font-bold"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          {tag}
        </span>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      </div>

      {onToggleComplete && (
        <button
          type="button"
          onClick={onToggleComplete}
          aria-pressed={Boolean(completed)}
          className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors hover:bg-[var(--bg-elevated)]"
          style={{
            borderColor: completed ? 'var(--status-success)' : 'var(--border-subtle)',
            backgroundColor: completed ? 'var(--status-success-bg)' : 'var(--bg-surface)',
            color: completed ? 'var(--status-success)' : 'var(--text-secondary)',
          }}
        >
          <Check className="h-3 w-3" aria-hidden="true" />
          <span>{completed ? 'Section reviewed' : 'Mark section reviewed'}</span>
        </button>
      )}
    </div>
  );
}

function ChecklistRow({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0"
        style={{ color: done ? 'var(--status-success)' : 'var(--text-secondary)' }}
        aria-hidden="true"
      />
      <span style={{ color: done ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
        {label}
      </span>
    </li>
  );
}
