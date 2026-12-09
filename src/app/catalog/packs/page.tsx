import React from 'react';
import type { Metadata } from 'next';
import { Package } from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { PackCatalogBrowser } from '@/components/catalog/PackCatalogBrowser';

export const metadata: Metadata = {
  title: 'Curriculum Packs — Engineering Lab Public Catalog',
  description:
    'Browse multi-book Engineering Lab curriculum packs, filter by subject, difficulty, or duration, inspect learning sequences, and download verified ZIP packages.',
  alternates: {
    canonical: '/catalog/packs',
  },
};

export default function CatalogPacksPage() {
  return (
    <PublicCatalogShell activeNav="packs">
      <div className="space-y-6">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <Package className="h-4 w-4" aria-hidden="true" />
            <span>Curriculum Pack Directory</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Discover Curriculum Packs
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Packs bundle coordinated books and weekly sequences into a single portable archive without duplicating shared subjects.
          </p>
        </header>

        <PackCatalogBrowser />
      </div>
    </PublicCatalogShell>
  );
}
