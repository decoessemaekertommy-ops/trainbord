import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Photo } from '@/components/photo';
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
      <aside data-theme="dark" className="relative hidden flex-col justify-end overflow-hidden bg-ground p-12 text-ink lg:flex" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-[55%]"><Photo name="spinning" alt="" sizes="50vw" position="center 55%" eager /></div>
        <div className="absolute inset-x-0 top-[35%] h-[20%] bg-gradient-to-b from-transparent to-[var(--ground)]" />
        <p className="figure relative text-[120px] text-ember">93.5<span className="ml-2 text-3xl text-muted">kg</span></p>
        <p className="relative mt-3 text-muted">Estimated 1RM, bench press. Recorded the moment the set was logged.</p>
        <div className="relative mt-12"><WeekLanes compact /></div>
      </aside>
    </main>
  );
}
