'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { OperationStatusKind, StartupReadinessSummary } from '@/lib/loading/loadingState';

const STATUS_LABEL_DEFAULTS: Record<OperationStatusKind, string> = {
  idle: 'Ready',
  loading: 'Loading…',
  initializing: 'Initializing…',
  validating: 'Validating…',
  installing: 'Installing…',
  executing: 'Executing…',
  saving: 'Saving…',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export function OperationStatusPill({
  status,
  label,
}: {
  status: OperationStatusKind;
  label?: string;
}) {
  const text = label ?? STATUS_LABEL_DEFAULTS[status];
  const isBusy =
    status === 'loading' ||
    status === 'initializing' ||
    status === 'validating' ||
    status === 'installing' ||
    status === 'executing' ||
    status === 'saving';

  const borderColor =
    status === 'failed'
      ? 'var(--status-error)'
      : status === 'completed'
        ? 'var(--status-success)'
        : isBusy
          ? 'var(--border-strong)'
          : 'var(--border-subtle)';

  const textColor =
    status === 'failed'
      ? 'var(--status-error)'
      : status === 'completed'
        ? 'var(--status-success)'
        : isBusy
          ? 'var(--text-primary)'
          : 'var(--text-secondary)';

  const bgColor =
    status === 'failed'
      ? 'var(--status-error-bg)'
      : status === 'completed'
        ? 'var(--status-success-bg)'
        : isBusy
          ? 'var(--bg-elevated)'
          : 'var(--bg-surface)';

  return (
    <span
      role="status"
      aria-live="polite"
      data-operation-status={status}
      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium"
      style={{
        borderColor,
        color: textColor,
        backgroundColor: bgColor,
      }}
    >
      {isBusy ? (
        <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
      ) : status === 'completed' ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : status === 'failed' ? (
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : status === 'cancelled' ? (
        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <CircleDashed className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{text}</span>
    </span>
  );
}

export function StartupLoadingScreen({
  summary,
  onRetry,
  onContinueLimited,
}: {
  summary: StartupReadinessSummary;
  onRetry?: () => void;
  onContinueLimited?: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Engineering Lab startup status"
      aria-busy={!summary.ready && !summary.hasBlockingError}
      className="flex min-h-dvh flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <div
        className="w-full max-w-md space-y-6 rounded-lg border p-6"
        style={{
          borderColor: summary.hasBlockingError ? 'var(--status-error)' : 'var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-fg)',
            }}
          >
            EL
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight">Engineering Lab</div>
            <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Local Engineering Workstation
            </div>
          </div>
        </div>

        <div className="space-y-1.5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            {summary.hasBlockingError ? (
              <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--status-error)' }} aria-hidden="true" />
            ) : (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            )}
            <span>{summary.headline}</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {summary.detail}
          </p>
        </div>

        <ul className="space-y-2 border-t pt-4 font-mono text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
          {summary.steps.map((st) => (
            <li key={st.id} className="flex items-center gap-2">
              {st.state === 'done' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
              ) : st.state === 'failed' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--status-error)' }} aria-hidden="true" />
              ) : st.state === 'active' ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <CircleDashed className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              )}
              <span
                style={{
                  color:
                    st.state === 'failed'
                      ? 'var(--status-error)'
                      : st.state === 'done'
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                }}
              >
                {st.label}
              </span>
            </li>
          ))}
        </ul>

        {summary.hasBlockingError && (
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex flex-wrap gap-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-fg)',
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Local Initialization
                </button>
              )}
              {onContinueLimited && (
                <button
                  type="button"
                  onClick={onContinueLimited}
                  className="rounded-md border px-3 py-2 text-xs font-medium hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Continue Without IndexedDB
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              <Link href="/settings" className="underline hover:text-[var(--text-primary)]">
                Open Data Backup (/settings)
              </Link>
              <Link href="/catalog" className="underline hover:text-[var(--text-primary)]">
                Browse Public Catalog (/catalog)
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function BookshelfSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading bookshelf entries">
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-center"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="el-skeleton h-3 w-40 rounded" />
            <div className="el-skeleton h-5 w-64 rounded" />
            <div className="el-skeleton h-3 w-full max-w-md rounded" />
          </div>
          <div className="el-skeleton h-8 w-28 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function LessonSkeleton() {
  return (
    <div
      className="mx-auto max-w-4xl space-y-8 py-4"
      role="status"
      aria-busy="true"
      aria-label="Loading lesson content"
    >
      <div className="space-y-3 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="el-skeleton h-3 w-44 rounded" />
        <div className="el-skeleton h-8 w-3/4 rounded" />
        <div className="el-skeleton h-4 w-full max-w-2xl rounded" />
        <div className="el-skeleton h-4 w-2/3 max-w-xl rounded" />
      </div>
      <div className="space-y-4">
        <div className="el-skeleton h-6 w-48 rounded" />
        <div className="el-skeleton h-28 w-full rounded-lg" />
        <div className="el-skeleton h-24 w-full rounded-lg" />
      </div>
    </div>
  );
}
