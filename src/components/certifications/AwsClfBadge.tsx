import React from 'react';

interface AwsClfBadgeProps {
  className?: string;
}

export function AwsClfBadge({ className = '' }: AwsClfBadgeProps) {
  return (
    <div
      className={`inline-flex shrink-0 items-center gap-3 rounded-lg border px-3 py-2 ${className}`}
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
      }}
      aria-label="AWS Certified Cloud Practitioner CLF-C02 preview emblem"
    >
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="block shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
        />
        <path
          d="M11.5 22.5H24.2C26.1 22.5 27.5 21.1 27.5 19.3C27.5 17.6 26.2 16.2 24.5 16.1C23.9 13.1 21.3 11 18.2 11C14.8 11 12.1 13.6 11.9 17C10.1 17.3 8.8 18.8 8.8 20.6C8.8 21.7 10 22.5 11.5 22.5Z"
          stroke="var(--text-primary)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 26C16.2 27.6 19.9 27.6 23.6 26"
          stroke="var(--text-primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="min-w-0 leading-tight">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
          AWS Pilot Track
        </div>
        <div className="font-mono text-xs font-bold tracking-tight">CLF-C02</div>
      </div>
    </div>
  );
}
