'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Download, Layers, Package, Search } from 'lucide-react';
import { DirectInstallButton } from '@/components/catalog/DirectInstallButton';
import { defaultPublicCatalog, formatBytes } from '@/lib/catalog';
import type { CatalogSortOption, DurationBucket } from '@/lib/catalog/catalogService';

export function BookCatalogBrowser() {
  const subjects = useMemo(() => defaultPublicCatalog.getPublishedSubjects(), []);
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [duration, setDuration] = useState<DurationBucket>('all');
  const [sort, setSort] = useState<CatalogSortOption>('featured');

  const books = useMemo(
    () =>
      defaultPublicCatalog.getPublishedBooks({
        search,
        subjectId,
        difficulty,
        duration,
        sort,
      }),
    [search, subjectId, difficulty, duration, sort]
  );

  const upcomingBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = defaultPublicCatalog.getUpcomingBooks();
    if (!q) return list;
    return list.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.subjectTitle.toLowerCase().includes(q) ||
        b.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [search]);

  return (
    <div className="space-y-6">
      <div
        className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-5"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
      >
        <label className="block space-y-1 sm:col-span-2 lg:col-span-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Search Books
          </span>
          <div className="flex items-center gap-2 rounded border px-2.5 py-1.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title, chapter, skill…"
              aria-label="Filter books by search"
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Subject
          </span>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Difficulty
          </span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
          >
            <option value="all">All Levels</option>
            <option value="foundational">Foundational</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Duration
          </span>
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value as DurationBucket)}
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
          >
            <option value="all">Any Duration</option>
            <option value="short">Up to 5h</option>
            <option value="medium">5h – 12h</option>
            <option value="long">12h+</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Sort By
          </span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as CatalogSortOption)}
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
          >
            <option value="featured">Featured Order</option>
            <option value="title">Title (A–Z)</option>
            <option value="duration-asc">Duration (Shortest)</option>
            <option value="duration-desc">Duration (Longest)</option>
            <option value="updated">Recently Updated</option>
          </select>
        </label>
      </div>

      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
        Showing {books.length} published curriculum book(s)
      </div>

      {books.length === 0 ? (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
        >
          No published books match your selected filters.{' '}
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSubjectId('all');
              setDifficulty('all');
              setDuration('all');
            }}
            className="underline"
            style={{ color: 'var(--text-primary)' }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
          {books.map((book) => (
            <article key={book.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <Link href={`/catalog/subjects/${book.subjectId}`} className="uppercase underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
                    {book.subjectTitle}
                  </Link>
                  <span>·</span>
                  <span>v{book.version}</span>
                  <span>·</span>
                  <span className="capitalize">{book.difficulty}</span>
                  <span>·</span>
                  <span>
                    {book.pedagogicalVerification === 'verified'
                      ? 'Verified Review'
                      : `Schema Verified (${book.curriculumLifecycleStatus})`}
                  </span>
                </div>

                <h2 className="text-lg font-semibold tracking-tight">
                  <Link href={`/catalog/books/${book.id}`} className="underline-offset-4 hover:underline">
                    {book.title}
                  </Link>
                </h2>

                <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {book.shortDescription}
                </p>

                {book.includedInPackIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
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

                <div className="flex flex-wrap gap-4 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    {book.chapterCount} chapters · {book.practicalExercisesCount} exercises
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    ~{book.estimatedHours}h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {book.packageArtifact.downloadAvailable
                      ? `${formatBytes(book.packageArtifact.sizeBytes)}`
                      : 'Unavailable'}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {book.packageArtifact.downloadAvailable && (
                  <DirectInstallButton
                    kind="book"
                    itemId={book.id}
                    firstChapterId={book.chapters[0]?.id}
                    variant="compact"
                  />
                )}
                <Link
                  href={`/catalog/books/${book.id}`}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Inspect Book
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {upcomingBooks.length > 0 && (
        <section aria-labelledby="upcoming-roadmap-heading" className="space-y-3 border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="space-y-1">
            <h2 id="upcoming-roadmap-heading" className="text-lg font-semibold tracking-tight">
              Upcoming Books
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Planned subjects on the Engineering Lab roadmap. Downloads and installations are not available yet.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {upcomingBooks.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between space-y-3 rounded-lg border p-4"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="space-y-1.5">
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
                  <h3 className="text-sm font-semibold">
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
                <Link
                  href={`/catalog/books/${book.id}`}
                  className="font-mono text-xs underline-offset-4 hover:underline"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Planned details →
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
