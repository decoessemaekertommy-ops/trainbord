import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] sm:px-8">
      <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
      <div className="my-auto py-12">
        <h1 className="text-[clamp(36px,5vw,52px)]">This page does not exist</h1>
        <p className="mt-3 text-muted">The link may be old or mistyped.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/app" className="btn btn-primary">Open the app</Link>
          <Link href="/" className="btn btn-quiet">Trainbord home</Link>
        </div>
      </div>
    </main>
  );
}
