import type {
  LearnerState,
  Lesson,
  RevisionConfidence,
  RevisionScheduleRecord,
} from '@/types/curriculum';

const DAY_MS = 24 * 60 * 60 * 1000;

export type RevisionStatus = 'overdue' | 'due' | 'upcoming';

export interface RevisionQueueItem {
  lessonId: string;
  lessonTitle: string;
  courseId?: string;
  status: RevisionStatus;
  dueAt: string;
  intervalDays: number;
  repetitions: number;
  reason: string;
  unsolvedCount: number;
  isDifficult: boolean;
  isBookmarked: boolean;
  openQuestionsCount: number;
}

export function scheduleNextReview(
  existing: RevisionScheduleRecord | undefined,
  lessonId: string,
  confidence: RevisionConfidence,
  nowMs: number = Date.now()
): RevisionScheduleRecord {
  const prevEf = existing?.easeFactor ?? 2.5;
  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.intervalDays ?? 1;

  let repetitions = prevReps;
  let intervalDays = prevInterval;
  let easeFactor = prevEf;

  if (confidence === 'again') {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, Number((prevEf - 0.2).toFixed(2)));
  } else if (confidence === 'hard') {
    repetitions = Math.max(1, prevReps);
    intervalDays = Math.max(1, Math.round(prevInterval * 1.2));
    easeFactor = Math.max(1.3, Number((prevEf - 0.15).toFixed(2)));
  } else if (confidence === 'good') {
    repetitions = prevReps + 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.max(3, Math.round(prevInterval * prevEf));
  } else {
    // 'easy'
    repetitions = prevReps + 1;
    if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.max(4, Math.round(prevInterval * prevEf * 1.3));
    easeFactor = Math.min(2.8, Number((prevEf + 0.1).toFixed(2)));
  }

  return {
    lessonId,
    intervalDays,
    repetitions,
    easeFactor,
    dueAt: new Date(nowMs + intervalDays * DAY_MS).toISOString(),
    lastReviewedAt: new Date(nowMs).toISOString(),
    lastConfidence: confidence,
  };
}

export function deferReviewByDays(
  existing: RevisionScheduleRecord | undefined,
  lessonId: string,
  days: number,
  nowMs: number = Date.now()
): RevisionScheduleRecord {
  const safeDays = Math.max(1, Math.round(days));
  return {
    lessonId,
    intervalDays: existing?.intervalDays ?? safeDays,
    repetitions: existing?.repetitions ?? 0,
    easeFactor: existing?.easeFactor ?? 2.5,
    dueAt: new Date(nowMs + safeDays * DAY_MS).toISOString(),
    lastReviewedAt: existing?.lastReviewedAt ?? new Date(nowMs).toISOString(),
    lastConfidence: existing?.lastConfidence ?? 'good',
  };
}

export function classifyDueStatus(dueAtIso: string, nowMs: number = Date.now()): RevisionStatus {
  const dueMs = Date.parse(dueAtIso);
  if (!Number.isFinite(dueMs)) return 'due';
  if (dueMs <= nowMs - DAY_MS) return 'overdue';
  if (dueMs <= nowMs) return 'due';
  return 'upcoming';
}

/**
 * Builds a unified, duplicate-free spaced-repetition queue from existing learner state
 * (unsolved attempts, difficult flags, solved mastery refreshers, bookmarks, and open questions).
 */
export function deriveRevisionQueue(
  state: LearnerState,
  installedLessons: Lesson[],
  nowMs: number = Date.now()
): RevisionQueueItem[] {
  const lessonMap = new Map(installedLessons.map((l) => [l.id, l]));
  const candidateIds = new Set<string>();

  for (const id of Object.keys(state.lessonProgress)) candidateIds.add(id);
  for (const id of state.difficultTopics) candidateIds.add(id);
  for (const bm of state.bookmarks) candidateIds.add(bm.lessonId);
  for (const note of state.notes) {
    if (note.isQuestion && note.lessonId) candidateIds.add(note.lessonId);
  }
  for (const id of Object.keys(state.revisionSchedules ?? {})) candidateIds.add(id);

  const items: RevisionQueueItem[] = [];

  for (const lessonId of candidateIds) {
    const lesson = lessonMap.get(lessonId);
    const rec = state.lessonProgress[lessonId];
    const sched = state.revisionSchedules?.[lessonId];
    const isDifficult = state.difficultTopics.includes(lessonId);
    const isBookmarked = state.bookmarks.some((b) => b.lessonId === lessonId);
    const openQuestionsCount = state.notes.filter(
      (n) => n.isQuestion && n.lessonId === lessonId
    ).length;

    const unsolvedPractice = Object.values(rec?.practiceResults ?? {}).filter(
      (r) => r.attempts > 0 && !r.solved
    ).length;
    const unsolvedAssess = Object.values(rec?.assessmentResults ?? {}).filter(
      (r) => r.attempts > 0 && !r.solved
    ).length;
    const unsolvedCount = unsolvedPractice + unsolvedAssess;

    const hasActivity = Boolean(
      rec || isDifficult || isBookmarked || openQuestionsCount > 0 || sched
    );
    if (!hasActivity) continue;

    // Explicit schedule takes precedence for dueAt, otherwise bootstrap sensibly from history
    let dueAt: string;
    if (sched) {
      dueAt = sched.dueAt;
    } else if (unsolvedCount > 0 || isDifficult || openQuestionsCount > 0) {
      dueAt = new Date(nowMs - 60_000).toISOString(); // due immediately
    } else if (rec?.masteredAt || rec?.lastVisitedAt) {
      const anchorMs = Date.parse(rec.masteredAt ?? rec.lastVisitedAt);
      const baseMs = Number.isFinite(anchorMs) ? anchorMs : nowMs;
      dueAt = new Date(baseMs + 3 * DAY_MS).toISOString();
    } else {
      dueAt = new Date(nowMs).toISOString();
    }

    const status = classifyDueStatus(dueAt, nowMs);

    const reasons: string[] = [];
    if (unsolvedCount > 0) {
      reasons.push(`${unsolvedCount} unsolved attempt${unsolvedCount > 1 ? 's' : ''}`);
    }
    if (isDifficult) reasons.push('Flagged difficult');
    if (openQuestionsCount > 0) {
      reasons.push(`${openQuestionsCount} open question${openQuestionsCount > 1 ? 's' : ''}`);
    }
    if (isBookmarked) reasons.push('Bookmarked');
    if (reasons.length === 0) {
      reasons.push(
        rec?.status === 'mastered'
          ? 'Spaced retention check for mastered concept'
          : 'Previously visited chapter refresher'
      );
    }

    items.push({
      lessonId,
      lessonTitle: lesson?.title ?? lessonId,
      courseId: lesson?.courseId,
      status,
      dueAt,
      intervalDays: sched?.intervalDays ?? (unsolvedCount > 0 || isDifficult ? 1 : 3),
      repetitions: sched?.repetitions ?? 0,
      reason: reasons.join(' · '),
      unsolvedCount,
      isDifficult,
      isBookmarked,
      openQuestionsCount,
    });
  }

  const rank: Record<RevisionStatus, number> = { overdue: 0, due: 1, upcoming: 2 };
  return items.sort((a, b) => {
    const rDiff = rank[a.status] - rank[b.status];
    if (rDiff !== 0) return rDiff;
    return Date.parse(a.dueAt) - Date.parse(b.dueAt);
  });
}
