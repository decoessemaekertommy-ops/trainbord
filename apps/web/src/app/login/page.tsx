import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { WeekLanes } from '@/components/product-ui';
import { AuthForm } from './form';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Sign in or create an account', description: 'Sign in to Trainbord as a trainer or an athlete, or create a free account.', path: '/login' });

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
        <div className="my-auto w-full max-w-[400px] py-12">
          <Suspense>
            <AuthForm />
          </Suspense>
        </div>
      </div>
      <aside data-theme="dark" className="hidden flex-col justify-end bg-ground p-12 text-ink lg:flex" aria-hidden="true">
        <p className="figure text-[120px] text-ember">93.5<span className="ml-2 text-3xl text-muted">kg</span></p>
        <p className="mt-3 text-muted">Estimated 1RM, bench press. Recorded the moment the set was logged.</p>
        <div className="mt-12"><WeekLanes compact /></div>
      </aside>
    </main>
  );
}
