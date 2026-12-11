import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceActiveLearningSession,
  applyLearningDelta,
  canAcquireOrHoldLease,
  createActiveLearningSession,
  createEmptyLearningTimeState,
  getTodayLearningSeconds,
  getWeeklyLearningSeconds,
  INACTIVITY_TIMEOUT_MS,
  isEligibleLearningRoute,
  LEASE_TTL_MS,
} from '../src/lib/learning-time/tracker';
import {
  classifyDueStatus,
  deferReviewByDays,
  deriveRevisionQueue,
  scheduleNextReview,
} from '../src/lib/revision/scheduler';
import {
  appendChapterNotePoint,
  createInitialLearnerState,
  mergeLearnerStates,
  migrateLearnerState,
} from '../src/lib/storage/learnerStore';
import type { Lesson } from '../src/types/curriculum';

test('Chapter notes: append points into one chapter note and preserve them through storage sanitization', () => {
  const legacyNotes = [
    {
      id: 'newer-note',
      lessonId: 'chapter-1',
      title: 'Chapter notes',
      content: 'Second point',
      isQuestion: false,
      isDifficult: false,
      updatedAt: '2026-01-02T00:00:00.000Z',
    },
    {
      id: 'older-note',
      lessonId: 'chapter-1',
      title: 'Older note',
      content: 'First point',
      isQuestion: true,
      isDifficult: false,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];
  const appended = appendChapterNotePoint(legacyNotes, {
    lessonId: 'chapter-1',
    title: 'Chapter notes',
    content: 'Selected passage',
    isQuestion: false,
    isDifficult: false,
  });

  assert.equal(appended.notes.length, 1);
  assert.deepEqual(appended.notes[0].points, [
    'First point',
    'Second point',
    'Selected passage',
  ]);
  assert.equal(appended.notes[0].content, 'First point\nSecond point\nSelected passage');
  assert.deepEqual(appended.removedIds, ['older-note']);

  const state = createInitialLearnerState();
  state.notes = appended.notes;
  const restored = migrateLearnerState(JSON.parse(JSON.stringify(state))).state;
  assert.deepEqual(restored.notes[0].points, appended.notes[0].points);
});

test('Learning Time: route eligibility excludes browsing and counts only eligible study routes', () => {
  assert.equal(isEligibleLearningRoute('/lessons/py-14-names-objects-memory'), true);
  assert.equal(isEligibleLearningRoute('/projects'), true);

  assert.equal(isEligibleLearningRoute('/'), false);
  assert.equal(isEligibleLearningRoute('/library'), false);
  assert.equal(isEligibleLearningRoute('/catalog'), false);
  assert.equal(isEligibleLearningRoute('/catalog/books/python'), false);
  assert.equal(isEligibleLearningRoute('/learning-paths'), false);
  assert.equal(isEligibleLearningRoute('/notes'), false);
  assert.equal(isEligibleLearningRoute('/settings'), false);
});

test('Learning Time: enforces 2-minute inactivity cutoff, OS suspension clamping, and visibility pause', () => {
  const t0 = Date.UTC(2026, 11, 10, 10, 0, 0);
  let session = createActiveLearningSession({
    id: 'sess-1',
    activityType: 'reading',
    bookId: 'python',
    chapterId: 'py-14-names-objects-memory',
    title: 'Names, Objects, References',
    nowMs: t0,
  });

  // 45s of active visible reading
  const step1 = advanceActiveLearningSession(session, t0 + 45_000, true);
  assert.equal(step1.deltaSeconds, 45);
  assert.equal(step1.nextSession.paused, false);
  session = step1.nextSession;

  // Simulate 15-minute OS sleep / tab inactivity without interaction:
  // Only up to lastInteractionMs + 2m (75s remaining) may be credited, then paused!
  const step2 = advanceActiveLearningSession(session, t0 + 15 * 60_000, true);
  assert.equal(step2.deltaSeconds, INACTIVITY_TIMEOUT_MS / 1000 - 45); // 75s
  assert.equal(step2.nextSession.paused, true);
  session = step2.nextSession;

  // Further ticks while paused credit 0s
  const step3 = advanceActiveLearningSession(session, t0 + 20 * 60_000, true);
  assert.equal(step3.deltaSeconds, 0);

  // Tab hidden pauses immediately even before 2m timeout
  const visSess = createActiveLearningSession({
    id: 'sess-vis',
    activityType: 'coding',
    bookId: 'python',
    chapterId: 'py-01-variables-types',
    nowMs: t0,
  });
  const hiddenStep = advanceActiveLearningSession(visSess, t0 + 30_000, false);
  assert.equal(hiddenStep.deltaSeconds, 30);
  assert.equal(hiddenStep.nextSession.paused, true);
});

test('Learning Time: multi-tab lease prevents double-counting and recovers from crashed tab', () => {
  const t0 = Date.UTC(2026, 11, 10, 10, 0, 0);
  const lease = { tabId: 'tab-A', sessionId: 's-1', heartbeatAtMs: t0 };

  // Tab A holds lease
  assert.equal(canAcquireOrHoldLease(lease, 'tab-A', t0 + 5_000), true);
  // Concurrent Tab B cannot silently steal active lease without user forceClaim
  assert.equal(canAcquireOrHoldLease(lease, 'tab-B', t0 + 5_000, false), false);
  // Active interaction in Tab B can explicitly claim focus
  assert.equal(canAcquireOrHoldLease(lease, 'tab-B', t0 + 5_000, true), true);
  // If Tab A crashed, lease expires deterministically after LEASE_TTL_MS
  assert.equal(canAcquireOrHoldLease(lease, 'tab-B', t0 + LEASE_TTL_MS + 1, false), true);

  // Multi-tab state merge never double-counts identical session or daily totals
  const baseA = createInitialLearnerState();
  const baseB = createInitialLearnerState();
  const s = createActiveLearningSession({
    id: 'sess-shared',
    activityType: 'experiment',
    bookId: 'python',
    chapterId: 'py-02-control-flow-functions',
    nowMs: t0,
  });
  baseA.learningTime = applyLearningDelta(createEmptyLearningTimeState(), {
    session: s,
    deltaSeconds: 60,
    dateKey: '2026-12-10',
    endedAtMs: t0 + 60_000,
  });
  baseB.learningTime = applyLearningDelta(createEmptyLearningTimeState(), {
    session: s,
    deltaSeconds: 90,
    dateKey: '2026-12-10',
    endedAtMs: t0 + 90_000,
  });
  const merged = mergeLearnerStates(baseA, baseB);
  assert.equal(merged.learningTime?.totalActiveSeconds, 90);
  assert.equal(merged.learningTime?.dailySeconds['2026-12-10'], 90);
  assert.equal(merged.learningTime?.byBookSeconds['python'], 90);
  assert.equal(merged.learningTime?.byChapterSeconds['py-02-control-flow-functions'], 90);
  assert.equal(merged.learningTime?.sessions.length, 1);
});

test('Learning Time: daily, rolling 7-day weekly, lifetime, and per-book totals aggregate accurately', () => {
  const nowMs = Date.UTC(2026, 11, 10, 12, 0, 0);
  let lt = createEmptyLearningTimeState();
  const s1 = createActiveLearningSession({
    id: 's-py',
    activityType: 'reading',
    bookId: 'python',
    chapterId: 'py-01-variables-types',
    nowMs,
  });
  lt = applyLearningDelta(lt, { session: s1, deltaSeconds: 120, dateKey: '2026-12-10', endedAtMs: nowMs + 120_000 });
  const s2 = createActiveLearningSession({
    id: 's-old',
    activityType: 'coding',
    bookId: 'linux',
    chapterId: 'linux-01-wsl2-ubuntu',
    nowMs: nowMs - 10 * 86400_000,
  });
  lt = applyLearningDelta(lt, { session: s2, deltaSeconds: 300, dateKey: '2026-11-30', endedAtMs: nowMs });

  assert.equal(getTodayLearningSeconds(lt, nowMs), 120);
  assert.equal(getWeeklyLearningSeconds(lt, nowMs), 120);
  assert.equal(lt.totalActiveSeconds, 420);
  assert.equal(lt.byBookSeconds['python'], 120);
  assert.equal(lt.byBookSeconds['linux'], 300);

  // Round-trip through migrateLearnerState preserves all metrics
  const state = createInitialLearnerState();
  state.learningTime = lt;
  const migrated = migrateLearnerState(JSON.parse(JSON.stringify(state)));
  assert.equal(migrated.state.learningTime?.totalActiveSeconds, 420);
  assert.equal(migrated.state.learningTime?.sessions.length, 2);
});

test('Spaced Repetition: schedules reviews, classifies due/overdue/upcoming, defers cleanly, and avoids duplicates', () => {
  const nowMs = Date.UTC(2026, 11, 10, 12, 0, 0);
  const s1 = scheduleNextReview(undefined, 'py-01-variables-types', 'good', nowMs);
  assert.equal(s1.intervalDays, 1);
  assert.equal(classifyDueStatus(s1.dueAt, nowMs), 'upcoming');

  const s2 = scheduleNextReview(s1, 'py-01-variables-types', 'good', nowMs + 86400_000);
  assert.equal(s2.intervalDays, 3);
  assert.equal(s2.repetitions, 2);

  const deferred = deferReviewByDays(s2, 'py-01-variables-types', 2, nowMs);
  assert.equal(classifyDueStatus(deferred.dueAt, nowMs), 'upcoming');
  assert.equal(classifyDueStatus(deferred.dueAt, nowMs + 2 * 86400_000), 'due');
  assert.equal(classifyDueStatus(deferred.dueAt, nowMs + 3 * 86400_000), 'overdue');

  // Derive queue across unsolved attempt + difficult flag + bookmark + mastered refresher without duplicates
  const learner = createInitialLearnerState();
  learner.lessonProgress['py-01-variables-types'] = {
    lessonId: 'py-01-variables-types',
    status: 'mastered',
    experimentRun: true,
    visualizationExplored: true,
    practiceResults: {
      'py01-p1': { attempts: 1, solved: true, hintsUsed: 0, lastUpdatedAt: new Date(nowMs - 5 * 86400_000).toISOString() },
    },
    assessmentResults: {},
    masteryChallengePassed: true,
    lastVisitedAt: new Date(nowMs - 5 * 86400_000).toISOString(),
    masteredAt: new Date(nowMs - 5 * 86400_000).toISOString(),
  };
  learner.lessonProgress['py-03-collections'] = {
    lessonId: 'py-03-collections',
    status: 'practiced',
    experimentRun: true,
    visualizationExplored: false,
    practiceResults: {
      'py03-p1': { attempts: 2, solved: false, hintsUsed: 1, lastUpdatedAt: new Date(nowMs).toISOString() },
    },
    assessmentResults: {},
    masteryChallengePassed: false,
    lastVisitedAt: new Date(nowMs).toISOString(),
  };
  learner.difficultTopics = ['py-03-collections'];
  learner.bookmarks = [
    { id: 'bm-1', lessonId: 'py-03-collections', label: 'Collections', createdAt: new Date(nowMs).toISOString() },
  ];

  const stubLessons = [
    { id: 'py-01-variables-types', title: 'Variables & Types', courseId: 'python' },
    { id: 'py-03-collections', title: 'Dictionaries & Sets', courseId: 'python' },
  ] as unknown as Lesson[];

  const queue = deriveRevisionQueue(learner, stubLessons, nowMs);
  assert.equal(queue.length, 2); // No duplicate for py-03-collections despite having unsolved + difficult + bookmark!
  const py03 = queue.find((q) => q.lessonId === 'py-03-collections');
  const py01 = queue.find((q) => q.lessonId === 'py-01-variables-types');
  assert.ok(py03 && py03.status === 'due' && py03.reason.includes('unsolved attempt'));
  assert.ok(py01 && py01.status === 'overdue' && py01.reason.includes('mastered'));
});
