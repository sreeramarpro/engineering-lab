import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { AwsClfBadge } from '@/components/certifications/AwsClfBadge';
import { CertificationTrackPreview } from '@/data/certificationPreview';

interface CertificationTrackCardProps {
  track: CertificationTrackPreview;
  href?: string;
}

export function CertificationTrackCard({ track, href }: CertificationTrackCardProps) {
  const cardBody = (
    <article
      className="flex flex-col gap-6 rounded-xl border p-5 sm:p-6"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Row: Identity + Badge + Coming Soon */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex min-w-0 flex-wrap items-start gap-4">
          <AwsClfBadge />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              <span className="uppercase">{track.provider}</span>
              <span>·</span>
              <span>Exam {track.examCode}</span>
              <span>·</span>
              <span>{track.level}</span>
              <span>·</span>
              <span>ID: {track.id}</span>
            </div>
            <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{track.title}</h3>
          </div>
        </div>

        <span
          className="inline-flex shrink-0 items-center rounded border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          {track.status}
        </span>
      </div>

      {/* Overview */}
      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {track.overview}
      </p>

      {/* Two-Column Body: Official Domain Weightings + Planned Track Features */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Domain Distribution */}
        <div
          className="min-w-0 space-y-3 rounded-lg border p-4 lg:col-span-7"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exam Domains</span>
            </div>
            <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              Official exam-domain weightings (not learner progress)
            </span>
          </div>

          <dl className="space-y-2.5">
            {track.domains.map((domain) => (
              <div key={domain.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <dt className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {domain.number}. {domain.name}
                  </dt>
                  <dd className="shrink-0 font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {domain.weightPercent}%
                  </dd>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full border"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${domain.weightPercent}%`,
                      backgroundColor: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            ))}
          </dl>
        </div>

        {/* Planned Features */}
        <div
          className="min-w-0 space-y-3 rounded-lg border p-4 lg:col-span-5"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider">
            What this track will include
          </div>
          <ul className="space-y-2 text-xs">
            {track.includedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2" style={{ color: 'var(--text-secondary)' }}>
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-primary)' }} aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer Metadata + Optional Preview Link */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          {track.examFormat.durationMinutes} min · {track.examFormat.totalQuestions} questions · Passing score:{' '}
          {track.examFormat.passingScore} (Official guide)
        </span>
        {href ? (
          <span
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <span>Explore Certification Lab preview</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Preview only · Engine &amp; lessons in upcoming cycle
          </span>
        )}
      </div>
    </article>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-xl transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
