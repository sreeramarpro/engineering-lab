'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, X } from 'lucide-react';
import { QUICK_TOUR_STEPS } from '@/lib/onboarding/tutorialContent';
import {
  completeQuickTour,
  loadTutorialState,
  setQuickTourStep,
  skipQuickTour,
  TUTORIAL_UPDATED_EVENT,
  TutorialProgressState,
} from '@/lib/onboarding/tutorialStore';

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function QuickTourOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const [tutorial, setTutorial] = useState<TutorialProgressState | null>(null);
  const [rect, setRect] = useState<HighlightRect | null>(null);

  const syncFromStore = useCallback(() => {
    setTutorial(loadTutorialState());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate client-only tutorial state.
    syncFromStore();
    window.addEventListener(TUTORIAL_UPDATED_EVENT, syncFromStore);
    return () => window.removeEventListener(TUTORIAL_UPDATED_EVENT, syncFromStore);
  }, [syncFromStore]);

  const activeStep =
    tutorial?.tourActive ? QUICK_TOUR_STEPS[tutorial.currentStepIndex] ?? QUICK_TOUR_STEPS[0] : null;

  const measureTarget = useCallback(
    (shouldCenter = false) => {
      if (!activeStep) {
        setRect(null);
        return;
      }
      const primary = document.querySelector(activeStep.targetSelector);
      const el =
        primary instanceof HTMLElement
          ? primary
          : document.querySelector(activeStep.fallbackSelector);
      if (!(el instanceof HTMLElement)) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      if (shouldCenter) {
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' });
      }
      const updated = el.getBoundingClientRect();
      setRect({
        top: updated.top,
        left: updated.left,
        width: updated.width,
        height: updated.height,
      });
    },
    [activeStep]
  );

  useEffect(() => {
    if (!tutorial?.tourActive || !activeStep) return;
    if (pathname !== activeStep.route) {
      router.push(activeStep.route);
    }
  }, [tutorial?.tourActive, activeStep, pathname, router]);

  useEffect(() => {
    if (!activeStep) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Measure DOM target rect after step or route change.
    measureTarget(true);
    const retryA = window.setTimeout(() => measureTarget(true), 120);
    const retryB = window.setTimeout(() => measureTarget(true), 400);
    const onUpdate = () => measureTarget(false);
    window.addEventListener('resize', onUpdate);
    window.addEventListener('scroll', onUpdate, true);
    return () => {
      window.clearTimeout(retryA);
      window.clearTimeout(retryB);
      window.removeEventListener('resize', onUpdate);
      window.removeEventListener('scroll', onUpdate, true);
    };
  }, [activeStep, pathname, measureTarget]);

  useEffect(() => {
    if (!tutorial?.tourActive) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevOverscroll = html.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';

    const preventScroll = (e: Event) => {
      e.preventDefault();
    };
    const scrollKeys = new Set([
      ' ',
      'PageUp',
      'PageDown',
      'End',
      'Home',
      'ArrowUp',
      'ArrowDown',
    ]);
    const onScrollKeyDown = (e: KeyboardEvent) => {
      if (scrollKeys.has(e.key)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('keydown', onScrollKeyDown, { passive: false });

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevOverscroll;
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('keydown', onScrollKeyDown);
    };
  }, [tutorial?.tourActive]);

  useEffect(() => {
    if (!tutorial?.tourActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTutorial(skipQuickTour());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tutorial?.tourActive]);

  useEffect(() => {
    if (!tutorial?.tourActive) return;
    const currentStep = tutorial.currentStepIndex;
    const onWindowClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-tour-panel="true"] button, [data-tour-panel="true"] a')) {
        return;
      }
      if (currentStep >= QUICK_TOUR_STEPS.length - 1) {
        setTutorial(completeQuickTour());
      } else {
        setTutorial(setQuickTourStep(currentStep + 1));
      }
    };
    const timer = window.setTimeout(() => {
      window.addEventListener('click', onWindowClick);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', onWindowClick);
    };
  }, [tutorial?.tourActive, tutorial?.currentStepIndex]);

  if (!tutorial?.tourActive || !activeStep) {
    return null;
  }

  const stepIndex = tutorial.currentStepIndex;
  const totalSteps = QUICK_TOUR_STEPS.length;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  // Keep the guided panel docked cleanly at bottom-right on desktop so large in-window targets remain unobstructed
  const panelStyle: React.CSSProperties =
    typeof window !== 'undefined' && window.innerWidth >= 1024
      ? {
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 60,
        }
      : {
          position: 'fixed',
          bottom: 16,
          right: 16,
          left: 16,
          zIndex: 60,
        };

  return (
    <>
      {/* Non-blocking highlight ring around target element */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 rounded-md transition-all duration-150"
          style={{
            top: rect.top - 3,
            left: rect.left - 3,
            width: rect.width + 6,
            height: rect.height + 6,
            border: '2px solid var(--text-primary)',
            boxShadow: '0 0 0 4px rgba(128, 128, 128, 0.18)',
          }}
        />
      )}

      {/* Compact Guided Panel */}
      <aside
        data-tour-panel="true"
        role="dialog"
        aria-modal="false"
        aria-labelledby="quick-tour-title"
        className="mx-auto w-full max-w-sm rounded-lg border p-4 shadow-lg sm:mx-0"
        style={{
          ...panelStyle,
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div
            className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Step {stepIndex + 1} of {totalSteps} · {activeStep.windowName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTutorial(skipQuickTour())}
            aria-label="Skip quick tour"
            className="rounded border p-1 transition-colors hover:bg-[var(--bg-elevated)]"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2.5 space-y-2">
          <h2 id="quick-tour-title" className="text-sm font-semibold">
            {activeStep.title}
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {activeStep.summary}
          </p>
          <div
            className="rounded-md border p-2.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <div
              className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              What to do here
            </div>
            <ul className="space-y-1 text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {activeStep.actions.map((action) => (
                <li key={action} className="flex items-start gap-1.5">
                  <span aria-hidden="true" style={{ color: 'var(--text-secondary)' }}>
                    •
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {isLast ? 'Click anywhere to finish.' : 'Click anywhere to continue to the next window.'}
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
          <Link
            href={activeStep.route}
            className="font-mono text-[11px] font-medium underline underline-offset-4 hover:opacity-80"
            style={{ color: 'var(--text-primary)' }}
          >
            {activeStep.routeLabel} →
          </Link>
          <Link
            href="/guide"
            className="inline-flex items-center gap-1 font-mono text-[11px] underline-offset-4 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <BookOpen className="h-3 w-3" aria-hidden="true" />
            <span>Full Guide</span>
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setTutorial(setQuickTourStep(stepIndex - 1))}
              className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-40"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setTutorial(skipQuickTour())}
              className="rounded px-2 py-1.5 text-xs underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Skip
            </button>
          </div>

          {isLast ? (
            <button
              type="button"
              onClick={() => setTutorial(completeQuickTour())}
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Finish</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTutorial(setQuickTourStep(stepIndex + 1))}
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
