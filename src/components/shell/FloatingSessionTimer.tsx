'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, GripVertical, Pause, Play, RotateCcw, Square, X } from 'lucide-react';
import {
  configureSessionGoal,
  createIdleSessionTimerState,
  dismissCompletedSession,
  endSessionTimer,
  formatCountdown,
  getRemainingMs,
  loadSessionTimerState,
  MAX_CUSTOM_SESSION_MINUTES,
  MIN_CUSTOM_SESSION_MINUTES,
  pauseSessionTimer,
  PRESET_SESSION_MINUTES,
  reconcileTimerState,
  resumeSessionTimer,
  saveSessionTimerState,
  SESSION_TIMER_STORAGE_KEY,
  SESSION_TIMER_UPDATED_EVENT,
  SessionTimerState,
  startSessionTimer,
  validateCustomMinutes,
} from '@/lib/session-timer/sessionTimerStore';

const RING_RADIUS = 13;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TIMER_POSITION_STORAGE_KEY = 'engineering-lab.session-timer-position.v1';

interface TimerPosition {
  x: number;
  y: number;
}

function clampTimerPosition(pos: TimerPosition, width: number, height: number): TimerPosition {
  if (typeof window === 'undefined') return pos;
  const maxX = Math.max(8, window.innerWidth - width - 8);
  const maxY = Math.max(8, window.innerHeight - height - 8);
  return {
    x: Math.min(Math.max(8, Math.round(pos.x)), maxX),
    y: Math.min(Math.max(8, Math.round(pos.y)), maxY),
  };
}

function loadTimerPosition(): TimerPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TIMER_POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TimerPosition>;
    if (typeof parsed.x === 'number' && Number.isFinite(parsed.x) && typeof parsed.y === 'number' && Number.isFinite(parsed.y)) {
      return { x: parsed.x, y: parsed.y };
    }
    return null;
  } catch {
    return null;
  }
}

function saveTimerPosition(pos: TimerPosition | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (pos === null) {
      window.localStorage.removeItem(TIMER_POSITION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TIMER_POSITION_STORAGE_KEY, JSON.stringify(pos));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function FloatingSessionTimer() {
  const [timer, setTimer] = useState<SessionTimerState>(() => createIdleSessionTimerState(0));
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [position, setPosition] = useState<TimerPosition | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  } | null>(null);

  const syncFromStorage = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer(loadSessionTimerState(now));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate client-only localStorage timer state.
    syncFromStorage();
    const savedPos = loadTimerPosition();
    if (savedPos && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPosition(clampTimerPosition(savedPos, rect.width || 180, rect.height || 44));
    } else if (savedPos) {
      setPosition(savedPos);
    }
    setHydrated(true);

    const onUpdated = () => syncFromStorage();
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_TIMER_STORAGE_KEY) {
        syncFromStorage();
      }
    };
    window.addEventListener(SESSION_TIMER_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SESSION_TIMER_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [syncFromStorage]);

  // Single countdown interval while running + immediate reconciliation on tab visibility change
  useEffect(() => {
    if (!hydrated || timer.status !== 'running') return;

    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      setTimer((prev) => {
        if (prev.status !== 'running') return prev;
        const reconciled = reconcileTimerState(prev, now);
        if (reconciled.status === 'completed') {
          saveSessionTimerState(reconciled);
          setConfirmEndOpen(false);
          setAnnouncement('Session complete. Nice work!');
        }
        return reconciled;
      });
    };

    const intervalId = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hydrated, timer.status]);

  // Keep dragged position inside viewport on window resize
  useEffect(() => {
    if (!position) return;
    const onResize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const clamped = clampTimerPosition(position, rect?.width ?? 180, rect?.height ?? 44);
      if (clamped.x !== position.x || clamped.y !== position.y) {
        setPosition(clamped);
        saveTimerPosition(clamped);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [position]);

  // Pointer drag-and-move handlers
  useEffect(() => {
    if (!isDragging) return;
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const next = clampTimerPosition(
        { x: e.clientX - drag.offsetX, y: e.clientY - drag.offsetY },
        drag.width,
        drag.height
      );
      setPosition(next);
    };
    const onPointerUp = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const finalPos = clampTimerPosition(
        { x: e.clientX - drag.offsetX, y: e.clientY - drag.offsetY },
        drag.width,
        drag.height
      );
      dragStateRef.current = null;
      setIsDragging(false);
      setPosition(finalPos);
      saveTimerPosition(finalPos);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [isDragging]);

  const handlePillPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
    setIsDragging(true);
    e.preventDefault();
  }, []);

  const handleResetPosition = useCallback(() => {
    setPosition(null);
    saveTimerPosition(null);
  }, []);

  // Escape key & outside click close open popovers
  useEffect(() => {
    if (!pickerOpen && !confirmEndOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setConfirmEndOpen(false);
        setCustomError(null);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
        setConfirmEndOpen(false);
        setCustomError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [pickerOpen, confirmEndOpen]);

  const remainingMs = useMemo(() => {
    if (!hydrated) return 0;
    return getRemainingMs(timer, nowMs);
  }, [hydrated, timer, nowMs]);

  const progressRatio = useMemo(() => {
    if (timer.status === 'completed') return 1;
    if (timer.durationMs <= 0) return 0;
    const elapsed = Math.max(0, timer.durationMs - remainingMs);
    return Math.min(1, Math.max(0, elapsed / timer.durationMs));
  }, [timer.status, timer.durationMs, remainingMs]);

  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);
  const displayTime = formatCountdown(remainingMs);

  const commitAction = useCallback(
    (buildNext: (now: number) => SessionTimerState, statusMessage?: string) => {
      const now = Date.now();
      setNowMs(now);
      const saved = saveSessionTimerState(buildNext(now));
      setTimer(saved);
      if (statusMessage) {
        setAnnouncement(statusMessage);
      }
    },
    []
  );

  const handleSelectPreset = useCallback(
    (minutes: number) => {
      commitAction((now) => configureSessionGoal(minutes, now), `${minutes} minute study goal set.`);
      setPickerOpen(false);
      setConfirmEndOpen(false);
      setCustomError(null);
    },
    [commitAction]
  );

  const handleCustomSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const check = validateCustomMinutes(customInput);
      if (!check.ok) {
        setCustomError(check.error);
        return;
      }
      commitAction(
        (now) => configureSessionGoal(check.minutes, now),
        `${check.minutes} minute study goal set.`
      );
      setCustomInput('');
      setCustomError(null);
      setPickerOpen(false);
      setConfirmEndOpen(false);
    },
    [commitAction, customInput]
  );

  const handleStart = useCallback(() => {
    commitAction((now) => startSessionTimer(timer, now), 'Learning session timer started.');
    setPickerOpen(false);
    setConfirmEndOpen(false);
  }, [commitAction, timer]);

  const handlePause = useCallback(() => {
    commitAction((now) => {
      const next = pauseSessionTimer(timer, now);
      setAnnouncement(
        next.status === 'completed'
          ? 'Session complete. Nice work!'
          : 'Learning session timer paused.'
      );
      return next;
    });
  }, [commitAction, timer]);

  const handleResume = useCallback(() => {
    commitAction((now) => resumeSessionTimer(timer, now), 'Learning session timer resumed.');
    setConfirmEndOpen(false);
  }, [commitAction, timer]);

  const handleConfirmEnd = useCallback(() => {
    commitAction((now) => endSessionTimer(now), 'Learning session ended.');
    setConfirmEndOpen(false);
    setPickerOpen(false);
  }, [commitAction]);

  const handleDismissComplete = useCallback(() => {
    commitAction((now) => dismissCompletedSession(now), 'Session timer reset.');
    setPickerOpen(false);
  }, [commitAction]);

  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';
  const isConfigured = timer.status === 'configured';
  const isCompleted = timer.status === 'completed';

  const alignLeft =
    position !== null &&
    typeof window !== 'undefined' &&
    position.x < window.innerWidth / 2;

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Learning session timer"
      data-testid="floating-session-timer"
      className={
        position === null
          ? 'fixed right-3 top-[100px] z-[35] flex max-w-[calc(100vw-64px)] flex-col items-end gap-2 sm:right-5 sm:top-[76px] sm:max-w-xs'
          : `fixed z-[35] flex max-w-[calc(100vw-16px)] flex-col gap-2 sm:max-w-xs ${alignLeft ? 'items-start' : 'items-end'}`
      }
      style={position !== null ? { left: `${position.x}px`, top: `${position.y}px` } : undefined}
    >
      {/* Screen-reader status announcements only on state transitions */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Compact Floating Pill */}
      <div
        onPointerDown={handlePillPointerDown}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest('button, input, a')) {
            handleResetPosition();
          }
        }}
        title="Drag to move timer (double-click to reset position)"
        className={`flex touch-none select-none items-center gap-2 rounded-lg border px-2.5 py-1.5 shadow-md backdrop-blur-sm transition-colors ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          borderColor: isCompleted
            ? 'var(--status-success)'
            : isRunning
              ? 'var(--border-strong)'
              : 'var(--border-subtle)',
          backgroundColor: isCompleted ? 'var(--status-success-bg)' : 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
      >
        <GripVertical
          className="h-3.5 w-3.5 shrink-0 opacity-60"
          style={{ color: 'var(--text-secondary)' }}
          aria-hidden="true"
        />
        {/* Icon or Circular Progress Ring */}
        {isRunning || isPaused || isConfigured || isCompleted ? (
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
            <svg
              className="-rotate-90"
              width="32"
              height="32"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <circle
                cx="16"
                cy="16"
                r={RING_RADIUS}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="2.5"
              />
              <circle
                cx="16"
                cy="16"
                r={RING_RADIUS}
                fill="none"
                stroke={isCompleted ? 'var(--status-success)' : 'var(--text-primary)'}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                style={{
                  transition: 'stroke-dashoffset 0.35s linear',
                  opacity: isPaused ? 0.55 : 1,
                }}
              />
            </svg>
            {isCompleted ? (
              <Check
                className="motion-safe:animate-pulse absolute h-3.5 w-3.5"
                style={{ color: 'var(--status-success)' }}
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="absolute h-3 w-3"
                style={{ color: isPaused ? 'var(--text-secondary)' : 'var(--text-primary)' }}
                aria-hidden="true"
              />
            )}
          </div>
        ) : (
          <Clock
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--text-secondary)' }}
            aria-hidden="true"
          />
        )}

        {/* Time & Status */}
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="font-mono text-xs font-semibold tabular-nums tracking-tight"
            style={{
              color: isCompleted
                ? 'var(--status-success)'
                : isPaused
                  ? 'var(--text-secondary)'
                  : 'var(--text-primary)',
            }}
          >
            {displayTime}
          </span>
          {isPaused && (
            <span
              className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              Paused
            </span>
          )}
        </div>

        {/* Actions */}
        {timer.status === 'idle' && (
          <button
            type="button"
            onClick={() => {
              setPickerOpen((open) => !open);
              setConfirmEndOpen(false);
              setCustomError(null);
            }}
            aria-expanded={pickerOpen}
            className="rounded border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            Set goal
          </button>
        )}

        {isConfigured && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleStart}
              aria-label="Start session timer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>Start</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPickerOpen((open) => !open);
                setCustomError(null);
              }}
              aria-label="Change goal duration"
              className="rounded border px-1.5 py-1 text-[11px] transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleConfirmEnd}
              aria-label="Clear session goal"
              className="rounded p-1 transition-colors hover:bg-[var(--bg-elevated)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {isRunning && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePause}
              aria-label="Pause session timer"
              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Pause className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Pause</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmEndOpen((open) => !open);
                setPickerOpen(false);
              }}
              aria-label="End session timer"
              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Square className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">End</span>
            </button>
          </div>
        )}

        {isPaused && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleResume}
              aria-label="Resume session timer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Resume</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmEndOpen((open) => !open);
                setPickerOpen(false);
              }}
              aria-label="End session timer"
              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Square className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">End</span>
            </button>
          </div>
        )}

        {isCompleted && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPickerOpen((open) => !open);
                setCustomError(null);
              }}
              aria-label="Set another study goal"
              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={handleDismissComplete}
              className="rounded px-2 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              Done
            </button>
          </div>
        )}
      </div>

      {/* Completion Banner */}
      {isCompleted && !pickerOpen && (
        <div
          className="w-64 rounded-lg border p-3 text-xs shadow-lg"
          style={{
            borderColor: 'var(--status-success)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold" style={{ color: 'var(--status-success)' }}>
              Session complete. Nice work!
            </span>
            <button
              type="button"
              onClick={handleDismissComplete}
              aria-label="Dismiss completion message"
              className="rounded p-0.5 hover:bg-[var(--bg-elevated)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Planned {Math.round(timer.durationMs / 60_000)}m session finished.
          </p>
        </div>
      )}

      {/* Early End Confirmation */}
      {confirmEndOpen && (isRunning || isPaused) && (
        <div
          role="dialog"
          aria-label="Confirm ending session early"
          className="w-64 rounded-lg border p-3 text-xs shadow-lg"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <p className="font-semibold">End session early?</p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Ending early resets the timer and does not mark this goal complete.
          </p>
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmEndOpen(false)}
              className="rounded border px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              Keep going
            </button>
            <button
              type="button"
              onClick={handleConfirmEnd}
              className="rounded px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              End session
            </button>
          </div>
        </div>
      )}

      {/* Goal Duration Selector Popover */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-label="Set study duration goal"
          className="w-64 rounded-lg border p-3 text-xs shadow-lg"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Study Goal
            </span>
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setCustomError(null);
              }}
              aria-label="Cancel goal selection"
              className="rounded p-0.5 hover:bg-[var(--bg-elevated)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-5 gap-1.5">
            {PRESET_SESSION_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => handleSelectPreset(mins)}
                className="rounded border py-1.5 font-mono text-[11px] font-medium transition-colors hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {mins}m
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} className="mt-3 space-y-1.5">
            <label
              htmlFor="custom-session-minutes"
              className="block text-[11px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Custom minutes ({MIN_CUSTOM_SESSION_MINUTES}–{MAX_CUSTOM_SESSION_MINUTES})
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="custom-session-minutes"
                type="number"
                inputMode="numeric"
                min={MIN_CUSTOM_SESSION_MINUTES}
                max={MAX_CUSTOM_SESSION_MINUTES}
                placeholder="e.g. 20"
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  if (customError) setCustomError(null);
                }}
                className="w-full rounded border px-2 py-1 font-mono text-xs"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                className="shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                Set
              </button>
            </div>
            {customError && (
              <p className="text-[11px]" style={{ color: 'var(--status-error)' }}>
                {customError}
              </p>
            )}
          </form>

          <div className="mt-2.5 flex justify-end border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setCustomError(null);
              }}
              className="text-[11px] underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
