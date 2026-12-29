import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Library,
  Terminal,
} from 'lucide-react';
import {
  BROWSER_ACTION_ROWS,
  CORE_PILLARS,
  LANDING_FAQ,
  STORAGE_ROWS,
} from '@/components/landing/LandingData';
import {
  DataSafetyWarningBlock,
  FaqAccordion,
  LandingHeader,
} from '@/components/landing/LandingInteractive';
import { CertificationTracksSection } from '@/components/certifications/CertificationTracksSection';
import { CERTIFICATION_LAB_VISION } from '@/data/certificationPreview';

function ImpactBadge({ impact }: { impact: 'Safe' | 'Caution' | 'Destructive' | 'Separate' | 'Temporary' }) {
  const styles: Record<typeof impact, { border: string; bg: string; fg: string }> = {
    Safe: {
      border: 'var(--status-success)',
      bg: 'var(--status-success-bg)',
      fg: 'var(--status-success)',
    },
    Caution: {
      border: 'var(--status-warning)',
      bg: 'var(--status-warning-bg)',
      fg: 'var(--status-warning)',
    },
    Destructive: {
      border: 'var(--status-error)',
      bg: 'var(--status-error-bg)',
      fg: 'var(--status-error)',
    },
    Separate: {
      border: 'var(--border-strong)',
      bg: 'var(--bg-elevated)',
      fg: 'var(--text-primary)',
    },
    Temporary: {
      border: 'var(--status-warning)',
      bg: 'var(--status-warning-bg)',
      fg: 'var(--status-warning)',
    },
  };
  const s = styles[impact];
  return (
    <span
      className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold"
      style={{
        borderColor: s.border,
        backgroundColor: s.bg,
        color: s.fg,
      }}
    >
      {impact}
    </span>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-dvh" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <LandingHeader />

      <main id="main-content" tabIndex={-1} className="outline-none">
        {/* 1. HERO */}
        <section
          id="overview"
          className="border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Local-First Engineering Workstation
              </div>

              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:leading-[1.12]">
                Engineering isn&apos;t learned by watching. It&apos;s learned by understanding and building.
              </h1>

              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border px-3.5 py-2.5 text-xs sm:text-sm"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
                <span>
                  <strong className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    Private &amp; browser-stored:
                  </strong>{' '}
                  Your books, code, and progress autosave locally on this device—no sign-up, cloud database, or tracking.
                </span>
                <a
                  href="#data-protection"
                  className="font-medium underline underline-offset-4 hover:opacity-80"
                  style={{ color: 'var(--text-primary)' }}
                >
                  How storage works
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-fg)',
                  }}
                >
                  <span>Open Engineering Lab</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/library"
                  className="inline-flex min-h-10 items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)] sm:text-sm"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Library className="h-4 w-4" aria-hidden="true" />
                  <span>Bookshelf</span>
                </Link>
                <Link
                  href="/catalog"
                  className="inline-flex min-h-10 items-center px-1.5 py-2 text-xs font-medium underline underline-offset-4 sm:text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Public Catalog
                </Link>
              </div>
            </div>

            {/* Compact Product Preview */}
            <div className="min-w-0 lg:col-span-6">
              <div
                className="overflow-hidden rounded-lg border"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div
                  className="flex items-center justify-between border-b px-4 py-2.5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex items-center gap-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>pyf-01 · Python &amp; Linux Labs</span>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Check className="h-3 w-3" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
                    <span>Saved locally</span>
                  </span>
                </div>

                <div className="space-y-3 p-4">
                  <pre
                    className="max-w-full overflow-x-auto rounded border p-3 font-mono text-xs leading-relaxed"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-code)',
                      color: 'var(--code-text)',
                    }}
                  >
                    <code>{`def inspect_binding(label: str, value: object) -> str:
    return f"{label}: type={type(value).__name__}, id={id(value)}"

print(inspect_binding("port", 8080))`}</code>
                  </pre>
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 font-mono text-[11px]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>stdout &gt; port: type=int, id=...</span>
                    <span>Pyodide 3.12.7 · 350ms autosave</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="border-b py-12"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6">
            <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-baseline sm:justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                How Engineering Lab works
              </h2>
              <p className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                Pack → Book → Chapter → Lesson → Practice → Assessment → Mastery
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_PILLARS.map((item) => (
                <div key={item.title} className="space-y-1.5">
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. CERTIFICATION LAB & CERTIFICATION TRACKS PREVIEW */}
        <section
          id="certification-lab"
          className="border-b py-12"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  {CERTIFICATION_LAB_VISION.eyebrow}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    Introducing {CERTIFICATION_LAB_VISION.title}:
                  </strong>{' '}
                  {CERTIFICATION_LAB_VISION.independenceNote}
                </p>
              </div>
              <Link
                href="/certifications"
                className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs font-semibold underline-offset-4 hover:underline"
                style={{ color: 'var(--text-primary)' }}
              >
                <span>View Certification Lab preview</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <CertificationTracksSection cardHref="/certifications" />
          </div>
        </section>

        {/* 3. YOUR DATA & HOW TO PROTECT IT */}
        <section
          id="data-protection"
          className="border-b py-12"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Your browser is your workspace. Protect it.
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                There is no cloud account or automatic sync. Closing your browser preserves your
                work, but clearing site data or using another device does not.
              </p>
            </div>

            <DataSafetyWarningBlock />

            <div className="grid gap-8 lg:grid-cols-12">
              {/* Storage summary */}
              <div className="space-y-3 lg:col-span-5">
                <h3 className="text-sm font-semibold">Where your data lives</h3>
                <dl
                  className="divide-y rounded-lg border"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  {STORAGE_ROWS.map((row) => (
                    <div key={row.where} className="space-y-1 p-3.5 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                      <dt className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {row.where}
                      </dt>
                      <dd style={{ color: 'var(--text-secondary)' }}>{row.what}</dd>
                      <dd style={{ color: 'var(--text-primary)' }}>{row.backup}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Browser actions table */}
              <div className="space-y-3 lg:col-span-7">
                <h3 className="text-sm font-semibold">What browser actions do</h3>
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="browser-actions-caption"
                  className="landing-table-wrapper rounded-lg border"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <table className="landing-responsive-table text-left text-xs">
                    <caption id="browser-actions-caption" className="sr-only">
                      Impact of browser actions on Engineering Lab local storage
                    </caption>
                    <thead>
                      <tr
                        className="border-b font-mono text-[11px] uppercase tracking-wider"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <th scope="col" className="px-3.5 py-2.5 font-semibold">
                          Action
                        </th>
                        <th scope="col" className="px-3.5 py-2.5 font-semibold">
                          Impact
                        </th>
                        <th scope="col" className="px-3.5 py-2.5 font-semibold">
                          Effect
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                      {BROWSER_ACTION_ROWS.map((row) => (
                        <tr key={row.action} style={{ borderColor: 'var(--border-subtle)' }}>
                          <th scope="row" className="px-3.5 py-2.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {row.action}
                          </th>
                          <td data-label="Impact" className="px-3.5 py-2.5 whitespace-nowrap">
                            <ImpactBadge impact={row.impact} />
                          </td>
                          <td data-label="Effect" className="px-3.5 py-2.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {row.explanation}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FAQ */}
        <section id="faq" className="py-12">
          <div className="mx-auto max-w-5xl space-y-4 px-4 sm:px-6">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">FAQ</h2>
            <FaqAccordion items={LANDING_FAQ} />
          </div>
        </section>
      </main>

      <footer
        className="border-t py-6"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Engineering Lab</strong> · Local-first.
            No mandatory accounts.
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <Link href="/dashboard" className="hover:underline" style={{ color: 'var(--text-primary)' }}>
              Dashboard
            </Link>
            <Link href="/library" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Bookshelf
            </Link>
            <Link href="/catalog" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Catalog
            </Link>
            <Link href="/catalog/packs" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Packs
            </Link>
            <Link href="/certifications" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Certifications
            </Link>
            <Link href="/projects" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Projects
            </Link>
            <Link href="/settings" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
              Settings
            </Link>
            <Link
              href="/settings#developer-corner"
              className="hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Developer Corner
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
