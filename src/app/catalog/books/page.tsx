import React from 'react';
import type { Metadata } from 'next';
import { BookOpen } from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { BookCatalogBrowser } from '@/components/catalog/BookCatalogBrowser';

export const metadata: Metadata = {
  title: 'Books — Engineering Lab Public Catalog',
  description:
    'Browse individual published engineering books across Programming, Operating Systems, Version Control, Computer Networking, and Computer Science.',
  alternates: {
    canonical: '/catalog/books',
  },
};

export default function CatalogBooksPage() {
  return (
    <PublicCatalogShell activeNav="books">
      <div className="space-y-6">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Standalone Book Catalog</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Discover Individual Books
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Install books individually or through packs. Books appearing in multiple packs are stored once in the catalog without duplication.
          </p>
        </header>

        <BookCatalogBrowser />
      </div>
    </PublicCatalogShell>
  );
}
