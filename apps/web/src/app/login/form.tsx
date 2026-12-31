'use client';
import { allFree } from '@/lib/free';
import { t as tr, useT } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { CAPTCHA_MSG, captchaFailed, captchaToken, loadCaptcha } from '@/lib/captcha';
import { backLink, setWaiting, waitingFor } from '@/lib/from-app';
import { basePath, supabase } from '@/lib/supabase';
import { type Kind, StartChoice } from '@/components/start-choice';
import { SubmitButton } from '@/components/submit-button';

/**
 * Sign in or sign up. With `invite` (a coach's invite link) or `code` (a company code), the account is always an athlete
 * one and the flow returns to the join page.
 */
const OFFLINE_MSG = 'No connection. Check your internet and try again.';
/** the request never reached the server (no internet, blocked): not a wrong password */
const offline = (e: { status?: number; name?: string; message?: string }) => !e.status || /fetch|network/i.test(`${e.name} ${e.message}`);

export function AuthForm({ invite, code, buddy }: { invite?: string; code?: string; buddy?: string } = {}) {
  const tx = useT();
  const join = invite ? `t=${invite}` : code ? `c=${encodeURIComponent(code)}` : buddy ? `b=${buddy}` : '';
  const params = useSearchParams();
  const mode = params.get('mode');
  // signing up: invited people are always clients; anyone else chooses first. Signing in needs no choice: the account knows.
  const as = params.get('as');
  const kind: Kind | null = buddy ? 'athlete' : join ? 'client' : as === 'client' || as === 'athlete' || as === 'trainer' ? as : null;
  const role: 'athlete' | 'coach' = kind === 'trainer' ? 'coach' : 'athlete';
  // invited people are usually new: they start on sign-up
  const signup = join ? mode !== 'signin' : mode === 'signup';
  // ?next= after signing in, only to a page inside the app (never to another site)
  const asked = params.get('next') ?? '';
  const next = join ? `/join?${join}` : /^\/app(\/|\?|$)/.test(asked) && !asked.includes('//') ? asked : '/app';
  const keep = !join && next !== '/app' ? `&next=${encodeURIComponent(next)}` : '';   // links on this page keep where to go after
  const toggle = join ? `/join?${join}&mode=${signup ? 'signin' : 'signup'}` : signup ? `/login?mode=signin${keep}` : `/login?mode=signup${keep}`;
  const router = useRouter();
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const secret = useRef('');   // the password just chosen, only in memory: signs in by itself once the address is confirmed
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState('');   // signed in before confirming: offer a new link
  const [forgot, setForgot] = useState(mode === 'forgot');
  const box = useRef<HTMLDivElement>(null);   // where the robot check shows when it needs a tick
  useEffect(() => { loadCaptcha().catch(() => {}); }, []);
  const redirect = () => backLink('confirmed') ?? (join ? `${location.origin}${basePath}/join/?${join}` : `${location.origin}${basePath}${next === '/app' ? '/app/' : next.replace(/^\/app\/([^?]*)/, '/app/$1/')}`);

  /** To another state of this same page, without loading anything: in the phone app a page load could leave the app. */
  const show = (url: string) => { setError(''); setUnconfirmed(''); window.history.pushState(null, '', `${location.pathname}?${url.split('?')[1] ?? ''}`); window.scrollTo(0, 0); };

  // already signed in → straight to the app
  useEffect(() => {
    if (!join) supabase.auth.getSession().then(({ data }) => data.session && router.replace(next));
  }, [router, join, next]);

  async function submit(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    setError(''); setUnconfirmed(''); setPending(true);
    if (!signup) {
      const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: await captchaToken(box.current) } });
      setPending(false);
      if (captchaFailed(error)) return setError(CAPTCHA_MSG);
      if (error?.code === 'email_not_confirmed') { setUnconfirmed(email); setWaiting(email); return setError(tx('Confirm your e-mail address first. The link is in your inbox.')); }
      if (error) return setError(offline(error) ? OFFLINE_MSG : tx('That e-mail address and password do not match.'));
      setWaiting('');
      return router.replace(next);
    }
    const firstName = String(form.get('first_name') ?? '').trim();
    if (!firstName) { setPending(false); return setError(tx('Enter your first name.')); }
    if (password.length < 10) { setPending(false); return setError(tx('Use a password of at least 10 characters.')); }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, role, with_coach: kind === 'client' },
        emailRedirectTo: redirect(),
        captchaToken: await captchaToken(box.current),
      },
    });
    setPending(false);
    if (captchaFailed(error)) return setError(CAPTCHA_MSG);
    // Supabase answers a sign-up for an address that already has an account with a stand-in user and sends nothing
    if (!error && data.user && data.user.identities?.length === 0) {
      return setError(tx('An account with this e-mail address already exists. Sign in instead, or reset your password if you forgot it.'));
    }
    if (error && offline(error)) return setError(OFFLINE_MSG);
    if (error) return setError(error.code === 'weak_password' ? tx('This password is too easy to guess or appeared in a data breach. Choose another.')
      : error.code === 'over_email_send_rate_limit' || error.status === 429 ? tx('Too many attempts. Wait a few minutes and try again.')
      : /not_authorized|address_invalid/.test(error.code ?? '') || /sending .*e-?mail/i.test(error.message) ? tx('We could not send the confirmation e-mail. Check the address, or mail trainbord.gym@gmail.com and we help you.')
      : tx('Your account could not be created. Check your connection and try again.'));
    if (data.session) return router.replace(next);
    secret.current = password; setWaiting(email);
    setSent(email);
  }

  if (forgot) return <Forgot onBack={() => setForgot(false)} />;

  if (sent) {
    return (
      <div role="status">
        <h1 className="text-[44px]">{tx('Check your inbox')}</h1>
        <p className="mt-4 text-muted">{tx('We sent a confirmation link to')}{' '}<span className="font-semibold text-ink">{sent}</span>.</p>
        <Confirming email={sent} secret={secret} onIn={() => { setWaiting(''); router.replace(next); }} />
        <p className="mt-6 text-sm text-muted">{tx('Nothing arrived? Check your spam folder, or send it again.')}</p>
        <Resend email={sent} redirect={redirect()} />
        <button type="button" onClick={() => { secret.current = ''; setWaiting(''); setSent(''); }} className="mt-4 block text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Wrong address? Start again')}</button>
      </div>
    );
  }

  if (signup && !kind) return (
    <>
      <h1 className="text-[44px]">{tx('How will you use Trainbord?')}</h1>
      <StartChoice className="mt-6" onPick={(k) => show(`/login?mode=signup&as=${k}${keep}`)} />
      <p className="mt-8 text-sm text-muted">{tx('Already have an account? ')}<button type="button" onClick={() => show(toggle)} className="font-semibold text-ink underline underline-offset-4">{tx('Sign in')}</button></p>
    </>
  );

  return (
    <>
      {!join && signup && (
        <button type="button" onClick={() => show(`/login?mode=signup${keep}`)} className="mb-6 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Another choice')}</button>
      )}
      <h1 className="text-[44px]">
        {join ? (signup ? tx('Create your account') : tx('Sign in to accept'))
          : !signup ? tx('Sign in') : kind === 'trainer' ? tx('Create a trainer account') : tx('Create your account')}
      </h1>
      {!join && (
        <p className="mt-3 text-muted">
          {!signup ? tx('One sign-in for trainers and athletes: the app opens what belongs to your account.')
            : kind === 'trainer' ? tx('Plan training, build programs and follow your clients.')
            : kind === 'client' ? tx('You train with a coach. Make your account now and add the code of your coach when you have it.')
            : tx(allFree() ? 'You train on your own: after signing up you choose a program. All weeks are free until 28 February 2027. You can always add a coach later.' : 'You train on your own: after signing up you choose a program. Week 1 is free. You can always add a coach later.')}
        </p>
      )}
      <form action={submit} className="mt-8 space-y-5">
        {signup && (
          <>
            <Field label={tx("First name")} name="first_name" autoComplete="given-name" />
          </>
        )}
        <Field label={tx("E-mail address")} name="email" type="email" autoComplete="email" defaultValue={signup ? undefined : waitingFor() || undefined} />
        <Field label={tx("Password")} name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 10 : undefined} />
        {!signup && (
          <button type="button" onClick={() => { setForgot(true); setError(''); }} className="-mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink">
            {tx('Forgot your password?')}
          </button>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{tx(error)}</p>}
        {unconfirmed && <Resend email={unconfirmed} redirect={redirect()} />}
        <div ref={box} className="empty:hidden" />
        <SubmitButton className="btn btn-primary w-full" busy={pending}>
          {pending ? tx('One moment…') : signup ? tx('Create account') : tx('Sign in')}
        </SubmitButton>
        {signup && <p className="text-xs text-muted">{tx('After signing up we ask your consent for your data. Read the')}{' '}<Link href="/privacy" target="_blank" className="underline">{tx('privacy statement')}</Link>.</p>}
      </form>
      <p className="mt-6 text-sm text-muted">
        {signup ? tx('Already have an account? ') : tx('New to Trainbord? ')}
        <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => show(toggle)}>
          {signup ? tx('Sign in') : tx('Create an account')}
        </button>
      </p>
    </>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{tr(label)}</span>
      {input.type === 'password' ? <PasswordInput required {...input} /> : <input required className="field" {...input} />}
    </label>
  );
}

/** Waits for the tap on the link in the mail: coming back to this screen signs in by itself, also when the link opened another browser. */
function Confirming({ email, secret, onIn }: { email: string; secret: React.RefObject<string>; onIn: () => void }) {
  const tx = useT(), box = useRef<HTMLDivElement>(null), last = useRef(0), going = useRef(false), done = useRef(onIn);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { done.current = onIn; }, [onIn]);
  async function look(asked: boolean) {
    if (going.current || (!asked && Date.now() - last.current < 8000)) return;
    going.current = true; last.current = Date.now(); setBusy(true); setMsg('');
    try {
      const { data } = await supabase.auth.getSession();   // confirmed in this same browser
      if (data.session) return done.current();
      const { error } = await supabase.auth.signInWithPassword({ email, password: secret.current, options: { captchaToken: await captchaToken(box.current) } });
      if (!error) { secret.current = ''; return done.current(); }
      setMsg(error.code === 'email_not_confirmed' ? tx('Not confirmed yet. Tap the link in the e-mail first, then come back here.') : captchaFailed(error) ? CAPTCHA_MSG : offline(error) ? OFFLINE_MSG
        : error.status === 429 ? tx('Too many attempts. Wait a few minutes and try again.') : tx('Signing in did not work. Tap the button to try again.'));
    } finally { going.current = false; setBusy(false); }
  }
  const latest = useRef(look);
  useEffect(() => { latest.current = look; });
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') void latest.current(false); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);
  return (
    <div className="mt-6">
      <ol className="list-decimal space-y-1 rounded-lg border border-line bg-surface py-4 pl-9 pr-4">
        <li>{tx('Open the e-mail and tap the link.')}</li>
        <li>{tx('Come back to this screen. You are signed in by itself.')}</li>
      </ol>
      <div ref={box} className="mt-3 empty:hidden" />
      <button type="button" onClick={() => void look(true)} disabled={busy} className="btn btn-primary mt-4 min-h-12 w-full">{busy ? tx('One moment…') : tx('I tapped the link')}</button>
      {msg && <p role="status" className="mt-2 text-sm">{tx(msg)}</p>}
    </div>
  );
}

/** Sends the sign-up confirmation link again. Supabase allows one mail per address per minute, so the button waits. */
function Resend({ email, redirect }: { email: string; redirect: string }) {
  const tx = useT();
  const [wait, setWait] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setMsg(null); setWait(60);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirect, captchaToken: await captchaToken(box.current) } });
    if (captchaFailed(error)) { setWait(0); return setMsg({ ok: false, t: CAPTCHA_MSG }); }
    if (!error) return setMsg({ ok: true, t: tx('A new link is on its way to {a}. Use the newest e-mail: older links no longer work.', { a: email }) });
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) return setMsg({ ok: false, t: tx('Too many e-mails in a short time. Wait a minute and try again.') });
    setWait(0);
    setMsg({ ok: false, t: tx('The e-mail could not be sent. Check the address and try again.') });
  }

  return (
    <div className="mt-3">
      <div ref={box} className="empty:hidden" />
      <button type="button" onClick={send} disabled={wait > 0} className="btn btn-quiet w-full">
        {wait > 0 ? tx('Send again in {a} s', { a: wait }) : tx('Send the confirmation e-mail again')}
      </button>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{tx(msg.t)}</p>}
    </div>
  );
}

/** Sends a password-reset link. The answer is the same whether or not the address has an account. */
function Forgot({ onBack }: { onBack: () => void }) {
  const tx = useT();
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  async function send(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    setPending(true); setError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: backLink('reset') ?? `${location.origin}${basePath}/reset/`, captchaToken: await captchaToken(box.current) });
    setPending(false);
    if (captchaFailed(error)) return setError(CAPTCHA_MSG);
    if (error && (error.code === 'over_email_send_rate_limit' || error.status === 429)) return setError(tx('Too many e-mails in a short time. Wait a minute and try again.'));
    if (error) return setError(tx('The e-mail could not be sent. Check the address and try again.'));
    setSent(email);
  }
  if (sent) return (
    <div role="status">
      <h1 className="text-[44px]">{tx('Check your inbox')}</h1>
      <p className="mt-4 text-muted">{tx('If')}{' '}<span className="font-semibold text-ink">{sent}</span> {tx('has a Trainbord account, a link to choose a new password is on its way. Open it on this device.')}</p>
      <button type="button" onClick={onBack} className="btn btn-quiet mt-8 w-full">{tx('Back to sign in')}</button>
    </div>
  );
  return (
    <>
      <h1 className="text-[44px]">{tx('Reset your password')}</h1>
      <p className="mt-4 text-muted">{tx('Enter the e-mail address of your account. We send you a link to choose a new password.')}</p>
      <form action={send} className="mt-8 space-y-5">
        <Field label={tx("E-mail address")} name="email" type="email" autoComplete="email" />
        {error && <p role="alert" className="text-sm font-medium text-danger">{tx(error)}</p>}
        <div ref={box} className="empty:hidden" />
        <SubmitButton className="btn btn-primary w-full" busy={pending}>{pending ? tx('Sending…') : tx('Send reset link')}</SubmitButton>
      </form>
      <button type="button" onClick={onBack} className="mt-6 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Back to sign in')}</button>
    </>
  );
}
