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
  bookId?: string;
  fallbackTitle?: string;
}) {
  const { installedEngine, findCatalogBookForChapter } = useLibrary();
  const installedLesson = installedEngine.getLessonById(lessonId);
  const resolvedBookId =
    installedLesson?.courseId ?? bookId ?? findCatalogBookForChapter(lessonId)?.bookId;

  return (
    <BookNotInstalledGate
      bookId={resolvedBookId}
      chapterId={lessonId}
      requestedTitle={installedLesson?.title ?? fallbackTitle}
    >
      {installedLesson && <LessonView lesson={installedLesson} />}
    </BookNotInstalledGate>
  );
}
