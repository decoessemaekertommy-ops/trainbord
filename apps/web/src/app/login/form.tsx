'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useActionState } from 'react';
import { signIn, signUp } from './actions';

export function AuthForm() {
  const signup = useSearchParams().get('mode') === 'signup';
  const [state, action, pending] = useActionState(signup ? signUp : signIn, undefined);

  if (state?.sent) {
    return (
      <div role="status">
        <h1 className="text-[44px]">Check your inbox</h1>
        <p className="mt-4 text-muted">We sent a confirmation link to <span className="font-semibold text-ink">{state.sent}</span>. Open it on this device to finish creating your account.</p>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[44px]">{signup ? 'Create your account' : 'Sign in to Trainbord'}</h1>
      <form action={action} className="mt-8 space-y-5" noValidate={false}>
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
        {state?.error && <p role="alert" className="text-sm font-medium text-danger">{state.error}</p>}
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
