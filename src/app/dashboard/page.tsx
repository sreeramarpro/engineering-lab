import React from 'react';
import type { Metadata } from 'next';
import { DashboardView } from '@/components/dashboard/DashboardView';

export const metadata: Metadata = {
  title: 'Dashboard — Engineering Lab',
  description:
    'Track your installed engineering books, chapter mastery, active learning time, and capstone milestones.',
};

export default function DashboardPage() {
  return <DashboardView />;
}
