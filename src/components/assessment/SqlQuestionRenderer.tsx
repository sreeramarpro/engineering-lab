'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { SqlLab } from '@/components/lab/SqlLab';
import { getRegisteredSqlDataset } from '@/lib/sql/datasets';
import { evaluateSqlSubmission, SqlTestHarnessConfig } from '@/lib/sql/sqlGrader';
import { SqlRunner } from '@/lib/sql/sqlRunner';
import type { EvaluationOutcome } from '@/lib/assessment/evaluator';
import type { PracticeExercise } from '@/types/curriculum';

interface SqlQuestionRendererProps {
  exercise: PracticeExercise;
  sqlTestHarness: SqlTestHarnessConfig;
  initialSql: string;
  locked: boolean;
  onChange: (sql: string) => void;
  onSubmitEvaluation: (outcome: EvaluationOutcome) => void;
}

export function SqlQuestionRenderer({
  exercise,
  sqlTestHarness,
  initialSql,
  locked,
  onChange,
  onSubmitEvaluation,
}: SqlQuestionRendererProps) {
  const [sql, setSql] = useState(initialSql);
  const [grading, setGrading] = useState(false);

  const dataset =
    sqlTestHarness.datasetId ? getRegisteredSqlDataset(sqlTestHarness.datasetId) : undefined;

  const handleSubmit = async () => {
    setGrading(true);
    try {
      const outcome = await evaluateSqlSubmission(
        () => new SqlRunner(),
        sqlTestHarness,
        sql
      );
      onSubmitEvaluation({
        validSubmission: outcome.reason !== 'EMPTY_SUBMISSION',
        passed: outcome.passed,
        feedback: outcome.feedback,
        serializedAnswer: sql,
      });
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="space-y-3">
      <SqlLab
        title="SQL Assessment Workspace"
        starterSql={exercise.starterCode ?? ''}
        value={sql}
        onChange={(next) => {
          setSql(next);
          onChange(next);
        }}
        scopeKey={`assessment:${exercise.id}`}
        mode="exercise"
        dataset={dataset}
        seedSql={sqlTestHarness.seedSql}
        timeoutMs={sqlTestHarness.timeoutMs}
        readOnly={sqlTestHarness.readOnly ?? true}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Graded in an isolated PostgreSQL (memory://) database on submit.
        </span>
        <button
          type="button"
          disabled={locked || grading}
          onClick={() => void handleSubmit()}
          className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-fg)',
          }}
        >
          {grading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Grading SQL…
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Submit SQL Answer
            </>
          )}
        </button>
      </div>
    </div>
  );
}
