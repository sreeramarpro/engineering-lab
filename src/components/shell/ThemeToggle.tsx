'use client';

import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';
import { ThemePreference } from '@/types/curriculum';

export function ThemeToggle() {
  const { state, hydrated, setThemePreference } = useLearner();
  const mode: ThemePreference = hydrated ? state.preferences.theme : 'dark';

  const applyMode = (next: ThemePreference) => {
    setThemePreference(next);
  };

  const options: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
    { value: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: 'light dark', label: 'System', icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <div
      className="inline-flex items-center rounded-md border p-0.5 text-xs"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-elevated)',
      }}
      role="group"
      aria-label="Color theme"
    >
      {options.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => applyMode(opt.value)}
            aria-pressed={active}
            aria-label={`${opt.label} theme`}
            className="inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors"
            style={{
              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: active ? '1px solid var(--border-subtle)' : '1px solid transparent',
            }}
          >
            {opt.icon}
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
