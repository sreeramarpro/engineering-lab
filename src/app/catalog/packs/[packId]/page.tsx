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

export function generateStaticParams() {
  return defaultPublicCatalog.getPublishedPacks().map((p) => ({ packId: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ packId: string }>;
}): Promise<Metadata> {
  const { packId } = await params;
  const pack = defaultPublicCatalog.getPublishedPackById(packId);
  if (!pack) {
    return { title: 'Pack Not Found — Engineering Lab' };
  }
  return {
    title: `${pack.title} (v${pack.version}) — Engineering Lab Catalog`,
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
  const pack = defaultPublicCatalog.getPublishedPackById(packId);
  if (!pack) {
    notFound();
  }

  const includedBooks = defaultPublicCatalog.getBooksForPack(pack.id);
  const publicDir = path.join(process.cwd(), 'public');
  const artifactCheck = inspectDistributedArtifact(publicDir, pack.packageArtifact);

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
            <span className="uppercase">{pack.publicationStatus} PACK</span>
            <span>·</span>
            <span>v{pack.version}</span>
            <span>·</span>
            <span className="capitalize">{pack.difficulty}</span>
            <span>·</span>
            <span>{pack.totalBooks} Books · {pack.totalChapters} Chapters · ~{pack.estimatedTotalHours}h</span>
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

            {/* Included Books */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Included Books ({includedBooks.length})</h2>
              <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                {includedBooks.map((book, idx) => (
                  <Link
                    key={book.id}
                    href={`/catalog/books/${book.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                        <span>·</span>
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
              <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                {pack.learningSequence.map((wk) => (
                  <div key={wk.week} className="flex flex-wrap items-start justify-between gap-2 p-4">
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold">{wk.title}</div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {wk.focus}
                      </p>
                    </div>
                    <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {wk.chapterCount > 0 ? `${wk.chapterCount} chapters` : 'Capstone Week'}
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
          </div>

          <div className="lg:sticky lg:top-20 lg:self-start">
            <DownloadPackageCard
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
          </div>
        </div>
      </div>
    </PublicCatalogShell>
  );
}
