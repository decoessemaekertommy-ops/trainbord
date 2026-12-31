import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { LanguagePicker } from '@/components/language-picker';
import { AuthForm } from './form';
import { LoginAside } from './aside';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Sign in or create an account', description: 'Sign in to Trainbord as a trainer or an athlete, or create a free account.', path: '/login' });

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
          <LanguagePicker compact />
        </div>
        <div className="my-auto w-full max-w-[400px] py-12">
          <Suspense>
            <AuthForm />
          </Suspense>
        </div>
      </div>
      <LoginAside />
    </main>
  );
}
