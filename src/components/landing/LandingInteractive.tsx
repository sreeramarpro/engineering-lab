'use client';

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Menu,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { FaqItem } from '@/components/landing/LandingData';
import {
  readOnboardingAcknowledged,
  writeOnboardingAcknowledged,
} from '@/lib/onboarding/acknowledgement';

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#certification-lab', label: 'Certifications' },
  { href: '#data-protection', label: 'Data safety' },
  { href: '#faq', label: 'FAQ' },
] as const;

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileMenuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-sm"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md border font-mono text-xs font-bold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            EL
          </span>
          <span
            className="font-sans text-base font-bold tracking-[-0.03em] sm:text-lg"
            style={{ color: 'var(--text-primary)' }}
          >
            Engineering Lab
          </span>
        </Link>

        <nav aria-label="Primary sections" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-medium transition-colors hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/dashboard"
            className="hidden min-h-9 items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:inline-flex"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            <span>Open Lab</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={mobileMenuId}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id={mobileMenuId}
          aria-label="Mobile sections"
          className="border-t px-4 py-3 lg:hidden"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <ul className="grid gap-1 sm:grid-cols-2">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-10 items-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t pt-3 sm:hidden" style={{ borderColor: 'var(--border-subtle)' }}>
            <Link
              href="/dashboard"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <span>Open Engineering Lab</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function DataSafetyWarningBlock() {
  const [checkedStorage, setCheckedStorage] = useState(false);
  const [checkedBackup, setCheckedBackup] = useState(false);
  const [manualAck, setManualAck] = useState(false);
  const storageCheckId = useId();
  const backupCheckId = useId();

  const persistedAck = useSyncExternalStore(
    () => () => {},
    () => readOnboardingAcknowledged(),
    () => false
  );
  const acknowledged = manualAck || persistedAck;
  const canAcknowledge = checkedStorage && checkedBackup;

  const handleAcknowledge = () => {
    if (!canAcknowledge) return;
    writeOnboardingAcknowledged();
    setManualAck(true);
  };

  return (
    <div
      role="region"
      aria-labelledby="clear-data-warning-heading"
      className="rounded-lg border-2 p-5 sm:p-6"
      style={{
        borderColor: 'var(--status-warning)',
        backgroundColor: 'var(--status-warning-bg)',
      }}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--status-warning)' }}>
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Before you clear your browser data</span>
          </div>
          <h3 id="clear-data-warning-heading" className="text-lg font-semibold tracking-tight sm:text-xl">
            Clearing site storage erases your local workspace
          </h3>
          <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-primary)' }}>
            Progress, notes, drafts, installed books, and multi-file projects live in this browser
            profile—not in a cloud account. Export JSON backups in{' '}
            <Link href="/settings" className="underline">
              /settings
            </Link>{' '}
            and copy multi-file project code separately.
          </p>
        </div>

        <div
          className="shrink-0 rounded-md border p-4 lg:w-80"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {acknowledged ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--status-success)' }}>
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Local storage rules acknowledged</span>
              </div>
              <Link
                href="/library"
                className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <span>Open Bookshelf</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>First-time confirmation</span>
              </div>
              <div className="space-y-2 text-xs">
                <label htmlFor={storageCheckId} className="flex cursor-pointer items-start gap-2">
                  <input
                    id={storageCheckId}
                    type="checkbox"
                    checked={checkedStorage}
                    onChange={(e) => setCheckedStorage(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-current"
                  />
                  <span>My progress &amp; code are local to this browser profile (no cloud sync).</span>
                </label>
                <label htmlFor={backupCheckId} className="flex cursor-pointer items-start gap-2">
                  <input
                    id={backupCheckId}
                    type="checkbox"
                    checked={checkedBackup}
                    onChange={(e) => setCheckedBackup(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-current"
                  />
                  <span>I will avoid clearing site data or using incognito for real work.</span>
                </label>
              </div>
              <button
                type="button"
                disabled={!canAcknowledge}
                onClick={handleAcknowledge}
                className="inline-flex min-h-9 w-full items-center justify-center rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                Acknowledge local-first rules
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div
      className="divide-y rounded-lg border"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      {items.map((item, index) => (
        <details
          key={item.id}
          open={index === 0}
          className="landing-faq-item"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm font-semibold transition-colors hover:bg-[var(--bg-elevated)]">
            <ChevronDown
              className="landing-faq-chevron h-4 w-4 shrink-0"
              aria-hidden="true"
              style={{ color: 'var(--text-secondary)' }}
            />
            <span style={{ color: 'var(--text-primary)' }}>{item.question}</span>
          </summary>
          <div
            className="px-4 pb-4 pl-11 text-xs leading-relaxed sm:text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
