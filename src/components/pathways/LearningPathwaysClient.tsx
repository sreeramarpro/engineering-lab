'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeftRight,
  Award,
  BookOpen,
  Compass,
  FolderKanban,
  GitBranch,
  Layers,
  ListOrdered,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import {
  CAREER_ROLES,
  CURRICULUM_PROJECTS,
  getCurriculumBookById,
  MILESTONES,
  PLACEMENT_ASSESSMENTS,
} from '@/lib/pathways/curriculumData';
import {
  buildCatalogStatusMap,
  computeCareerSwitchDelta,
  computeRolePathwaySummary,
  createDefaultRoleSelection,
  getBookActionDescriptor,
  LIFECYCLE_STATUS_LABELS,
  loadLearnerRoleSelection,
  resolveCanonicalBookStatus,
  saveLearnerRoleSelection,
} from '@/lib/pathways/pathwayEngine';
import { LearnerRoleSelection, RoleId } from '@/lib/pathways/types';

export function LearningPathwaysClient() {
  const { installedEngine, catalogBooks } = useLibrary();
  const { getLessonStatus } = useLearner();

  const [selection, setSelection] = useState<LearnerRoleSelection>(() =>
    createDefaultRoleSelection('role-data-engineer')
  );
  const [hydrated, setHydrated] = useState(false);
  const [roadmapMode, setRoadmapMode] = useState<'dependency' | 'linear'>('dependency');
  const [diagnosticPreviewMode, setDiagnosticPreviewMode] = useState<
    'actual' | 'preview-partial' | 'preview-full'
  >('actual');
  const [switchBanner, setSwitchBanner] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate client-only role selection from localStorage.
    setSelection(loadLearnerRoleSelection());
    setHydrated(true);
  }, []);

  // Merge live completed installed books from LearnerContext + LibraryContext without mutating stored history
  const effectiveSelection = useMemo<LearnerRoleSelection>(() => {
    const mergedBookProgress = { ...selection.bookProgress };
    for (const bookEntry of installedEngine.books) {
      const bookId = bookEntry.manifest.id;
      const lessons = installedEngine.getLessonsForCourse(bookId);
      const completedChapterIds = lessons
        .filter((l) => getLessonStatus(l) !== 'not_started')
        .map((l) => l.id);
      const masteredChapterIds = lessons
        .filter((l) => getLessonStatus(l) === 'mastered')
        .map((l) => l.id);
      const allDone = lessons.length > 0 && masteredChapterIds.length === lessons.length;
      if (completedChapterIds.length > 0 || mergedBookProgress[bookId]) {
        mergedBookProgress[bookId] = {
          bookId,
          bookVersion: bookEntry.manifest.contentVersion,
          completedChapterIds,
          masteredChapterIds,
          completedAt: allDone
            ? mergedBookProgress[bookId]?.completedAt ?? new Date().toISOString()
            : mergedBookProgress[bookId]?.completedAt,
        };
      }
    }
    return {
      ...selection,
      bookProgress: mergedBookProgress,
    };
  }, [getLessonStatus, installedEngine, selection]);

  const liveCatalogStatus = useMemo(
    () => buildCatalogStatusMap(catalogBooks),
    [catalogBooks]
  );

  const installedIds = useMemo(
    () => new Set(installedEngine.books.map((b) => b.manifest.id)),
    [installedEngine.books]
  );

  const summary = useMemo(
    () => computeRolePathwaySummary(effectiveSelection.primaryRoleId, effectiveSelection, installedIds),
    [effectiveSelection, installedIds]
  );

  const switchDelta = useMemo(() => {
    if (
      !effectiveSelection.secondaryFocusRoleId ||
      effectiveSelection.secondaryFocusRoleId === effectiveSelection.primaryRoleId
    ) {
      return null;
    }
    return computeCareerSwitchDelta(
      effectiveSelection.primaryRoleId,
      effectiveSelection.secondaryFocusRoleId,
      effectiveSelection
    );
  }, [effectiveSelection]);

  const handlePrimaryRoleChange = (nextRoleId: RoleId) => {
    const next: LearnerRoleSelection = {
      ...selection,
      primaryRoleId: nextRoleId,
      secondaryFocusRoleId:
        selection.secondaryFocusRoleId === nextRoleId ? undefined : selection.secondaryFocusRoleId,
    };
    setSelection(saveLearnerRoleSelection(next));
    setSwitchBanner(null);
  };

  const handleSecondaryRoleChange = (nextSecondary: RoleId | '') => {
    const next: LearnerRoleSelection = {
      ...selection,
      secondaryFocusRoleId:
        nextSecondary && nextSecondary !== selection.primaryRoleId ? nextSecondary : undefined,
    };
    setSelection(saveLearnerRoleSelection(next));
    setSwitchBanner(null);
  };

  const handleSwapRoles = () => {
    if (!selection.secondaryFocusRoleId) return;
    const promotedRole = CAREER_ROLES.find((r) => r.id === selection.secondaryFocusRoleId);
    const next: LearnerRoleSelection = {
      ...selection,
      primaryRoleId: selection.secondaryFocusRoleId,
      secondaryFocusRoleId: selection.primaryRoleId,
    };
    setSelection(saveLearnerRoleSelection(next));
    setSwitchBanner(
      `Primary career goal switched to ${promotedRole?.title ?? next.primaryRoleId}. All completed Books, milestones, projects, diagnostics, and valid assessments remain preserved.`
    );
  };

  const diagnosticPreviewHoursSaved = useMemo(() => {
    if (diagnosticPreviewMode === 'actual') return 0;
    if (diagnosticPreviewMode === 'preview-full') return 28.0;
    return 22.5;
  }, [diagnosticPreviewMode]);

  const isAiRole =
    summary.role.id === 'role-aiml-engineer' ||
    summary.role.id === 'role-applied-ai-engineer' ||
    summary.role.id === 'role-ai-platform-engineer';

  return (
    <div className="space-y-8" data-testid="role-pathway-explorer">
      {/* Role Selector & Career Switching Bar */}
      <section
        className="space-y-5 rounded-xl border p-5"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div
              className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Role-Based Career Pathways · Single-Source Curriculum Overlay</span>
            </div>
            <h2 className="text-xl font-semibold">{summary.role.title}</h2>
            <p className="max-w-3xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {summary.role.mission}
            </p>
          </div>
          <Link
            href="/curriculum"
            className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs font-medium hover:bg-[var(--bg-elevated)]"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explore Full 10-Pack Curriculum</span>
          </Link>
        </div>

        {/* Role & Secondary Focus Selectors */}
        <div className="grid gap-4 border-y py-4 md:grid-cols-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="space-y-1.5">
            <label
              htmlFor="primary-role-select"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Active Primary Career Goal
            </label>
            <select
              id="primary-role-select"
              value={effectiveSelection.primaryRoleId}
              onChange={(e) => handlePrimaryRoleChange(e.target.value as RoleId)}
              className="w-full rounded-md border px-3 py-2 text-xs font-medium"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              {CAREER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.verifiedTotalHours}h Essential)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="secondary-role-select"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Secondary Career Preview (Does Not Change Active Pathway)
            </label>
            <div className="flex items-center gap-2">
              <select
                id="secondary-role-select"
                value={effectiveSelection.secondaryFocusRoleId ?? ''}
                onChange={(e) => handleSecondaryRoleChange(e.target.value as RoleId | '')}
                className="w-full rounded-md border px-3 py-2 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="">None (Single-Role Focus)</option>
                {CAREER_ROLES.filter((r) => r.id !== effectiveSelection.primaryRoleId).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.verifiedTotalHours}h Essential)
                  </option>
                ))}
              </select>
              {switchDelta && (
                <button
                  type="button"
                  onClick={handleSwapRoles}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-2 font-mono text-xs font-semibold hover:bg-[var(--bg-elevated)]"
                  style={{ borderColor: 'var(--border-strong)' }}
                  title="Confirm explicit switch to this primary career goal without losing completed progress"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Confirm Switch to {switchDelta.toRole.shortTitle}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {switchBanner && (
          <div
            role="status"
            data-testid="career-switch-confirmed"
            className="rounded-md border px-3 py-2 font-mono text-xs"
            style={{
              borderColor: 'var(--status-success)',
              backgroundColor: 'var(--status-success-bg)',
              color: 'var(--status-success)',
            }}
          >
            {switchBanner}
          </div>
        )}

        {/* 5 Anti-Misleading-Claims Metrics */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
              Books &amp; Milestones
            </div>
            <div className="mt-1 text-base font-semibold">
              {hydrated ? summary.completedEssentialUnitCount : 0} / {summary.effectiveEssentialUnitCount}
            </div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.installedEssentialBookCount} installed locally
            </div>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
              Required Projects
            </div>
            <div className="mt-1 text-base font-semibold">
              {hydrated ? summary.completedProjectIds.length : 0} / {summary.role.requiredProjectIds.length}
            </div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.role.requiredProjectIds.join(', ')}
            </div>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
              Placement Gate
            </div>
            <div className="mt-1 text-base font-semibold">
              {hydrated ? summary.passedAssessmentIds.length : 0} / {summary.role.requiredAssessmentIds.length}
            </div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.role.requiredAssessmentIds.join(' + ')} ({summary.role.essentialAssessmentHours}h)
            </div>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
              Workload Breakdown
            </div>
            <div className="mt-1 text-base font-semibold">
              {hydrated ? summary.remainingHours : summary.role.verifiedTotalHours}h left
            </div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              of {summary.role.verifiedTotalHours}h total ({summary.role.essentialBookHours}h books
              {summary.role.essentialMilestoneHours > 0 ? ` + ${summary.role.essentialMilestoneHours}h N1` : ''})
            </div>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
              Role Readiness
            </div>
            <div className="mt-1 text-base font-semibold">{hydrated ? summary.readinessStatus : 'Not Started'}</div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              Books alone &ne; job readiness
            </div>
          </div>
        </div>

        {/* Career Switch Delta Panel */}
        {switchDelta && (
          <div
            data-testid="career-switch-panel"
            className="space-y-2 rounded-lg border p-4 text-xs"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span>
                  Career-Switch Analysis: {switchDelta.fromRole.shortTitle} &rarr;{' '}
                  {switchDelta.toRole.title}
                </span>
              </div>
              <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Zero progress lost on switch
              </span>
            </div>
            <div className="grid gap-3 pt-1 sm:grid-cols-3">
              <div>
                <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  Shared Essential Overlap
                </span>
                <div className="font-mono text-sm font-semibold">{switchDelta.sharedOverlapHours}h</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {switchDelta.sharedEssentialUnitIds.length} shared units +{' '}
                  {switchDelta.sharedProjectIds.length} shared projects
                </div>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  Your Credited / Retained Breadth
                </span>
                <div className="font-mono text-sm font-semibold">
                  {switchDelta.creditedProgressHours}h credited · {switchDelta.retainedBreadthHours}h breadth
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Completed non-target Books stay on your profile
                </div>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  Remaining {switchDelta.toRole.shortTitle} Delta
                </span>
                <div className="font-mono text-sm font-semibold">{switchDelta.remainingDeltaHours}h</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Out of {switchDelta.toRole.verifiedTotalHours}h target total
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Read-Only ML Math Diagnostic Preview for AI/ML Roles (Does Not Grant Credit) */}
        {isAiRole && (
          <div
            data-testid="diagnostic-preview-panel"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <div className="space-y-0.5">
              <div className="font-semibold">
                What-If Diagnostic Preview (<code>diag-ml-math</code> · Simulation Only — Does Not Grant Credit)
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Actual recorded waiver: <strong>{summary.diagnosticState.activeWaiverScope}</strong>{' '}
                (diagnostic assessment engine not yet implemented).{' '}
                {diagnosticPreviewMode === 'actual' ? (
                  <span>
                    Select a preview below to estimate workload reduction without modifying your
                    progress.
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-primary)' }}>
                    <strong>Simulated preview:</strong>{' '}
                    {Math.max(0, Math.round((summary.remainingHours - diagnosticPreviewHoursSaved) * 10) / 10)}h
                    estimated remaining if passed (-{diagnosticPreviewHoursSaved}h
                    {diagnosticPreviewMode === 'preview-partial' &&
                    summary.role.id !== 'role-applied-ai-engineer'
                      ? '; still requires 5.5h ai1-m3-stats'
                      : ''}
                    ). Actual remaining stays {summary.remainingHours}h.
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['actual', 'Actual State (None)'],
                  ['preview-partial', 'Preview Partial (D1+D2+D4)'],
                  ['preview-full', 'Preview Full (D1–D4)'],
                ] as const
              ).map(([val, label]) => {
                const active = diagnosticPreviewMode === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDiagnosticPreviewMode(val)}
                    aria-pressed={active}
                    className="rounded border px-2 py-1 font-mono text-[11px]"
                    style={{
                      borderColor: active ? 'var(--border-strong)' : 'var(--border-subtle)',
                      backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Visual Learning Roadmap */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">
              Recommended Learning Sequence ({summary.role.shortTitle})
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Topologically ordered by hard Book &amp; Milestone prerequisites — never arbitrary Pack order.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoadmapMode('dependency')}
              aria-pressed={roadmapMode === 'dependency'}
              className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs"
              style={{
                borderColor: roadmapMode === 'dependency' ? 'var(--border-strong)' : 'var(--border-subtle)',
                backgroundColor: roadmapMode === 'dependency' ? 'var(--bg-elevated)' : 'transparent',
              }}
            >
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dependency Graph</span>
            </button>
            <button
              type="button"
              onClick={() => setRoadmapMode('linear')}
              aria-pressed={roadmapMode === 'linear'}
              className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs"
              style={{
                borderColor: roadmapMode === 'linear' ? 'var(--border-strong)' : 'var(--border-subtle)',
                backgroundColor: roadmapMode === 'linear' ? 'var(--bg-elevated)' : 'transparent',
              }}
            >
              <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Linear Sequence &amp; Skips</span>
            </button>
          </div>
        </div>

        {roadmapMode === 'dependency' ? (
          <div className="space-y-3" data-testid="roadmap-dependency-view">
            {summary.role.sequenceStages.map((stage, idx) => (
              <React.Fragment key={stage.stageNumber}>
                <div
                  className="space-y-3 rounded-xl border p-4"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                        Stage {stage.stageNumber}
                      </div>
                      <h4 className="text-sm font-semibold">{stage.title}</h4>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {stage.description}
                      </p>
                      <p
                        className="mt-1.5 text-xs"
                        style={{ color: 'var(--text-primary)' }}
                        data-testid={`stage-${stage.stageNumber}-outcome`}
                      >
                        <span className="font-mono text-[10px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                          Stage outcome:{' '}
                        </span>
                        {stage.stageOutcomeSummary}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {stage.competenciesGained.map((comp) => (
                        <span
                          key={comp}
                          className="rounded border px-2 py-0.5 font-mono text-[10px]"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  </div>

                  {stage.parallelNote && (
                    <div
                      className="rounded border px-2.5 py-1 font-mono text-[11px]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Parallelism: {stage.parallelNote}
                    </div>
                  )}

                  {/* Unit Nodes */}
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {stage.unitIds.map((unitId) => {
                      const isMilestone = unitId === 'n1-rag-milestone';
                      const book = isMilestone ? undefined : getCurriculumBookById(unitId);
                      const title = isMilestone ? MILESTONES['n1-rag-milestone'].title : book?.title ?? unitId;
                      const hours = isMilestone ? MILESTONES['n1-rag-milestone'].estimatedHours : book?.estimatedHours ?? 0;
                      const relEntry = summary.essentialUnits.find((e) => e.unitId === unitId);
                      const isPrereq = relEntry?.relevance === 'essential-prereq';
                      const isDone = summary.completedEssentialUnitIds.includes(unitId);
                      const isWaived = summary.waivedUnitIds.includes(unitId);
                      const canonicalStatus = book
                        ? resolveCanonicalBookStatus(book, liveCatalogStatus)
                        : 'blueprint-approved';
                      const action = book ? getBookActionDescriptor(book, canonicalStatus) : null;

                      return (
                        <div
                          key={unitId}
                          className="flex flex-col justify-between gap-2 rounded-lg border p-3 text-xs"
                          style={{
                            borderColor: isDone ? 'var(--status-success)' : 'var(--border-subtle)',
                            backgroundColor: isDone ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                          }}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                              <span style={{ color: 'var(--text-secondary)' }}>
                                {isMilestone ? 'MILESTONE (9h of 26h N1)' : book?.shortCode ?? unitId} · {hours}h
                              </span>
                              <span
                                className="rounded border px-1.5 py-0.5 uppercase"
                                style={{ borderColor: 'var(--border-strong)' }}
                              >
                                {isWaived ? 'Waived' : isPrereq ? 'E (Prereq)' : 'Essential'}
                              </span>
                            </div>
                            <div className="font-semibold">{title}</div>
                            <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                              Status: {LIFECYCLE_STATUS_LABELS[canonicalStatus]}
                            </div>
                            {relEntry?.rationale && (
                              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                                {relEntry.rationale}
                              </div>
                            )}
                          </div>
                          {action ? (
                            <Link
                              href={action.href}
                              className="inline-flex items-center gap-1 font-mono text-[11px] underline"
                            >
                              <BookOpen className="h-3 w-3" aria-hidden="true" />
                              <span>{action.label}</span>
                            </Link>
                          ) : (
                            <Link
                              href="/curriculum#book-nosql-document-cache-search"
                              className="inline-flex items-center gap-1 font-mono text-[11px] underline"
                            >
                              <BookOpen className="h-3 w-3" aria-hidden="true" />
                              <span>View Approved Blueprint</span>
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Stage Projects & Placement Gates */}
                  {(stage.projectIds.length > 0 || stage.assessmentIds.length > 0) && (
                    <div className="flex flex-wrap gap-2.5 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                      {stage.projectIds.map((pid) => {
                        const p = CURRICULUM_PROJECTS.find((x) => x.id === pid);
                        return (
                          <div
                            key={pid}
                            className="inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs"
                            style={{
                              borderColor: 'var(--border-strong)',
                              backgroundColor: 'var(--bg-elevated)',
                            }}
                          >
                            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="font-semibold">
                              {pid}: {p?.title}
                            </span>
                            <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                              ({p?.estimatedHours}h)
                            </span>
                          </div>
                        );
                      })}
                      {stage.assessmentIds.map((aid) => {
                        const pa = PLACEMENT_ASSESSMENTS.find((x) => x.id === aid);
                        return (
                          <div
                            key={aid}
                            className="inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs"
                            style={{
                              borderColor: 'var(--status-warning)',
                              backgroundColor: 'var(--status-warning-bg)',
                            }}
                          >
                            <Award className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="font-semibold">{pa?.title}</span>
                            <span className="font-mono text-[11px]">({pa?.durationHours}h Gate)</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {idx < summary.role.sequenceStages.length - 1 && (
                  <div className="flex justify-center">
                    <ArrowDown className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3" data-testid="roadmap-linear-view">
            {/* Essential */}
            <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}>
              <h4 className="text-sm font-semibold">
                Essential Units ({summary.essentialUnits.length})
              </h4>
              <div className="space-y-2">
                {summary.essentialUnits.map((entry, idx) => {
                  const book = getCurriculumBookById(entry.unitId);
                  const title =
                    entry.unitId === 'n1-rag-milestone'
                      ? MILESTONES['n1-rag-milestone'].title
                      : book?.title ?? entry.unitId;
                  const hours =
                    entry.unitId === 'n1-rag-milestone'
                      ? MILESTONES['n1-rag-milestone'].estimatedHours
                      : book?.estimatedHours ?? 0;
                  const done = summary.completedEssentialUnitIds.includes(entry.unitId);
                  return (
                    <div
                      key={entry.unitId}
                      className="flex items-start justify-between gap-2 rounded border p-2.5 text-xs"
                      style={{
                        borderColor: done ? 'var(--status-success)' : 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-elevated)',
                      }}
                    >
                      <div>
                        <div className="font-semibold">
                          {idx + 1}. {title}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {entry.rationale}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {hours}h
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommended */}
            <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
              <h4 className="text-sm font-semibold">
                Recommended Breadth ({summary.recommendedUnits.length})
              </h4>
              <div className="space-y-2">
                {summary.recommendedUnits.map((entry) => {
                  const book = getCurriculumBookById(entry.unitId);
                  return (
                    <div
                      key={entry.unitId}
                      className="rounded border p-2.5 text-xs"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span>{book?.title ?? entry.unitId}</span>
                        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {book?.estimatedHours ?? 9}h
                        </span>
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {entry.rationale}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional / Skip Inspector */}
            <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
              <h4 className="text-sm font-semibold">
                Safely Skippable Optional ({summary.optionalUnits.length})
              </h4>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {summary.role.safelySkippedSummary}
              </p>
              <div className="space-y-2">
                {summary.optionalUnits.map((entry) => {
                  const book = getCurriculumBookById(entry.unitId);
                  return (
                    <div
                      key={entry.unitId}
                      className="rounded border p-2.5 text-xs"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="flex items-center justify-between gap-2 font-medium">
                        <span>{book?.title ?? entry.unitId}</span>
                        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {book?.estimatedHours ?? 9}h
                        </span>
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {entry.rationale}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Role Readiness Contract Footer */}
        <div
          className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Explicit Career-Readiness Contract ({summary.role.title})</span>
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>{summary.role.readinessEvidenceSummary}</p>
            {summary.role.externalEnvNote && (
              <p className="font-mono text-[11px]" style={{ color: 'var(--status-warning)' }}>
                Note: {summary.role.externalEnvNote}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>No arbitrary fixed-duration deadline</span>
          </div>
        </div>
      </section>
    </div>
  );
}
