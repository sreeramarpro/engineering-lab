'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, FolderKanban, Library, Loader2, Terminal } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { CodeLab } from '@/components/lab/CodeLab';
import { useLearningTimeSession } from '@/lib/learning-time/useLearningTimeSession';

export default function ProjectsPage() {
  const { state, toggleCapstoneCriterion, saveCapstoneCode } = useLearner();
  const { libraryHydrated, installedEngine, installBook, busyBookIds } = useLibrary();
  const milestones = installedEngine.capstoneMilestones;
  const [activeId, setActiveId] = useState<string>('');

  useLearningTimeSession({
    enabled: libraryHydrated && milestones.length > 0,
    defaultActivityType: 'project',
    bookId: 'python',
    chapterId: activeId || 'capstone',
    title: 'Personal Data Collector Capstone',
  });

  if (!libraryHydrated) {
    return (
      <AppShell currentCourseLabel="CAPSTONE PROJECT">
        <div className="mx-auto flex max-w-2xl items-center gap-3 py-16 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading local library…</span>
        </div>
      </AppShell>
    );
  }

  if (milestones.length === 0) {
    const savedDone = Object.values(state.capstoneMilestones).filter((m) => m.completed).length;
    const busy = busyBookIds.includes('python');
    return (
      <AppShell currentCourseLabel="CAPSTONE PROJECT">
        <div className="mx-auto max-w-2xl py-8">
          <div
            className="space-y-4 rounded-lg border p-6"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <span>Capstone Package Required</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Personal Data Collector Capstone</h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              The Personal Data Collector capstone milestones are packaged with the{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Python Programming</strong> book. Install that book into your personal bookshelf to open the workspace.
            </p>
            {savedDone > 0 && (
              <p className="text-xs" style={{ color: 'var(--text-primary)' }}>
                Preserved progress found: {savedDone} capstone milestone(s) already completed in localStorage.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void installBook('python')}
                className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
                Install Python Programming Book
              </button>
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Library className="h-3.5 w-3.5" aria-hidden="true" />
                Open Bookshelf
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const milestone = milestones.find((m) => m.id === activeId) ?? milestones[0];
  const progress = state.capstoneMilestones[milestone.id];
  const checked = progress?.checkedCriteria ?? [];
  const totalDone = milestones.filter(
    (m) => state.capstoneMilestones[m.id]?.completed
  ).length;

  return (
    <AppShell currentCourseLabel="CAPSTONE PROJECT">
      <div className="mx-auto max-w-6xl space-y-6">
        <header
          className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="space-y-1.5">
            <div
              className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <span>Phase 1 Capstone Project</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Personal Data Collector
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Build and publish a production-grade Python 3.14 application that fetches a public REST API, parses JSON, cleans and validates records, exports CSV &amp; JSON, handles failed requests and malformed rows, logs cleanly, runs pytest, and ships on GitHub.
            </p>
          </div>
          <div
            className="rounded-md border px-4 py-2 font-mono text-xs"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
          >
            Milestones Completed:{' '}
            <strong style={{ color: totalDone === milestones.length ? 'var(--status-success)' : 'var(--text-primary)' }}>
              {totalDone}/{milestones.length}
            </strong>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          {/* Milestone Selector Rail */}
          <nav aria-label="Capstone milestones" className="space-y-1">
            {milestones.map((m) => {
              const active = m.id === milestone.id;
              const done = Boolean(state.capstoneMilestones[m.id]?.completed);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveId(m.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: active ? 'var(--text-primary)' : 'var(--border-subtle)',
                    backgroundColor: active ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <span className="truncate">{m.title}</span>
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    style={{ color: done ? 'var(--status-success)' : 'var(--text-secondary)' }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          {/* Active Milestone Workspace */}
          <div className="min-w-0 space-y-6">
            <section
              className="space-y-4 rounded-lg border p-5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">{milestone.title}</h2>
                <span
                  className="rounded border px-2.5 py-0.5 font-mono text-xs"
                  style={{
                    borderColor: progress?.completed ? 'var(--status-success)' : 'var(--border-strong)',
                    color: progress?.completed ? 'var(--status-success)' : 'var(--text-secondary)',
                  }}
                >
                  {checked.length}/{milestone.acceptanceCriteria.length} Criteria Verified
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {milestone.summary}
              </p>

              <div className="space-y-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Engineering Instructions
                </h3>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm" style={{ color: 'var(--text-primary)' }}>
                  {milestone.instructions.map((ins, i) => (
                    <li key={i}>{ins}</li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2 pt-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Acceptance Criteria Checklist
                </h3>
                <div className="space-y-2">
                  {milestone.acceptanceCriteria.map((crit) => {
                    const isChecked = checked.includes(crit);
                    return (
                      <label
                        key={crit}
                        className="flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-xs"
                        style={{
                          borderColor: isChecked ? 'var(--status-success)' : 'var(--border-subtle)',
                          backgroundColor: isChecked ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            toggleCapstoneCriterion(
                              milestone.id,
                              crit,
                              milestone.acceptanceCriteria.length
                            )
                          }
                          className="mt-0.5"
                        />
                        <span>{crit}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-base font-semibold">Practical Milestone Task</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {milestone.practicalTask.prompt}
              </p>

              {milestone.practicalTask.runtime === 'pyodide' ? (
                <CodeLab
                  key={milestone.id}
                  title={`Capstone ${milestone.title}`}
                  starterCode={milestone.practicalTask.starterCode}
                  value={progress?.code || milestone.practicalTask.starterCode}
                  pythonTestHarness={milestone.practicalTask.testHarness}
                  localGuide={{
                    environmentLabel: 'Local Collector Repository (VS Code + Python 3.14.7)',
                    filename: milestone.practicalTask.filename,
                    terminalCommands: milestone.practicalTask.localCommands,
                    comparisonNote:
                      'Build and verify your core logic in Pyodide here (autosaved locally), then integrate it into your local Git repository.',
                  }}
                  onChange={(val) => saveCapstoneCode(milestone.id, val)}
                  height="260px"
                />
              ) : (
                <div
                  className="space-y-3 rounded-lg border p-4"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                    <Terminal className="h-4 w-4" aria-hidden="true" />
                    <span>Local Git &amp; GitHub Commands</span>
                  </div>
                  <pre
                    className="overflow-x-auto rounded-md border p-3.5 font-mono text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-code)',
                      color: 'var(--code-text)',
                    }}
                  >
                    {milestone.practicalTask.localCommands.join('\n')}
                  </pre>
                  <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Starter README.md template:
                  </div>
                  <pre
                    className="overflow-x-auto rounded-md border p-3.5 font-mono text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-code)',
                      color: 'var(--code-text)',
                    }}
                  >
                    {milestone.practicalTask.starterCode}
                  </pre>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
