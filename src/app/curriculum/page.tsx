import React from 'react';
import type { Metadata } from 'next';
import { CurriculumExplorerClient } from '@/components/pathways/CurriculumExplorerClient';

export const metadata: Metadata = {
  title: 'Curriculum Explorer — Engineering Lab',
  description:
    'Explore all 10 Packs, 31 Core Books, standalone 3-tier DSA, 10 portfolio projects, and 6 professional career pathways in Engineering Lab.',
};

export default function CurriculumPage() {
  return <CurriculumExplorerClient />;
}
