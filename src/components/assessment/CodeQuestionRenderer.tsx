'use client';

import React, { useState } from 'react';
import { CodeLab } from '@/components/lab/CodeLab';
import type { EvaluationOutcome } from '@/lib/assessment/evaluator';
import type { PythonRunResult } from '@/lib/pyodide/runner';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

export function CodeQuestionRenderer({
  exercise,
  record,
  draftContent,
  executionTargetKey,
  disabled,
  onDraftChange,
  onExecutionStart,
  onSubmitOutcome,
}: {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  draftContent?: string;
  executionTargetKey?: string;
  disabled?: boolean;
  onDraftChange?: (code: string) => void;
  onExecutionStart?: () => void;
  onSubmitOutcome: (outcome: EvaluationOutcome) => void;
}) {
  const initialCode =
    draftContent !== undefined
      ? draftContent
      : record?.lastAnswer !== undefined && !exercise.options
        ? record.lastAnswer
        : exercise.starterCode ?? '';
  const [localCode, setLocalCode] = useState<string>(initialCode);
  const codeValue = draftContent !== undefined ? draftContent : localCode;

  const handleChange = (next: string) => {
    if (disabled) return;
    setLocalCode(next);
    onDraftChange?.(next);
  };

  const handleRun = (res: PythonRunResult, submittedCode: string) => {
    if (disabled) {
      onSubmitOutcome({
        validSubmission: false,
        passed: false,
        feedback: 'Submissions are locked for this exercise.',
      });
      return;
    }
    if (res.cancelled) {
      onSubmitOutcome({
        validSubmission: false,
        passed: false,
        feedback: 'Execution was cancelled. No assessment attempt recorded.',
      });
      return;
    }

    if (res.initFailed) {
      onSubmitOutcome({
        validSubmission: false,
        passed: false,
        feedback: 'Python runtime failed to initialize cleanly. Retry runtime initialization before submitting.',
      });
      return;
    }

    if (res.timedOut) {
      onSubmitOutcome({
        validSubmission: true,
        passed: false,
        feedback: `Execution timed out (${res.testError ?? 'limit reached'}). Check for infinite loops before re-running.`,
        serializedAnswer: submittedCode,
      });
      return;
    }

    const hasHarness = Boolean(exercise.pythonTestHarness?.trim());
    const passed = hasHarness ? res.testsPassed === true : !res.stderr && res.testsPassed !== false;

    onSubmitOutcome({
      validSubmission: true,
      passed,
      feedback: passed
        ? 'All automated Python test checks passed.'
        : hasHarness
          ? 'Tests did not pass yet — inspect the assertion/error output above or reveal a hint.'
          : 'Code execution raised an error — fix the exception and run again.',
      serializedAnswer: submittedCode,
    });
  };

  return (
    <CodeLab
      title={exercise.title}
      starterCode={exercise.starterCode ?? ''}
      pythonTestHarness={exercise.pythonTestHarness}
      timeoutMs={exercise.timeoutMs ?? 10000}
      disabled={disabled}
      value={codeValue}
      executionTargetKey={executionTargetKey}
      onChange={handleChange}
      onRunStart={onExecutionStart}
      onRunComplete={handleRun}
      height="220px"
    />
  );
}
