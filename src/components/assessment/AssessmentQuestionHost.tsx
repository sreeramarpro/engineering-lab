'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  History,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import {
  EvaluationOutcome,
  getEffectiveGradingMode,
  getQuestionVersion,
  isAttemptCurrentForVersion,
  isQuestionSubmissionLocked,
  normalizeAssessmentType,
} from '@/lib/assessment/evaluator';
import { ChoiceQuestionRenderer } from '@/components/assessment/ChoiceQuestionRenderer';
import { CodeQuestionRenderer } from '@/components/assessment/CodeQuestionRenderer';
import { SqlQuestionRenderer } from '@/components/assessment/SqlQuestionRenderer';
import { FillCodeBlanksRenderer } from '@/components/assessment/FillCodeBlanksRenderer';
import { NumericalQuestionRenderer } from '@/components/assessment/NumericalRenderer';
import {
  MatchingQuestionRenderer,
  OrderingQuestionRenderer,
} from '@/components/assessment/OrderingMatchingRenderer';
import { ShortAnswerRubricRenderer } from '@/components/assessment/ShortAnswerRubricRenderer';
import { OperationStatusPill } from '@/components/ui/LoadingFeedback';
import { useOptionalWorkspace } from '@/context/WorkspaceContext';
import { buildExerciseDraftId, buildExerciseTargetKey } from '@/lib/workspace/workspaceStore';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';
import type { DraftScope } from '@/types/workspace';

export interface AssessmentQuestionHostProps {
  exercise: PracticeExercise;
  record?: ExerciseAttemptRecord;
  lessonId?: string;
  draftScope?: DraftScope;
  onResult: (
    exerciseId: string,
    solved: boolean,
    hintsUsed: number,
    lastAnswer?: string,
    extra?: { pendingHumanReview?: boolean }
  ) => void;
  onDraftChange?: (exerciseId: string, code: string) => void;
  badgeLabel?: string;
}

const KIND_LABELS: Record<string, string> = {
  'multiple-choice': 'Multiple Choice',
  'multiple-select': 'Multiple Select',
  'predict-output': 'Predict the Output',
  'fill-code': 'Fill the Code',
  'code-challenge': 'Code Challenge',
  'sql-challenge': 'SQL Challenge',
  debugging: 'Debugging Challenge',
  ordering: 'Sequence Ordering',
  matching: 'Concept Matching',
  numerical: 'Numerical Calculation',
  'short-answer': 'Short Answer',
  'practical-challenge': 'Practical Engineering Challenge',
};

const GRADING_BADGES: Record<string, string> = {
  auto: 'Auto-Graded',
  'rubric-self': 'Rubric Self-Check',
  'human-review': 'Human-Reviewed',
};

export function AssessmentQuestionHost({
  exercise,
  record,
  lessonId,
  draftScope = 'exercise',
  onResult,
  onDraftChange,
  badgeLabel,
}: AssessmentQuestionHostProps) {
  const workspace = useOptionalWorkspace();
  const canonicalType = normalizeAssessmentType(exercise.kind);
  const gradingMode = getEffectiveGradingMode(exercise);
  const questionVersion = getQuestionVersion(exercise);

  const draftId = lessonId ? buildExerciseDraftId(draftScope, lessonId, exercise.id) : undefined;
  const targetKey = lessonId ? buildExerciseTargetKey(lessonId, exercise.id) : undefined;
  const idbDraft = draftId ? workspace?.getDraft(draftId) : undefined;
  const conflict = draftId
    ? workspace?.conflicts.find((c) => c.entityKind === 'draft' && c.entityId === draftId)
    : undefined;
  const submissions = targetKey ? (workspace?.getCachedSubmissions(targetKey) ?? []) : [];
  const latestSubmission = submissions[0];

  useEffect(() => {
    if (!targetKey || !workspace?.workspaceHydrated) return;
    void workspace.loadSubmissions(targetKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, workspace?.workspaceHydrated]);

  const versionMatches = isAttemptCurrentForVersion(record, exercise);
  const staleVersionNotice =
    Boolean(record?.attempts) && Boolean(record?.solved) && !versionMatches;

  const solved = Boolean(record?.solved) && versionMatches;
  const pendingHumanReview = Boolean(record?.pendingHumanReview) && versionMatches && !solved;

  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; pending?: boolean; msg: string } | null>(
    solved
      ? { ok: true, msg: 'Completed — explanation unlocked below.' }
      : pendingHumanReview
        ? {
            ok: false,
            pending: true,
            msg: 'Saved as Pending Human Review. External instructor/reviewer confirmation is required.',
          }
        : null
  );

  const locked = isQuestionSubmissionLocked(exercise, record);
  const maxAttemptsReached =
    typeof exercise.maxAttempts === 'number' &&
    (versionMatches ? (record?.attempts ?? 0) : 0) >= exercise.maxAttempts &&
    !solved;

  const allowRetry = exercise.allowRetry !== false && !locked;

  const handleSubmitOutcome = (outcome: EvaluationOutcome) => {
    setIsEvaluating(false);
    if (locked) {
      setFeedback({
        ok: false,
        msg: 'Submissions are locked for this exercise because the allowed attempts have been used.',
      });
      return;
    }
    if (!outcome.validSubmission) {
      setFeedback({ ok: false, msg: outcome.feedback });
      return;
    }

    setFeedback({
      ok: outcome.passed,
      pending: outcome.pendingHumanReview,
      msg: outcome.feedback,
    });
    if (targetKey && workspace) {
      void workspace.recordSubmission({
        targetKey,
        answer: outcome.serializedAnswer ?? idbDraft?.content ?? record?.lastAnswer ?? '',
        passed: outcome.passed,
        feedback: outcome.feedback,
        hintsUsed: revealedHints,
        questionVersion,
        gradingMode,
        pendingHumanReview: outcome.pendingHumanReview,
      });
    }
    onResult(exercise.id, outcome.passed, revealedHints, outcome.serializedAnswer, {
      pendingHumanReview: outcome.pendingHumanReview,
    });
  };

  const handleDraftUpdate = (content: string, scopeOverride?: DraftScope) => {
    if (draftId && workspace) {
      workspace.saveDraft({
        draftId,
        scope: scopeOverride ?? draftScope,
        content,
        lessonId,
        exerciseId: exercise.id,
      });
    }
    onDraftChange?.(exercise.id, content);
  };

  const draftDiffersFromSubmission =
    Boolean(latestSubmission) &&
    idbDraft !== undefined &&
    idbDraft.content !== latestSubmission!.answer;

  const revealNextHint = () => {
    if (revealedHints < exercise.hints.length) {
      setRevealedHints((h) => h + 1);
    }
  };

  const renderInputByType = () => {
    const disabled = locked;

    if (
      canonicalType === 'multiple-choice' ||
      canonicalType === 'multiple-select' ||
      canonicalType === 'predict-output'
    ) {
      // Allow fill-code / predict-output with options too
      if (exercise.options && exercise.options.length > 0) {
        return (
          <ChoiceQuestionRenderer
            exercise={exercise}
            record={record}
            disabled={disabled}
            onSubmitOutcome={handleSubmitOutcome}
          />
        );
      }
    }

    if (canonicalType === 'fill-code') {
      if (exercise.blanks && exercise.blanks.length > 0) {
        return (
          <FillCodeBlanksRenderer
            exercise={exercise}
            record={record}
            disabled={disabled}
            onSubmitOutcome={handleSubmitOutcome}
          />
        );
      }
      if (exercise.options && exercise.options.length > 0) {
        return (
          <ChoiceQuestionRenderer
            exercise={exercise}
            record={record}
            disabled={disabled}
            onSubmitOutcome={handleSubmitOutcome}
          />
        );
      }
      return (
        <CodeQuestionRenderer
          exercise={exercise}
          record={record}
          draftContent={idbDraft?.content}
          executionTargetKey={targetKey}
          disabled={disabled}
          onDraftChange={(code) => handleDraftUpdate(code)}
          onExecutionStart={() => {
            setIsEvaluating(true);
            setFeedback(null);
          }}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'sql-challenge' || (exercise.sqlTestHarness && canonicalType === 'code-challenge')) {
      const harness = exercise.sqlTestHarness ?? {
        datasetId: exercise.datasetId,
        expectedOutput: exercise.expectedOutput,
      };
      return (
        <SqlQuestionRenderer
          exercise={exercise}
          sqlTestHarness={harness}
          initialSql={idbDraft?.content ?? exercise.starterCode ?? ''}
          locked={disabled}
          onChange={(sql) => handleDraftUpdate(sql)}
          onSubmitEvaluation={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'code-challenge' || canonicalType === 'debugging') {
      return (
        <CodeQuestionRenderer
          exercise={exercise}
          record={record}
          draftContent={idbDraft?.content}
          executionTargetKey={targetKey}
          disabled={disabled}
          onDraftChange={(code) => handleDraftUpdate(code)}
          onExecutionStart={() => {
            setIsEvaluating(true);
            setFeedback(null);
          }}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'ordering') {
      return (
        <OrderingQuestionRenderer
          exercise={exercise}
          record={record}
          disabled={disabled}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'matching') {
      return (
        <MatchingQuestionRenderer
          exercise={exercise}
          record={record}
          disabled={disabled}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'numerical') {
      return (
        <NumericalQuestionRenderer
          exercise={exercise}
          record={record}
          disabled={disabled}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    if (canonicalType === 'practical-challenge') {
      if (exercise.starterCode && exercise.pythonTestHarness && gradingMode === 'auto') {
        return (
          <CodeQuestionRenderer
            exercise={exercise}
            record={record}
            draftContent={idbDraft?.content}
            executionTargetKey={targetKey}
            disabled={disabled}
            onDraftChange={(code) => handleDraftUpdate(code)}
            onExecutionStart={() => {
              setIsEvaluating(true);
              setFeedback(null);
            }}
            onSubmitOutcome={handleSubmitOutcome}
          />
        );
      }
      return (
        <ShortAnswerRubricRenderer
          exercise={exercise}
          record={record}
          draftContent={idbDraft?.content}
          disabled={disabled}
          onDraftChange={(val) => handleDraftUpdate(val, 'short-answer')}
          onSubmitOutcome={handleSubmitOutcome}
        />
      );
    }

    return (
      <ShortAnswerRubricRenderer
        exercise={exercise}
        record={record}
        draftContent={idbDraft?.content}
        disabled={disabled}
        onDraftChange={(val) => handleDraftUpdate(val, 'short-answer')}
        onSubmitOutcome={handleSubmitOutcome}
      />
    );
  };

  return (
    <div
      className="rounded-lg border p-5"
      data-exercise-id={exercise.id}
      data-assessment-type={canonicalType}
      data-grading-mode={gradingMode}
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
            {badgeLabel ?? KIND_LABELS[canonicalType] ?? canonicalType}
          </span>
          <span
            className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {GRADING_BADGES[gradingMode]}
          </span>
          <h4 className="text-base font-semibold">{exercise.title}</h4>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {draftDiffersFromSubmission && (
            <span
              className="rounded border px-1.5 py-0.5 text-[10px]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
              title="Your current editor draft differs from your last submitted attempt"
            >
              Edited since last submit
            </span>
          )}
          {questionVersion !== '1.0.0' && (
            <span style={{ color: 'var(--text-secondary)' }}>v{questionVersion}</span>
          )}
          {isEvaluating ? (
            <OperationStatusPill status="executing" label="Evaluating submission…" />
          ) : solved ? (
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: 'var(--status-success)' }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Passed
            </span>
          ) : pendingHumanReview ? (
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              Pending Review
            </span>
          ) : (
            <span style={{ color: 'var(--text-secondary)' }}>
              {record?.attempts ? `${record.attempts} attempt(s)` : 'Not attempted'}
            </span>
          )}
        </div>
      </div>

      {staleVersionNotice && (
        <div
          role="status"
          className="mb-3 flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            This question was updated to v{questionVersion}. Your prior attempt (
            {record?.recordedQuestionVersion ? `v${record.recordedQuestionVersion}` : 'v1.0.0'}) is preserved in history; re-verify under the updated specification to count toward mastery.
          </span>
        </div>
      )}

      <p className="mb-4 max-w-[72ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {exercise.prompt}
      </p>

      {exercise.codeSnippet && (
        <pre
          className="mb-4 overflow-x-auto rounded-md border p-3.5 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-code)',
            color: 'var(--code-text)',
          }}
        >
          {exercise.codeSnippet}
        </pre>
      )}

      {renderInputByType()}

      {maxAttemptsReached && (
        <div
          role="alert"
          className="mt-3 rounded-md border px-3.5 py-2 text-xs"
          style={{
            borderColor: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error)',
          }}
        >
          Maximum configured attempts ({exercise.maxAttempts}) reached for this item. Review the hints and explanation below.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs"
          style={{
            borderColor: feedback.ok
              ? 'var(--status-success)'
              : feedback.pending
                ? 'var(--border-strong)'
                : 'var(--status-error)',
            backgroundColor: feedback.ok
              ? 'var(--status-success-bg)'
              : feedback.pending
                ? 'var(--bg-elevated)'
                : 'var(--status-error-bg)',
            color: feedback.ok
              ? 'var(--status-success)'
              : feedback.pending
                ? 'var(--text-primary)'
                : 'var(--status-error)',
          }}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : feedback.pending ? (
            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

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

        {!allowRetry && !solved && (
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Retry limit locked
          </span>
        )}

        {(solved || revealedHints >= exercise.hints.length || (record?.attempts ?? 0) >= 2) &&
          exercise.solutionCode && (
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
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

        {submissions.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((h) => !h)}
            className="inline-flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            {showHistory ? 'Hide Submissions' : `Submissions (${submissions.length})`}
          </button>
        )}
      </div>

      {conflict && workspace && (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs"
          style={{
            borderColor: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--text-primary)',
          }}
        >
          <span>
            Another tab modified this exercise (rev {conflict.remoteRevision}). Choose which version to keep:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void workspace.resolveConflict(conflict.entityId, 'keep-local')}
              className="rounded border px-2 py-1 text-[11px] font-semibold"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
            >
              Keep My Draft
            </button>
            <button
              type="button"
              onClick={() => void workspace.resolveConflict(conflict.entityId, 'accept-remote')}
              className="rounded border px-2 py-1 text-[11px]"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              Use Other Tab
            </button>
          </div>
        </div>
      )}

      {showHistory && submissions.length > 0 && (
        <div
          className="mt-3 space-y-2 rounded-md border p-3 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Submission History (Preserved Independently of Draft)
          </div>
          {submissions.slice(0, 5).map((sub) => (
            <div
              key={sub.submissionId}
              className="space-y-1 rounded border p-2.5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span style={{ color: sub.passed ? 'var(--status-success)' : 'var(--status-error)' }}>
                  Attempt #{sub.attemptNumber} · {sub.passed ? 'Passed' : 'Not Passed'}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {new Date(sub.submittedAt).toLocaleString()}
                </span>
              </div>
              <pre
                className="max-h-32 overflow-auto rounded p-2 font-mono text-[11px]"
                style={{ backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
              >
                {sub.answer}
              </pre>
            </div>
          ))}
        </div>
      )}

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
            color: 'var(--code-text)',
          }}
        >
          {exercise.solutionCode}
        </pre>
      )}
    </div>
  );
}
