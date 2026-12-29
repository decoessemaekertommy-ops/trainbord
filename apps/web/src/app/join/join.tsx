'use client';
import { forgetBuddy, rememberBuddy } from '@/lib/buddies';
import { friendly } from '@/lib/errors';
import { exText } from '@/lib/i18n/exercises';
import { useT } from '@/lib/i18n';
import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { type Joined, acceptInvite, redeemCode, rememberCode, rememberInvite } from '@/lib/invite';
import { basePath, supabase } from '@/lib/supabase';
import { AuthForm } from '../login/form';
import { HowVideoLink } from '@/components/how-video';
import { SubmitButton } from '@/components/submit-button';

type State = { k: 'checking' } | { k: 'signed-out' } | { k: 'accepting' } | { k: 'done' } | { k: 'failed'; msg: string };

export function Join() {
  const q = useSearchParams();
  if (q.get('b')) return <JoinBuddy token={q.get('b')!} />;
  if (q.get('c') || !q.get('t')) return <JoinCompany code={q.get('c') ?? ''} />;
  return <JoinCoach token={q.get('t') ?? ''} />;
}

type Inviter = { name: string; plan_id: string | null; plan: string | null; mine: boolean | null };
/** A friend asks somebody to train along (?b=TOKEN). Nothing is shared before they say yes here. */
function JoinBuddy({ token }: { token: string }) {
  const tx = useT(), router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined), [who, setWho] = useState<Inviter | null | undefined>(undefined), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    rememberBuddy(token);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.rpc('buddy_invite_info', { p_token: token }).then(({ data, error }) => { if (error) return setError(friendly(error)); setWho(data as unknown as Inviter | null); if (!data) forgetBuddy(); });
    return () => data.subscription.unsubscribe();
  }, [token]);
  async function yes() {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('accept_buddy_invite', { p_token: token });
    if (error) { setBusy(false); return setError(friendly(error)); }
    forgetBuddy();
    const plan = (data as { plan_id: string | null } | null)?.plan_id;
    router.push(plan ? `/app/programs/view?id=${plan}` : '/app/progress#buddies');
  }
  if (who === null) return <div role="alert"><h1 className="text-[44px]">{tx('This link does not work anymore')}</h1><p className="mt-4 text-muted">{tx('A link works once, for 14 days. Ask your friend for a new one.')}</p><Link href="/app" className="btn btn-primary mt-8">{tx('Open Trainbord')}</Link></div>;
  if (!who || session === undefined) return <p role={error ? 'alert' : 'status'} className={error ? 'text-danger' : 'text-muted'}>{error || tx('One moment…')}</p>;
  const intro = <><h1 className="text-[44px] leading-tight">{tx('{n} asks you to train along', { n: who.name })}</h1>
    {who.plan && <p className="mt-3 text-lg">{tx('Program: {p}', { p: exText(who.plan) })}</p>}
    <p className="mt-3 text-muted">{tx('You see each other\'s first name, mascot and the days you trained this week. Nothing else.')} {tx('From 18 years.')}</p></>;
  if (!session) return <>{intro}<p className="my-6 rounded-md bg-ember-soft px-4 py-3 text-sm">{tx('Make a free account, or sign in. After that you choose whether you train along.')}</p><AuthForm buddy={token} /></>;
  if (who.mine) return <>{intro}<p className="mt-6 text-muted">{tx('This is your own link. Send it to somebody else.')}</p><Link href="/app/progress#buddies" onClick={forgetBuddy} className="btn btn-primary mt-6">{tx('Open Trainbord')}</Link></>;
  return <>{intro}
    <button type="button" onClick={yes} disabled={busy} className="btn btn-primary mt-8 w-full">{busy ? tx('One moment…') : tx('Yes, I train along')}</button>
    <Link href="/app" onClick={forgetBuddy} className="btn btn-quiet mt-3 w-full">{tx('No, thank you')}</Link>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}</>;
}

function JoinCoach({ token }: { token: string }) {
  const tx = useT();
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
      <h1 className="text-[44px]">{tx('This link is incomplete')}</h1>
      <p className="mt-4 text-muted">{tx('Open the full link your coach sent you, or ask for a new one.')}</p>
    </div>
  );

  if (state.k === 'signed-out') return (
    <>
      <p className="mb-6 rounded-md bg-ember-soft px-4 py-3 text-sm">{tx('Your coach invited you to Trainbord. Create an account, or sign in if you already have one, and you are connected.')}</p>
      <HowVideoLink />
      <AuthForm invite={token} />
    </>
  );

  if (state.k === 'done') return (
    <div role="status">
      <h1 className="text-[44px]">{tx('You are connected')}</h1>
      <p className="mt-4 text-muted">{tx('Your coach can now plan sessions for you. You will find them, your program and your messages on your home screen.')}</p>
      <Link href="/app" className="btn btn-primary mt-8 w-full">{tx('Open Trainbord')}</Link>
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
        <h1 className="text-[44px]">{wrongAccount ? tx('You are signed in with another account') : tx('This invite did not work')}</h1>
        <p className="mt-4 text-muted">
          {wrongAccount
            ? <>{tx('This browser is signed in as')}{' '}<span className="font-semibold text-ink">{session?.user.email}</span>{tx('. To accept the invite, sign out and sign in with the athlete\'s account.')}</>
            : state.msg}
        </p>
        {!wrongAccount && <p className="mt-4 text-muted">{tx('You are signed in as')}{' '}{session?.user.email}{tx('. If that is the wrong account, sign out and open the link again.')}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {wrongAccount
            ? <button className="btn btn-primary" onClick={switchAccount}>{tx('Sign out and continue')}</button>
            : <Link href="/app" className="btn btn-primary">{tx('Open Trainbord')}</Link>}
          {wrongAccount
            ? <Link href="/app" className="btn btn-quiet">{tx('Back to my account')}</Link>
            : <button className="btn btn-quiet" onClick={switchAccount}>{tx('Sign out')}</button>}
        </div>
        {wrongAccount && <p className="mt-6 text-sm text-muted">{tx('Tip: to stay signed in as coach, open the link in a private window or another browser.')}</p>}
      </div>
    );
  }

  return <p role="status" className="text-muted">{state.k === 'accepting' ? tx('Connecting you to your coach…') : tx('One moment…')}</p>;
}

type CodeState = { k: 'checking' } | { k: 'ask' } | { k: 'signed-out' } | { k: 'joining' } | { k: 'done'; j: Joined } | { k: 'failed'; msg: string };

/** Joining a company with a coach's link (?c=CODE) or a code typed in. */
function JoinCompany({ code: fromLink }: { code: string }) {
  const tx = useT();
  const [code, setCode] = useState(fromLink);
  const [typed, setTyped] = useState('');
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [state, setState] = useState<CodeState>({ k: 'checking' });

  useEffect(() => {
    if (code) rememberCode(code);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [code]);

  useEffect(() => {
    if (session === undefined) return;
    let live = true;
    (async () => {
      if (!code) { if (live) setState({ k: 'ask' }); return; }
      if (!session) { if (live) setState({ k: 'signed-out' }); return; }
      if (live) setState({ k: 'joining' });
      const r = await redeemCode(code);
      if (live) setState('ok' in r ? { k: 'done', j: r.ok } : { k: 'failed', msg: r.error });
    })();
    return () => { live = false; };
  }, [session, code]);

  if (state.k === 'ask' || (state.k === 'failed' && !fromLink)) return (
    <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { setState({ k: 'checking' }); setCode(typed.trim()); } }}>
      <h1 className="text-[44px]">{tx('Join your coach')}</h1>
      <p className="mt-4 text-muted">{tx('Enter the code your coach or gym gave you. You use the same account for every gym or coach you train with.')}</p>
      <label className="mt-8 block"><span className="mb-1.5 block text-sm font-semibold">{tx('Code')}</span>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false}
          placeholder={tx('COACH-7K4Q or X8F2-M9QP-T3LD')} className="field w-full uppercase tracking-wide" /></label>
      {state.k === 'failed' && <p role="alert" className="mt-3 text-sm text-danger">{state.msg}</p>}
      <SubmitButton className="btn btn-primary mt-6 w-full" disabled={!typed.trim()}>{tx('Join')}</SubmitButton>
      <p className="mt-6 text-sm text-muted">{tx('Got a link from your coach? Then just open that link: it connects you straight away.')}</p>
      {!session && (
        <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
          <li><Link href="/login?mode=signup&as=client" className="font-semibold underline underline-offset-4">{tx('No code yet: make my account first')}</Link></li>
          <li><Link href="/login?mode=signup" className="text-muted underline underline-offset-4">{tx('I do not have a coach')}</Link></li>
        </ul>
      )}
    </form>
  );

  if (state.k === 'signed-out') return (
    <>
      <p className="mb-6 rounded-md bg-ember-soft px-4 py-3 text-sm">{tx('You were invited to train with a coach on Trainbord. Create an account, or sign in if you already have one: you keep one account for every gym or coach.')}</p>
      <HowVideoLink />
      <AuthForm code={code} />
    </>
  );

  if (state.k === 'done' && state.j.team) return (
    <div role="status">
      <h1 className="text-[44px]">{tx('Welcome to the team of')}{' '}{state.j.company}</h1>
      <p className="mt-4 text-muted">{tx('You are now')}{' '}{state.j.role === 'admin' ? tx('admin and coach') : 'coach'} {tx('here. You see the clients of')}{' '}{state.j.company} {tx('and can take clients yourself.')}</p>
      <a href={`${basePath}/app/team`} onClick={() => { try { localStorage.removeItem('tb-view'); } catch {} }} className="btn btn-primary mt-8 w-full">{tx('Open the team')}</a>
    </div>
  );

  if (state.k === 'done') return (
    <div role="status">
      <h1 className="text-[44px]">{state.j.joined ? tx('Welcome to {a}', { a: state.j.company }) : tx('You are with {a}', { a: state.j.company })}</h1>
      <p className="mt-4 text-muted">{state.j.joined
        ? tx('{a} can now plan your training. You will find it on your home screen.', { a: state.j.coach || tx('Your coach') })
        : tx('You were already a client here; you are now also connected to {a}.', { a: state.j.coach || tx('this coach') })}</p>
      <Link href="/app" className="btn btn-primary mt-8 w-full">{tx('Open Trainbord')}</Link>
    </div>
  );

  if (state.k === 'failed') return (
    <div role="alert">
      <h1 className="text-[44px]">{tx('This link did not work')}</h1>
      <p className="mt-4 text-muted">{state.msg}</p>
      <p className="mt-4 text-muted">{tx('You are signed in as')}{' '}{session?.user.email}.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/join" className="btn btn-primary">{tx('Type a code')}</Link>
        <Link href="/app" className="btn btn-quiet">{tx('Open Trainbord')}</Link>
      </div>
    </div>
  );

  return <p role="status" className="text-muted">{state.k === 'joining' ? tx('Joining…') : tx('Checking…')}</p>;
}
