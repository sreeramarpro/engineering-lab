import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, FolderKanban, Layers, Package } from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { DownloadPackageCard } from '@/components/catalog/DownloadPackageCard';
import { defaultPublicCatalog } from '@/lib/catalog';
import { inspectDistributedArtifact } from '@/lib/catalog/serverArtifacts';
import { BUILTIN_COMPETENCIES_RAW } from '../../../../../content/generated/projects';
import type { PackManifest } from '@/types/package';

export function generateStaticParams() {
  const seen = new Set<string>();
  const all = [
    ...defaultPublicCatalog.getPublishedPacks(),
    ...defaultPublicCatalog.getDiscoverablePacks(),
  ].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return all.map((p) => ({ packId: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ packId: string }>;
}): Promise<Metadata> {
  const { packId } = await params;
  const pack = defaultPublicCatalog.getDiscoverablePackById(packId);
  if (!pack) {
    return { title: 'Pack Not Found — Engineering Lab' };
  }
  return {
    title:
      pack.publicationStatus === 'published'
        ? `${pack.title} (v${pack.version}) — Engineering Lab Catalog`
        : `${pack.title} (Expanding Path) — Engineering Lab Catalog`,
    description: pack.shortDescription,
    openGraph: {
      title: pack.title,
      description: pack.shortDescription,
      type: 'article',
    },
    alternates: {
      canonical: `/catalog/packs/${pack.id}`,
    },
  };
}

export default async function PackDetailPage({
  params,
}: {
  params: Promise<{ packId: string }>;
}) {
  const { packId } = await params;
  const pack = defaultPublicCatalog.getDiscoverablePackById(packId);
  if (!pack) {
    notFound();
  }

  const membership = defaultPublicCatalog.getPackMembershipByLifecycle(pack.id);
  const isPublishedPack = pack.publicationStatus === 'published';
  const publicDir = path.join(process.cwd(), 'public');
  const artifactCheck = inspectDistributedArtifact(publicDir, pack.packageArtifact);

  const canonicalPackPath = path.join(process.cwd(), 'content/packs', pack.id, 'pack.json');
  const canonicalPack: PackManifest | null = fs.existsSync(canonicalPackPath)
    ? (JSON.parse(fs.readFileSync(canonicalPackPath, 'utf8')) as PackManifest)
    : null;
  const packCompetencies = canonicalPack?.competencyIds
    ? BUILTIN_COMPETENCIES_RAW.filter((c) => canonicalPack.competencyIds?.includes(c.id))
    : [];

  return (
    <PublicCatalogShell activeNav="packs">
      <div className="space-y-8">
        <div>
          <Link
            href="/catalog/packs"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Curriculum Packs
          </Link>
        </div>

        <header className="space-y-3 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
            <Package className="h-4 w-4" aria-hidden="true" />
            <span
              className="rounded border px-2 py-0.5 text-[11px] font-semibold uppercase"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              {isPublishedPack ? `${pack.publicationStatus} PACK` : 'Actively Expanding Path'}
            </span>
            <span>·</span>
            <span>v{pack.version}</span>
            <span>·</span>
            <span className="capitalize">{pack.difficulty}</span>
            <span>·</span>
            <span>
              {membership.available.length} Released · {membership.upcoming.length} Upcoming
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{pack.title}</h1>
          {pack.subtitle && (
            <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {pack.subtitle}
            </div>
          )}
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {pack.detailedDescription}
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            {/* Purpose, Audience & Prerequisites */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 rounded-lg border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Educational Purpose
                </h2>
                <p className="text-sm leading-relaxed">{pack.educationalPurpose}</p>
              </div>
              <div className="space-y-1.5 rounded-lg border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Intended Audience
                </h2>
                <p className="text-sm leading-relaxed">{pack.intendedAudience}</p>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Prerequisites</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {pack.prerequisites.map((pre, i) => (
                  <li key={i}>{pre}</li>
                ))}
              </ul>
            </section>

            {!isPublishedPack && (
              <section
                aria-labelledby="pack-expansion-heading"
                className="space-y-2 rounded-lg border p-5"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <h2 id="pack-expansion-heading" className="text-sm font-semibold">
                  This learning path is actively expanding
                </h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Released books in this path are complete and ready to install today. Planned
                  subjects are listed below as upcoming extensions and will become installable as
                  they are completed and released.
                </p>
              </section>
            )}

            {/* Included Learning Path */}
            <section className="space-y-5">
              <h2 className="text-lg font-semibold">
                Included Learning Path ({membership.available.length + membership.inDevelopment.length + membership.upcoming.length})
              </h2>

              {/* Available / Released */}
              {membership.available.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Available Now
                  </h3>
                  <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                    {membership.available.map((book) => (
                      <Link
                        key={book.id}
                        href={`/catalog/books/${book.id}`}
                        className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            <span
                              className="rounded border px-1.5 py-0.5 uppercase"
                              style={{
                                borderColor: 'var(--status-success)',
                                backgroundColor: 'var(--status-success-bg)',
                                color: 'var(--status-success)',
                              }}
                            >
                              Released
                            </span>
                            <span>{book.subjectTitle}</span>
                            <span>·</span>
                            <span>v{book.version}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{book.title}</span>
                          </div>
                          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {book.shortDescription}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <span>{book.chapterCount} ch · ~{book.estimatedHours}h</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Upcoming & Re-releasing Extensions */}
              {(membership.inDevelopment.length > 0 || membership.upcoming.length > 0) && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Upcoming &amp; Re-releasing Extensions
                  </h3>
                  <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                    {membership.inDevelopment.map((book) => (
                      <Link
                        key={book.id}
                        href={`/catalog/books/${book.id}`}
                        className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            <span
                              className="rounded border px-1.5 py-0.5 uppercase"
                              style={{
                                borderColor: 'var(--border-strong)',
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              Re-releasing via Pack
                            </span>
                            <span>{book.subjectTitle}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{book.title}</span>
                          </div>
                          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {book.shortDescription}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <span>
                            {book.chapterCount > 0 ? `${book.chapterCount} ch · ` : ''}
                            {book.estimatedHours > 0 ? `~${book.estimatedHours}h · ` : ''}
                            Pending pack release
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </Link>
                    ))}
                    {membership.upcoming.map((book) => (
                      <Link
                        key={book.id}
                        href={`/catalog/books/${book.id}`}
                        className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            <span
                              className="rounded border px-1.5 py-0.5 uppercase"
                              style={{
                                borderColor: 'var(--border-strong)',
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              Upcoming
                            </span>
                            <span>{book.subjectTitle}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{book.title}</span>
                          </div>
                          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {book.shortDescription}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <span>
                            {book.proposedChapters?.length
                              ? `${book.proposedChapters.length} ch · `
                              : ''}
                            {book.estimatedHours > 0 ? `~${book.estimatedHours}h · ` : ''}
                            Planned details
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Learning Outcomes */}
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Core Learning Outcomes</h2>
              <ul className="space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {pack.learningOutcomes.map((lo, idx) => (
                  <li key={idx}>• {lo}</li>
                ))}
              </ul>
            </section>

            {/* Suggested Weekly Sequence */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-lg font-semibold">
                  Suggested Learning Sequence ({pack.estimatedWeeks} Weeks)
                </h2>
              </div>
              {pack.extendedPacingNote && (
                <p
                  className="rounded-md border px-3.5 py-2.5 text-xs leading-relaxed"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>Pacing &amp; Extended Track:</strong>{' '}
                  {pack.extendedPacingNote}
                </p>
              )}
              <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                {pack.learningSequence.map((wk) => (
                  <div key={wk.week} className="flex flex-wrap items-start justify-between gap-2 p-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{wk.title}</span>
                        {wk.availability && (
                          <span
                            className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                            style={
                              wk.availability === 'released'
                                ? {
                                    borderColor: 'var(--status-success)',
                                    backgroundColor: 'var(--status-success-bg)',
                                    color: 'var(--status-success)',
                                  }
                                : {
                                    borderColor: 'var(--border-strong)',
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--text-secondary)',
                                  }
                            }
                          >
                            {wk.availability === 'released'
                              ? 'Available'
                              : wk.availability === 'in-development'
                                ? 'Re-releasing'
                                : 'Upcoming'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {wk.focus}
                      </p>
                      {wk.note && (
                        <p className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {wk.note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {wk.chapterCount > 0
                        ? `${wk.chapterCount} chapters`
                        : wk.availability === 'upcoming'
                          ? 'Planned Book'
                          : wk.availability === 'in-development'
                            ? 'Re-releasing Book'
                            : 'Book Capstone'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Practical Projects */}
            {pack.practicalProjects.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4" aria-hidden="true" />
                  <h2 className="text-lg font-semibold">Practical Projects &amp; Problem Banks</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {pack.practicalProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="space-y-1.5 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        <Layers className="h-3 w-3" aria-hidden="true" />
                        {proj.milestoneCount
                          ? `${proj.milestoneCount} Milestones`
                          : `${proj.problemCount ?? 0} Coding Drills`}
                      </div>
                      <h3 className="text-sm font-semibold">{proj.title}</h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {proj.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {packCompetencies.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Target Competencies</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {packCompetencies.map((comp) => (
                    <div
                      key={comp.id}
                      className="space-y-1 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        {comp.domain}
                      </div>
                      <h3 className="text-sm font-semibold">{comp.name}</h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {comp.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {canonicalPack?.environmentRequirements && canonicalPack.environmentRequirements.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Environment &amp; Tooling</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {canonicalPack.environmentRequirements.map((env) => (
                    <div
                      key={env.name}
                      className="space-y-1 rounded-lg border p-3.5 text-xs"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span>{env.name} {env.version ? `(${env.version})` : ''}</span>
                        <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          {env.required ? 'Required' : 'Recommended'}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)' }}>{env.purpose}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="lg:sticky lg:top-20 lg:self-start">
            {pack.packageArtifact.downloadAvailable ? (
              <DownloadPackageCard
                kind="pack"
                itemId={pack.id}
                title={pack.title}
                version={pack.version}
                lastUpdated={pack.lastUpdated}
                artifact={pack.packageArtifact}
                artifactAvailableOnDisk={artifactCheck.status === 'AVAILABLE'}
                compatibility={pack.compatibility}
                technicalVerification={pack.technicalVerification}
                pedagogicalVerification={pack.pedagogicalVerification}
                curriculumLifecycleStatus={pack.curriculumLifecycleStatus}
              />
            ) : (
              <aside
                aria-label="Pack installation status"
                className="space-y-4 rounded-lg border p-5"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="space-y-1">
                  <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Expanding Pack
                  </div>
                  <h2 className="text-base font-semibold">Install Released Books Individually</h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Because this learning path is still expanding and includes upcoming subjects, a
                  combined pack ZIP is not offered as a complete download yet. You can install
                  released books individually today.
                </p>
                <dl
                  className="space-y-1.5 rounded-md border p-3 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  {(pack.releasedHours ?? 0) > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Released Books</dt>
                      <dd className="font-mono font-semibold">~{pack.releasedHours}h</dd>
                    </div>
                  )}
                  {(pack.releasedProjectHours ?? 0) > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Book Capstones</dt>
                      <dd className="font-mono font-semibold">~{pack.releasedProjectHours}h</dd>
                    </div>
                  )}
                  {(pack.expandingHours ?? 0) > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Expanding (Approx.)</dt>
                      <dd className="font-mono font-semibold">~{pack.expandingHours}h</dd>
                    </div>
                  )}
                  <div
                    className="flex justify-between gap-2 border-t pt-1.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <dt style={{ color: 'var(--text-secondary)' }}>Projected Total</dt>
                    <dd className="font-mono font-semibold">
                      ~{pack.estimatedTotalHours}h · {pack.estimatedWeeks}w
                    </dd>
                  </div>
                </dl>
                <div className="space-y-2 pt-1">
                  {membership.available.map((book) => (
                    <Link
                      key={book.id}
                      href={`/catalog/books/${book.id}`}
                      className="flex w-full items-center justify-between rounded-md px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      <span>{book.shortTitle}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}
                  <Link
                    href="/library"
                    className="flex w-full items-center justify-between rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>Open Local Bookshelf</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </aside>
            )}
          </div>
        </div>
      </div>
    </PublicCatalogShell>
  );
}
