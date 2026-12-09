import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Compass, Layers, Package } from 'lucide-react';
import { ThemeToggle } from '@/components/shell/ThemeToggle';

interface PublicCatalogShellProps {
  children: React.ReactNode;
  activeNav?: 'overview' | 'packs' | 'books' | 'subjects';
}

export function PublicCatalogShell({
  children,
  activeNav = 'overview',
}: PublicCatalogShellProps) {
  const navItems = [
    { id: 'overview', label: 'Overview', href: '/catalog', icon: Compass },
    { id: 'packs', label: 'Packs', href: '/catalog/packs', icon: Package },
    { id: 'books', label: 'Books', href: '/catalog/books', icon: BookOpen },
    {
      id: 'subjects',
      label: 'Subjects',
      href: '/catalog#subjects',
      icon: Layers,
    },
  ] as const;

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <a
        href="#catalog-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:border focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold"
        style={{
          backgroundColor: 'var(--btn-primary-bg)',
          color: 'var(--btn-primary-fg)',
          borderColor: 'var(--border-strong)',
        }}
      >
        Skip to catalog content
      </a>

      <header
        className="sticky top-0 z-30 border-b"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/catalog"
              className="flex items-center gap-2.5 rounded-md py-1 pr-2 transition-opacity hover:opacity-85"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded border font-mono text-xs font-bold"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                EL
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight">Engineering Lab</div>
                <div
                  className="font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Curriculum Catalog
                </div>
              </div>
            </Link>

            <nav aria-label="Public catalog navigation" className="flex flex-wrap items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{
                      borderColor: active ? 'var(--border-strong)' : 'transparent',
                      backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/library"
              className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <span>Local Bookshelf</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="catalog-main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer
        className="border-t"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-6 text-xs sm:flex-row sm:items-center sm:px-6" style={{ color: 'var(--text-secondary)' }}>
          <div className="space-y-1">
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Engineering Lab — Portable Curriculum Distribution
            </div>
            <p>
              Static catalog metadata &amp; offline ZIP packages. Learner progress remains strictly local on your device.
            </p>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4 font-mono">
            <Link href="/catalog/packs" className="underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
              Packs
            </Link>
            <Link href="/catalog/books" className="underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
              Books
            </Link>
            <Link href="/catalog#how-to-import" className="underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
              Import Guide
            </Link>
            <Link href="/library" className="underline-offset-4 hover:underline" style={{ color: 'var(--text-primary)' }}>
              Open Local App
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
