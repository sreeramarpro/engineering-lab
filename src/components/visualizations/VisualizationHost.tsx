'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { VisualizationId } from '@/types/curriculum';
import {
  hasRegisteredVisualization,
  renderRegisteredVisualization,
} from '@/components/visualizations/visualizationRegistry';

interface VisualizationHostProps {
  id: VisualizationId;
  title: string;
  description: string;
  whatYouAreSeeing: string;
  onExplore: () => void;
}

export function VisualizationHost({
  id,
  title,
  description,
  whatYouAreSeeing,
  onExplore,
}: VisualizationHostProps) {
  const isRegistered = hasRegisteredVisualization(id);

  return (
    <div
      className="rounded-lg border p-5"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4" style={{ color: 'var(--text-primary)' }} aria-hidden="true" />
          <h3 className="text-base font-semibold">{title}</h3>
        </div>
        <span
          className="rounded border px-2 py-0.5 font-mono text-[10px] uppercase"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {isRegistered ? 'Interactive Visual Lab' : 'Declarative Visual Spec'}
        </span>
      </div>

      <p className="mb-4 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>

      <div
        className="rounded-md border p-4"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        {isRegistered ? (
          renderRegisteredVisualization(id, onExplore)
        ) : (
          <div className="space-y-3 text-xs">
            <div className="font-mono uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Registered ID: {id}
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {whatYouAreSeeing}
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="rounded border px-3 py-1.5 font-mono text-xs transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Mark Visual Model Reviewed
            </button>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <strong style={{ color: 'var(--text-primary)' }}>What you are seeing: </strong>
        {whatYouAreSeeing}
      </p>
    </div>
  );
}
