'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';
import { DEFAULT_COLOR_THEME, resolveColorTheme, THEME_LIST, ThemeDefinition } from '@/lib/theme/themes';
import type { ColorThemeId, ThemePreference } from '@/types/curriculum';

function resolvePreviewMode(appearance: ThemePreference, systemPrefersLight: boolean): 'light' | 'dark' {
  if (appearance === 'light') return 'light';
  if (appearance === 'dark') return 'dark';
  return systemPrefersLight ? 'light' : 'dark';
}

function MiniThemeSample({
  theme,
  mode,
}: {
  theme: ThemeDefinition;
  mode: 'light' | 'dark';
}) {
  const t = mode === 'light' ? theme.light : theme.dark;

  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded border"
      style={{
        backgroundColor: t.bgCanvas,
        borderColor: t.borderSubtle,
      }}
    >
      {/* Mini header bar */}
      <div
        className="flex items-center justify-between border-b px-2.5 py-1.5"
        style={{
          backgroundColor: t.bgSurface,
          borderColor: t.borderSubtle,
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: t.accent }}
          />
          <span
            className="inline-block h-1.5 w-10 rounded-sm"
            style={{ backgroundColor: t.textPrimary }}
          />
        </div>
        <span
          className="inline-block h-1.5 w-5 rounded-sm"
          style={{ backgroundColor: t.textSecondary }}
        />
      </div>

      {/* Mini body: sidebar + card + progress + button */}
      <div className="grid grid-cols-[26%_1fr] gap-2 p-2">
        <div
          className="space-y-1.5 rounded border p-1.5"
          style={{
            backgroundColor: t.bgSurface,
            borderColor: t.borderSubtle,
          }}
        >
          <div
            className="h-1.5 w-full rounded-sm"
            style={{ backgroundColor: t.bgSelected }}
          />
          <div
            className="h-1.5 w-4/5 rounded-sm"
            style={{ backgroundColor: t.textMuted, opacity: 0.45 }}
          />
          <div
            className="h-1.5 w-3/4 rounded-sm"
            style={{ backgroundColor: t.textMuted, opacity: 0.35 }}
          />
        </div>

        <div
          className="space-y-2 rounded border p-2"
          style={{
            backgroundColor: t.bgSurface,
            borderColor: t.borderSubtle,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-block h-2 w-14 rounded-sm"
              style={{ backgroundColor: t.textPrimary }}
            />
            <span
              className="inline-block h-3 w-7 rounded-sm"
              style={{ backgroundColor: t.btnPrimaryBg }}
            />
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: t.progressTrack }}
          >
            <div
              className="h-full w-2/3 rounded-full"
              style={{ backgroundColor: t.progressFill }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-6 rounded-sm"
              style={{ backgroundColor: t.chart1 }}
            />
            <span
              className="inline-block h-1.5 w-4 rounded-sm"
              style={{ backgroundColor: t.chart2 }}
            />
            <span
              className="inline-block h-1.5 w-5 rounded-sm"
              style={{ backgroundColor: t.chart3 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThemeSelector() {
  const { state, hydrated, setColorThemePreference } = useLearner();
  const activeThemeId: ColorThemeId = hydrated
    ? resolveColorTheme(state.preferences.colorTheme)
    : DEFAULT_COLOR_THEME;
  const appearance: ThemePreference = hydrated ? state.preferences.theme : 'dark';

  const [systemPrefersLight, setSystemPrefersLight] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const sync = () => setSystemPrefersLight(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const previewMode = resolvePreviewMode(appearance, systemPrefersLight);

  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      role="radiogroup"
      aria-label="Color palette themes"
    >
      {THEME_LIST.map((theme) => {
        const selected = activeThemeId === theme.id;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setColorThemePreference(theme.id)}
            className="flex flex-col gap-3 rounded-lg border p-3.5 text-left transition-colors"
            style={{
              borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
              backgroundColor: selected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              boxShadow: selected ? 'inset 0 0 0 1px var(--accent)' : 'none',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className="truncate">{theme.name}</span>
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {theme.personality}
                </div>
              </div>
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                style={{
                  borderColor: selected ? 'var(--accent)' : 'var(--border-strong)',
                  backgroundColor: selected ? 'var(--accent)' : 'transparent',
                  color: selected ? 'var(--accent-fg)' : 'transparent',
                }}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>

            {/* Five-color palette strip */}
            <div
              className="grid h-3.5 grid-cols-5 overflow-hidden rounded border"
              style={{ borderColor: 'var(--border-subtle)' }}
              aria-label={`${theme.name} palette: ${theme.palette.map((s) => `${s.name} ${s.hex}`).join(', ')}`}
            >
              {theme.palette.map((swatch) => (
                <span
                  key={swatch.hex}
                  title={`${swatch.name} (${swatch.hex})`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>

            {/* Miniature UI preview reflecting active Light/Dark mode */}
            <MiniThemeSample theme={theme} mode={previewMode} />
          </button>
        );
      })}
    </div>
  );
}
