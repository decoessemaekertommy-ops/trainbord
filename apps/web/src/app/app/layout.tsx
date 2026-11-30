'use client';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { supabase } from '@/lib/supabase';
import { Nav } from './nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    // the confirmation link lands here with the session in the URL; supabase-js reads it before getSession resolves
    supabase.auth.getSession().then(({ data }) => (data.session ? setSession(data.session) : router.replace('/login')));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => (s ? setSession(s) : router.replace('/login')));
    return () => data.subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!session) return;
    supabase.from('profiles').select('first_name, last_name').eq('id', session.user.id).single()
      .then(({ data }) => setName([data?.first_name, data?.last_name].filter(Boolean).join(' ')));
  }, [session]);

  return (
    <div data-theme="dark" className="min-h-dvh bg-ground text-ink lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-6 border-line p-4 max-lg:border-b lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:p-5">
        <Link href="/app" aria-label="Trainbord, today"><Logo size={28} /></Link>
        <nav aria-label="App"><Nav /></nav>
        {session && (
          <div className="mt-auto border-t border-line pt-4 text-sm max-lg:hidden">
            <p className="truncate font-semibold">{name || session.user.email}</p>
            <p className="truncate text-muted">{session.user.email}</p>
            <button onClick={() => supabase.auth.signOut()} className="mt-3 text-muted underline underline-offset-4 hover:text-ink">Sign out</button>
          </div>
        )}
      </aside>
      <main className="mx-auto w-full max-w-[1080px] px-5 py-8 sm:px-8 lg:py-12">
        {session ? children : <p className="text-muted">Loading…</p>}
      </main>
    </div>
  );
}
