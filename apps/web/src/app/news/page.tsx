import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { NewsFeed } from '@/components/news-feed';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Fitness and sports news',
  description: 'Daily news about running, cycling, strength training, Hyrox, sports science, nutrition and recovery, from trusted sources.',
  path: '/news',
});

export default function NewsPage() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/85 backdrop-blur">
        <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8" aria-label="Main">
          <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="whitespace-nowrap px-1 text-[15px] text-muted transition-colors hover:text-ink sm:px-3">Sign in</Link>
            <Link href="/login?mode=signup" className="btn btn-primary max-sm:px-3.5 max-sm:text-sm">Create account</Link>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14">
        <h1 className="text-[clamp(44px,6vw,80px)]">News</h1>
        <p className="mt-2 max-w-[62ch] text-lg text-muted">Running, cycling, strength, science and sport from Belgium and the Netherlands, fresh every day.</p>
        <div className="mt-8"><NewsFeed /></div>
      </main>
    </>
  );
}
