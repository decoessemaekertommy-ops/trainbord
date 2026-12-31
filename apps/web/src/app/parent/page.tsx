import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Parent } from './parent';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Agree as a parent', description: 'Your child asks you to agree to their Trainbord account.', path: '/parent', noindex: true });

export default function ParentPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[640px] px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] sm:px-8">
      <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
      <div className="py-12"><Suspense><Parent /></Suspense></div>
    </main>
  );
}
