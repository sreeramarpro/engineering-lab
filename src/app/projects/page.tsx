'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, FolderKanban, History, Library, Loader2, Terminal } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useLearner } from '@/context/LearnerContext';
import { useLibrary } from '@/context/LibraryContext';
import { useOptionalWorkspace } from '@/context/WorkspaceContext';
import { CodeLab } from '@/components/lab/CodeLab';
import { ProjectZipWorkflow } from '@/components/projects/ProjectZipWorkflow';
import { BUILTIN_PROJECTS_RAW } from '../../../content/generated/projects';
import { useLearningTimeSession } from '@/lib/learning-time/useLearningTimeSession';
import { buildCapstoneTargetKey, buildCapstoneWorkspaceId } from '@/lib/workspace/workspaceStore';

function getMilestoneStorageKey(bookId: string, milestoneId: string): string {
  return bookId === 'python' ? milestoneId : `${bookId}:${milestoneId}`;
}

export default function ProjectsPage() {
  const { state, toggleCapstoneCriterion, saveCapstoneCode } = useLearner();
  const { libraryHydrated, installedEngine, installBook, busyBookIds } = useLibrary();
  const workspace = useOptionalWorkspace();
  const booksWithCapstone = installedEngine.books.filter((b) => b.projects.length > 0);
  const [selectedBookId, setSelectedBookId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const bookParam = params.get('book');
      if (bookParam) return bookParam;
      if (params.get('capstone') === 'lin-capstone-service-diag') return 'linux';
    }
    return '';
  });
  const activeBook =
    booksWithCapstone.find((b) => b.manifest.id === selectedBookId) ?? booksWithCapstone[0];
  const activeBookId = activeBook?.manifest.id ?? 'python';
  const milestones = activeBook ? activeBook.projects : installedEngine.capstoneMilestones;
  const [activeId, setActiveId] = useState<string>('');
  const [showSnapshots, setShowSnapshots] = useState(false);

  const activeMilestone = milestones.find((m) => m.id === activeId) ?? milestones[0];
  const activeScopedId = activeMilestone
    ? getMilestoneStorageKey(activeBookId, activeMilestone.id)
    : '';
  const activeWsId = activeScopedId ? buildCapstoneWorkspaceId(activeScopedId) : '';
  const activeTargetKey = activeScopedId ? buildCapstoneTargetKey(activeScopedId) : '';

  useEffect(() => {
    if (!workspace?.workspaceHydrated || !activeMilestone) return;
    if (activeMilestone.practicalTask.runtime !== 'pyodide') return;
    const savedProgress = state.capstoneMilestones[activeScopedId];
    const starterContent =
      savedProgress?.code !== undefined && savedProgress.code !== ''
        ? savedProgress.code
        : activeMilestone.practicalTask.starterCode;
    void workspace.ensureWorkspace({
      workspaceId: activeWsId,
      kind: 'capstone-milestone',
      title: `Capstone ${activeMilestone.title}`,
      entryFile: activeMilestone.practicalTask.filename,
      starterContent,
      bookId: activeBookId,
      milestoneId: activeScopedId,
    });
    void workspace.loadSubmissions(activeTargetKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScopedId, workspace?.workspaceHydrated]);

  useLearningTimeSession({
    enabled: libraryHydrated && milestones.length > 0,
    defaultActivityType: 'project',
    bookId: activeBookId,
    chapterId: activeScopedId || 'capstone',
    title:
      activeBookId === 'linux'
        ? 'Linux Service Diagnostics Capstone'
        : 'Personal Data Collector Capstone',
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
            data-tour-id="projects-workspace"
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
            <h1 className="text-2xl font-semibold tracking-tight">Book Capstones &amp; Projects</h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Capstone milestones are packaged with their respective Books (such as{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Python Core</strong> or{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Linux Core</strong>). Install a Book into your personal bookshelf to open its project workspace.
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
  const scopedMilestoneId = getMilestoneStorageKey(activeBookId, milestone.id);
  const progress = state.capstoneMilestones[scopedMilestoneId];
  const checked = progress?.checkedCriteria ?? [];
  const totalDone = milestones.filter(
    (m) => state.capstoneMilestones[getMilestoneStorageKey(activeBookId, m.id)]?.completed
  ).length;
  const activeCanonicalProject = BUILTIN_PROJECTS_RAW.find(
    (p) =>
      p.compatibility?.legacyCapstoneBookId === activeBookId ||
      p.referencedByBooks?.includes(activeBookId)
  );
  const capstoneTitle =
    activeCanonicalProject?.title ?? `${activeBook?.manifest.title ?? 'Book'} Capstone`;
  const capstoneSummary =
    activeCanonicalProject?.description ?? activeBook?.manifest.description ?? '';

  return (
    <AppShell currentCourseLabel="CAPSTONE PROJECT">
      <div className="mx-auto max-w-6xl space-y-6">
        {booksWithCapstone.length > 1 && (
          <div
            role="tablist"
            aria-label="Installed capstone projects"
            className="flex flex-wrap gap-2 border-b pb-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {booksWithCapstone.map((b) => {
              const selected = b.manifest.id === activeBookId;
              return (
                <button
                  key={b.manifest.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setSelectedBookId(b.manifest.id);
                    setActiveId('');
                    setShowSnapshots(false);
                  }}
                  className="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: selected ? 'var(--text-primary)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                    color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {b.manifest.title} ({b.projects.length} milestones)
                </button>
              );
            })}
          </div>
        )}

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
              <span>{activeBook?.manifest.shortTitle ?? 'Book'} Capstone Project</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {capstoneTitle}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {capstoneSummary}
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

        <div data-tour-id="projects-workspace" className="grid gap-6 lg:grid-cols-[270px_1fr]">
          {/* Milestone Selector Rail */}
          <nav aria-label="Capstone milestones" className="space-y-1">
            {milestones.map((m, idx) => {
              const active = m.id === milestone.id;
              const done = Boolean(
                state.capstoneMilestones[getMilestoneStorageKey(activeBookId, m.id)]?.completed
              );
              return (
                <button
                  key={`${activeBookId}:${m.id}:${idx}`}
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
                              scopedMilestoneId,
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Practical Milestone Task</h3>
                {milestone.practicalTask.runtime === 'pyodide' && workspace && (() => {
                  const wsId = buildCapstoneWorkspaceId(scopedMilestoneId);
                  const targetKey = buildCapstoneTargetKey(scopedMilestoneId);
                  const bundle = workspace.getWorkspace(wsId);
                  const snapshots = workspace.getCachedSubmissions(targetKey);
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!bundle) return;
                          void workspace.recordSubmission({
                            targetKey,
                            answer:
                              bundle.files.find((f) => f.relativePath === bundle.workspace.activeFile)?.content ??
                              bundle.files[0]?.content ??
                              '',
                            filesSnapshot: bundle.files.map((f) => ({
                              relativePath: f.relativePath,
                              content: f.content,
                            })),
                            passed: Boolean(progress?.completed),
                            feedback: progress?.completed
                              ? 'Saved accepted milestone snapshot.'
                              : 'Saved milestone checkpoint snapshot.',
                            hintsUsed: 0,
                          });
                        }}
                        className="rounded border px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-elevated)]"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                      >
                        Save Milestone Snapshot
                      </button>
                      {snapshots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowSnapshots((s) => !s)}
                          className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs hover:bg-[var(--bg-elevated)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                        >
                          <History className="h-3 w-3" aria-hidden="true" />
                          {showSnapshots ? 'Hide Snapshots' : `Snapshots (${snapshots.length})`}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {milestone.practicalTask.prompt}
              </p>

              {workspace?.conflicts
                .filter((c) => c.entityId.startsWith(`${buildCapstoneWorkspaceId(scopedMilestoneId)}::`))
                .map((conflict) => (
                  <div
                    key={conflict.entityId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: 'var(--status-error)',
                      backgroundColor: 'var(--status-error-bg)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>
                      Another tab modified <code>{conflict.entityId.split('::')[1]}</code> (rev{' '}
                      {conflict.remoteRevision}). Choose which version to keep:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void workspace.resolveConflict(conflict.entityId, 'keep-local')}
                        className="rounded border px-2 py-1 text-[11px] font-semibold"
                        style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
                      >
                        Keep My Version
                      </button>
                      <button
                        type="button"
                        onClick={() => void workspace.resolveConflict(conflict.entityId, 'accept-remote')}
                        className="rounded border px-2 py-1 text-[11px]"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                      >
                        Use Other Tab
                      </button>
                    </div>
                  </div>
                ))}

              {showSnapshots && workspace && (() => {
                const snapshots = workspace.getCachedSubmissions(buildCapstoneTargetKey(scopedMilestoneId));
                if (snapshots.length === 0) return null;
                return (
                  <div
                    className="space-y-2 rounded-md border p-3 text-xs"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Preserved Milestone Snapshots
                    </div>
                    {snapshots.slice(0, 5).map((snap) => (
                      <div key={snap.submissionId} className="space-y-1 rounded border p-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span style={{ color: snap.passed ? 'var(--status-success)' : 'var(--text-primary)' }}>
                            Snapshot #{snap.attemptNumber} · {snap.passed ? 'Accepted' : 'Checkpoint'} ({snap.filesSnapshot?.length ?? 1} file(s))
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {new Date(snap.submittedAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {milestone.practicalTask.runtime === 'pyodide' ? (
                <CodeLab
                  key={scopedMilestoneId}
                  title={`Capstone ${milestone.title}`}
                  starterCode={milestone.practicalTask.starterCode}
                  value={progress?.code ?? milestone.practicalTask.starterCode}
                  workspaceId={buildCapstoneWorkspaceId(scopedMilestoneId)}
                  executionTargetKey={buildCapstoneTargetKey(scopedMilestoneId)}
                  pythonTestHarness={milestone.practicalTask.testHarness}
                  localGuide={{
                    environmentLabel:
                      activeBookId === 'linux'
                        ? 'Ubuntu 24.04 (WSL2) + Bash / Python 3'
                        : 'Local Collector Repository (VS Code + Python 3.14.7)',
                    filename: milestone.practicalTask.filename,
                    terminalCommands: milestone.practicalTask.localCommands,
                    comparisonNote:
                      activeBookId === 'linux'
                        ? 'Run real Linux/systemd/WSL2 commands in Ubuntu 24.04; use the in-browser Pyodide lab for the conceptual diagnostic model.'
                        : 'Build and verify your multi-file project in Pyodide (/workspace, autosaved in IndexedDB), then integrate it into your local Git repository.',
                  }}
                  onChange={(val) => saveCapstoneCode(scopedMilestoneId, val)}
                  onRunComplete={(res, code) => {
                    if (res.testsPassed === true && workspace) {
                      const bundle = workspace.getWorkspace(buildCapstoneWorkspaceId(scopedMilestoneId));
                      void workspace.recordSubmission({
                        targetKey: buildCapstoneTargetKey(scopedMilestoneId),
                        answer: code,
                        filesSnapshot: bundle?.files.map((f) => ({
                          relativePath: f.relativePath,
                          content: f.content,
                        })),
                        passed: true,
                        feedback: 'Milestone automated tests passed.',
                        hintsUsed: 0,
                      });
                    }
                  }}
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

        {activeCanonicalProject && (
          <ProjectZipWorkflow project={activeCanonicalProject} />
        )}
      </div>
    </AppShell>
  );
}
