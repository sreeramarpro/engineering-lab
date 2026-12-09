'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Copy, Download, HardDrive, ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatBytes } from '@/lib/catalog';
import type { CatalogCompatibility, PackageArtifactRef } from '@/types/catalog';
import type { ContentLifecycleStatus } from '@/types/package';

interface DownloadPackageCardProps {
  title: string;
  version: string;
  lastUpdated: string;
  artifact: PackageArtifactRef;
  artifactAvailableOnDisk: boolean;
  compatibility: CatalogCompatibility;
  technicalVerification: 'passed' | 'failed';
  pedagogicalVerification: 'pending_human_review' | 'verified';
  curriculumLifecycleStatus: ContentLifecycleStatus;
}

export function DownloadPackageCard({
  title,
  version,
  lastUpdated,
  artifact,
  artifactAvailableOnDisk,
  compatibility,
  technicalVerification,
  pedagogicalVerification,
  curriculumLifecycleStatus,
}: DownloadPackageCardProps) {
  const [copied, setCopied] = useState(false);

  const canDownload = artifact.downloadAvailable && artifactAvailableOnDisk;

  const copyChecksum = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(artifact.sha256);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = artifact.sha256;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // Clipboard unavailable in restricted contexts
      }
    }
  };

  return (
    <aside
      aria-label={`Download ${title}`}
      className="space-y-4 rounded-lg border p-5"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="space-y-1">
        <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
          Portable ZIP Distribution
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Download Package</h2>
          <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
            v{version} · {formatBytes(artifact.sizeBytes)}
          </span>
        </div>
      </div>

      {canDownload ? (
        <a
          href={artifact.downloadPath}
          download={artifact.fileName}
          className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download {artifact.fileName}</span>
        </a>
      ) : (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border px-3 py-2.5 text-xs"
          style={{
            borderColor: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Download archive ({artifact.fileName}) is currently unavailable in the distribution directory. Run <code className="font-mono">npm run build:catalog</code> to regenerate artifacts.
          </span>
        </div>
      )}

      {/* Honest Verification Distinction */}
      <div
        className="space-y-2 rounded-md border p-3 text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span style={{ color: 'var(--text-secondary)' }}>Technical Schema &amp; Code Checks</span>
          <span
            className="inline-flex items-center gap-1 font-mono font-medium"
            style={{
              color:
                technicalVerification === 'passed'
                  ? 'var(--status-success)'
                  : 'var(--status-error)',
            }}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {technicalVerification === 'passed' ? 'Passed' : 'Failed'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span style={{ color: 'var(--text-secondary)' }}>Pedagogical Review</span>
          <span
            className="inline-flex items-center gap-1 font-mono font-medium"
            style={{
              color:
                pedagogicalVerification === 'verified'
                  ? 'var(--status-success)'
                  : 'var(--text-primary)',
            }}
          >
            {pedagogicalVerification === 'verified' ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {pedagogicalVerification === 'verified'
              ? 'Verified'
              : `Pending Review (${curriculumLifecycleStatus})`}
          </span>
        </div>
      </div>

      {/* SHA-256 & Compatibility Metadata */}
      <dl className="space-y-2.5 text-xs">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            SHA-256 Checksum
          </dt>
          <dd className="mt-1 flex items-start justify-between gap-2 rounded border p-2 font-mono text-[11px]" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
            <span className="break-all select-all">{artifact.sha256}</span>
            <button
              type="button"
              onClick={() => void copyChecksum()}
              aria-label={copied ? 'SHA-256 checksum copied' : 'Copy SHA-256 checksum'}
              className="inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-1 hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
                  <span className="text-[10px]" style={{ color: 'var(--status-success)' }}>Copied</span>
                </>
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </dd>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
          <div>
            <dt style={{ color: 'var(--text-secondary)' }}>Schema</dt>
            <dd>v{compatibility.packageSchemaVersion}</dd>
          </div>
          <div>
            <dt style={{ color: 'var(--text-secondary)' }}>Min App Version</dt>
            <dd>v{compatibility.minAppVersion}</dd>
          </div>
          <div>
            <dt style={{ color: 'var(--text-secondary)' }}>Offline Ready</dt>
            <dd>{compatibility.offlineSupported ? 'Yes (100%)' : 'No'}</dd>
          </div>
          <div>
            <dt style={{ color: 'var(--text-secondary)' }}>Last Updated</dt>
            <dd>{new Date(lastUpdated).toISOString().slice(0, 10)}</dd>
          </div>
        </div>
      </dl>

      <div
        className="border-t pt-3 text-xs leading-relaxed"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
      >
        <div className="flex items-start gap-2">
          <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            After downloading, open{' '}
            <Link href="/library" className="font-medium underline" style={{ color: 'var(--text-primary)' }}>
              My Bookshelf (/library)
            </Link>{' '}
            and drop this ZIP file to install locally.
          </span>
        </div>
      </div>
    </aside>
  );
}
