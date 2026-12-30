import path from 'node:path';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  FlaskConical,
  FolderKanban,
  ListChecks,
  Package,
} from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { DownloadPackageCard } from '@/components/catalog/DownloadPackageCard';
import { defaultPublicCatalog } from '@/lib/catalog';
import { inspectDistributedArtifact } from '@/lib/catalog/serverArtifacts';

export function generateStaticParams() {
  return [
    ...defaultPublicCatalog.getPublishedBooks(),
    ...defaultPublicCatalog.getInDevelopmentBooks(),
    ...defaultPublicCatalog.getUpcomingBooks(),
  ].map((b) => ({ bookId: b.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookId: string }>;
}): Promise<Metadata> {
  const { bookId } = await params;
  const book = defaultPublicCatalog.getCatalogBookById(bookId);
  if (!book) {
    return { title: 'Book Not Found — Engineering Lab' };
  }
  return {
    title:
      book.publicationStatus === 'proposed'
        ? `${book.title} (Upcoming) — Engineering Lab Catalog`
        : book.publicationStatus !== 'published'
          ? `${book.title} (Preview) — Engineering Lab Catalog`
          : `${book.title} (v${book.version}) — Engineering Lab Catalog`,
    description: book.shortDescription,
    openGraph: {
      title: book.title,
      description: book.shortDescription,
      type: 'article',
    },
    alternates: {
      canonical: `/catalog/books/${book.id}`,
    },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  const book = defaultPublicCatalog.getCatalogBookById(bookId);
  if (!book) {
    notFound();
  }

  if (book.publicationStatus !== 'published') {
    const isInDevelopment =
      book.publicationStatus === 'draft' || book.publicationStatus === 'reviewed';
    const parentPacks = book.includedInPackIds
      .map((pid) => defaultPublicCatalog.getDiscoverablePackById(pid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    return (
      <PublicCatalogShell activeNav="books">
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/catalog/books"
              className="inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Catalog Books
            </Link>
            {parentPacks.length > 0 ? (
              parentPacks.map((pack) => (
                <Link
                  key={pack.id}
                  href={`/catalog/packs/${pack.id}`}
                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pack: {pack.title}</span>
                </Link>
              ))
            ) : (
              <span
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                Standalone Book
              </span>
            )}
          </div>

          <header className="space-y-3 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="uppercase">{book.subjectTitle}</span>
              <span>·</span>
              <span
                className="rounded border px-2 py-0.5 text-[11px] font-semibold uppercase"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                {isInDevelopment ? 'Re-releasing via Pack' : 'Upcoming / In Development'}
              </span>
              <span>·</span>
              <span className="capitalize">{book.difficulty}</span>
              {book.estimatedHours > 0 && (
                <>
                  <span>·</span>
                  <span>~{book.estimatedHours}h</span>
                </>
              )}
              {book.proposedModules && book.proposedModules.length > 0 && (
                <>
                  <span>·</span>
                  <span>{book.proposedModules.length} modules</span>
                </>
              )}
              {(book.proposedChapters?.length || book.chapters.length) > 0 && (
                <>
                  <span>·</span>
                  <span>
                    {book.proposedChapters?.length || book.chapters.length}{' '}
                    {isInDevelopment ? 'chapters' : 'planned chapters'}
                  </span>
                </>
              )}
              {book.proposedCapstone && (
                <>
                  <span>·</span>
                  <span>1 planned capstone</span>
                </>
              )}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{book.title}</h1>
            <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {book.detailedDescription || book.shortDescription}
            </p>
          </header>

          {/* Non-installable Status Notice */}
          <section
            aria-labelledby="upcoming-status-heading"
            className="space-y-2.5 rounded-lg border p-5"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <h2 id="upcoming-status-heading" className="text-sm font-semibold">
              {book.planningStatusTitle ??
                (isInDevelopment
                  ? 'Re-releasing Preview — Pending Pack Release'
                  : 'Blueprint Preview — Not Yet Available for Installation')}
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {book.planningStatusDescription ? (
                book.planningStatusDescription
              ) : isInDevelopment ? (
                <>
                  This Book is currently in <code className="font-mono">{book.publicationStatus}</code>{' '}
                  status pending final review and pack release. Its syllabus, learning outcomes, and
                  chapter outline are available for preview below, while installation and ZIP downloads
                  remain disabled.
                </>
              ) : (
                <>
                  This Book is currently in <code className="font-mono">proposed</code> lifecycle status.
                  Its academic blueprint, learning outcomes, and chapter outline are published for
                  inspection, while interactive lessons, exercises, and installable packages are still in
                  development.
                </>
              )}
            </p>
          </section>

          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-8">
              {/* Purpose & Target Learner */}
              {(book.purpose || book.intendedAudience) && (
                <section className="grid gap-4 sm:grid-cols-2">
                  {book.purpose && (
                    <div
                      className="space-y-1.5 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <h2
                        className="font-mono text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Educational Purpose
                      </h2>
                      <p className="text-sm leading-relaxed">{book.purpose}</p>
                    </div>
                  )}
                  <div
                    className="space-y-1.5 rounded-lg border p-4"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    <h2
                      className="font-mono text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Target Learner
                    </h2>
                    <p className="text-sm leading-relaxed">{book.intendedAudience}</p>
                  </div>
                </section>
              )}

              {/* Learning Outcomes */}
              {book.learningOutcomes.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                    <h2 className="text-lg font-semibold">Learning Outcomes</h2>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {book.learningOutcomes.map((lo) => (
                      <li
                        key={lo.id}
                        className="flex items-start gap-2.5 rounded-md border p-3"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                      >
                        <span
                          className="mt-0.5 shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                        >
                          {lo.bloomLevel}
                        </span>
                        <span>{lo.statement}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Topic Coverage */}
              {book.topicCoverage && book.topicCoverage.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Topic Coverage</h2>
                  <ul
                    className="list-disc space-y-1.5 rounded-lg border py-4 pr-4 pl-8 text-sm"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {book.topicCoverage.map((topic, idx) => (
                      <li key={idx}>{topic}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Full Modular Academic Roadmap (when proposedModules is present) */}
              {book.proposedModules && book.proposedModules.length > 0 && book.proposedChapters ? (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-semibold">
                      Academic Roadmap ({book.proposedModules.length} Modules · {book.proposedChapters.length} Chapters)
                    </h2>
                    <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Planned progression · Not yet available
                    </span>
                  </div>
                  <div className="space-y-4">
                    {(() => {
                      const chapterById = new Map(book.proposedChapters.map((c, idx) => [c.id, { ...c, num: idx + 1 }]));
                      return book.proposedModules.map((mod) => (
                        <div
                          key={mod.id}
                          className="overflow-hidden rounded-lg border"
                          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                        >
                          <div
                            className="space-y-2 border-b p-4"
                            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <h3 className="text-sm font-semibold">{mod.title}</h3>
                              <span
                                className="inline-flex items-center gap-1 font-mono text-xs"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                ~{mod.estimatedHours}h · {mod.chapterIds.length} chapters
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              {mod.overview}
                            </p>
                            {mod.mainConcepts.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {mod.mainConcepts.map((mc) => (
                                  <span
                                    key={mc}
                                    className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                                    style={{
                                      borderColor: 'var(--border-strong)',
                                      backgroundColor: 'var(--bg-surface)',
                                      color: 'var(--text-primary)',
                                    }}
                                  >
                                    {mc}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                            {mod.chapterIds.map((cid) => {
                              const ch = chapterById.get(cid);
                              if (!ch) return null;
                              return (
                                <div key={ch.id} className="space-y-1.5 p-4">
                                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <div className="flex items-baseline gap-2.5">
                                      <span
                                        className="font-mono text-xs font-semibold"
                                        style={{ color: 'var(--text-secondary)' }}
                                      >
                                        {String(ch.num).padStart(2, '0')}
                                      </span>
                                      <h4 className="text-sm font-semibold">{ch.title}</h4>
                                    </div>
                                    <span
                                      className="inline-flex items-center gap-1 font-mono text-xs"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      <Clock className="h-3 w-3" aria-hidden="true" />
                                      ~{ch.estimatedHours}h
                                    </span>
                                  </div>
                                  <p className="pl-6 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                    {ch.description}
                                  </p>
                                  {ch.concepts && ch.concepts.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pl-6 pt-0.5">
                                      {ch.concepts.map((concept) => (
                                        <span
                                          key={concept}
                                          className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                                          style={{
                                            borderColor: 'var(--border-subtle)',
                                            backgroundColor: 'var(--bg-elevated)',
                                            color: 'var(--text-secondary)',
                                          }}
                                        >
                                          {concept}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {ch.practicalApplication && (
                                    <p className="pl-6 text-xs" style={{ color: 'var(--text-primary)' }}>
                                      <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                                        Planned Practical:{' '}
                                      </span>
                                      {ch.practicalApplication}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </section>
              ) : (
                book.proposedChapters && book.proposedChapters.length > 0 ? (
                  <section className="space-y-3">
                    <h2 className="text-lg font-semibold">
                      Proposed Chapter Outline ({book.proposedChapters.length})
                    </h2>
                    <div
                      className="divide-y rounded-lg border"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      {book.proposedChapters.map((ch, idx) => (
                        <div key={ch.id} className="space-y-1.5 p-4">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span
                                className="font-mono text-xs font-semibold"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <h3 className="text-sm font-semibold">{ch.title}</h3>
                            </div>
                            <span
                              className="inline-flex items-center gap-1 font-mono text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              ~{ch.estimatedHours}h
                            </span>
                          </div>
                          <p className="pl-6 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {ch.description}
                          </p>
                          {ch.concepts && ch.concepts.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pl-6 pt-1">
                              {ch.concepts.map((concept) => (
                                <span
                                  key={concept}
                                  className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                                  style={{
                                    borderColor: 'var(--border-subtle)',
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  {concept}
                                </span>
                              ))}
                            </div>
                          )}
                          {ch.practicalApplication && (
                            <p className="pl-6 text-xs" style={{ color: 'var(--text-primary)' }}>
                              <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                                Practical:{' '}
                              </span>
                              {ch.practicalApplication}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                ) : (
                  book.chapters.length > 0 && (
                    <section className="space-y-3">
                      <h2 className="text-lg font-semibold">
                        Chapter Outline ({book.chapters.length})
                      </h2>
                      <div
                        className="divide-y rounded-lg border"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                      >
                        {book.chapters.map((ch) => (
                          <div key={ch.id} className="space-y-1.5 p-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2.5">
                                <span
                                  className="font-mono text-xs font-semibold"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {String(ch.order).padStart(2, '0')}
                                </span>
                                <h3 className="text-sm font-semibold">{ch.title}</h3>
                              </div>
                              <span
                                className="inline-flex items-center gap-1 font-mono text-xs"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                ~{Math.round((ch.estimatedMinutes / 60) * 10) / 10}h
                              </span>
                            </div>
                            <p className="pl-6 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                              {ch.shortDescription}
                            </p>
                            {ch.keywords.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pl-6 pt-1">
                                {ch.keywords.slice(0, 6).map((kw) => (
                                  <span
                                    key={kw}
                                    className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                                    style={{
                                      borderColor: 'var(--border-subtle)',
                                      backgroundColor: 'var(--bg-elevated)',
                                      color: 'var(--text-secondary)',
                                    }}
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )
                )
              )}

              {/* Planned Capstone Preview */}
              {book.proposedCapstone && (
                <section
                  aria-labelledby="planned-capstone-heading"
                  className="space-y-3 rounded-lg border p-5"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FolderKanban className="h-4 w-4" aria-hidden="true" />
                      <h2 id="planned-capstone-heading" className="text-base font-semibold">
                        Capstone Preview: {book.proposedCapstone.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span
                        className="rounded border px-1.5 py-0.5 text-[10px] uppercase"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Planned · Not Yet Available
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        ~{book.proposedCapstone.estimatedHours}h
                      </span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {book.proposedCapstone.summary}
                  </p>
                  <div className="space-y-1.5">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Planned Subsystems & Integrations
                    </div>
                    <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {book.proposedCapstone.plannedIntegrations.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {/* Practical Learning & Assessment */}
              {((book.practicalLearningApproach?.length ?? 0) > 0 ||
                (book.assessmentApproach?.length ?? 0) > 0) && (
                <section className="grid gap-4 sm:grid-cols-2">
                  {book.practicalLearningApproach && book.practicalLearningApproach.length > 0 && (
                    <div
                      className="space-y-2 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Planned Practical Learning</span>
                      </div>
                      <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {book.practicalLearningApproach.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {book.assessmentApproach && book.assessmentApproach.length > 0 && (
                    <div
                      className="space-y-2 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Planned Assessment Direction</span>
                      </div>
                      <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {book.assessmentApproach.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {/* Scope Boundaries */}
              {book.scopeBoundaries && (
                <section className="grid gap-4 sm:grid-cols-2">
                  <div
                    className="space-y-2 rounded-lg border p-4"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      In Scope for This Book
                    </h2>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {book.scopeBoundaries.inScope.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div
                    className="space-y-2 rounded-lg border p-4"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Covered Elsewhere / Out of Scope
                    </h2>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {book.scopeBoundaries.outOfScope.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}
            </div>

            {/* Sidebar: Prerequisites, Competencies, Project Relationship */}
            <aside className="space-y-4">
              <div
                className="space-y-3 rounded-lg border p-5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Book Specifications
                </h2>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Status</dt>
                    <dd className="font-mono font-semibold">
                      {isInDevelopment ? 'Re-releasing (Pending)' : 'Upcoming (Proposed)'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Pack Membership</dt>
                    <dd className="font-mono">
                      {book.includedInPackIds.length > 0 ? `${book.includedInPackIds.length} Pack(s)` : 'Standalone (None)'}
                    </dd>
                  </div>
                  {book.proposedModules && book.proposedModules.length > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Modules</dt>
                      <dd className="font-mono">{book.proposedModules.length} modules</dd>
                    </div>
                  )}
                  {book.proposedChapters && book.proposedChapters.length > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Chapters</dt>
                      <dd className="font-mono">{book.proposedChapters.length} chapters</dd>
                    </div>
                  )}
                  {book.proposedCapstone && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Capstone</dt>
                      <dd className="font-mono">1 planned (~{book.proposedCapstone.estimatedHours}h)</dd>
                    </div>
                  )}
                  {book.estimatedHours > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-secondary)' }}>Estimated Study</dt>
                      <dd className="font-mono font-semibold">~{book.estimatedHours} hours</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Difficulty</dt>
                    <dd className="font-mono capitalize">{book.difficulty}</dd>
                  </div>
                  {book.prerequisites.length > 0 && (
                    <div className="space-y-1 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                      <dt style={{ color: 'var(--text-secondary)' }}>Prerequisites</dt>
                      <dd className="flex flex-wrap gap-1">
                        {book.prerequisites.map((pre) => (
                          <code
                            key={pre}
                            className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                          >
                            {pre}
                          </code>
                        ))}
                      </dd>
                    </div>
                  )}
                  {book.difficultyProgression && (
                    <div className="space-y-1 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                      <dt style={{ color: 'var(--text-secondary)' }}>Difficulty Progression</dt>
                      <dd className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {book.difficultyProgression}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {book.supportedCompetencies && book.supportedCompetencies.length > 0 && (
                <div
                  className="space-y-2.5 rounded-lg border p-5"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Supported Competencies
                  </h2>
                  <ul className="space-y-2 text-xs">
                    {book.supportedCompetencies.map((comp) => (
                      <li key={comp.id} className="space-y-1">
                        <code className="font-mono text-[11px] font-semibold">{comp.id}</code>
                        <p style={{ color: 'var(--text-secondary)' }}>{comp.description}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(book.projectRelationship || book.projects.length > 0) && (
                <div
                  className="space-y-2.5 rounded-lg border p-5"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pack Project Relationship</span>
                  </div>
                  {book.projects.map((proj) => (
                    <div key={proj.id} className="text-xs font-semibold">
                      {proj.title}
                      {proj.milestoneCount ? ` (${proj.milestoneCount} milestones)` : ''}
                    </div>
                  ))}
                  {book.projectRelationship && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {book.projectRelationship}
                    </p>
                  )}
                </div>
              )}

              <Link
                href="/catalog"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                Browse Available Catalog
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </div>
      </PublicCatalogShell>
    );
  }

  const allBooks = defaultPublicCatalog.getPublishedBooks();
  const booksById = new Map(allBooks.map((b) => [b.id, b]));
  const packsContainingBook = defaultPublicCatalog.getPacksForBook(book.id);

  const publicDir = path.join(process.cwd(), 'public');
  const artifactCheck = inspectDistributedArtifact(publicDir, book.packageArtifact);

  return (
    <PublicCatalogShell activeNav="books">
      <div className="space-y-8">
        <div>
          <Link
            href="/catalog/books"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Published Books
          </Link>
        </div>

        <header className="space-y-3 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <Link
              href={`/catalog/subjects/${book.subjectId}`}
              className="uppercase underline-offset-4 hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              {book.subjectTitle}
            </Link>
            <span>·</span>
            <span>v{book.version}</span>
            <span>·</span>
            <span className="capitalize">{book.difficulty}</span>
            <span>·</span>
            <span>{book.chapterCount} Chapters · ~{book.estimatedHours}h</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{book.title}</h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {book.detailedDescription}
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            {/* Intended Audience & Prerequisites */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div
                className="space-y-1.5 rounded-lg border p-4"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Intended Audience
                </h2>
                <p className="text-sm leading-relaxed">{book.intendedAudience}</p>
              </div>
              <div
                className="space-y-1.5 rounded-lg border p-4"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Prerequisites
                </h2>
                {book.prerequisites.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    No prerequisite Engineering Lab books required to start.
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {book.prerequisites.map((preId) => {
                      const preBook = booksById.get(preId);
                      return (
                        <li key={preId}>
                          {preBook ? (
                            <Link href={`/catalog/books/${preBook.id}`} className="underline underline-offset-4">
                              {preBook.title}
                            </Link>
                          ) : (
                            <span>{preId}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            {/* Structure Summary: Exercises, Experiments, Assessments, Glossary */}
            <section
              aria-label="Instructional structure breakdown"
              className="grid grid-cols-2 divide-y rounded-lg border sm:grid-cols-4 sm:divide-x sm:divide-y-0"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Practice</span>
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">{book.practicalExercisesCount}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Guided exercises
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Experiments</span>
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">{book.interactiveExperimentsCount}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Interactive labs
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Assessment</span>
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">{book.assessmentQuestionsCount}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Checks &amp; challenges
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Glossary</span>
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">{book.glossaryTermsCount}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Technical definitions
                </div>
              </div>
            </section>

            {/* Learning Outcomes */}
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Learning Outcomes</h2>
              <ul className="space-y-2 text-sm">
                {book.learningOutcomes.map((lo) => (
                  <li
                    key={lo.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded border px-3.5 py-2.5"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    <span>{lo.statement}</span>
                    <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      {lo.bloomLevel}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Complete Chapter Syllabus */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Complete Chapter Breakdown ({book.chapters.length})</h2>
              <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                {book.chapters.map((ch) => (
                  <div key={ch.id} className="space-y-1.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          {String(ch.order).padStart(2, '0')}
                        </span>
                        <h3 className="text-sm font-semibold">{ch.title}</h3>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Week {ch.week} · {ch.estimatedMinutes}m
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {ch.shortDescription}
                    </p>
                    <div className="flex flex-wrap gap-3 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      <span>Lab: {ch.experimentTitle} ({ch.experimentRuntime})</span>
                      <span>·</span>
                      <span>{ch.practiceCount} practice</span>
                      <span>·</span>
                      <span>{ch.assessmentQuestionCount} assessment items</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Projects & Capstones */}
            {book.projects.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4" aria-hidden="true" />
                  <h2 className="text-lg font-semibold">Projects &amp; Capstones</h2>
                </div>
                <div className="space-y-3">
                  {book.projects.map((p) => (
                    <div
                      key={p.id}
                      className="space-y-1 rounded-lg border p-4"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <h3 className="text-sm font-semibold">{p.title}</h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {p.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Included in Packs */}
            {packsContainingBook.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Included in Curriculum Packs</h2>
                <div className="grid gap-3">
                  {packsContainingBook.map((pack) => (
                    <Link
                      key={pack.id}
                      href={`/catalog/packs/${pack.id}`}
                      className="flex items-center justify-between gap-4 rounded-lg border p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          <Package className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pack v{pack.version} · {pack.totalBooks} books</span>
                        </div>
                        <div className="text-sm font-semibold">{pack.title}</div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="lg:sticky lg:top-20 lg:self-start">
            <DownloadPackageCard
              kind="book"
              itemId={book.id}
              firstChapterId={book.chapters[0]?.id}
              title={book.title}
              version={book.version}
              lastUpdated={book.lastUpdated}
              artifact={book.packageArtifact}
              artifactAvailableOnDisk={artifactCheck.status === 'AVAILABLE'}
              compatibility={book.compatibility}
              technicalVerification={book.technicalVerification}
              pedagogicalVerification={book.pedagogicalVerification}
              curriculumLifecycleStatus={book.curriculumLifecycleStatus}
            />
          </div>
        </div>
      </div>
    </PublicCatalogShell>
  );
}
