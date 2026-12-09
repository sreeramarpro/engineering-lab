'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Download, Layers, Package, Search } from 'lucide-react';
import { defaultPublicCatalog, formatBytes } from '@/lib/catalog';
import type { CatalogSortOption, DurationBucket } from '@/lib/catalog/catalogService';

export function PackCatalogBrowser() {
  const subjects = useMemo(() => defaultPublicCatalog.getPublishedSubjects(), []);
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [duration, setDuration] = useState<DurationBucket>('all');
  const [sort, setSort] = useState<CatalogSortOption>('featured');

  const packs = useMemo(
    () =>
      defaultPublicCatalog.getPublishedPacks({
        search,
        subjectId,
        difficulty,
        duration,
        sort,
      }),
    [search, subjectId, difficulty, duration, sort]
  );

  const books = useMemo(() => defaultPublicCatalog.getPublishedBooks(), []);
  const booksById = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  return (
    <div className="space-y-6">
      {/* Filters & Sorting Bar */}
      <div
        className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-5"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
      >
        <label className="block space-y-1 sm:col-span-2 lg:col-span-1">
          <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Search Packs
          </span>
          <div className="flex items-center gap-2 rounded border px-2.5 py-1.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title, keyword…"
              aria-label="Filter packs by search"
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
        Showing {packs.length} published curriculum pack(s)
      </div>

      {packs.length === 0 ? (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
        >
          No published packs match your selected filters.{' '}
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
        <div className="space-y-4">
          {packs.map((pack) => (
            <article
              key={pack.id}
              className="rounded-lg border p-6"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="uppercase">{pack.publicationStatus} Pack</span>
                    <span>·</span>
                    <span>v{pack.version}</span>
                    <span>·</span>
                    <span className="capitalize">{pack.difficulty}</span>
                    <span>·</span>
                    <span>{pack.subjectTitles.join(', ')}</span>
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      <Link href={`/catalog/packs/${pack.id}`} className="underline-offset-4 hover:underline">
                        {pack.title}
                      </Link>
                    </h2>
                    {pack.subtitle && (
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        {pack.subtitle}
                      </div>
                    )}
                  </div>

                  <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {pack.shortDescription}
                  </p>

                  <div className="flex flex-wrap gap-4 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      {pack.totalBooks} books · {pack.totalChapters} chapters
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      ~{pack.estimatedTotalHours}h ({pack.estimatedWeeks} weeks)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {pack.packageArtifact.downloadAvailable
                        ? `ZIP (${formatBytes(pack.packageArtifact.sizeBytes)})`
                        : 'Archive unavailable'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pack.bookIds.map((bid) => {
                      const b = booksById.get(bid);
                      return (
                        <Link
                          key={bid}
                          href={`/catalog/books/${bid}`}
                          className="rounded border px-2 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {b?.shortTitle ?? bid}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                  <Link
                    href={`/catalog/packs/${pack.id}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-fg)',
                    }}
                  >
                    Inspect Pack &amp; Download
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
