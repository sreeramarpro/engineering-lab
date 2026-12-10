# Engineering Lab — Learning Experience, UI/UX & Platform Completion Report

**Date:** 2026-12-10  
**Scope:** Active Learning Time, Local-First Spaced-Repetition Revision System, Responsive & Accessibility Verification, and Full Platform Integration

---

## 1. Implemented Features

### Priority 1 — Active Learning Time (`src/lib/learning-time/`)
- **Explicit Activity Eligibility:** Counts active engagement only on eligible learning surfaces (`/lessons/[lessonId]` for `reading`, `coding`, `experiment`, `assessment`, and `/projects` for `project`), explicitly excluding `/`, `/library`, `/catalog/*`, `/learning-paths`, `/notes`, and `/settings`.
- **Data Model (`LearnerState.learningTime`):**
  - `totalActiveSeconds`, `dailySeconds` (`YYYY-MM-DD`), `byBookSeconds`, `byChapterSeconds`, `byActivitySeconds` (`reading`, `coding`, `experiment`, `assessment`, `project`), and `sessions[]` (capped at 100 recent sessions).
  - Rolling 7-day weekly and today totals are derived from `dailySeconds` without duplicating counters.
- **Session Lifecycle & Suspension Protection (`tracker.ts`, `useLearningTimeSession.ts`):**
  - Uses pure timestamp accounting (`advanceActiveLearningSession`) rather than trusting raw interval counts.
  - Pauses immediately when `document.visibilityState === 'hidden'` or after **2 minutes** (`120,000 ms`) without meaningful interaction (`pointerdown`, `keydown`, `scroll`, `typing`, `running code`, `submitting`).
  - Clamps OS sleep, tab backgrounding, and suspension gaps at `min(nowMs, lastInteractionMs + 2m)`.
  - Flushes pending deltas on `visibilitychange`, `pagehide`, and `beforeunload`.
- **Multi-Tab Coordination & Recovery:**
  - Uses a `localStorage` tab lease (`engineering-lab-active-learning-lease-v1`, 15s TTL) plus `BroadcastChannel` (`engineering-lab-learning-time-v1`) so only the active focused tab accumulates time.
  - Crashed or closed tabs expire deterministically after `LEASE_TTL_MS` (15s), and `mergeLearnerStates()` uses `Math.max` per session/date/book/chapter/activity so concurrent saves never double-count.
- **Dashboard Integration (`DashboardView.tsx`):**
  - Displays Today, Last 7 Days, and Lifetime active study time alongside Per-Book / Top-Chapter breakdowns and Recent Study Sessions, clearly separated from app-open time with zero streaks or gamification.

### Priority 2 — Local-First Spaced-Repetition Revision System (`src/lib/revision/scheduler.ts`, `src/app/notes/page.tsx`)
- **Single-Record-Per-Topic Schedule (`LearnerState.revisionSchedules`):**
  - Stores `{ lessonId, intervalDays, repetitions, easeFactor, dueAt, lastReviewedAt, lastConfidence }` keyed by `lessonId` (never creating duplicates).
- **Transparent Scheduling (`scheduleNextReview`, `deferReviewByDays`):**
  - Supports `again` (1d reset), `hard` (`1.2x`), `good` (`1d -> 3d -> round(prev * ef)`), `easy` (`3d -> round(prev * ef * 1.3)`), and `Defer +2d`, classifying items into `overdue`, `due`, and `upcoming`.
- **Unified Revision Queue (`deriveRevisionQueue`):**
  - Integrates unsolved attempts, flagged difficult topics, solved/mastered concept refreshers (+3d initial schedule), bookmarks, and open questions, showing a clear **Why** explanation for every item while preserving all historical attempts.

### Priority 3 — Responsive & Accessibility Verification & Fixes
- Audited `/`, `/library`, `/learning-paths`, `/notes?tab=revision`, and `/lessons/py-14-names-objects-memory` in headless Chrome at `375px`, `768px`, and `1440px`.
- **Defects discovered & fixed during live Chrome verification:**
  1. `/learning-paths` had a `7px` horizontal overflow at `375px` (`382px` vs `375px`) — fixed by adding `min-w-0 overflow-x-hidden` on the container in [src/app/learning-paths/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/learning-paths/page.tsx).
  2. Mobile (`375px`) had 3 unlabeled icon-only buttons in [ThemeToggle.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/ThemeToggle.tsx) because `<span className="hidden sm:inline">` hid labels below `640px` — fixed by adding `aria-label={`${opt.label} theme`}` on each theme toggle button.
- **Re-verified in headless Chrome after `npm run build`:** All **15/15** viewport × route checks passed with **`0px` horizontal overflow**, **`0` unlabeled buttons**, and **`<main id="main-content">` landmarks present**.

---

## 2. Modified & Added Files

- [src/types/curriculum.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/types/curriculum.ts) — Added `LearningTimeState`, `LearningSessionRecord`, `LearningActivityType`, `RevisionScheduleRecord`, `RevisionConfidence`.
- [src/lib/learning-time/tracker.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/learning-time/tracker.ts) — Pure timestamp tracker, eligibility rules, lease helpers, daily/weekly/book/chapter aggregation.
- [src/lib/learning-time/useLearningTimeSession.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/learning-time/useLearningTimeSession.ts) — Client hook managing activity listeners, 2-min idle pause, `visibilitychange`/`pagehide`/`beforeunload` flushes, and multi-tab `BroadcastChannel`/lease coordination.
- [src/lib/revision/scheduler.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/revision/scheduler.ts) — Spaced-repetition scheduler (`scheduleNextReview`, `deferReviewByDays`, `deriveRevisionQueue`).
- [src/lib/storage/learnerStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/storage/learnerStore.ts) — Sanitization, v1/v2 migration compatibility, and multi-tab `mergeLearnerStates` for `learningTime` and `revisionSchedules`.
- [src/context/LearnerContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LearnerContext.tsx) — Exposed `recordLearningTimeDelta`, `recordRevisionReview`, and `deferRevisionReview`.
- [src/components/lesson/LessonView.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lesson/LessonView.tsx) — Wired active Learning Time (`reading`, `coding`, `experiment`, `assessment`), chapter position, Section ToC, mandatory prerequisite badges, and mobile quick actions.
- [src/app/projects/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/projects/page.tsx) — Wired active Learning Time for capstone work (`project`).
- [src/components/dashboard/DashboardView.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/dashboard/DashboardView.tsx) — Integrated Active Learning Time analytics, prerequisite-aware recommendations, and Needs Attention queue.
- [src/app/notes/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/notes/page.tsx) — Upgraded Revision Queue with spaced-repetition due/overdue/upcoming states and review/deferral controls.
- [src/app/learning-paths/page.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/app/learning-paths/page.tsx) — Added prerequisite readiness labels and fixed `375px` horizontal overflow.
- [src/components/shell/ThemeToggle.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/ThemeToggle.tsx) — Added `aria-label` to all 3 theme buttons for mobile screen-reader accessibility.
- [tests/learning-time-and-revision.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/learning-time-and-revision.test.ts) & [package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json) — Added 5 unit tests covering eligibility, 2-min idle/sleep clamping, visibility pause, multi-tab lease/merge, aggregation, and spaced-repetition scheduling.

---

## 3. Verification Results

| Check | Command / Tool | Outcome |
|---|---|---|
| Full Test Suite | `npm test` | **55 passed, 0 failed** (0 skipped, 0 cancelled) |
| TypeScript | `npm run typecheck` | **Passed** (0 errors) |
| ESLint | `npm run lint` | **Passed** (0 errors, 0 warnings) |
| Production Build | `npm run build` | **Passed** (58/58 routes built) |
| Responsive & A11y Audit | Headless Chrome CDP (`375px`, `768px`, `1440px`) | **15/15 passed**: `overflowPx === 0`, `unlabeledButtons === 0`, `hasMain === true` across all 5 tested routes |

---

## 4. Known Limitations

- **Curriculum & Benchmark Integrity:** Python Fundamentals `2.0.0` curriculum content, lifecycle status (`draft` / `pending_human_review`), and `content/samples/benchmark-python-memory/` remain untouched.
- **Multi-tab & sleep verification:** Tested deterministically via `tests/learning-time-and-revision.test.ts` unit simulations rather than multi-window OS sleep testing.
