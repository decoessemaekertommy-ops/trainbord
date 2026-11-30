'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { basePath, supabase } from '@/lib/supabase';

export function AuthForm() {
  const signup = useSearchParams().get('mode') === 'signup';
  const router = useRouter();
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [pending, setPending] = useState(false);

  // already signed in → straight to the app
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && router.replace('/app'));
  }, [router]);

  async function submit(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    setError(''); setPending(true);
    if (!signup) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setPending(false);
      if (error) return setError(error.code === 'email_not_confirmed' ? 'Confirm your e-mail address first. The link is in your inbox.' : 'That e-mail address and password do not match.');
      return router.replace('/app');
    }
    const firstName = String(form.get('first_name') ?? '').trim();
    if (!firstName) { setPending(false); return setError('Enter your first name.'); }
    if (password.length < 10) { setPending(false); return setError('Use a password of at least 10 characters.'); }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, role: form.get('role') === 'athlete' ? 'athlete' : 'coach' },
        emailRedirectTo: `${location.origin}${basePath}/app/`,
      },
    });
    setPending(false);
    if (error) return setError(error.code === 'weak_password' ? 'This password is too easy to guess or appeared in a data breach. Choose another.' : error.message);
    if (data.session) return router.replace('/app');
    setSent(email);
  }

  if (sent) {
    return (
      <div role="status">
        <h1 className="text-[44px]">Check your inbox</h1>
        <p className="mt-4 text-muted">We sent a confirmation link to <span className="font-semibold text-ink">{sent}</span>. Open it on this device to finish creating your account.</p>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[44px]">{signup ? 'Create your account' : 'Sign in to Trainbord'}</h1>
      <form action={submit} className="mt-8 space-y-5">
        {signup && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">I am</legend>
              <div className="grid grid-cols-2 gap-2">
                {[['coach', 'A coach'], ['athlete', 'An athlete']].map(([v, l]) => (
                  <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border border-line bg-raised px-3 has-checked:border-ember has-checked:bg-ember-soft">
                    <input type="radio" name="role" value={v} defaultChecked={v === 'coach'} className="accent-[var(--ember)]" />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="First name" name="first_name" autoComplete="given-name" />
          </>
        )}
        <Field label="E-mail address" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 10 : undefined} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>
          {pending ? 'One moment…' : signup ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="mt-6 text-sm text-muted">
        {signup ? 'Already have an account? ' : 'New to Trainbord? '}
        <Link className="font-semibold text-ink underline underline-offset-4" href={signup ? '/login' : '/login?mode=signup'}>
          {signup ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input required className="field" {...input} />
    </label>
  );
}
