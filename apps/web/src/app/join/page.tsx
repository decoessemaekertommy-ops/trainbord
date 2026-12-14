import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Join } from './join';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Join your coach or gym', description: 'Enter the code or open the link from your coach or gym to train together on Trainbord.', path: '/join' });

export default function JoinPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
        <div className="my-auto w-full max-w-[400px] py-12">
          <Suspense><Join /></Suspense>
        </div>
      </div>
      <aside data-theme="dark" className="hidden flex-col justify-end gap-6 bg-ground p-12 text-ink lg:flex" aria-hidden="true">
        {[['Your sessions', 'Everything your coach plans for you, with the time and how long it takes.'],
          ['Your program', 'The block you are in and what is next.'],
          ['Your coach', 'Messages and a short weekly check-in, in one place.']].map(([t, s]) => (
          <div key={t} className="border-l-2 border-ember pl-5">
            <p className="figure text-3xl">{t}</p>
            <p className="mt-1 text-muted">{s}</p>
          </div>
        ))}
      </aside>
    </main>
  );
}
