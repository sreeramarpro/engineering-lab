'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  evaluateMatchingSubmission,
  evaluateOrderingSubmission,
  EvaluationOutcome,
} from '@/lib/assessment/evaluator';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

function parseOrderAnswer(exercise: PracticeExercise, record?: ExerciseAttemptRecord): string[] {
  const defaultIds = (exercise.orderingItems ?? []).map((it) => it.id);
  if (!record?.lastAnswer) return defaultIds;
  try {
    const parsed = JSON.parse(record.lastAnswer) as unknown;
    if (
      Array.isArray(parsed) &&
      parsed.length === defaultIds.length &&
      defaultIds.every((id) => parsed.includes(id))
    ) {
      return parsed as string[];
    }
  } catch {
    return defaultIds;
  }
  return defaultIds;
}

export function OrderingQuestionRenderer({
  exercise,
  record,
  disabled,
  onSubmitOutcome,
}: {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  disabled?: boolean;
  onSubmitOutcome: (outcome: EvaluationOutcome) => void;
}) {
  const itemsById = useMemo(
    () => new Map((exercise.orderingItems ?? []).map((it) => [it.id, it])),
    [exercise.orderingItems]
  );
  const [orderIds, setOrderIds] = useState<string[]>(() => parseOrderAnswer(exercise, record));

  const move = (idx: number, delta: -1 | 1) => {
    if (disabled) return;
    const target = idx + delta;
    if (target < 0 || target >= orderIds.length) return;
    const next = [...orderIds];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setOrderIds(next);
  };

  return (
    <div className="space-y-3">
      <ol className="space-y-2" aria-label="Sequence items to reorder">
        {orderIds.map((id, idx) => {
          const item = itemsById.get(id);
          if (!item) return null;
          return (
            <li
              key={id}
              className="flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  #{idx + 1}
                </span>
                <span className="text-xs sm:text-sm">{item.text}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label={`Move step ${idx + 1} up`}
                  className="rounded border p-1 transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-35"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={disabled || idx === orderIds.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label={`Move step ${idx + 1} down`}
                  className="rounded border p-1 transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-35"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          onSubmitOutcome(evaluateOrderingSubmission(exercise, orderIds));
        }}
        className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
        style={{
          backgroundColor: 'var(--btn-primary-bg)',
          color: 'var(--btn-primary-fg)',
        }}
      >
        Check Order
      </button>
    </div>
  );
}

function parseMatchingAnswer(record?: ExerciseAttemptRecord): Record<string, string> {
  if (!record?.lastAnswer) return {};
  try {
    const parsed = JSON.parse(record.lastAnswer) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    return {};
  }
  return {};
}

export function MatchingQuestionRenderer({
  exercise,
  record,
  disabled,
  onSubmitOutcome,
}: {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  disabled?: boolean;
  onSubmitOutcome: (outcome: EvaluationOutcome) => void;
}) {
  const pairs = useMemo(() => exercise.matchingPairs ?? [], [exercise.matchingPairs]);
  const rightChoices = useMemo(
    () => [...pairs.map((p) => p.right)].sort((a, b) => a.localeCompare(b)),
    [pairs]
  );

  const [assignments, setAssignments] = useState<Record<string, string>>(() =>
    parseMatchingAnswer(record)
  );

  const updatePair = (pairId: string, rightVal: string) => {
    if (disabled) return;
    setAssignments((prev) => ({ ...prev, [pairId]: rightVal }));
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {pairs.map((pair) => (
          <div
            key={pair.id}
            className="grid items-center gap-2 rounded-md border p-3 sm:grid-cols-[1fr_auto_1.2fr]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <div className="font-mono text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
              {pair.left}
            </div>
            <span className="hidden font-mono text-xs sm:inline" style={{ color: 'var(--text-secondary)' }}>
              →
            </span>
            <select
              disabled={disabled}
              aria-label={`Match for ${pair.left}`}
              value={assignments[pair.id] ?? ''}
              onChange={(e) => updatePair(pair.id, e.target.value)}
              className="rounded border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="">Select matching behavior / definition…</option>
              {rightChoices.map((rc) => (
                <option key={rc} value={rc}>
                  {rc}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          onSubmitOutcome(evaluateMatchingSubmission(exercise, assignments));
        }}
        className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
        style={{
          backgroundColor: 'var(--btn-primary-bg)',
          color: 'var(--btn-primary-fg)',
        }}
      >
        Check Matches
      </button>
    </div>
  );
}
