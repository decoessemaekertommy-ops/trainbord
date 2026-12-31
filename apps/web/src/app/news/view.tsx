'use client';
import Link from 'next/link';
import { useT } from '@/lib/i18n';
import { Logo } from '@/components/logo';
import { PageBack } from '@/components/back-button';
import { NewsFeed } from '@/components/news-feed';

export function NewsView() {
  const tx = useT();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8" aria-label="Trainbord">
          <span className="flex items-center gap-1"><PageBack /><Link href="/" className="max-[359px]:hidden" aria-label="Trainbord"><Logo size={30} /></Link></span>
          <div className="flex items-center gap-2">
            <Link href="/login" className="whitespace-nowrap px-1 text-[15px] text-muted transition-colors hover:text-ink sm:px-3">{tx('Sign in')}</Link>
            <Link href="/login?mode=signup" className="btn btn-primary whitespace-nowrap max-sm:hidden">{tx('Create account')}</Link>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14">
        <h1 className="text-[clamp(44px,6vw,80px)]">{tx('News')}</h1>
        <p className="mt-2 max-w-[62ch] text-lg text-muted">{tx('Running, cycling, strength, science and sport from Belgium and the Netherlands, fresh every day.')}</p>
        <div className="mt-8"><NewsFeed /></div>
      </main>
    </>
  );
}
