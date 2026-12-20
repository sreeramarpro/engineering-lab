'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Compass, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { FULL_GUIDE_CHAPTERS } from '@/lib/onboarding/tutorialContent';
import {
  loadTutorialState,
  startQuickTour,
  TUTORIAL_UPDATED_EVENT,
  TutorialProgressState,
} from '@/lib/onboarding/tutorialStore';

export function GettingStartedGuide() {
  const [activeId, setActiveId] = useState(FULL_GUIDE_CHAPTERS[0].id);
  const [tutorial, setTutorial] = useState<TutorialProgressState | null>(null);

  useEffect(() => {
    const sync = () => setTutorial(loadTutorialState());
    sync();
    window.addEventListener(TUTORIAL_UPDATED_EVENT, sync);
    return () => window.removeEventListener(TUTORIAL_UPDATED_EVENT, sync);
  }, []);

  const activeChapter =
    FULL_GUIDE_CHAPTERS.find((c) => c.id === activeId) ?? FULL_GUIDE_CHAPTERS[0];

  return (
    <AppShell currentCourseLabel="GETTING STARTED">
      <div className="mx-auto max-w-5xl space-y-8">
        <header
          className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="space-y-1.5">
            <div
              className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Getting Started &amp; Usage Guide</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              How Engineering Lab Works
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              A clear walkthrough of discovering books, studying locally, submitting projects, and
              protecting your browser-stored progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {tutorial?.tourCompleted && (
              <span
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px]"
                style={{
                  borderColor: 'var(--status-success)',
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success)',
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quick Tour Completed</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setTutorial(startQuickTour())}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              {tutorial?.tourCompleted ? (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{tutorial?.tourCompleted ? 'Restart Quick Tour' : 'Start Quick Tour'}</span>
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Chapter Index */}
          <nav aria-label="Guide chapters" className="space-y-1">
            {FULL_GUIDE_CHAPTERS.map((ch) => {
              const selected = ch.id === activeChapter.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveId(ch.id)}
                  className="flex w-full items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: selected ? 'var(--text-primary)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                    color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: selected ? 600 : 400,
                  }}
                >
                  <span className="font-mono text-[11px] opacity-80">
                    {String(ch.number).padStart(2, '0')}
                  </span>
                  <span className="truncate">{ch.title}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Chapter Content */}
          <article
            className="space-y-5 rounded-lg border p-6"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="space-y-1 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Chapter {activeChapter.number} of {FULL_GUIDE_CHAPTERS.length}
              </div>
              <h2 className="text-xl font-semibold">{activeChapter.title}</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {activeChapter.subtitle}
              </p>
            </div>

            <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {activeChapter.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <ul className="space-y-2 rounded-md border p-4 text-xs leading-relaxed" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
              {activeChapter.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--text-primary)' }} />
                  <span style={{ color: 'var(--text-primary)' }}>{b}</span>
                </li>
              ))}
            </ul>

            {activeChapter.note && (
              <div
                className="rounded-md border p-3.5 text-xs leading-relaxed"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-secondary)',
                }}
              >
                {activeChapter.note}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeChapter.number === 1}
                  onClick={() => {
                    const prev = FULL_GUIDE_CHAPTERS[activeChapter.number - 2];
                    if (prev) setActiveId(prev.id);
                  }}
                  className="rounded border px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  Previous chapter
                </button>
                <button
                  type="button"
                  disabled={activeChapter.number === FULL_GUIDE_CHAPTERS.length}
                  onClick={() => {
                    const next = FULL_GUIDE_CHAPTERS[activeChapter.number];
                    if (next) setActiveId(next.id);
                  }}
                  className="rounded border px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  Next chapter
                </button>
              </div>

              {activeChapter.cta && (
                <Link
                  href={activeChapter.cta.href}
                  className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-fg)',
                  }}
                >
                  <span>{activeChapter.cta.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </article>
        </div>
      </div>
    </AppShell>
  );
}
