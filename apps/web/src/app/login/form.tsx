'use client';
import { t as tr, useT } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { basePath, supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

/**
 * Sign in or sign up. With `invite` (a coach's invite link) or `code` (a company code), the account is always an athlete
 * one and the flow returns to the join page.
 */
const OFFLINE_MSG = 'No connection. Check your internet and try again.';
/** the request never reached the server (no internet, blocked): not a wrong password */
const offline = (e: { status?: number; name?: string; message?: string }) => !e.status || /fetch|network/i.test(`${e.name} ${e.message}`);

export function AuthForm({ invite, code }: { invite?: string; code?: string } = {}) {
  const tx = useT();
  const join = invite ? `t=${invite}` : code ? `c=${encodeURIComponent(code)}` : '';
  const params = useSearchParams();
  const mode = params.get('mode');
  // who is signing in: invited people are always athletes; otherwise the choice at the top of the page
  const role: 'athlete' | 'coach' = join || params.get('as') === 'athlete' ? 'athlete' : 'coach';
  // invited people are usually new: they start on sign-up
  const signup = join ? mode !== 'signin' : mode === 'signup';
  // ?next= after signing in, only to a page inside the app (never to another site)
  const asked = params.get('next') ?? '';
  const next = join ? `/join?${join}` : /^\/app(\/|\?|$)/.test(asked) && !asked.includes('//') ? asked : '/app';
  const as = role === 'athlete' ? 'as=athlete' : 'as=trainer';
  const keep = !join && next !== '/app' ? `&next=${encodeURIComponent(next)}` : '';   // links on this page keep where to go after
  const toggle = join ? `/join?${join}&mode=${signup ? 'signin' : 'signup'}` : signup ? `/login?${as}${keep}` : `/login?mode=signup&${as}${keep}`;
  const router = useRouter();
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState('');   // signed in before confirming: offer a new link
  const [forgot, setForgot] = useState(mode === 'forgot');
  const redirect = () => (join ? `${location.origin}${basePath}/join/?${join}` : `${location.origin}${basePath}${next === '/app' ? '/app/' : next.replace(/^\/app\/([^?]*)/, '/app/$1/')}`);

  // remember athlete/trainer on this device; without a choice in the URL, open on the last one
  useEffect(() => {
    if (join) return;
    const as = params.get('as');
    try {
      if (as) localStorage.setItem('trainbord.as', as);
      else if (localStorage.getItem('trainbord.as') === 'athlete') router.replace(`/login?${mode ? `mode=${mode}&` : ''}as=athlete${keep}`);
    } catch {}
  }, [params, mode, join, router, keep]);

  // already signed in → straight to the app
  useEffect(() => {
    if (!join) supabase.auth.getSession().then(({ data }) => data.session && router.replace(next));
  }, [router, join, next]);

  async function submit(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    setError(''); setUnconfirmed(''); setPending(true);
    if (!signup) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setPending(false);
      if (error?.code === 'email_not_confirmed') { setUnconfirmed(email); return setError(tx('Confirm your e-mail address first. The link is in your inbox.')); }
      if (error) return setError(offline(error) ? OFFLINE_MSG : tx('That e-mail address and password do not match.'));
      return router.replace(next);
    }
    const firstName = String(form.get('first_name') ?? '').trim();
    if (!firstName) { setPending(false); return setError(tx('Enter your first name.')); }
    if (password.length < 10) { setPending(false); return setError(tx('Use a password of at least 10 characters.')); }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, role },
        emailRedirectTo: redirect(),
      },
    });
    setPending(false);
    // Supabase answers a sign-up for an address that already has an account with a stand-in user and sends nothing
    if (!error && data.user && data.user.identities?.length === 0) {
      return setError(tx('An account with this e-mail address already exists. Sign in instead, or reset your password if you forgot it.'));
    }
    if (error && offline(error)) return setError(OFFLINE_MSG);
    if (error) return setError(error.code === 'weak_password' ? tx('This password is too easy to guess or appeared in a data breach. Choose another.')
      : error.code === 'over_email_send_rate_limit' || error.status === 429 ? tx('Too many attempts. Wait a few minutes and try again.')
      : tx('Your account could not be created. Check your connection and try again.'));
    if (data.session) return router.replace(next);
    setSent(email);
  }

  if (forgot) return <Forgot onBack={() => setForgot(false)} />;

  if (sent) {
    return (
      <div role="status">
        <h1 className="text-[44px]">{tx('Check your inbox')}</h1>
        <p className="mt-4 text-muted">{tx('We sent a confirmation link to')}{' '}<span className="font-semibold text-ink">{sent}</span>{tx('. Open it on this device to finish creating your account.')}</p>
        <p className="mt-6 text-sm text-muted">{tx('Nothing arrived? Check your spam folder, or send it again.')}</p>
        <Resend email={sent} redirect={redirect()} />
        <button type="button" onClick={() => setSent('')} className="mt-4 block text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Wrong address? Start again')}</button>
      </div>
    );
  }

  return (
    <>
      {!join && <RoleTabs role={role} signup={signup} keep={keep} />}
      <h1 className="text-[44px]">
        {join ? (signup ? tx('Create your account') : tx('Sign in to accept'))
          : role === 'athlete' ? (signup ? tx('Create an athlete account') : tx('Sign in as athlete'))
          : signup ? tx('Create a trainer account') : tx('Sign in as trainer')}
      </h1>
      {!join && (
        <p className="mt-3 text-muted">
          {role === 'athlete'
            ? signup ? tx('Train on your own with a ready-made program, week 1 free. Got an invite link from your trainer? Open that link instead: it connects you straight away.') : tx('See your sessions, log your weights and follow your program.')
            : signup ? tx('Plan sessions, build programs and follow your clients.') : tx('Plan sessions, build programs and follow your clients.')}
        </p>
      )}
      {!join && role === 'athlete' && (
        <p className="mt-2 text-sm"><Link href="/join" className="underline underline-offset-4">{tx('Got a code from your coach or gym? Enter it here')}</Link></p>
      )}
      <form action={submit} className="mt-8 space-y-5">
        {signup && (
          <>
            <Field label={tx("First name")} name="first_name" autoComplete="given-name" />
          </>
        )}
        <Field label={tx("E-mail address")} name="email" type="email" autoComplete="email" />
        <Field label={tx("Password")} name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 10 : undefined} />
        {!signup && (
          <button type="button" onClick={() => { setForgot(true); setError(''); }} className="-mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink">
            {tx('Forgot your password?')}
          </button>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{tx(error)}</p>}
        {unconfirmed && <Resend email={unconfirmed} redirect={redirect()} />}
        <SubmitButton className="btn btn-primary w-full" busy={pending}>
          {pending ? tx('One moment…') : signup ? tx('Create account') : tx('Sign in')}
        </SubmitButton>
        {signup && <p className="text-xs text-muted">{tx('After signing up we ask your consent for your data. Read the')}{' '}<Link href="/privacy" target="_blank" className="underline">{tx('privacy statement')}</Link>.</p>}
      </form>
      <p className="mt-6 text-sm text-muted">
        {signup ? tx('Already have an account? ') : tx('New to Trainbord? ')}
        <Link className="font-semibold text-ink underline underline-offset-4" href={toggle}>
          {signup ? tx('Sign in') : tx('Create an account')}
        </Link>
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

/** Sends the sign-up confirmation link again. Supabase allows one mail per address per minute, so the button waits. */
function Resend({ email, redirect }: { email: string; redirect: string }) {
  const tx = useT();
  const [wait, setWait] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setMsg(null); setWait(60);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirect } });
    if (!error) return setMsg({ ok: true, t: tx('A new link is on its way to {a}. Use the newest e-mail: older links no longer work.', { a: email }) });
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) return setMsg({ ok: false, t: tx('Too many e-mails in a short time. Wait a minute and try again.') });
    setWait(0);
    setMsg({ ok: false, t: tx('The e-mail could not be sent. Check the address and try again.') });
  }

  return (
    <div className="mt-3">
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
  async function send(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    setPending(true); setError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}${basePath}/reset/` });
    setPending(false);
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
        <SubmitButton className="btn btn-primary w-full" busy={pending}>{pending ? tx('Sending…') : tx('Send reset link')}</SubmitButton>
      </form>
      <button type="button" onClick={onBack} className="mt-6 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Back to sign in')}</button>
    </>
  );
}

/** Athlete or trainer: the first choice on the sign-in page, kept in the URL so links and reloads keep it. */
function RoleTabs({ role, signup, keep }: { role: 'athlete' | 'coach'; signup: boolean; keep: string }) {
  const tx = useT();
  const tabs = [['athlete', tx('Athlete')], ['coach', tx('Trainer')]] as const;
  return (
    <nav aria-label={tx('I am')} className="mb-8 grid grid-cols-2 gap-1 rounded-lg border border-line bg-raised p-1">
      {tabs.map(([v, l]) => (
        <Link key={v} href={`/login?${signup ? 'mode=signup&' : ''}as=${v === 'athlete' ? 'athlete' : 'trainer'}${keep}`} replace
          aria-current={role === v ? 'page' : undefined}
          className={`flex min-h-12 items-center justify-center rounded-md text-base font-semibold transition-colors ${
            role === v ? 'bg-ember text-surface shadow-sm' : 'text-muted hover:text-ink'}`}>
          {tx(l)}
        </Link>
      ))}
    </nav>
  );
}
