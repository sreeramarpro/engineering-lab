'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FolderKanban,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useLibrary } from '@/context/LibraryContext';
import {
  CAREER_ROLES,
  CURRICULUM_PACKS,
  CURRICULUM_PROJECTS,
  DSA_TIERS,
  ECOSYSTEM_TOTALS,
  getCareerRoleById,
  getCurriculumBookById,
  MILESTONES,
  PLACEMENT_ASSESSMENTS,
} from '@/lib/pathways/curriculumData';
import {
  buildCatalogStatusMap,
  getBookActionDescriptor,
  LIFECYCLE_STATUS_LABELS,
  resolveCanonicalBookStatus,
} from '@/lib/pathways/pathwayEngine';
import { AcademicLifecycleStatus, RelevanceLevel, RoleId } from '@/lib/pathways/types';

function StatusPill({ status }: { status: AcademicLifecycleStatus }) {
  const isPublished = status === 'published';
  return (
    <span
      className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
      style={{
        borderColor: isPublished ? 'var(--status-success)' : 'var(--border-subtle)',
        backgroundColor: isPublished ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        color: isPublished ? 'var(--status-success)' : 'var(--text-secondary)',
      }}
    >
      {isPublished ? (
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      ) : (
        <Lock className="h-3 w-3" aria-hidden="true" />
      )}
      {LIFECYCLE_STATUS_LABELS[status]}
    </span>
  );
}

function RelevancePill({ relevance }: { relevance: RelevanceLevel }) {
  const label =
    relevance === 'essential'
      ? 'Essential'
      : relevance === 'essential-prereq'
        ? 'Essential (Prereq)'
        : relevance === 'recommended'
          ? 'Recommended'
          : 'Optional';
  const highlighted = relevance === 'essential' || relevance === 'essential-prereq';
  return (
    <span
      className="inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase"
      style={{
        borderColor: highlighted ? 'var(--border-strong)' : 'var(--border-subtle)',
        backgroundColor: highlighted ? 'var(--bg-elevated)' : 'transparent',
        color: highlighted ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      {label}
    </span>
  );
}

export function CurriculumExplorerClient() {
  const { catalogBooks, installedEngine } = useLibrary();
  const [selectedRoleId, setSelectedRoleId] = useState<RoleId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'upcoming'>('all');

  const liveCatalogStatus = useMemo(
    () => buildCatalogStatusMap(catalogBooks),
    [catalogBooks]
  );

  const installedIds = useMemo(
    () => new Set(installedEngine.books.map((b) => b.manifest.id)),
    [installedEngine.books]
  );

  const selectedRole = selectedRoleId === 'all' ? undefined : getCareerRoleById(selectedRoleId);
  const roleRelevanceMap = useMemo(() => {
    const map = new Map<string, RelevanceLevel>();
    if (!selectedRole) return map;
    for (const entry of selectedRole.relevanceEntries) {
      map.set(entry.unitId, entry.relevance);
    }
    return map;
  }, [selectedRole]);

  return (
    <AppShell currentCourseLabel="CURRICULUM">
      <div className="mx-auto min-w-0 max-w-6xl space-y-10 overflow-x-hidden">
        {/* Hero & Ecosystem Summary */}
        <header className="space-y-4 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Complete Academic Ecosystem · Single-Source Curriculum</span>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Engineering Lab Curriculum Explorer
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                One canonical 10-Pack curriculum powering six professional career pathways. Published
                Books are installable today via Bookshelf; upcoming and blueprint-approved Books are
                discoverable below without implying premature availability.
              </p>
            </div>
            <Link
              href="/learning-paths"
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Career Pathway Explorer</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Ecosystem Accounting Strip */}
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Curriculum Packs', value: '10 Packs', sub: '697.1h Pack Books' },
              { label: 'Core Books', value: '31 Books', sub: `${ECOSYSTEM_TOTALS.coreBooksHours}h incl. DSA Tier 1` },
              { label: 'Portfolio Projects', value: '10 Projects', sub: `${ECOSYSTEM_TOTALS.projectsHours}h (PRJ-0..9)` },
              { label: 'Placement Gates', value: '3 Exams', sub: `${ECOSYSTEM_TOTALS.assessmentsHours}h (PA-1..3)` },
              {
                label: 'Total Ecosystem',
                value: `${ECOSYSTEM_TOTALS.mandatoryTotalHours}h`,
                sub: `${ECOSYSTEM_TOTALS.fullEcosystemWithOptionalsHours}h w/ optional DSA & Neo4j`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border p-3"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  {stat.label}
                </div>
                <div className="mt-1 text-lg font-semibold">{stat.value}</div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Shared Core & Specialization Strip */}
          <div
            className="grid gap-3 rounded-lg border p-3 text-xs sm:grid-cols-3"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Universal Shared Core ({ECOSYSTEM_TOTALS.universalSharedCoreHours}h):
              </span>{' '}
              9 Books + PRJ-0 shared across all 6 roles.
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Dual-Career Core ({ECOSYSTEM_TOTALS.dualCareerCoreHours}h):
              </span>{' '}
              12 Books + PRJ-0 credited when switching between Data &amp; AI/ML roles.
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Specialisations:
              </span>{' '}
              Data Eng (Packs 5–6), AI/ML (Packs 7–8), Platform &amp; AI Infra (Packs 9–10).
            </div>
          </div>
        </header>

        {/* Filters */}
        <section
          aria-label="Curriculum filters"
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="curriculum-role-filter" className="font-mono text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
              Career Overlay:
            </label>
            <select
              id="curriculum-role-filter"
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value as RoleId | 'all')}
              className="rounded border px-2.5 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All 6 Career Roles (Canonical View)</option>
              {CAREER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.verifiedTotalHours}h Essential)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Statuses'],
                ['published', 'Published & Available'],
                ['upcoming', 'Upcoming / Blueprints'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                aria-pressed={statusFilter === val}
                className="rounded border px-2.5 py-1 font-mono text-xs transition-colors"
                style={{
                  borderColor: statusFilter === val ? 'var(--border-strong)' : 'var(--border-subtle)',
                  backgroundColor: statusFilter === val ? 'var(--bg-elevated)' : 'transparent',
                  color: statusFilter === val ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* 10 Packs */}
        <section className="space-y-6" aria-labelledby="packs-heading">
          <div className="flex items-center justify-between">
            <h2 id="packs-heading" className="text-lg font-semibold">
              Ten-Pack Academic Progression
            </h2>
            <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
              Pack 9 precedes Pack 10 monotonically
            </span>
          </div>

          <div className="space-y-5">
            {CURRICULUM_PACKS.map((pack) => {
              const packBooks = pack.bookIds
                .map((id) => getCurriculumBookById(id))
                .filter((b): b is NonNullable<typeof b> => Boolean(b))
                .filter((b) => {
                  const st = resolveCanonicalBookStatus(b, liveCatalogStatus);
                  if (statusFilter === 'published') return st === 'published';
                  if (statusFilter === 'upcoming') return st !== 'published';
                  return true;
                });

              if (packBooks.length === 0) return null;

              const supportedRoleTitles = pack.supportedRoleIds
                .map((rid) => getCareerRoleById(rid)?.shortTitle)
                .filter(Boolean)
                .join(' · ');

              return (
                <article
                  key={pack.id}
                  data-testid={`curriculum-pack-${pack.number}`}
                  className="space-y-4 rounded-xl border p-5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded border px-2 py-0.5 font-mono text-[11px] font-semibold"
                          style={{
                            borderColor: 'var(--border-strong)',
                            backgroundColor: 'var(--bg-elevated)',
                          }}
                        >
                          PACK {String(pack.number).padStart(2, '0')}
                        </span>
                        <StatusPill status={pack.status} />
                        <span className="inline-flex items-center gap-1 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {pack.estimatedHours}h
                          {pack.optionalExtensionHours ? ` (+${pack.optionalExtensionHours}h opt)` : ''}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold">{pack.title}</h3>
                      <p className="max-w-3xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {pack.academicPurpose}
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-1.5 text-right sm:items-end">
                      <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        Roles: {supportedRoleTitles}
                      </span>
                      {pack.dependsOnPackIds.length > 0 && (
                        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          Depends on: {pack.dependsOnPackIds.map((d) => d.replace(/-/g, ' ')).join(', ')}
                        </span>
                      )}
                      {pack.hasCatalogPackPage && (
                        <Link
                          href={`/catalog/packs/${pack.id}`}
                          className="inline-flex items-center gap-1 font-mono text-xs underline"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          View Pack in Catalog
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Books inside Pack */}
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {packBooks.map((book) => {
                      const status = resolveCanonicalBookStatus(book, liveCatalogStatus);
                      const isPublished = status === 'published';
                      const isInstalled = installedIds.has(book.id);
                      const relevance = roleRelevanceMap.get(book.id);
                      const action = getBookActionDescriptor(book, status);

                      return (
                        <div
                          key={book.id}
                          id={`book-${book.id}`}
                          className="flex flex-col justify-between gap-3 rounded-lg border p-3.5"
                          style={{
                            borderColor: isPublished ? 'var(--border-strong)' : 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-elevated)',
                          }}
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                                {book.shortCode} · {book.id}
                              </span>
                              <StatusPill status={status} />
                            </div>
                            <h4 className="text-sm font-semibold leading-snug">{book.title}</h4>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              {book.description}
                            </p>
                            {book.notes && (
                              <p className="font-mono text-[10px]" style={{ color: 'var(--status-warning)' }}>
                                {book.notes}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2 border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                              <span style={{ color: 'var(--text-secondary)' }}>
                                {book.estimatedHours}h
                                {book.prerequisites.length > 0
                                  ? ` · Prereq: ${book.prerequisites.slice(0, 2).join(', ')}${book.prerequisites.length > 2 ? '…' : ''}`
                                  : ' · No prereqs'}
                              </span>
                              {relevance && <RelevancePill relevance={relevance} />}
                            </div>

                            {book.id === 'nosql-document-cache-search' && (
                              <div
                                className="rounded border px-2 py-1 font-mono text-[10px]"
                                style={{
                                  borderColor: 'var(--border-subtle)',
                                  backgroundColor: 'var(--bg-surface)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                Includes <strong>{MILESTONES['n1-rag-milestone'].id}</strong> (9.0h:
                                nsq1-03, 04, 08) for AI/LLM roles
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {book.hasCatalogPage ? (
                                <Link
                                  href={action.href}
                                  className="inline-flex items-center gap-1 font-mono text-xs font-medium underline"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                                  {isPublished && isInstalled
                                    ? 'Installed · View Book'
                                    : action.label}
                                </Link>
                              ) : (
                                <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                                  Not installable ({LIFECYCLE_STATUS_LABELS[status].toLowerCase()})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Standalone 3-Tier DSA */}
        <section
          aria-labelledby="dsa-heading"
          className="space-y-4 rounded-xl border p-5"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <h2 id="dsa-heading" className="text-lg font-semibold">
                  Standalone 3-Tier Data Structures &amp; Algorithms (96.0h Total)
                </h2>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Independent of Packs 1–10. Core role accounting counts Tier 1 (30.0h); Tiers 2 &amp;
                3 (+66.0h) remain Recommended/Optional breadth.
              </p>
            </div>
            <Link
              href="/catalog/books/dsa"
              className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs font-medium hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <span>Inspect 28-Chapter DSA Preview</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {DSA_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="space-y-2 rounded-lg border p-3.5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">
                    {tier.estimatedHours}h
                  </span>
                  <StatusPill status={tier.status} />
                </div>
                <h3 className="text-sm font-semibold">{tier.title}</h3>
                <p className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {tier.chapterRange}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {tier.focus}
                </p>
                <p className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  {tier.relevanceSummary}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Projects & Placement Assessments */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div
            className="space-y-4 rounded-xl border p-5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-base font-semibold">
                Ten Portfolio Projects (PRJ-0..9 · {ECOSYSTEM_TOTALS.projectsHours}h)
              </h2>
            </div>
            <div className="space-y-2">
              {CURRICULUM_PROJECTS.map((prj) => (
                <div
                  key={prj.id}
                  className="flex items-start justify-between gap-3 rounded border p-2.5 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div>
                    <div className="font-semibold">
                      {prj.id}: {prj.title}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{prj.deliverableSummary}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {prj.estimatedHours}h
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            className="space-y-4 rounded-xl border p-5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-base font-semibold">
                Placement Readiness Gates (PA-1..3 · {ECOSYSTEM_TOTALS.assessmentsHours}h)
              </h2>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Pacing-agnostic unassisted exams enforcing both &ge; 75/100 overall and
              non-compensable critical-competency floors.
            </p>
            <div className="space-y-3">
              {PLACEMENT_ASSESSMENTS.map((pa) => (
                <div
                  key={pa.id}
                  className="space-y-1.5 rounded border p-3 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{pa.title}</span>
                    <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {pa.durationHours}h
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{pa.formatSummary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pa.criticalFloors.map((floor) => (
                      <span
                        key={floor}
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        {floor}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
