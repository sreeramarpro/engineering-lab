'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Download, Loader2 } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';

interface DirectInstallButtonProps {
  kind: 'book' | 'pack';
  itemId: string;
  firstChapterId?: string;
  variant?: 'compact' | 'full';
}

export function DirectInstallButton({
  kind,
  itemId,
  firstChapterId,
  variant = 'full',
}: DirectInstallButtonProps) {
  const {
    libraryHydrated,
    isBookInstalled,
    installedPacks,
    installBook,
    installPack,
    busyBookIds,
    busyPackIds,
  } = useLibrary();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const installed =
    kind === 'book'
      ? isBookInstalled(itemId)
      : installedPacks.some((p) => p.packId === itemId);
  const busy =
    kind === 'book'
      ? busyBookIds.includes(itemId)
      : busyPackIds.includes(itemId);

  const handleInstall = async () => {
    setErrorMsg(null);
    const res =
      kind === 'book'
        ? await installBook(itemId)
        : await installPack(itemId);
    if (!res.ok) {
      setErrorMsg(res.error.message);
    }
  };

  if (variant === 'compact') {
    if (installed) {
      return (
        <Link
          href={firstChapterId ? `/lessons/${firstChapterId}` : '/library'}
          className="inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
          style={{
            borderColor: 'var(--status-success)',
            color: 'var(--status-success)',
          }}
        >
          <Check className="h-3 w-3" aria-hidden="true" />
          <span>Installed</span>
        </Link>
      );
    }
    return (
      <button
        type="button"
        disabled={!libraryHydrated || busy}
        onClick={() => void handleInstall()}
        className="inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[11px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{
          backgroundColor: 'var(--btn-primary-bg)',
          color: 'var(--btn-primary-fg)',
        }}
      >
        {busy ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-3 w-3" aria-hidden="true" />
        )}
        <span>{busy ? 'Installing…' : 'Install'}</span>
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {installed ? (
        <div className="space-y-2">
          <div
            className="flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold"
            style={{
              borderColor: 'var(--status-success)',
              backgroundColor: 'var(--status-success-bg)',
              color: 'var(--status-success)',
            }}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Installed in Local Bookshelf</span>
          </div>
          <Link
            href={firstChapterId ? `/lessons/${firstChapterId}` : '/library'}
            className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            <span>{firstChapterId ? 'Open First Chapter' : 'Open Bookshelf'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <button
          type="button"
          disabled={!libraryHydrated || busy}
          onClick={() => void handleInstall()}
          className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {busy
              ? 'Installing to Bookshelf…'
              : kind === 'pack'
                ? 'Install Pack Directly'
                : 'Install Book Directly'}
          </span>
        </button>
      )}
      {errorMsg && (
        <p role="alert" className="text-xs" style={{ color: 'var(--status-error)' }}>
          {errorMsg}
        </p>
      )}
    </div>
  );
}
