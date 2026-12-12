import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Parent } from './parent';

export const metadata: Metadata = { title: 'Agree as a parent', robots: { index: false } };

export default function ParentPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[640px] px-6 py-8 sm:px-8">
      <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
      <div className="py-12"><Suspense><Parent /></Suspense></div>
    </main>
  );
}
