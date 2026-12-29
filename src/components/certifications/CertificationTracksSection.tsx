import React from 'react';
import { Award } from 'lucide-react';
import {
  CERTIFICATION_LAB_VISION,
  FUTURE_CERTIFICATION_DIRECTIONS,
  PILOT_CERTIFICATION_TRACK,
} from '@/data/certificationPreview';
import { CertificationTrackCard } from '@/components/certifications/CertificationTrackCard';

interface CertificationTracksSectionProps {
  /** Pass `/certifications` on the homepage so clicking the card opens the dedicated preview page. */
  cardHref?: string;
}

export function CertificationTracksSection({ cardHref }: CertificationTracksSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {CERTIFICATION_LAB_VISION.sectionTitle}
            </h2>
            <span
              className="rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              {CERTIFICATION_LAB_VISION.statusLabel}
            </span>
          </div>
          <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {CERTIFICATION_LAB_VISION.sectionIntro}
          </p>
        </div>
      </div>

      {/* Featured Pilot Track */}
      <CertificationTrackCard track={PILOT_CERTIFICATION_TRACK} href={cardHref} />

      {/* Restrained Future Expansion Note */}
      <div
        className="space-y-2.5 rounded-lg border p-4"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
            Future possibilities · More certification pathways planned
          </span>
          <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            Pilot track only: AWS CLF-C02
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {FUTURE_CERTIFICATION_DIRECTIONS.map((area) => (
            <span
              key={area}
              className="rounded border px-2.5 py-1 font-mono text-[11px]"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              {area}
            </span>
          ))}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Certification Lab will expand across cloud, systems, and database domains over time. Only{' '}
          <strong style={{ color: 'var(--text-primary)' }}>AWS Certified Cloud Practitioner (CLF-C02)</strong>{' '}
          is scheduled as the initial pilot track.
        </p>
      </div>
    </div>
  );
}
