import React from 'react';
import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';

export const metadata: Metadata = {
  title: 'Engineering Lab — Local-First Engineering Learning Environment',
  description:
    'Learn engineering from first principles through structured books, interactive Python labs, and persistent local workspaces—without mandatory accounts or cloud lock-in.',
  alternates: {
    canonical: '/',
  },
};

export default function HomePage() {
  return <LandingPage />;
}
