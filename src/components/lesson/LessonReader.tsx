'use client';

import React from 'react';
import { BookNotInstalledGate } from '@/components/library/BookGate';
import { LessonView } from '@/components/lesson/LessonView';
import { useLibrary } from '@/context/LibraryContext';

export function LessonReader({
  lessonId,
  bookId,
  fallbackTitle,
}: {
  lessonId: string;
  bookId: string;
  fallbackTitle: string;
}) {
  const { installedEngine } = useLibrary();
  const installedLesson = installedEngine.getLessonById(lessonId);

  return (
    <BookNotInstalledGate bookId={bookId} requestedTitle={fallbackTitle}>
      {installedLesson && <LessonView lesson={installedLesson} />}
    </BookNotInstalledGate>
  );
}
