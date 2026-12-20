import test from 'node:test';
import assert from 'node:assert/strict';
import {
  configureSessionGoal,
  createIdleSessionTimerState,
  dismissCompletedSession,
  endSessionTimer,
  formatCountdown,
  getRemainingMs,
  loadSessionTimerState,
  pauseSessionTimer,
  PRESET_SESSION_MINUTES,
  reconcileTimerState,
  resumeSessionTimer,
  saveSessionTimerState,
  SESSION_TIMER_STORAGE_KEY,
  startSessionTimer,
  validateCustomMinutes,
} from '../src/lib/session-timer/sessionTimerStore';

function installMockWindow() {
  const storage = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
    dispatchEvent: () => true,
  };
  (globalThis as unknown as { window: unknown }).window = mockWindow;
  (globalThis as unknown as { CustomEvent: unknown }).CustomEvent = class {
    type: string;
    constructor(type: string) {
      this.type = type;
    }
  };
  return storage;
}

test('Session timer starts idle at 00:00 and exposes expected presets', () => {
  const idle = createIdleSessionTimerState(1_000);
  assert.equal(idle.status, 'idle');
  assert.equal(getRemainingMs(idle, 1_000), 0);
  assert.equal(formatCountdown(getRemainingMs(idle, 1_000)), '00:00');
  assert.deepEqual([...PRESET_SESSION_MINUTES], [15, 25, 30, 45, 60]);
});

test('Custom duration validation rejects invalid inputs and accepts 1..240 minutes', () => {
  assert.equal(validateCustomMinutes('').ok, false);
  assert.equal(validateCustomMinutes('0').ok, false);
  assert.equal(validateCustomMinutes('-10').ok, false);
  assert.equal(validateCustomMinutes('12.5').ok, false);
  assert.equal(validateCustomMinutes('241').ok, false);

  const valid = validateCustomMinutes('20');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.minutes, 20);
  }
});

test('Preset configuration does not auto-start, and start prevents concurrent timers', () => {
  const t0 = 1_000_000;
  const configured = configureSessionGoal(25, t0);
  assert.equal(configured.status, 'configured');
  assert.equal(configured.durationMs, 25 * 60_000);
  assert.equal(configured.remainingMs, 25 * 60_000);
  assert.equal(configured.deadlineMs, null);

  const running = startSessionTimer(configured, t0 + 5_000);
  assert.equal(running.status, 'running');
  assert.equal(running.deadlineMs, t0 + 5_000 + 25 * 60_000);

  // Attempting to start again while already running does not reset deadline
  const secondStart = startSessionTimer(running, t0 + 65_000);
  assert.equal(secondStart.deadlineMs, running.deadlineMs);
});

test('Pause, resume, and early end preserve or reset state without false completion', () => {
  const t0 = 5_000_000;
  const running = startSessionTimer(configureSessionGoal(30, t0), t0);

  // Pause after 10 minutes
  const paused = pauseSessionTimer(running, t0 + 10 * 60_000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.remainingMs, 20 * 60_000);
  assert.equal(paused.deadlineMs, null);
  assert.equal(formatCountdown(getRemainingMs(paused, t0 + 15 * 60_000)), '20:00');

  // Resume 5 minutes later -> deadline is 20 minutes from resume time
  const resumed = resumeSessionTimer(paused, t0 + 15 * 60_000);
  assert.equal(resumed.status, 'running');
  assert.equal(resumed.deadlineMs, t0 + 35 * 60_000);

  // Early end resets to idle without marking completed
  const ended = endSessionTimer(t0 + 20 * 60_000);
  assert.equal(ended.status, 'idle');
  assert.equal(ended.durationMs, 0);
  assert.equal(ended.remainingMs, 0);
});

test('Backgrounding, reload persistence, expired timer recovery, and dismiss work cleanly', () => {
  const storage = installMockWindow();
  const t0 = 10_000_000;
  const running = startSessionTimer(configureSessionGoal(60, t0), t0);
  assert.equal(formatCountdown(getRemainingMs(running, t0)), '01:00:00');

  saveSessionTimerState(running);
  assert.ok(storage.has(SESSION_TIMER_STORAGE_KEY));

  // Simulated tab backgrounding / reload after 42 minutes (zero drift)
  const after42m = loadSessionTimerState(t0 + 42 * 60_000);
  assert.equal(after42m.status, 'running');
  assert.equal(getRemainingMs(after42m, t0 + 42 * 60_000), 18 * 60_000);
  assert.equal(formatCountdown(getRemainingMs(after42m, t0 + 42 * 60_000)), '18:00');

  // Simulated reload after timer expired -> automatically reconciled to completed
  const after65m = loadSessionTimerState(t0 + 65 * 60_000);
  assert.equal(after65m.status, 'completed');
  assert.equal(getRemainingMs(after65m, t0 + 65 * 60_000), 0);

  const reconciled = reconcileTimerState(running, t0 + 60 * 60_000);
  assert.equal(reconciled.status, 'completed');

  const dismissed = dismissCompletedSession(t0 + 66 * 60_000);
  assert.equal(dismissed.status, 'idle');

  // Verify learning-time and learner-state keys were never touched
  assert.equal(storage.has('engineering-lab-learning-time-v1'), false);
  assert.equal(storage.has('engineering-lab-phase1-state'), false);
});
