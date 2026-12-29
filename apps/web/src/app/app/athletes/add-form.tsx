'use client';
import { forgetRecent } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useState } from 'react';
import { workingCompany } from '@/lib/company';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

export function AddAthlete({ onAdded, bare = false }: { onAdded: () => void; bare?: boolean }) {
  const tx = useT();
  const [msg, setMsg] = useState<{ error?: string; added?: string }>({});
  const [pending, setPending] = useState(false);

  async function add(form: FormData) {
    const first = String(form.get('first_name') ?? '').trim();
    const last = String(form.get('last_name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    if (!first) return setMsg({ error: tx('Enter a first name.') });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setMsg({ error: tx('That e-mail address does not look right.') });
    setPending(true);
    const co = await workingCompany();   // in more than one company: the one you work in now
    forgetRecent('badge-athletes');
    const { error } = await supabase.rpc('create_coached_athlete', { p_first_name: first, p_last_name: last, p_email: email, ...(co ? { p_company: co } : {}) });
    setPending(false);
    if (error) return setMsg({ error: tx('The athlete could not be saved. Try again.') });
    setMsg({ added: first });
    onAdded();
  }

  return (
    <form action={add} className={bare ? '' : 'rounded-lg border border-line bg-surface p-5'}>
      {!bare && <>
        <p className="font-semibold">{tx('Add an athlete')}</p>
        <p className="mt-1 text-sm text-muted">{tx('They don\'t need an account yet. You can invite them later.')}</p>
      </>}
      <div className={`${bare ? '' : 'mt-5 '}grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end`}>
        <label><span className="mb-1.5 block text-sm">{tx('First name')}</span><input name="first_name" required autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Last name')}</span><input name="last_name" autoComplete="off" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('E-mail (optional)')}</span><input name="email" type="email" autoComplete="off" className="field" /></label>
        <SubmitButton className="btn btn-primary" busy={pending}>{pending ? tx('Adding…') : tx('Add athlete')}</SubmitButton>
      </div>
      <p aria-live="polite" className={`mt-3 text-sm ${msg.error ? 'text-danger' : 'text-muted'}`}>
        {msg.error ? tx(msg.error) : msg.added ? tx('{n} was added.', { n: msg.added }) : ''}
      </p>
    </form>
  );
}
