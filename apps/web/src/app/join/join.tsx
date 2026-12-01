'use client';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { acceptInvite, rememberInvite } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { AuthForm } from '../login/form';

type State = { k: 'checking' } | { k: 'signed-out' } | { k: 'accepting' } | { k: 'done' } | { k: 'failed'; msg: string };

export function Join() {
  const token = useSearchParams().get('t') ?? '';
  const router = useRouter();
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

  // signed in with the wrong account (typically the coach testing their own link): offer the switch first
  async function switchAccount() {
    rememberInvite(token);
    await supabase.auth.signOut();
    router.replace(`/join?t=${token}&mode=signin`);
  }

  if (state.k === 'failed') {
    const wrongAccount = /own invite|another account|already been used/i.test(state.msg);
    return (
      <div role="alert">
        <h1 className="text-[44px]">{wrongAccount ? 'You are signed in with another account' : 'This invite did not work'}</h1>
        <p className="mt-4 text-muted">
          {wrongAccount
            ? <>This browser is signed in as <span className="font-semibold text-ink">{session?.user.email}</span>. To accept the invite, sign out and sign in with the athlete&apos;s account.</>
            : state.msg}
        </p>
        {!wrongAccount && <p className="mt-4 text-muted">You are signed in as {session?.user.email}. If that is the wrong account, sign out and open the link again.</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {wrongAccount
            ? <button className="btn btn-primary" onClick={switchAccount}>Sign out and continue</button>
            : <Link href="/app" className="btn btn-primary">Open Trainbord</Link>}
          {wrongAccount
            ? <Link href="/app" className="btn btn-quiet">Back to my account</Link>
            : <button className="btn btn-quiet" onClick={switchAccount}>Sign out</button>}
        </div>
        {wrongAccount && <p className="mt-6 text-sm text-muted">Tip: to stay signed in as coach, open the link in a private window or another browser.</p>}
      </div>
    );
  }

  return <p role="status" className="text-muted">{state.k === 'accepting' ? 'Connecting you to your coach…' : 'One moment…'}</p>;
}
