import type { Metadata } from 'next';
import { Suspense } from 'react';
import { pageMeta } from '@/lib/seo';
import { Confirmed } from './view';

export const metadata: Metadata = { ...pageMeta({ title: 'E-mail confirmed', description: 'Your e-mail address is confirmed. Go back to the Trainbord app.', path: '/confirmed' }), robots: { index: false } };

export default function Page() {
  return <Suspense><Confirmed /></Suspense>;
}
