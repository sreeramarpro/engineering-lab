'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Layers, Package, Search, X } from 'lucide-react';
import { defaultPublicCatalog } from '@/lib/catalog';

const SUGGESTED_QUERIES = ['Python 3.14', 'WSL2', 'Git DAG', 'TCP', 'Big-O', 'pytest'];

export function CatalogSearchBar() {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return defaultPublicCatalog.searchCatalog(query);
  }, [query]);

  return (
    <section aria-label="Search public catalog" className="space-y-3">
      <div
        className="flex items-center gap-2 rounded-lg border px-3.5 py-2.5"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search published packs, books, subjects, technologies, or chapter titles…"
          aria-label="Search published catalog"
          className="w-full bg-transparent text-sm outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear catalog search"
            className="rounded p-1 hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {!query.trim() ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Try searching:
          </span>
          {SUGGESTED_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuery(q)}
              className="rounded border px-2 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {q}
            </button>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div
          className="rounded-lg border p-4 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
          }}
        >
          No published packs, books, or chapters matched &ldquo;{query}&rdquo;. Try browsing{' '}
          <Link href="/catalog/packs" className="underline" style={{ color: 'var(--text-primary)' }}>
            All Packs
          </Link>{' '}
          or{' '}
          <Link href="/catalog/books" className="underline" style={{ color: 'var(--text-primary)' }}>
            All Books
          </Link>
          .
        </div>
      ) : (
        <ul
          className="divide-y rounded-lg border"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {results.map((hit) => (
            <li key={`${hit.kind}:${hit.id}`}>
              <Link
                href={hit.href}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {hit.kind === 'pack' ? (
                      <Package className="h-4 w-4" aria-hidden="true" />
                    ) : hit.kind === 'book' ? (
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{hit.title}</div>
                    <div className="truncate font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {hit.subtitle} · matched in {hit.matchedIn}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
