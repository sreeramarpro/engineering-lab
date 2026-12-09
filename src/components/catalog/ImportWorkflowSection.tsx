import React from 'react';
import Link from 'next/link';
import { ArrowRight, Download, FolderArchive, ShieldCheck } from 'lucide-react';

const IMPORT_STEPS = [
  { step: 1, title: 'Browse the public catalog', detail: 'Compare packs and individual books, inspect learning outcomes, chapters, and prerequisites.' },
  { step: 2, title: 'Download a `.zip` package', detail: 'Save either a complete multi-book pack ZIP or a standalone book ZIP directly to your computer.' },
  { step: 3, title: 'Verify SHA-256 checksum (optional)', detail: 'Confirm package integrity using `sha256sum` or PowerShell `Get-FileHash` against the listed digest.' },
  { step: 4, title: 'Open Engineering Lab', detail: 'Launch your local Engineering Lab application in any modern desktop browser.' },
  { step: 5, title: 'Visit My Library (Bookshelf)', detail: 'Navigate to `/library` from the workspace sidebar.' },
  { step: 6, title: 'Select Import Pack / Book ZIP', detail: 'Click the import button in the Offline Package Import section.' },
  { step: 7, title: 'Drop or choose the `.zip` file', detail: 'Drag and drop the downloaded archive or pick it locally—nothing is uploaded to a server.' },
  { step: 8, title: 'Review the installation preview', detail: 'Inspect book versions, chapter counts, extracted sizes, and any update conflicts.' },
  { step: 9, title: 'Confirm installation & start learning', detail: 'Your package commits atomically to browser IndexedDB and works completely offline.' },
];

export function ImportWorkflowSection() {
  return (
    <section
      id="how-to-import"
      aria-labelledby="import-guide-heading"
      className="space-y-6 border-t pt-10"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div
            className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <FolderArchive className="h-4 w-4" aria-hidden="true" />
            <span>How Portable Packages Work</span>
          </div>
          <h2 id="import-guide-heading" className="text-2xl font-semibold tracking-tight">
            Installing a Downloaded Package into Engineering Lab
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Curriculum ZIP packages are portable, self-contained educational archives. Learner progress, exercise attempts, notes, and bookmarks stay strictly on the device and browser where you study—downloading packages does not synchronize progress between computers.
          </p>
        </div>

        <Link
          href="/library"
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Open Local Bookshelf Importer
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {IMPORT_STEPS.map((item) => (
          <li
            key={item.step}
            className="space-y-1.5 rounded-lg border p-4"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="font-mono text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              STEP {String(item.step).padStart(2, '0')}
            </div>
            <h3 className="text-sm font-semibold">{item.title}</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {item.detail}
            </p>
          </li>
        ))}
      </ol>

      <div
        className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-semibold">Verify Archive Integrity Locally</div>
            <p style={{ color: 'var(--text-secondary)' }}>
              Before importing a file, compare its SHA-256 checksum against the digest shown on any Pack or Book detail page:
            </p>
            <div className="flex flex-wrap gap-3 pt-1 font-mono text-[11px]">
              <code>Windows: Get-FileHash package.zip -Algorithm SHA256</code>
              <span>·</span>
              <code>Linux/WSL2: sha256sum package.zip</code>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
