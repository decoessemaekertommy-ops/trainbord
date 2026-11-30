'use client';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { acceptInvite, rememberInvite } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { AuthForm } from '../login/form';

type State = { k: 'checking' } | { k: 'signed-out' } | { k: 'accepting' } | { k: 'done' } | { k: 'failed'; msg: string };

export function Join() {
  const token = useSearchParams().get('t') ?? '';
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [state, setState] = useState<State>({ k: 'checking' });

  useEffect(() => {
    if (token) rememberInvite(token);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [token]);

  useEffect(() => {
    if (session === undefined || !token) return;
    let live = true;
    (async () => {
      if (!session) { if (live) setState({ k: 'signed-out' }); return; }
      if (live) setState({ k: 'accepting' });
      const msg = await acceptInvite(token);
      if (live) setState(msg ? { k: 'failed', msg } : { k: 'done' });
    })();
    return () => { live = false; };
  }, [session, token]);

  if (!token) return (
    <div role="alert">
      <h1 className="text-[44px]">This link is incomplete</h1>
      <p className="mt-4 text-muted">Open the full link your coach sent you, or ask for a new one.</p>
    </div>
  );

  if (state.k === 'signed-out') return (
    <>
      <p className="mb-6 rounded-md bg-ember-soft px-4 py-3 text-sm">Your coach invited you to Trainbord. Create an account, or sign in if you already have one, and you are connected.</p>
      <AuthForm invite={token} />
    </>
  );

  if (state.k === 'done') return (
    <div role="status">
      <h1 className="text-[44px]">You are connected</h1>
      <p className="mt-4 text-muted">Your coach can now plan sessions for you. You will find them, your program and your messages on your home screen.</p>
      <Link href="/app" className="btn btn-primary mt-8 w-full">Open Trainbord</Link>
    </div>
  );

  if (state.k === 'failed') return (
    <div role="alert">
      <h1 className="text-[44px]">This invite did not work</h1>
      <p className="mt-4 text-muted">{state.msg}</p>
      <p className="mt-4 text-muted">You are signed in as {session?.user.email}. If that is the wrong account, sign out and open the link again.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/app" className="btn btn-primary">Open Trainbord</Link>
        <button className="btn btn-quiet" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    </div>
  );

  return <p role="status" className="text-muted">{state.k === 'accepting' ? 'Connecting you to your coach…' : 'One moment…'}</p>;
}
