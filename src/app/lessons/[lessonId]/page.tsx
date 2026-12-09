import React from 'react';
import { notFound } from 'next/navigation';
import { ALL_LESSONS, getLessonById } from '@/data/curriculum';
import { LessonView } from '@/components/lesson/LessonView';

export function generateStaticParams() {
  return ALL_LESSONS.map((l) => ({ lessonId: l.id }));
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = getLessonById(lessonId);
  if (!lesson) {
    notFound();
  }
  return <LessonView lesson={lesson} />;
}
