import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { requireUser } from '@/lib/supabase/server';
import { signOut } from '../login/actions';
import { Nav } from './nav';

export default function AppLayout({ children }: LayoutProps<'/app'>) {
  return (
    <div data-theme="dark" className="min-h-dvh bg-ground text-ink lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-6 border-line p-4 max-lg:border-b lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:p-5">
        <Link href="/app" aria-label="Trainbord, today"><Logo size={28} /></Link>
        <nav aria-label="App"><Nav /></nav>
        <div className="mt-auto max-lg:hidden">
          <Suspense fallback={<p className="h-10" />}>
            <Account />
          </Suspense>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-[1080px] px-5 py-8 sm:px-8 lg:py-12">{children}</main>
    </div>
  );
}

async function Account() {
  const { db, user } = await requireUser();
  const { data: me } = await db.from('profiles').select('first_name, last_name').eq('id', user.id).single();
  return (
    <div className="border-t border-line pt-4 text-sm">
      <p className="truncate font-semibold">{[me?.first_name, me?.last_name].filter(Boolean).join(' ') || user.email}</p>
      <p className="truncate text-muted">{user.email}</p>
      <form action={signOut}>
        <button className="mt-3 text-muted underline underline-offset-4 hover:text-ink">Sign out</button>
      </form>
    </div>
  );
}
