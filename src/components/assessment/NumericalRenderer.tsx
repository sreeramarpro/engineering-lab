'use client';

import React, { useState } from 'react';
import { evaluateNumericalSubmission, EvaluationOutcome } from '@/lib/assessment/evaluator';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

export function NumericalQuestionRenderer({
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
  const [value, setValue] = useState<string>(record?.lastAnswer ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    onSubmitOutcome(evaluateNumericalSubmission(exercise, value));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`num-${exercise.id}`}>
          Numeric answer for {exercise.title}
        </label>
        <input
          id={`num-${exercise.id}`}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter numeric value…"
          className="w-48 rounded border px-3 py-1.5 font-mono text-xs focus:outline-none focus:ring-1"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        />
        {exercise.unit && (
          <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
            {exercise.unit}
          </span>
        )}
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
        Submit Value
      </button>
    </form>
  );
}
