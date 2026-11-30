'use client';
import { useActionState } from 'react';
import { addAthlete } from './actions';

export function AddAthlete() {
  const [state, action, pending] = useActionState(addAthlete, undefined);
  return (
    <form action={action} key={state?.added} className="rounded-lg border border-line bg-surface p-5">
      <p className="font-semibold">Add an athlete</p>
      <p className="mt-1 text-sm text-muted">They don&apos;t need an account yet. You can invite them later.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end">
        <label><span className="mb-1.5 block text-sm">First name</span><input name="first_name" required autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">Last name</span><input name="last_name" autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">E-mail (optional)</span><input name="email" type="email" autoComplete="off" className="field" /></label>
        <button className="btn btn-primary" disabled={pending}>{pending ? 'Adding…' : 'Add athlete'}</button>
      </div>
      <p aria-live="polite" className={`mt-3 text-sm ${state?.error ? 'text-danger' : 'text-muted'}`}>
        {state?.error ?? (state?.added ? `${state.added} was added.` : '')}
      </p>
    </form>
  );
}
