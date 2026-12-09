'use client';

import React, { useState } from 'react';
import {
  evaluateChoiceSubmission,
  EvaluationOutcome,
  normalizeAssessmentType,
} from '@/lib/assessment/evaluator';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

function parseSavedChoice(exercise: PracticeExercise, record?: ExerciseAttemptRecord): number[] {
  if (!record?.lastAnswer) return [];
  const canonical = normalizeAssessmentType(exercise.kind);
  if (canonical === 'multiple-select') {
    try {
      const arr = JSON.parse(record.lastAnswer) as unknown;
      if (Array.isArray(arr)) {
        return arr.filter((n): n is number => typeof n === 'number' && Number.isInteger(n));
      }
    } catch {
      return [];
    }
    return [];
  }
  const n = Number(record.lastAnswer);
  return Number.isInteger(n) && n >= 0 ? [n] : [];
}

export function ChoiceQuestionRenderer({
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
  const canonical = normalizeAssessmentType(exercise.kind);
  const isMulti = canonical === 'multiple-select';
  const options = exercise.options ?? [];

  const [selected, setSelected] = useState<number[]>(() => parseSavedChoice(exercise, record));

  const toggleIndex = (idx: number) => {
    if (disabled) return;
    if (isMulti) {
      setSelected((prev) =>
        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
      );
    } else {
      setSelected([idx]);
    }
  };

  const handleSubmit = () => {
    if (disabled) return;
    const outcome = evaluateChoiceSubmission(exercise, selected);
    onSubmitOutcome(outcome);
  };

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="visually-hidden">
          {exercise.title} {isMulti ? '(select all that apply)' : '(select one answer)'}
        </legend>
        {options.map((opt, idx) => {
          const checked = selected.includes(idx);
          return (
            <label
              key={idx}
              className="flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-2.5 text-sm transition-colors"
              style={{
                borderColor: checked ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: checked ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              }}
            >
              <input
                type={isMulti ? 'checkbox' : 'radio'}
                name={`ex-${exercise.id}`}
                checked={checked}
                onChange={() => toggleIndex(idx)}
                className="mt-1"
              />
              <span className="font-mono text-xs sm:text-sm">{opt}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled || selected.length === 0}
          className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          {isMulti ? 'Check Selected Answers' : 'Submit Answer'}
        </button>
      </div>
    </div>
  );
}
