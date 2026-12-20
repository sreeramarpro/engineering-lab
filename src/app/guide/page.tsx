import React from 'react';
import type { Metadata } from 'next';
import { GettingStartedGuide } from '@/components/onboarding/GettingStartedGuide';

export const metadata: Metadata = {
  title: 'Getting Started Guide — Engineering Lab',
  description:
    'Learn how to discover books, use your local Bookshelf, track Learning Paths, submit local IDE projects, and back up your browser-stored data.',
};

export default function GuidePage() {
  return <GettingStartedGuide />;
}
