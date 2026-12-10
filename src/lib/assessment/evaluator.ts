import type { CanonicalAssessmentType, ExerciseKind, GradingMode } from '@/types/assessment';
import type { ExerciseAttemptRecord, PracticeExercise } from '@/types/curriculum';

export function normalizeAssessmentType(kind: ExerciseKind): CanonicalAssessmentType {
  switch (kind) {
    case 'mcq':
      return 'multiple-choice';
    case 'coding':
      return 'code-challenge';
    case 'debug':
      return 'debugging';
    default:
      return kind;
  }
}

export function getEffectiveGradingMode(exercise: PracticeExercise): GradingMode {
  if (exercise.gradingMode) return exercise.gradingMode;
  const canonical = normalizeAssessmentType(exercise.kind);
  if (canonical === 'short-answer') {
    return exercise.rubricCriteria && exercise.rubricCriteria.length > 0
      ? 'rubric-self'
      : 'human-review';
  }
  if (canonical === 'practical-challenge') {
    if (exercise.starterCode && exercise.pythonTestHarness) return 'auto';
    if (exercise.checklistCriteria && exercise.checklistCriteria.length > 0) return 'rubric-self';
    return 'human-review';
  }
  return 'auto';
}

export function getQuestionVersion(exercise: Pick<PracticeExercise, 'questionVersion'>): string {
  return exercise.questionVersion?.trim() || '1.0.0';
}

/**
 * Checks whether a persisted attempt matches the active question version.
 * Legacy records without `recordedVersion` stay valid for `1.0.0`/unversioned items so
 * existing learner progress is preserved, while bumped question versions (e.g. `2.0.0`)
 * require re-verification without erasing historical attempts.
 */
export function isAttemptCurrentForVersion(
  record: ExerciseAttemptRecord | undefined,
  exercise: Pick<PracticeExercise, 'questionVersion'>
): boolean {
  if (!record) return false;
  const current = getQuestionVersion(exercise);
  const recorded = record.recordedQuestionVersion?.trim();
  if (!recorded) {
    return current === '1.0.0';
  }
  return recorded === current;
}

/**
 * Enforces retry limits and `allowRetry: false` across all question renderers and hosts.
 * Version bumps reset active attempt locks so updated questions can be attempted fresh.
 */
export function isQuestionSubmissionLocked(
  exercise: Pick<PracticeExercise, 'allowRetry' | 'maxAttempts' | 'questionVersion'>,
  record?: ExerciseAttemptRecord
): boolean {
  const versionMatches = isAttemptCurrentForVersion(record, exercise);
  const solved = Boolean(record?.solved) && versionMatches;
  if (solved) return false;
  const attempts = versionMatches ? (record?.attempts ?? 0) : 0;
  if (typeof exercise.maxAttempts === 'number' && attempts >= exercise.maxAttempts) {
    return true;
  }
  if (exercise.allowRetry === false && attempts >= 1) {
    return true;
  }
  return false;
}

export interface EvaluationOutcome {
  validSubmission: boolean;
  passed: boolean;
  pendingHumanReview?: boolean;
  feedback: string;
  serializedAnswer?: string;
}

export function evaluateChoiceSubmission(
  exercise: PracticeExercise,
  selectedIndices: number[]
): EvaluationOutcome {
  const options = exercise.options ?? [];
  const canonical = normalizeAssessmentType(exercise.kind);

  if (canonical === 'multiple-select') {
    if (selectedIndices.length === 0) {
      return {
        validSubmission: false,
        passed: false,
        feedback: 'Select at least one option before submitting.',
      };
    }
    const target = Array.from(new Set(exercise.correctIndices ?? [])).sort((a, b) => a - b);
    const chosen = Array.from(new Set(selectedIndices))
      .filter((i) => i >= 0 && i < options.length)
      .sort((a, b) => a - b);
    const matches =
      target.length === chosen.length && target.every((val, idx) => val === chosen[idx]);
    return {
      validSubmission: true,
      passed: matches,
      feedback: matches
        ? 'All correct options selected. Review the explanation below.'
        : `Selection mismatch (${chosen.length} selected; check every true statement and exclude distractors).`,
      serializedAnswer: JSON.stringify(chosen),
    };
  }

  // single-choice multiple-choice / predict-output
  if (selectedIndices.length !== 1) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'Choose an option before submitting.',
    };
  }
  const picked = selectedIndices[0];
  if (picked < 0 || picked >= options.length) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'Selected option is out of bounds.',
    };
  }
  const passed = picked === exercise.correctAnswer;
  return {
    validSubmission: true,
    passed,
    feedback: passed
      ? 'Correct. Read the explanation below to reinforce the mental model.'
      : 'Not quite. Use a hint or re-check the internal mechanism, then try again.',
    serializedAnswer: String(picked),
  };
}

export function evaluateNumericalSubmission(
  exercise: PracticeExercise,
  rawInput: string
): EvaluationOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'Enter a numeric value before submitting.',
    };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return {
      validSubmission: false,
      passed: false,
      feedback: `"${trimmed}" is not a valid finite number (avoid extra text or symbols).`,
    };
  }
  if (typeof exercise.correctNumber !== 'number' || !Number.isFinite(exercise.correctNumber)) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'This numerical question has no configured target value.',
    };
  }
  const tolerance = exercise.tolerance ?? 0;
  const passed = Math.abs(parsed - exercise.correctNumber) <= tolerance;
  return {
    validSubmission: true,
    passed,
    feedback: passed
      ? `Correct (${parsed}${exercise.unit ? ` ${exercise.unit}` : ''}).`
      : `Incorrect (${parsed}${exercise.unit ? ` ${exercise.unit}` : ''}). Re-check your calculation or reveal a hint.`,
    serializedAnswer: trimmed,
  };
}

export function evaluateOrderingSubmission(
  exercise: PracticeExercise,
  submittedOrderIds: string[]
): EvaluationOutcome {
  const expected = exercise.correctOrder ?? [];
  if (expected.length === 0 || submittedOrderIds.length !== expected.length) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'All ordering steps must be included in your sequence.',
    };
  }
  const passed = expected.every((id, idx) => submittedOrderIds[idx] === id);
  return {
    validSubmission: true,
    passed,
    feedback: passed
      ? 'Sequence order is exact.'
      : 'One or more steps are out of causal/execution order. Adjust positions and re-check.',
    serializedAnswer: JSON.stringify(submittedOrderIds),
  };
}

export function evaluateMatchingSubmission(
  exercise: PracticeExercise,
  assignments: Record<string, string>
): EvaluationOutcome {
  const pairs = exercise.matchingPairs ?? [];
  if (pairs.length === 0) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'No matching pairs configured.',
    };
  }
  for (const pair of pairs) {
    if (!assignments[pair.id]) {
      return {
        validSubmission: false,
        passed: false,
        feedback: 'Select a matching target for every row before submitting.',
      };
    }
  }
  const correctCount = pairs.filter((p) => assignments[p.id] === p.right).length;
  const passed = correctCount === pairs.length;
  return {
    validSubmission: true,
    passed,
    feedback: passed
      ? `All ${pairs.length} pairs matched accurately.`
      : `${correctCount}/${pairs.length} pairs matched correctly. Re-examine mismatched definitions.`,
    serializedAnswer: JSON.stringify(assignments),
  };
}

export function evaluateFillCodeBlanksSubmission(
  exercise: PracticeExercise,
  answersByBlankId: Record<string, string>
): EvaluationOutcome {
  const blanks = exercise.blanks ?? [];
  if (blanks.length === 0) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'This fill-in-code prompt has no blanks configured.',
    };
  }
  for (const b of blanks) {
    if (!(answersByBlankId[b.id] ?? '').trim()) {
      return {
        validSubmission: false,
        passed: false,
        feedback: 'Fill every blank before checking your code.',
      };
    }
  }
  const wrong: string[] = [];
  for (const b of blanks) {
    const raw = (answersByBlankId[b.id] ?? '').trim();
    const ok = b.acceptedAnswers.some((cand) =>
      b.caseSensitive ? raw === cand.trim() : raw.toLowerCase() === cand.trim().toLowerCase()
    );
    if (!ok) wrong.push(b.label ?? b.id);
  }
  const passed = wrong.length === 0;
  return {
    validSubmission: true,
    passed,
    feedback: passed
      ? 'All code blanks match expected syntax/semantics.'
      : `Check blank(s): ${wrong.join(', ')}.`,
    serializedAnswer: JSON.stringify(answersByBlankId),
  };
}

export function evaluateShortAnswerSubmission(
  exercise: PracticeExercise,
  responseText: string,
  checkedRubricIds: string[]
): EvaluationOutcome {
  const mode = getEffectiveGradingMode(exercise);
  const trimmed = responseText.trim();
  const minLen = exercise.minLength ?? 20;

  if (trimmed.length < minLen) {
    return {
      validSubmission: false,
      passed: false,
      feedback: `Write a more complete explanation (at least ${minLen} characters; currently ${trimmed.length}).`,
    };
  }

  if (mode === 'human-review') {
    return {
      validSubmission: true,
      passed: false,
      pendingHumanReview: true,
      feedback:
        'Saved locally as pending external human review. This application does not auto-grade or fabricate human sign-off.',
      serializedAnswer: JSON.stringify({ response: trimmed, checkedRubricIds, status: 'pending-human-review' }),
    };
  }

  if (mode === 'auto') {
    const kws = exercise.expectedKeywords ?? [];
    const lower = trimmed.toLowerCase();
    const matched = kws.filter((k) => lower.includes(k.toLowerCase()));
    const passed = kws.length > 0 && matched.length >= Math.ceil(kws.length * 0.75);
    return {
      validSubmission: true,
      passed,
      feedback: passed
        ? `Matched ${matched.length}/${kws.length} required key concepts. Compare with the reference explanation below.`
        : `Included ${matched.length}/${kws.length} key concepts. Expand on missing ideas or reveal a hint.`,
      serializedAnswer: JSON.stringify({ response: trimmed, matched }),
    };
  }

  // rubric-self
  const criteria = exercise.rubricCriteria ?? [];
  const required = criteria.filter((c) => c.required !== false);
  const missing = required.filter((c) => !checkedRubricIds.includes(c.id));
  if (missing.length > 0) {
    return {
      validSubmission: false,
      passed: false,
      feedback: `Verify your written explanation against all ${required.length} required self-check rubric criteria before marking complete.`,
    };
  }
  return {
    validSubmission: true,
    passed: true,
    feedback: 'Self-assessment rubric verified and saved locally. Compare your answer with the reference model below.',
    serializedAnswer: JSON.stringify({ response: trimmed, checkedRubricIds }),
  };
}

export function evaluatePracticalChallengeSubmission(
  exercise: PracticeExercise,
  notesText: string,
  checkedCriteriaIds: string[]
): EvaluationOutcome {
  const mode = getEffectiveGradingMode(exercise);
  const criteria = exercise.checklistCriteria ?? [];

  if (mode === 'human-review') {
    if (!notesText.trim()) {
      return {
        validSubmission: false,
        passed: false,
        feedback: 'Document your solution approach or verification output before submitting for human review.',
      };
    }
    return {
      validSubmission: true,
      passed: false,
      pendingHumanReview: true,
      feedback:
        'Saved locally with "Pending Human Review" status. External review has not been completed automatically.',
      serializedAnswer: JSON.stringify({ notes: notesText.trim(), checkedCriteriaIds, status: 'pending-human-review' }),
    };
  }

  if (criteria.length > 0 && checkedCriteriaIds.length < criteria.length) {
    return {
      validSubmission: false,
      passed: false,
      feedback: `Complete all ${criteria.length} verification checklist items (${checkedCriteriaIds.length}/${criteria.length} checked).`,
    };
  }

  if (!notesText.trim()) {
    return {
      validSubmission: false,
      passed: false,
      feedback: 'Record a brief observation or command output note summarizing what you verified.',
    };
  }

  return {
    validSubmission: true,
    passed: true,
    feedback: 'Practical engineering challenge self-verified and saved locally.',
    serializedAnswer: JSON.stringify({ notes: notesText.trim(), checkedCriteriaIds }),
  };
}
