'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, HelpCircle, Lightbulb, XCircle } from 'lucide-react';
import { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';
import { CodeLab } from '@/components/lab/CodeLab';
import { PythonRunResult } from '@/lib/pyodide/runner';

interface ExerciseCardProps {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  onResult: (exerciseId: string, solved: boolean, hintsUsed: number, lastAnswer?: string) => void;
  onDraftChange?: (exerciseId: string, code: string) => void;
  badgeLabel?: string;
}

export function ExerciseCard({
  exercise,
  record,
  onResult,
  onDraftChange,
  badgeLabel,
}: ExerciseCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(
    record?.lastAnswer !== undefined && exercise.options
      ? Number(record.lastAnswer)
      : null
  );
  const [codeValue, setCodeValue] = useState<string>(
    record?.lastAnswer && !exercise.options ? record.lastAnswer : exercise.starterCode ?? ''
  );
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    record?.solved ? { ok: true, msg: 'Solved — explanation unlocked below.' } : null
  );

  const solved = Boolean(record?.solved);

  const handleSubmitMCQ = () => {
    if (selectedIdx === null) return;
    const isCorrect = selectedIdx === exercise.correctAnswer;
    setFeedback({
      ok: isCorrect,
      msg: isCorrect
        ? 'Correct. Read the explanation below to reinforce the mental model.'
        : 'Not quite. Use a hint or re-check the internal mechanism, then try again.',
    });
    onResult(exercise.id, isCorrect, revealedHints, String(selectedIdx));
  };

  const handleCodeRun = (res: PythonRunResult, submittedCode: string) => {
    const passed = res.testsPassed === true;
    setFeedback({
      ok: passed,
      msg: passed
        ? 'All automated checks passed.'
        : 'Tests did not pass yet — inspect the assertion output above or reveal a hint.',
    });
    onResult(exercise.id, passed, revealedHints, submittedCode);
  };

  const handleCodeChange = (next: string) => {
    setCodeValue(next);
    onDraftChange?.(exercise.id, next);
  };

  const revealNextHint = () => {
    if (revealedHints < exercise.hints.length) {
      setRevealedHints((h) => h + 1);
    }
  };

  const kindLabel =
    exercise.kind === 'mcq'
      ? 'Concept Check'
      : exercise.kind === 'predict-output'
        ? 'Predict the Output'
        : exercise.kind === 'debug'
          ? 'Debugging Task'
          : exercise.kind === 'fill-code'
            ? 'Fill the Implementation'
            : 'Independent Coding Task';

  return (
    <div
      className="rounded-lg border p-5"
      style={{
        borderColor: solved ? 'var(--status-success)' : 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded border px-2 py-0.5 font-mono text-[11px] font-medium"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {badgeLabel ?? kindLabel}
          </span>
          <h4 className="text-base font-semibold">{exercise.title}</h4>
        </div>

        {solved ? (
          <span
            className="inline-flex items-center gap-1 font-mono text-xs font-medium"
            style={{ color: 'var(--status-success)' }}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Passed
          </span>
        ) : (
          <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
            {record?.attempts ? `${record.attempts} attempt(s)` : 'Not attempted'}
          </span>
        )}
      </div>

      <p className="mb-4 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {exercise.prompt}
      </p>

      {exercise.codeSnippet && (
        <pre
          className="mb-4 overflow-x-auto rounded-md border p-3.5 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-code)',
            color: '#f5f5f5',
          }}
        >
          {exercise.codeSnippet}
        </pre>
      )}

      {/* MCQ / Predict-the-Output */}
      {exercise.options && (
        <div className="space-y-2">
          <fieldset className="space-y-2">
            <legend className="visually-hidden">{exercise.title} choices</legend>
            {exercise.options.map((opt, idx) => {
              const checked = selectedIdx === idx;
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
                    type="radio"
                    name={`ex-${exercise.id}`}
                    checked={checked}
                    onChange={() => setSelectedIdx(idx)}
                    className="mt-1"
                  />
                  <span className="font-mono text-xs sm:text-sm">{opt}</span>
                </label>
              );
            })}
          </fieldset>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSubmitMCQ}
              disabled={selectedIdx === null}
              className="rounded px-4 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-45"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              Submit Answer
            </button>
          </div>
        </div>
      )}

      {/* Coding / Debugging Lab */}
      {exercise.starterCode && (
        <CodeLab
          title={exercise.title}
          starterCode={exercise.starterCode}
          pythonTestHarness={exercise.pythonTestHarness}
          value={codeValue}
          onChange={handleCodeChange}
          onRunComplete={handleCodeRun}
          height="210px"
        />
      )}

      {/* Feedback */}
      {feedback && (
        <div
          className="mt-3 flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs"
          style={{
            borderColor: feedback.ok ? 'var(--status-success)' : 'var(--status-error)',
            backgroundColor: feedback.ok ? 'var(--status-success-bg)' : 'var(--status-error-bg)',
            color: feedback.ok ? 'var(--status-success)' : 'var(--status-error)',
          }}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Staged Hints & Solution Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {revealedHints < exercise.hints.length && (
          <button
            type="button"
            onClick={revealNextHint}
            className="inline-flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Reveal Hint ({revealedHints + 1}/{exercise.hints.length})
          </button>
        )}

        {(solved || revealedHints >= exercise.hints.length || (record?.attempts ?? 0) >= 2) &&
          exercise.solutionCode && (
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {showSolution ? 'Hide Reference Solution' : 'Compare Reference Solution'}
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
      </div>

      {revealedHints > 0 && (
        <div className="mt-3 space-y-2">
          {exercise.hints.slice(0, revealedHints).map((hint, i) => (
            <div
              key={i}
              className="rounded-md border px-3 py-2 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>Hint {i + 1}: </strong>
              {hint}
            </div>
          ))}
        </div>
      )}

      {/* Explanation unlocked ONLY after solving or using all hints + attempting */}
      {(solved || (feedback && !feedback.ok && revealedHints >= exercise.hints.length)) && (
        <div
          className="mt-3 rounded-md border px-3.5 py-2.5 text-xs leading-relaxed"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          <strong>Explanation: </strong>
          {exercise.explanation}
        </div>
      )}

      {showSolution && exercise.solutionCode && (
        <pre
          className="mt-3 overflow-x-auto rounded-md border p-3.5 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-code)',
            color: '#f5f5f5',
          }}
        >
          {exercise.solutionCode}
        </pre>
      )}
    </div>
  );
}
