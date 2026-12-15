'use client';
// Make a copy of a program to change without touching the original. The database decides who may copy what (your own,
// a colleague's shared program, the public catalogue) and makes the copy yours and private.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function DuplicateProgram({ planId, className = 'btn btn-quiet' }: { planId: string; className?: string }) {
  const tx = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function copy() {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('duplicate_plan', { p_plan: planId });
    setBusy(false);
    if (error || !data) return setError(error?.message.includes('plan_not_found') ? tx('This program cannot be copied by you.') : friendly(error));
    router.push(`/app/programs/edit?id=${data}&copied=1`);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} disabled={busy} className={className}>{busy ? tx('Copying…') : tx('Duplicate program')}</button>
      {error && <span role="alert" className="text-sm text-danger">{error}</span>}
    </span>
  );
}
