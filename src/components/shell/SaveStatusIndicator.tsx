'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Loader2 } from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';

export function SaveStatusIndicator() {
  const { saveStatus, lastSavedAt, saveError, retrySave } = useLearner();

  const formattedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  if (saveStatus === 'error') {
    return (
      <div className="flex items-center gap-1.5" role="status" aria-live="polite">
        <button
          type="button"
          onClick={() => retrySave()}
          title={saveError?.message ?? 'Local persistence failed. Click to retry.'}
          className="inline-flex min-h-[28px] items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors"
          style={{
            borderColor: 'var(--status-error)',
            color: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
          }}
        >
          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Save failed</span>
        </button>
        <Link
          href="/settings"
          className="hidden font-mono text-[11px] underline sm:inline"
          style={{ color: 'var(--text-secondary)' }}
        >
          Backup
        </Link>
      </div>
    );
  }

  if (saveStatus === 'saving') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex min-h-[28px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[11px]"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
        <span>Saving…</span>
      </div>
    );
  }

  return (
    <Link
      href="/settings"
      role="status"
      aria-live="polite"
      title={
        formattedTime
          ? `Saved locally in browser storage at ${formattedTime} (not cloud synced)`
          : 'Saved locally in browser storage (not cloud synced)'
      }
      className="inline-flex min-h-[28px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--border-strong)]"
      style={{
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-secondary)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <Check className="h-3 w-3 shrink-0" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
      <span>Saved locally</span>
    </Link>
  );
}
