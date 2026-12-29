'use client';
// Delete a program you made. The database checks that it is yours, and keeps what somebody already trained with it.
import { useState } from 'react';
import { TrashIcon } from '@/components/icons';
import { friendly } from '@/lib/errors';
import { t as tr, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

/** `icon`: a small bin, for in a list. */
export function DeleteProgram({ planId, title, solo = false, icon = false, onDone }: { planId: string; title: string; solo?: boolean; icon?: boolean; onDone: () => void }) {
  const tx = useT(), [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    const { data: on, error: e1 } = await supabase.from('plan_assignments').select('id, athletes(first_name)').eq('plan_id', planId).eq('status', 'active');
    if (e1) { setBusy(false); return toast(friendly(e1), 'error'); }
    const names = (on ?? []).map((a) => a.athletes?.first_name).filter(Boolean).join(', ');
    const ask = !on?.length ? tr('Delete "{a}"? You cannot get it back.', { a: title })
      : solo ? tr('You are following "{a}" now. Delete it and stop? The trainings you did stay.', { a: title })
      : tr('{n} still follows "{a}". Delete it and stop it for them? The trainings they did stay.', { n: names || tr('a client'), a: title });
    if (!confirm(ask)) return setBusy(false);
    const { error } = await supabase.rpc('delete_own_program', { p_plan: planId });
    setBusy(false);
    if (error) return toast(/program_is_public/.test(error.message) ? tr('This program is in the public catalogue and cannot be deleted here.') : tr('Not deleted. Try again.'), 'error');
    toast(tr('Program deleted'));
    onDone();
  }
  return icon
    ? <button type="button" onClick={remove} disabled={busy} aria-label={tx('Delete {a}', { a: title })} title={tx('Delete')} className="grid size-11 shrink-0 place-items-center rounded-md text-muted hover:bg-raised hover:text-danger disabled:opacity-50"><TrashIcon size={18} /></button>
    : <button type="button" onClick={remove} disabled={busy} className="btn btn-quiet min-h-9 px-3 text-sm hover:text-danger">{busy ? tx('Deleting…') : tx('Delete program')}</button>;
}
