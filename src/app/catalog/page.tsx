import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Code2, Cpu, Layers, Package, Terminal } from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { CatalogSearchBar } from '@/components/catalog/CatalogSearchBar';
import { DirectInstallButton } from '@/components/catalog/DirectInstallButton';
import { defaultPublicCatalog, formatBytes } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Engineering Lab — Public Curriculum Catalog & Portable Engineering Books',
  description:
    'Discover text-first, interactive engineering books and curriculum packs. Inspect chapters, learning outcomes, and SHA-256 verified ZIP downloads for offline study in Engineering Lab.',
  openGraph: {
    title: 'Engineering Lab — Public Curriculum Catalog',
    description:
      'Text-first, interactive engineering curriculum distributed as portable, offline ZIP packages.',
    type: 'website',
  },
  alternates: {
    canonical: '/catalog',
  },
};

export default function PublicCatalogHomePage() {
  const packs = defaultPublicCatalog.getDiscoverablePacks();
  const books = defaultPublicCatalog.getPublishedBooks();
  const upcomingBooks = defaultPublicCatalog.getUpcomingBooks();
  const totalHours = Math.round(books.reduce((s, b) => s + b.estimatedHours, 0) * 10) / 10;
  const totalChapters = books.reduce((s, b) => s + b.chapterCount, 0);

  return (
    <PublicCatalogShell activeNav="overview">
      <div className="space-y-14">
        {/* 1. Hero Section */}
        <section className="space-y-6 border-b pb-10" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="space-y-3">
            <div
              className="inline-flex items-center gap-2 rounded border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>Public Distribution Catalog · Schema v{defaultPublicCatalog.getManifestMetadata().schemaVersion}</span>
            </div>
            <h1 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Structured, Portable Engineering Curriculum for Technical Independence
            </h1>
            <p className="max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Engineering Lab combines technical textbook depth, interactive systems visualizations, and hands-on programming laboratories in portable offline ZIP packages—no user accounts, no cloud lock-in, and no video filler.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/catalog/packs"
              className="inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              Explore Curriculum Packs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/catalog/books"
              className="inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Browse {books.length} Individual Books
            </Link>
            <Link
              href="/curriculum"
              className="inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              Full 10-Pack Curriculum &amp; 6 Career Roles
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Factual Catalog Metrics */}
          <div
            className="grid divide-y rounded-lg border sm:grid-cols-4 sm:divide-x sm:divide-y-0"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="p-4">
              <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Published Packs
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold">{packs.length}</div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Standalone Books
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold">{books.length}</div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Structured Chapters
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold">{totalChapters}</div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Curriculum Scope
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold">~{totalHours}h</div>
            </div>
          </div>
        </section>

        {/* Global Catalog Search */}
        <CatalogSearchBar />

        {/* 3. Featured Curriculum Packs */}
        <section aria-labelledby="featured-packs-heading" className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 id="featured-packs-heading" className="text-xl font-semibold tracking-tight">
              Featured Curriculum Packs
            </h2>
            <Link
              href="/catalog/packs"
              className="font-mono text-xs underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              View all packs ({packs.length}) →
            </Link>
          </div>

          <div className="space-y-4">
            {packs.length === 0 ? (
              <div
                className="rounded-lg border p-6 text-sm"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                No curriculum packs are marked <code className="font-mono">published</code> yet. Existing Phase 1 packages are currently in <code className="font-mono">draft</code> status pending human pedagogical verification. Open your local{' '}
                <Link href="/library" className="underline" style={{ color: 'var(--text-primary)' }}>
                  Bookshelf
                </Link>{' '}
                to install bundled study drafts or import local `.zip` packages.
              </div>
            ) : packs.map((pack) => {
              const membership = defaultPublicCatalog.getPackMembershipByLifecycle(pack.id);
              const isPublishedPack = pack.publicationStatus === 'published';
              return (
              <article
                key={pack.id}
                className="rounded-lg border p-6"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      <Package className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="rounded border px-1.5 py-0.5 uppercase" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                        {isPublishedPack ? `${pack.publicationStatus} · v${pack.version}` : 'Expanding Learning Path'}
                      </span>
                      <span>·</span>
                      <span>{membership.available.length} released</span>
                      {membership.inDevelopment.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{membership.inDevelopment.length} local study draft</span>
                        </>
                      )}
                      {membership.upcoming.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{membership.upcoming.length} upcoming</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold tracking-tight">
                      <Link href={`/catalog/packs/${pack.id}`} className="underline-offset-4 hover:underline">
                        {pack.title}
                      </Link>
                    </h3>
                    <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {pack.shortDescription}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Intended learner:</strong>{' '}
                      {pack.intendedAudience}
                    </p>
                    <ul className="flex flex-wrap gap-1.5 pt-1" aria-label={`Books in ${pack.title}`}>
                      {membership.available.map((b) => (
                        <li key={b.id}>
                          <Link
                            href={`/catalog/books/${b.id}`}
                            className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] transition-colors hover:bg-[var(--bg-elevated)]"
                            style={{ borderColor: 'var(--status-success)', color: 'var(--text-primary)' }}
                          >
                            <span>{b.shortTitle}</span>
                            <span style={{ color: 'var(--status-success)' }}>· Released</span>
                          </Link>
                        </li>
                      ))}
                      {membership.inDevelopment.map((b) => (
                        <li key={b.id}>
                          <span
                            className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px]"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                          >
                            <span>{b.shortTitle}</span>
                            <span>· Re-releasing</span>
                          </span>
                        </li>
                      ))}
                      {membership.upcoming.map((b) => (
                        <li key={b.id}>
                          <Link
                            href={`/catalog/books/${b.id}`}
                            className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] transition-colors hover:bg-[var(--bg-elevated)]"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                          >
                            <span>{b.shortTitle}</span>
                            <span>· Upcoming</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2">
                    <Link
                      href={`/catalog/packs/${pack.id}`}
                      className="inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      Explore Learning Path
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        </section>

        {/* 4. Featured Individual Books */}
        <section
          data-tour-id="catalog-featured-books"
          aria-labelledby="featured-books-heading"
          className="space-y-4"
        >
          <div className="flex items-baseline justify-between">
            <h2 id="featured-books-heading" className="text-xl font-semibold tracking-tight">
              Published Standalone Books
            </h2>
            <Link
              href="/catalog/books"
              className="font-mono text-xs underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Browse &amp; filter books ({books.length}) →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {books.length === 0 ? (
              <div
                className="col-span-full rounded-lg border p-6 text-sm"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                No standalone books have completed human pedagogical sign-off for public distribution yet.
              </div>
            ) : books.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between space-y-4 rounded-lg border p-5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    <Link href={`/catalog/subjects/${book.subjectId}`} className="uppercase underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
                      {book.subjectTitle}
                    </Link>
                    <span>v{book.version}</span>
                  </div>
                  <h3 className="text-base font-semibold">
                    <Link href={`/catalog/books/${book.id}`} className="underline-offset-4 hover:underline">
                      {book.title}
                    </Link>
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {book.shortDescription}
                  </p>
                  {book.includedInPackIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {book.includedInPackIds.map((pid) => {
                        const parentPack = defaultPublicCatalog.getDiscoverablePackById(pid);
                        return (
                          <Link
                            key={pid}
                            href={`/catalog/packs/${pid}`}
                            className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] transition-colors hover:bg-[var(--bg-elevated)]"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                          >
                            <Package className="h-3 w-3" aria-hidden="true" />
                            <span>{parentPack?.title ?? pid}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      {book.chapterCount} ch
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      ~{book.estimatedHours}h
                    </span>
                    <span>{formatBytes(book.packageArtifact.sizeBytes)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/catalog/books/${book.id}`}
                      className="font-mono text-xs font-semibold underline-offset-4 hover:underline"
                    >
                      Syllabus &amp; Checksum →
                    </Link>
                    {book.packageArtifact.downloadAvailable && (
                      <DirectInstallButton
                        kind="book"
                        itemId={book.id}
                        firstChapterId={book.chapters[0]?.id}
                        variant="compact"
                      />
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 5. Upcoming Books */}
        {upcomingBooks.length > 0 && (
          <section aria-labelledby="upcoming-books-heading" className="space-y-4">
            <div className="space-y-1">
              <h2 id="upcoming-books-heading" className="text-xl font-semibold tracking-tight">
                Upcoming Books
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Planned roadmap subjects. Not yet available for download or installation.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {upcomingBooks.map((book) => (
                <article
                  key={book.id}
                  className="flex flex-col justify-between space-y-3 rounded-lg border p-5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="uppercase" style={{ color: 'var(--text-secondary)' }}>
                        {book.subjectTitle}
                      </span>
                      <span
                        className="rounded border px-1.5 py-0.5 uppercase"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {book.includedInPackIds.length === 0 ? 'Standalone · Upcoming' : 'Upcoming'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold">
                      <Link href={`/catalog/books/${book.id}`} className="underline-offset-4 hover:underline">
                        {book.title}
                      </Link>
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {book.shortDescription}
                    </p>
                    {book.estimatedHours > 0 && (
                      <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                        ~{book.estimatedHours}h
                        {book.proposedChapters?.length ? ` · ${book.proposedChapters.length} planned chapters` : ''}
                      </div>
                    )}
                  </div>
                  <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <Link
                      href={`/catalog/books/${book.id}`}
                      className="font-mono text-xs underline-offset-4 hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Planned details →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 6. How the Platform Works */}
        <section aria-labelledby="architecture-heading" className="grid gap-4 rounded-lg border p-6 md:grid-cols-3" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
              <Package className="h-4 w-4" aria-hidden="true" />
              <span>1. The Catalog</span>
            </div>
            <h3 className="text-sm font-semibold">Open Discovery &amp; Verified Checksums</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Browse full chapter lists, prerequisites, and SHA-256 checksums before downloading portable `.zip` curriculum archives.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
              <Code2 className="h-4 w-4" aria-hidden="true" />
              <span>2. The Package</span>
            </div>
            <h3 className="text-sm font-semibold">Declarative, Versioned ZIP Archives</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Books and packs are self-contained JSON + SVG/asset bundles validated strictly against path traversal and arbitrary script execution.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
              <Terminal className="h-4 w-4" aria-hidden="true" />
              <span>3. Your Local Workstation</span>
            </div>
            <h3 className="text-sm font-semibold">Offline Reader &amp; Local Progress</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Import packages into IndexedDB inside Engineering Lab, study offline with Pyodide, and keep progress strictly on your own machine.
            </p>
          </div>
        </section>

        {/* 9. Bottom Call To Action */}
        <section
          className="flex flex-col items-start justify-between gap-4 rounded-lg border p-6 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-xs uppercase" style={{ color: 'var(--text-secondary)' }}>
              <Cpu className="h-4 w-4" aria-hidden="true" />
              <span>Ready to Begin?</span>
            </div>
            <h2 className="text-lg font-semibold">Install a book directly or open your local library</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {packs.some((p) => p.id === 'programming-foundations') ? (
              <Link
                href="/catalog/packs/programming-foundations"
                className="rounded-md px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                View Programming Foundations Pack
              </Link>
            ) : (
              <Link
                href="/library"
                className="rounded-md px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                Open Python in Local Bookshelf
              </Link>
            )}
            <Link
              href="/catalog/books"
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              Browse Catalog Books
            </Link>
          </div>
        </section>
      </div>
    </PublicCatalogShell>
  );
}
