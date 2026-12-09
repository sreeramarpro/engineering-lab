'use client';

import React from 'react';
import {
  AssessmentQuestionHost,
  AssessmentQuestionHostProps,
} from '@/components/assessment/AssessmentQuestionHost';

/**
 * Compatibility wrapper preserving existing `<ExerciseCard />` imports across LessonView
 * while delegating rendering and evaluation to the modular Milestone 5.1 AssessmentQuestionHost.
 */
export function ExerciseCard(props: AssessmentQuestionHostProps) {
  return <AssessmentQuestionHost {...props} />;
}
