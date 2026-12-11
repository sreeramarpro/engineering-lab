import React from 'react';
import Link from 'next/link';
import { BookOpen, Compass, Layers, Package } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { defaultPublicCatalog } from '@/lib/catalog';

interface PublicCatalogShellProps {
  children: React.ReactNode;
  activeNav?: 'overview' | 'packs' | 'books' | 'subjects';
}

export function PublicCatalogShell({
  children,
  activeNav = 'overview',
}: PublicCatalogShellProps) {
  const navItems = [
    {
      id: 'overview',
      label: 'Overview',
      description: 'Explore the catalog',
      href: '/catalog',
      icon: Compass,
    },
    {
      id: 'packs',
      label: 'Packs',
      description: 'Curated learning sets',
      href: '/catalog/packs',
      icon: Package,
    },
    {
      id: 'books',
      label: 'Books',
      description: 'Browse individual books',
      href: '/catalog/books',
      icon: BookOpen,
    },
    ...(defaultPublicCatalog.getPublishedSubjects().length > 0
      ? [
          {
            id: 'subjects' as const,
            label: 'Subjects',
            description: 'Explore by subject',
            href: '/catalog#subjects',
            icon: Layers,
          },
        ]
      : []),
  ] as const;

  return (
    <AppShell currentCourseLabel="PUBLIC CATALOG">
      <div
        id="catalog-main"
        className="mx-auto w-full max-w-6xl space-y-6"
        style={{ color: 'var(--text-primary)' }}
      >
        <nav
          aria-label="Public catalog sections"
          className={`grid grid-cols-2 overflow-hidden rounded-xl border ${
            navItems.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          }`}
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--border-subtle)',
            gap: '1px',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-24 items-center gap-3 px-4 py-4 transition-colors hover:bg-[var(--bg-hover)] sm:px-5"
                style={{
                  backgroundColor: active ? 'var(--bg-selected)' : 'var(--bg-surface)',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: active ? 'var(--border-strong)' : 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="mt-1 block text-xs">{item.description}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        {children}

        <footer
          className="border-t pt-5"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <div className="flex flex-col justify-between gap-4 text-xs sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Engineering Lab — Portable Curriculum Distribution
              </div>
              <p>
                Static catalog metadata &amp; offline ZIP packages. Learner progress remains
                strictly local on your device.
              </p>
            </div>
            <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4 font-mono">
              <Link
                href="/catalog/packs"
                className="underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                Packs
              </Link>
              <Link
                href="/catalog/books"
                className="underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                Books
              </Link>
              <Link
                href="/catalog#how-to-import"
                className="underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                Import Guide
              </Link>
              <Link
                href="/library"
                className="underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                Open Local App
              </Link>
            </nav>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
