'use client';

import React, { useState } from 'react';
import {
  evaluateFillCodeBlanksSubmission,
  EvaluationOutcome,
} from '@/lib/assessment/evaluator';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

function parseSavedBlanks(record?: ExerciseAttemptRecord): Record<string, string> {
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

export function FillCodeBlanksRenderer({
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
  const blanks = exercise.blanks ?? [];
  const [answers, setAnswers] = useState<Record<string, string>>(() => parseSavedBlanks(record));

  const updateBlank = (id: string, val: string) => {
    if (disabled) return;
    setAnswers((prev) => ({ ...prev, [id]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    onSubmitOutcome(evaluateFillCodeBlanksSubmission(exercise, answers));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {exercise.codeTemplate && (
        <pre
          className="overflow-x-auto rounded-md border p-3.5 font-mono text-xs leading-relaxed"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-code)',
            color: 'var(--code-text)',
          }}
        >
          {exercise.codeTemplate}
        </pre>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {blanks.map((b, idx) => (
          <label key={b.id} className="block space-y-1 text-xs">
            <span className="font-mono font-medium" style={{ color: 'var(--text-secondary)' }}>
              {b.label ?? `Blank ${idx + 1} (${b.id})`}
            </span>
            <input
              type="text"
              disabled={disabled}
              value={answers[b.id] ?? ''}
              onChange={(e) => updateBlank(b.id, e.target.value)}
              placeholder="Enter Python token or expression…"
              className="w-full rounded border px-3 py-1.5 font-mono text-xs focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
              }}
            />
          </label>
        ))}
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
        style={{
          backgroundColor: 'var(--btn-primary-bg)',
          color: 'var(--btn-primary-fg)',
        }}
      >
        Check Code Blanks
      </button>
    </form>
  );
}
