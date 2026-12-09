import React from 'react';
import { Check, Circle, CircleDot, CircleDashed } from 'lucide-react';
import { TopicStatus } from '@/types/curriculum';

const STATUS_META: Record<
  TopicStatus,
  { label: string; color: string; bg: string; border: string; icon: React.ReactNode }
> = {
  not_started: {
    label: 'Not started',
    color: 'var(--text-secondary)',
    bg: 'transparent',
    border: 'var(--border-subtle)',
    icon: <CircleDashed className="h-3 w-3" aria-hidden="true" />,
  },
  in_progress: {
    label: 'In progress',
    color: 'var(--text-primary)',
    bg: 'var(--bg-elevated)',
    border: 'var(--border-strong)',
    icon: <CircleDot className="h-3 w-3" aria-hidden="true" />,
  },
  practiced: {
    label: 'Practiced',
    color: 'var(--text-primary)',
    bg: 'var(--bg-elevated)',
    border: 'var(--text-primary)',
    icon: <Circle className="h-3 w-3 fill-current" aria-hidden="true" />,
  },
  mastered: {
    label: 'Mastered',
    color: 'var(--status-success)',
    bg: 'var(--status-success-bg)',
    border: 'var(--status-success)',
    icon: <Check className="h-3 w-3" aria-hidden="true" />,
  },
};

export function StatusBadge({ status }: { status: TopicStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium"
      style={{
        color: meta.color,
        backgroundColor: meta.bg,
        borderColor: meta.border,
      }}
    >
      {meta.icon}
      <span>{meta.label}</span>
    </span>
  );
}
