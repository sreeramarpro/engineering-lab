import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { CertificationTracksSection } from '@/components/certifications/CertificationTracksSection';
import {
  CERTIFICATION_LAB_VISION,
  FUTURE_CERTIFICATION_DIRECTIONS,
  PILOT_CERTIFICATION_TRACK,
} from '@/data/certificationPreview';

export const metadata: Metadata = {
  title: 'Certification Lab (Coming Soon) — Engineering Lab',
  description:
    'Upcoming independent certification preparation pathway in Engineering Lab, featuring the AWS Certified Cloud Practitioner (CLF-C02) pilot track preview.',
  alternates: {
    canonical: '/certifications',
  },
};

export default function CertificationsPage() {
  const track = PILOT_CERTIFICATION_TRACK;

  return (
    <AppShell currentCourseLabel="CERTIFICATION LAB">
      <div
        id="certifications-main"
        className="mx-auto w-full max-w-6xl space-y-10"
        style={{ color: 'var(--text-primary)' }}
      >
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Overview
          </Link>
          <span
            className="rounded border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            {CERTIFICATION_LAB_VISION.statusLabel}
          </span>
        </div>

        {/* 1. Certification Lab Introduction */}
        <header className="space-y-4 border-b pb-8" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>{CERTIFICATION_LAB_VISION.eyebrow}</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {CERTIFICATION_LAB_VISION.title}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            {CERTIFICATION_LAB_VISION.summary}
          </p>
        </header>

        {/* Coming Soon Status Notice */}
        <section
          aria-labelledby="cert-status-heading"
          className="space-y-2 rounded-lg border p-5"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <h2 id="cert-status-heading" className="text-sm font-semibold">
            Upcoming Product Category — Certification Engine Not Yet Built
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {CERTIFICATION_LAB_VISION.independenceNote} Detailed certification lessons, scenario question banks,
            and timed mock examinations are planned for upcoming development milestones and are not yet active
            or installable.
          </p>
        </section>

        {/* 2. Product Vision */}
        <section aria-labelledby="vision-heading" className="space-y-4">
          <div className="space-y-1">
            <h2 id="vision-heading" className="text-xl font-semibold tracking-tight">
              Product Vision
            </h2>
            <p className="max-w-3xl text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              When launched, Certification Lab will provide a self-contained, local-first study system tailored
              around vendor exam blueprints:
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CERTIFICATION_LAB_VISION.plannedCapabilities.map((item, idx) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-lg border p-4 text-xs leading-relaxed"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <span
                  className="shrink-0 font-mono text-[11px] font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 3 & 4. Certification Tracks Section + Featured AWS CLF-C02 Preview */}
        <section aria-label="Certification Tracks Preview">
          <CertificationTracksSection />
        </section>

        {/* 5 & 6. Detailed CLF-C02 Exam Breakdown, Format, Intended Learner & Planned Experience */}
        <section aria-labelledby="clf-details-heading" className="space-y-6 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="space-y-1">
            <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Pilot Track Specification · {track.id}
            </div>
            <h2 id="clf-details-heading" className="text-xl font-semibold tracking-tight">
              {track.title} ({track.examCode}) — Official Exam Breakdown
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Domain Details + Planned Learning Experience */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <div
                className="space-y-4 rounded-lg border p-5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>Official Exam-Domain Weightings</span>
                  </div>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    Official exam weights · Not learner progress
                  </span>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {track.domains.map((d) => (
                    <div key={d.id} className="space-y-2 py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-sm font-semibold">
                          Domain {d.number}: {d.name}
                        </h3>
                        <span className="font-mono text-xs font-semibold">{d.weightPercent}%</span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full border"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${d.weightPercent}%`, backgroundColor: 'var(--text-primary)' }}
                        />
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {d.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="space-y-3 rounded-lg border p-5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Planned Learning Experience (Coming Soon)</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Rather than superficial flashcards or memorized exam dumps, the planned {track.examCode} track
                  will teach how AWS infrastructure, shared security controls, core services, and pricing models
                  work together in real cloud scenarios:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {track.includedFeatures.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Column: Official Exam Format + Intended Learner & Prerequisites */}
            <aside className="min-w-0 space-y-4 lg:col-span-5">
              <div
                className="space-y-3 rounded-lg border p-5"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  <span>Official AWS Exam Format Preview</span>
                </div>
                <p className="font-mono text-[10px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Official AWS {track.examCode} examination information — not Engineering Lab practice-exam scoring rules.
                </p>
                <dl className="divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Duration</span>
                    </dt>
                    <dd className="font-mono font-semibold">{track.examFormat.durationMinutes} minutes</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Question Count</dt>
                    <dd className="text-right font-mono font-semibold">
                      {track.examFormat.totalQuestions} questions ({track.examFormat.scoredQuestions} scored +{' '}
                      {track.examFormat.unscoredQuestions} unscored)
                    </dd>
                  </div>
                  <div className="space-y-1 py-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Question Formats</dt>
                    <dd className="space-y-0.5 text-xs" style={{ color: 'var(--text-primary)' }}>
                      {track.examFormat.questionFormats.map((fmt) => (
                        <div key={fmt}>• {fmt}</div>
                      ))}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>Passing Score</dt>
                    <dd className="text-right font-mono font-semibold">{track.examFormat.passingScore}</dd>
                  </div>
                </dl>
                <div className="flex flex-col gap-1.5 border-t pt-3 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  <a
                    href={track.examFormat.officialGuideUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 font-mono underline underline-offset-4 hover:opacity-80"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>Official AWS CLF-C02 Exam Guide (PDF)</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href={track.examFormat.officialPageUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 font-mono underline underline-offset-4 hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>AWS Certified Cloud Practitioner Page</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div
                className="space-y-3 rounded-lg border p-5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
                  <Target className="h-4 w-4" aria-hidden="true" />
                  <span>Intended Learner</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {track.intendedLearner}
                </p>
                <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="mb-1 flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prerequisites</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {track.prerequisites}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* 7 & 8. Future Direction & Trademark Notice */}
        <footer className="space-y-3 border-t pt-6 text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>Long-Term Expansion Direction:</strong>{' '}
            Future possibilities across {FUTURE_CERTIFICATION_DIRECTIONS.join(', ')} will remain independent of
            Books, Packs, and Projects.
          </div>
          <p className="text-[11px] leading-relaxed">
            AWS and AWS Certified Cloud Practitioner are trademarks of Amazon Web Services, Inc. Engineering Lab is
            an independent educational workstation and is not affiliated with or endorsed by AWS.
          </p>
        </footer>
      </div>
    </AppShell>
  );
}
