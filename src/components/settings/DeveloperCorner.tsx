'use client';

import React, { useRef, useState } from 'react';
import {
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Lightbulb,
  Mail,
  X,
  ZoomIn,
} from 'lucide-react';

const DEVELOPER_EMAIL = 'sreeramarpro@gmail.com';
const GITHUB_REPO_URL = 'https://github.com/sreeramarpro/engineering-lab';
const GITHUB_ISSUES_URL = 'https://github.com/sreeramarpro/engineering-lab/issues';
const INSTAGRAM_URL = 'https://www.instagram.com/sreeeeerammmmmx/';

function GitHubIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function DeveloperCorner() {
  const qrDialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = DEVELOPER_EMAIL;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="developer-corner"
      aria-labelledby="developer-corner-heading"
      className="space-y-6 border-b pb-8"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="space-y-1.5">
        <div
          className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Developer Corner</span>
        </div>
        <h2 id="developer-corner-heading" className="text-lg font-semibold">
          Fund my pocket money twin
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Engineering Lab is free to use. If you&apos;ve found it useful and feel like supporting
          its development, you can fund my pocket money. Absolutely no pressure.
        </p>
      </div>

      {/* QR on the left + Mail, Git, Instagram, Idea on the side */}
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
        {/* Optional UPI QR */}
        <div
          className="flex flex-col items-center space-y-2.5 rounded-lg border p-4"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <button
            type="button"
            onClick={() => qrDialogRef.current?.showModal()}
            aria-label="Enlarge UPI QR code"
            className="group relative overflow-hidden rounded-md border p-1 transition-opacity hover:opacity-95 focus-visible:outline-2"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: '#000000',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact uncropped uploaded QR JPEG */}
            <img
              src="/images/upi-qr.jpg"
              alt="UPI QR code for optional Engineering Lab pocket money support"
              className="h-44 w-44 object-contain sm:h-48 sm:w-48"
            />
            <span
              className="mt-1 flex items-center justify-center gap-1 font-mono text-[10px]"
              style={{ color: '#d4d4d8' }}
            >
              <ZoomIn className="h-3 w-3" aria-hidden="true" />
              Click to enlarge
            </span>
          </button>
          <p className="text-center font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Scan with any supported UPI app.
          </p>
          <p className="max-w-[210px] text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            Every little contribution helps keep this project alive. Thanks, twin.
          </p>
        </div>

        {/* Contact, Socials & Ideas */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold">Contact &amp; Links</h3>
          <div className="space-y-2">
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <a
                href={`mailto:${DEVELOPER_EMAIL}`}
                aria-label={`Email developer at ${DEVELOPER_EMAIL}`}
                className="inline-flex items-center gap-2 font-mono font-medium underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{DEVELOPER_EMAIL}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                aria-label="Copy developer email address"
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Engineering Lab on GitHub (opens in new tab)"
              className="flex items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <GitHubIcon />
                <span>Engineering Lab on GitHub</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            </a>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Find me on Instagram (opens in new tab)"
              className="flex items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <InstagramIcon />
                <span>Find me on Instagram</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  (cuz why not)
                </span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            </a>

            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Have an idea? Tell me on GitHub Issues (opens in new tab)"
              className="flex items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Found a bug? Have an idea? Tell me.</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Enlarged QR Modal */}
      <dialog ref={qrDialogRef} aria-labelledby="upi-qr-modal-title">
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-4">
            <h3 id="upi-qr-modal-title" className="text-sm font-semibold">
              Scan with any supported UPI app
            </h3>
            <button
              type="button"
              autoFocus
              onClick={() => qrDialogRef.current?.close()}
              aria-label="Close enlarged QR code"
              className="rounded border p-1"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex justify-center rounded-md p-2" style={{ backgroundColor: '#000000' }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact uncropped uploaded QR JPEG */}
            <img
              src="/images/upi-qr.jpg"
              alt="Enlarged UPI QR code for optional Engineering Lab pocket money support"
              className="max-h-[70vh] w-auto max-w-full object-contain"
            />
          </div>
          <p className="text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            Every little contribution helps keep this project alive. Thanks, twin.
          </p>
        </div>
      </dialog>
    </section>
  );
}
