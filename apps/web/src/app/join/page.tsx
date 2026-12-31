import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Join } from './join';
import { JoinAside } from './aside';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Join your coach or gym', description: 'Enter the code or open the link from your coach or gym to train together on Trainbord.', path: '/join' });

export default function JoinPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] sm:px-12">
        <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
        <div className="my-auto w-full max-w-[400px] py-12">
          <Suspense><Join /></Suspense>
        </div>
      </div>
      <JoinAside />
    </main>
  );
}
