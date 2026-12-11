'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLearner } from '@/context/LearnerContext';
import { ThemePreference } from '@/types/curriculum';

export function ThemeToggle() {
  const { state, hydrated, setThemePreference } = useLearner();
  const mode: ThemePreference = hydrated ? state.preferences.theme : 'dark';
  const selectedMode = mode === 'light' ? 'light' : 'dark';

  return (
    <div
      className="relative inline-flex w-32 items-center rounded-full border p-1 text-xs"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-elevated)',
      }}
      role="group"
      aria-label="Light or dark appearance"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 left-1 rounded-full border transition-transform duration-200 ${
          selectedMode === 'dark' ? 'translate-x-full' : ''
        }`}
        style={{
          width: 'calc(50% - 0.25rem)',
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      />
      <button
        type="button"
        onClick={() => setThemePreference('light')}
        aria-pressed={selectedMode === 'light'}
        aria-label="Light theme"
        className="relative z-10 inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 font-medium transition-colors"
        style={{
          color: selectedMode === 'light' ? 'var(--text-primary)' : 'var(--text-secondary)',
        }}
      >
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => setThemePreference('dark')}
        aria-pressed={selectedMode === 'dark'}
        aria-label="Dark theme"
        className="relative z-10 inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 font-medium transition-colors"
        style={{
          color: selectedMode === 'dark' ? 'var(--text-primary)' : 'var(--text-secondary)',
        }}
      >
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Dark</span>
      </button>
    </div>
  );
}
