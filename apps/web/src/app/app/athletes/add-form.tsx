'use client';
import { useState } from 'react';
import { workingCompany } from '@/lib/company';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

export function AddAthlete({ onAdded, bare = false }: { onAdded: () => void; bare?: boolean }) {
  const [msg, setMsg] = useState<{ error?: string; added?: string }>({});
  const [pending, setPending] = useState(false);

  async function add(form: FormData) {
    const first = String(form.get('first_name') ?? '').trim();
    const last = String(form.get('last_name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    if (!first) return setMsg({ error: 'Enter a first name.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setMsg({ error: 'That e-mail address does not look right.' });
    setPending(true);
    const co = await workingCompany();   // in more than one company: the one you work in now
    const { error } = await supabase.rpc('create_coached_athlete', { p_first_name: first, p_last_name: last, p_email: email, ...(co ? { p_company: co } : {}) });
    setPending(false);
    if (error) return setMsg({ error: 'The athlete could not be saved. Try again.' });
    setMsg({ added: first });
    onAdded();
  }

  return (
    <form action={add} className={bare ? '' : 'rounded-lg border border-line bg-surface p-5'}>
      {!bare && <>
        <p className="font-semibold">Add an athlete</p>
        <p className="mt-1 text-sm text-muted">They don&apos;t need an account yet. You can invite them later.</p>
      </>}
      <div className={`${bare ? '' : 'mt-5 '}grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end`}>
        <label><span className="mb-1.5 block text-sm">First name</span><input name="first_name" required autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">Last name</span><input name="last_name" autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">E-mail (optional)</span><input name="email" type="email" autoComplete="off" className="field" /></label>
        <SubmitButton className="btn btn-primary" busy={pending}>{pending ? 'Adding…' : 'Add athlete'}</SubmitButton>
      </div>
      <p aria-live="polite" className={`mt-3 text-sm ${msg.error ? 'text-danger' : 'text-muted'}`}>
        {msg.error ?? (msg.added ? `${msg.added} was added.` : '')}
      </p>
    </form>
  );
}
