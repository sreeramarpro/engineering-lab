'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Bookmark, BookOpen, Flag, HelpCircle, Plus, Search, Trash2 } from 'lucide-react';
import type { NoteEntry } from '@/types/curriculum';
import { AppShell } from '@/components/shell/AppShell';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { deriveRevisionQueue } from '@/lib/revision/scheduler';

function NotesContent() {
  const searchParams = useSearchParams();
  const {
    state,
    hydrated,
    addNote,
    updateNote,
    saveNoteDraft,
    deleteNote,
    toggleBookmark,
    toggleDifficultTopic,
    recordRevisionReview,
    deferRevisionReview,
  } = useLearner();
  const { installedEngine } = useLibrary();
  const installedGlossary = installedEngine.glossaryTerms;
  const paramTab = searchParams.get('tab');
  const paramQ = searchParams.get('q');
  const [tab, setTab] = useState<'notes' | 'bookmarks' | 'revision' | 'glossary'>(() =>
    paramTab === 'glossary' ||
    paramTab === 'bookmarks' ||
    paramTab === 'notes' ||
    paramTab === 'revision'
      ? paramTab
      : 'notes'
  );
  const [glossaryQuery, setGlossaryQuery] = useState(() => paramQ ?? '');

  const scheduledRevisionItems = useMemo(
    () => deriveRevisionQueue(state, installedEngine.lessons),
    [installedEngine.lessons, state]
  );
  const dueOrOverdueCount = scheduledRevisionItems.filter((i) => i.status !== 'upcoming').length;
  const noteGroups = useMemo(() => {
    const groups = new Map<string, { key: string; notes: NoteEntry[]; points: string[] }>();
    for (const note of state.notes) {
      const key = note.lessonId ? `lesson:${note.lessonId}` : `note:${note.id}`;
      const existing = groups.get(key);
      if (existing) {
        existing.notes.push(note);
        if (note.lessonId) {
          existing.points.push(...(note.points ?? (note.content ? [note.content] : [])));
        }
      } else {
        groups.set(key, {
          key,
          notes: [note],
          points: note.lessonId
            ? [...(note.points ?? (note.content ? [note.content] : []))]
            : [],
        });
      }
    }
    return Array.from(groups.values());
  }, [state.notes]);

  const revisionQueue = useMemo(() => {
    const incorrectExercises: { lessonId: string; lessonTitle: string; exId: string; exTitle: string; attempts: number }[] = [];
    for (const [lessonId, rec] of Object.entries(state.lessonProgress)) {
      const lesson = installedEngine.getLessonById(lessonId);
      const lessonTitle = lesson?.title ?? lessonId;
      for (const [exId, attempt] of Object.entries(rec.practiceResults)) {
        if (attempt.attempts > 0 && !attempt.solved) {
          const ex = lesson?.practice.find((p) => p.id === exId);
          incorrectExercises.push({
            lessonId,
            lessonTitle,
            exId,
            exTitle: ex?.title ?? exId,
            attempts: attempt.attempts,
          });
        }
      }
      for (const [exId, attempt] of Object.entries(rec.assessmentResults)) {
        if (attempt.attempts > 0 && !attempt.solved) {
          const ex =
            lesson?.assessment.questions.find((q) => q.id === exId) ??
            (lesson?.assessment.masteryChallenge.id === exId ? lesson.assessment.masteryChallenge : undefined);
          incorrectExercises.push({
            lessonId,
            lessonTitle,
            exId,
            exTitle: ex?.title ?? exId,
            attempts: attempt.attempts,
          });
        }
      }
    }
    const openQuestions = state.notes.filter((n) => n.isQuestion);
    return {
      incorrectExercises,
      difficultTopics: state.difficultTopics,
      openQuestions,
      totalCount: incorrectExercises.length + state.difficultTopics.length + openQuestions.length,
    };
  }, [installedEngine, state.difficultTopics, state.lessonProgress, state.notes]);

  const generalDraft = state.noteDraft && !state.noteDraft.lessonId ? state.noteDraft : null;
  const [noteTitle, setNoteTitle] = useState(() => generalDraft?.title ?? '');
  const [noteContent, setNoteContent] = useState(() => generalDraft?.content ?? '');
  const [isQuestion, setIsQuestion] = useState(() => generalDraft?.isQuestion ?? false);
  const noteDraftTouchedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || noteDraftTouchedRef.current) return;
    setNoteTitle(generalDraft?.title ?? '');
    setNoteContent(generalDraft?.content ?? '');
    setIsQuestion(generalDraft?.isQuestion ?? false);
  }, [generalDraft, hydrated]);

  const handleDraftChange = (title: string, content: string, q: boolean) => {
    noteDraftTouchedRef.current = true;
    setNoteTitle(title);
    setNoteContent(content);
    setIsQuestion(q);
    if (!title.trim() && !content.trim()) {
      saveNoteDraft(null);
    } else {
      saveNoteDraft({
        title,
        content,
        isQuestion: q,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return installedGlossary;
    return installedGlossary.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.shortDef.toLowerCase().includes(q) ||
        g.engineeringContext.toLowerCase().includes(q)
    );
  }, [glossaryQuery, installedGlossary]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    addNote({
      title: noteTitle.trim() || 'General Engineering Note',
      content: noteContent.trim(),
      isQuestion,
      isDifficult: false,
    });
    setNoteTitle('');
    setNoteContent('');
    setIsQuestion(false);
  };

  return (
    <AppShell currentCourseLabel="NOTES & KNOWLEDGE BASE">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-2 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Notes, Bookmarks &amp; Technical Glossary
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Track open questions, difficult topics to revisit, bookmarked lessons, and precise engineering definitions persisted locally.
          </p>
        </header>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'notes', label: `Notes & Questions (${noteGroups.length})` },
              {
                id: 'revision',
                label: `Revision Queue (${dueOrOverdueCount} due · ${scheduledRevisionItems.length} total)`,
              },
              {
                id: 'bookmarks',
                label: `Bookmarks & Difficult (${state.bookmarks.length + state.difficultTopics.length})`,
              },
              { id: 'glossary', label: `Technical Glossary (${installedGlossary.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors"
              style={{
                borderColor: tab === t.id ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: tab === t.id ? 'var(--btn-primary-bg)' : 'var(--bg-surface)',
                color: tab === t.id ? 'var(--btn-primary-fg)' : 'var(--text-secondary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'notes' && (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <form
              onSubmit={handleCreate}
              className="h-fit space-y-3 rounded-lg border p-4"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <h2 className="text-sm font-semibold">Add Note or Question</h2>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => handleDraftChange(e.target.value, noteContent, isQuestion)}
                placeholder="Title"
                aria-label="Note title"
                className="w-full rounded border px-3 py-2 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              />
              <textarea
                value={noteContent}
                onChange={(e) => handleDraftChange(noteTitle, e.target.value, isQuestion)}
                rows={4}
                placeholder="Write down an insight, mental model, or open question (drafts autosave)…"
                aria-label="Note content"
                className="w-full rounded border px-3 py-2 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              />
              <label
                className="flex items-center gap-2 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <input
                  type="checkbox"
                  checked={isQuestion}
                  onChange={(e) => handleDraftChange(noteTitle, noteContent, e.target.checked)}
                />
                <span>Mark as open question to investigate</span>
              </label>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Save Note
              </button>
            </form>

            <div className="space-y-3">
              {noteGroups.length === 0 ? (
                <div
                  className="rounded-lg border p-6 text-center text-sm"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  No notes yet. Add one here or directly inside any lesson&apos;s right-hand panel.
                </div>
              ) : (
                noteGroups.map((group) => {
                  const note = group.notes[0];
                  const linkedLesson = note.lessonId
                    ? installedEngine.getLessonById(note.lessonId)
                    : null;
                  return (
                    <div
                      key={group.key}
                      className="rounded-lg border p-4"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {group.notes.some((entry) => entry.isQuestion) && (
                            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <input
                            type="text"
                            value={note.title}
                            onChange={(event) =>
                              updateNote(note.id, { title: event.target.value })
                            }
                            aria-label="Edit note title"
                            className="min-w-0 flex-1 rounded border px-2 py-1 text-sm font-semibold"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => group.notes.forEach((entry) => deleteNote(entry.id))}
                          aria-label={`Delete note ${note.title}`}
                          className="rounded p-1 hover:bg-[var(--bg-elevated)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      {note.lessonId ? (
                        <details className="mt-3 rounded border" style={{ borderColor: 'var(--border-subtle)' }}>
                          <summary
                            className="cursor-pointer px-3 py-2 text-xs font-medium"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Open chapter note · {group.points.length} {group.points.length === 1 ? 'point' : 'points'}
                          </summary>
                          <div className="space-y-3 border-t p-3" style={{ borderColor: 'var(--border-subtle)' }}>
                            {group.points.map((point, index) => (
                              <div key={`${group.key}-point-${index}`} className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <label
                                    htmlFor={`${group.key}-point-${index}`}
                                    className="font-mono text-[10px] uppercase tracking-wide"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    Point {index + 1}
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateNote(note.id, {
                                        points: group.points.filter(
                                          (_, pointIndex) => pointIndex !== index
                                        ),
                                      })
                                    }
                                    aria-label={`Remove point ${index + 1}`}
                                    title={`Remove point ${index + 1}`}
                                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs hover:bg-[var(--bg-elevated)]"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Remove
                                  </button>
                                </div>
                                <textarea
                                  id={`${group.key}-point-${index}`}
                                  value={point}
                                  onChange={(event) => {
                                    const points = [...group.points];
                                    points[index] = event.target.value;
                                    updateNote(note.id, { points });
                                  }}
                                  rows={Math.min(6, Math.max(2, point.split('\n').length))}
                                  className="w-full rounded border px-3 py-2 text-sm"
                                  style={{
                                    borderColor: 'var(--border-subtle)',
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--text-primary)',
                                  }}
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => updateNote(note.id, { points: [...group.points, ''] })}
                              className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium"
                              style={{
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              Add point
                            </button>
                          </div>
                        </details>
                      ) : (
                        <textarea
                          value={note.content}
                          onChange={(event) => updateNote(note.id, { content: event.target.value })}
                          aria-label="Edit note content"
                          rows={4}
                          className="mt-3 w-full rounded border px-3 py-2 text-sm"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      )}
                      {note.lessonId && (
                        <Link
                          href={`/lessons/${note.lessonId}`}
                          className="mt-2 inline-flex items-center gap-1 font-mono text-xs underline-offset-4 hover:underline"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          {linkedLesson
                            ? linkedLesson.title
                            : `${note.lessonId} (book currently uninstalled)`}
                        </Link>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === 'revision' && (
          <div className="space-y-6">
            <div
              className="rounded-lg border p-4 text-xs leading-relaxed"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
            >
              Local-first spaced-repetition queue derived from your unsolved attempts, flagged difficult topics, solved mastery refreshers, bookmarks, and open questions. Historical attempts are always preserved.
            </div>

            {/* Spaced-Repetition Scheduled Topics */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold">
                  Scheduled Concept Reviews ({scheduledRevisionItems.length})
                </h2>
                <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {scheduledRevisionItems.filter((i) => i.status === 'overdue').length} overdue ·{' '}
                  {scheduledRevisionItems.filter((i) => i.status === 'due').length} due ·{' '}
                  {scheduledRevisionItems.filter((i) => i.status === 'upcoming').length} upcoming
                </span>
              </div>

              {scheduledRevisionItems.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Visit or solve any chapter, bookmark a concept, or flag a difficult topic to populate your spaced-repetition schedule.
                </p>
              ) : (
                <ul className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                  {scheduledRevisionItems.map((item) => (
                    <li key={item.lessonId} className="space-y-2.5 p-4 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase"
                              style={{
                                borderColor:
                                  item.status === 'overdue'
                                    ? 'var(--status-error)'
                                    : item.status === 'due'
                                      ? 'var(--status-warning)'
                                      : 'var(--border-subtle)',
                                color:
                                  item.status === 'overdue'
                                    ? 'var(--status-error)'
                                    : item.status === 'due'
                                      ? 'var(--status-warning)'
                                      : 'var(--text-secondary)',
                              }}
                            >
                              {item.status}
                            </span>
                            <Link
                              href={`/lessons/${item.lessonId}`}
                              className="text-sm font-semibold underline-offset-4 hover:underline"
                            >
                              {item.lessonTitle}
                            </Link>
                          </div>
                          <div style={{ color: 'var(--text-secondary)' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>Why:</strong> {item.reason} · Interval {item.intervalDays}d · Next:{' '}
                            {new Date(item.dueAt).toLocaleDateString()}
                          </div>
                        </div>

                        <Link
                          href={item.unsolvedCount > 0 ? `/lessons/${item.lessonId}#sec-F` : `/lessons/${item.lessonId}`}
                          className="shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] hover:bg-[var(--bg-elevated)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                        >
                          Open Chapter →
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          Mark reviewed:
                        </span>
                        {(
                          [
                            { id: 'again', label: 'Again (1d)' },
                            { id: 'hard', label: 'Hard' },
                            { id: 'good', label: 'Good' },
                            { id: 'easy', label: 'Easy' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => recordRevisionReview(item.lessonId, opt.id)}
                            className="min-h-[30px] rounded border px-2.5 py-1 font-mono text-[11px] hover:bg-[var(--bg-elevated)]"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                          >
                            {opt.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => deferRevisionReview(item.lessonId, 2)}
                          className="min-h-[30px] rounded border px-2.5 py-1 font-mono text-[11px] hover:bg-[var(--bg-elevated)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                        >
                          Defer +2d
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="space-y-3">
                <h2 className="text-base font-semibold">
                  Exercises to Revisit ({revisionQueue.incorrectExercises.length})
                </h2>
                {revisionQueue.incorrectExercises.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    No unsolved exercise attempts currently queued.
                  </p>
                ) : (
                  <ul className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                    {revisionQueue.incorrectExercises.map((item) => (
                      <li key={`${item.lessonId}:${item.exId}`} className="flex items-center justify-between gap-3 p-3.5 text-xs">
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{item.exTitle}</div>
                          <div className="truncate" style={{ color: 'var(--text-secondary)' }}>
                            {item.lessonTitle} · {item.attempts} attempt{item.attempts > 1 ? 's' : ''}
                          </div>
                        </div>
                        <Link
                          href={`/lessons/${item.lessonId}#sec-F`}
                          className="shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] hover:bg-[var(--bg-elevated)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                        >
                          Retry →
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-semibold">
                  Difficult Topics &amp; Open Questions ({revisionQueue.difficultTopics.length + revisionQueue.openQuestions.length})
                </h2>
                {revisionQueue.difficultTopics.length === 0 && revisionQueue.openQuestions.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    No topics flagged difficult or open questions saved.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {revisionQueue.difficultTopics.map((lid) => {
                      const lesson = installedEngine.getLessonById(lid);
                      return (
                        <div
                          key={lid}
                          className="flex items-center justify-between gap-2 rounded-lg border p-3.5 text-xs"
                          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                              Difficult Topic
                            </div>
                            <Link href={`/lessons/${lid}`} className="truncate font-semibold underline-offset-4 hover:underline">
                              {lesson?.title ?? lid}
                            </Link>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleDifficultTopic(lid)}
                            className="shrink-0 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Clear
                          </button>
                        </div>
                      );
                    })}
                    {revisionQueue.openQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-lg border p-3.5 text-xs"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          Open Question
                        </div>
                        <div className="mt-0.5 font-semibold">{q.title}</div>
                        <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                          {q.content}
                        </p>
                        {q.lessonId && (
                          <Link
                            href={`/lessons/${q.lessonId}`}
                            className="mt-2 inline-block font-mono text-[11px] underline-offset-4 hover:underline"
                          >
                            Review lesson →
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {tab === 'bookmarks' && (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                Bookmarked Lessons
              </h2>
              {state.bookmarks.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No bookmarks yet. Click &quot;Bookmark Concept&quot; inside any lesson.
                </p>
              ) : (
                state.bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between rounded-lg border p-3.5"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                    }}
                  >
                    <Link
                      href={`/lessons/${bm.lessonId}`}
                      className="text-sm font-medium underline-offset-4 hover:underline"
                    >
                      {bm.label}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(bm.lessonId, bm.label)}
                      className="text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </section>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Flag className="h-4 w-4" aria-hidden="true" />
                Difficult Topics to Review
              </h2>
              {state.difficultTopics.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No topics flagged as difficult.
                </p>
              ) : (
                state.difficultTopics.map((lid) => {
                  const l = installedEngine.getLessonById(lid);
                  return (
                    <div
                      key={lid}
                      className="flex items-center justify-between rounded-lg border p-3.5"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <Link
                        href={`/lessons/${lid}`}
                        className="text-sm font-medium underline-offset-4 hover:underline"
                      >
                        {l ? l.title : `${lid} (book currently uninstalled)`}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleDifficultTopic(lid)}
                        className="text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Clear flag
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}

        {tab === 'glossary' && (
          <div className="space-y-4">
            <div
              className="flex items-center gap-2 rounded-md border px-3 py-2"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <Search className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Filter glossary terms (e.g., CIDR, inode, DAG, TLS, Big-O)…"
                aria-label="Filter glossary terms"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
              {installedGlossary.length === 0 ? (
                <div className="p-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No books are currently installed in your bookshelf.{' '}
                  <Link href="/library" className="underline" style={{ color: 'var(--text-primary)' }}>
                    Install books from the Bookshelf
                  </Link>{' '}
                  to browse their technical glossary terms.
                </div>
              ) : filteredGlossary.length === 0 ? (
                <div className="p-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No glossary terms matched your search.
                </div>
              ) : (
                filteredGlossary.map((g) => (
                <div key={g.id} className="space-y-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-sm font-semibold">{g.term}</h3>
                    <span
                      className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      {g.courseId}
                    </span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--text-primary)' }}>
                    {g.shortDef}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Engineering context: </strong>
                    {g.engineeringContext}
                  </p>
                  {g.relatedLessonId && (
                    <Link
                      href={`/lessons/${g.relatedLessonId}`}
                      className="inline-block pt-1 font-mono text-xs underline-offset-4 hover:underline"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Open related lesson →
                    </Link>
                  )}
                </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="p-8 font-mono text-xs">Loading knowledge base…</div>}>
      <NotesContent />
    </Suspense>
  );
}
