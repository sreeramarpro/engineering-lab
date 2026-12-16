'use client';

import React, { useState } from 'react';
import {
  evaluatePracticalChallengeSubmission,
  evaluateShortAnswerSubmission,
  EvaluationOutcome,
  getEffectiveGradingMode,
  normalizeAssessmentType,
} from '@/lib/assessment/evaluator';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

function parseSavedShortAnswer(
  record?: ExerciseAttemptRecord,
  draftContent?: string
): {
  text: string;
  checks: string[];
} {
  const raw = draftContent !== undefined ? draftContent : record?.lastAnswer;
  if (raw === undefined) return { text: '', checks: [] };
  try {
    const parsed = JSON.parse(raw) as {
      response?: string;
      notes?: string;
      checkedRubricIds?: string[];
      checkedCriteriaIds?: string[];
    };
    return {
      text: parsed.response ?? parsed.notes ?? raw,
      checks: parsed.checkedRubricIds ?? parsed.checkedCriteriaIds ?? [],
    };
  } catch {
    return { text: raw, checks: [] };
  }
}

export function ShortAnswerRubricRenderer({
  exercise,
  record,
  draftContent,
  disabled,
  onDraftChange,
  onSubmitOutcome,
}: {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  draftContent?: string;
  disabled?: boolean;
  onDraftChange?: (draft: string) => void;
  onSubmitOutcome: (outcome: EvaluationOutcome) => void;
}) {
  const canonical = normalizeAssessmentType(exercise.kind);
  const gradingMode = getEffectiveGradingMode(exercise);
  const initial = parseSavedShortAnswer(record, draftContent);

  const [localText, setLocalText] = useState(initial.text);
  const [localCheckedIds, setLocalCheckedIds] = useState<string[]>(initial.checks);

  const resolved =
    draftContent !== undefined ? parseSavedShortAnswer(record, draftContent) : null;
  const text = resolved ? resolved.text : localText;
  const checkedIds = resolved ? resolved.checks : localCheckedIds;

  const emitDraft = (nextText: string, nextChecks: string[]) => {
    onDraftChange?.(
      JSON.stringify({ response: nextText, checkedRubricIds: nextChecks })
    );
  };

  const criteriaList =
    canonical === 'practical-challenge'
      ? (exercise.checklistCriteria ?? []).map((label, idx) => ({
          id: `crit-${idx}`,
          label,
          required: true,
        }))
      : exercise.rubricCriteria ?? [];

  const toggleCheck = (id: string) => {
    if (disabled) return;
    const next = checkedIds.includes(id)
      ? checkedIds.filter((x) => x !== id)
      : [...checkedIds, id];
    setLocalCheckedIds(next);
    emitDraft(text, next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (canonical === 'practical-challenge') {
      onSubmitOutcome(evaluatePracticalChallengeSubmission(exercise, text, checkedIds));
    } else {
      onSubmitOutcome(evaluateShortAnswerSubmission(exercise, text, checkedIds));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {exercise.localCommands && exercise.localCommands.length > 0 && (
        <div
          className="rounded border p-3 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-code)',
            color: 'var(--code-text)',
          }}
        >
          {exercise.localCommands.map((cmd, idx) => (
            <div key={idx}>$ {cmd}</div>
          ))}
        </div>
      )}

      <div>
        <label
          htmlFor={`short-${exercise.id}`}
          className="mb-1 block font-mono text-[11px] uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          {canonical === 'practical-challenge'
            ? 'Engineering Notes & Verification Observations'
            : 'Your Technical Explanation'}
        </label>
        <textarea
          id={`short-${exercise.id}`}
          rows={4}
          disabled={disabled}
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            setLocalText(next);
            emitDraft(next, checkedIds);
          }}
          placeholder="Explain clearly from first principles or record observed behavior…"
          className="w-full rounded-md border p-3 text-sm leading-relaxed focus:outline-none focus:ring-1"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {criteriaList.length > 0 && (
        <fieldset
          disabled={disabled}
          className="space-y-2 rounded-md border p-3.5"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <legend className="px-1 font-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            {gradingMode === 'rubric-self'
              ? 'Self-Assessment Rubric (Verify Every Required Criterion)'
              : 'Verification Criteria'}
          </legend>
          {criteriaList.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={checkedIds.includes(c.id)}
                onChange={() => toggleCheck(c.id)}
                className="mt-0.5"
              />
              <span>{c.label}</span>
            </label>
          ))}
        </fieldset>
      )}

      {gradingMode === 'human-review' && (
        <div
          className="rounded border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
          }}
        >
          {exercise.humanReviewPrompt ??
            'This task uses Human-Reviewed grading. Submitting saves your response locally marked "Pending Human Review" without auto-crediting external approval.'}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={disabled}
          className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          {gradingMode === 'human-review'
            ? 'Save Response for Human Review'
            : gradingMode === 'rubric-self'
              ? 'Confirm Self-Assessment'
              : 'Check Response'}
        </button>
      </div>

      {record?.solved && exercise.sampleResponse && (
        <div
          className="rounded-md border p-3 text-xs leading-relaxed"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>Reference Model Answer: </strong>
          {exercise.sampleResponse}
        </div>
      )}
    </form>
  );
}
