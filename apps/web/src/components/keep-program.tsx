'use client';
// Keep a program of the catalogue for later, or take it off the list again.
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export function KeepProgram({ planId }: { planId: string }) {
  const tx = useT();
  const [on, setOn] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; supabase.from('saved_plans').select('plan_id').eq('plan_id', planId).maybeSingle().then(({ data, error }) => { if (live && !error) setOn(!!data); }); return () => { live = false; }; }, [planId]);
  if (on === null) return null;
  async function flip() {
    setBusy(true); setFailed(false);
    const { error } = on ? await supabase.from('saved_plans').delete().eq('plan_id', planId) : await supabase.from('saved_plans').insert({ plan_id: planId });
    setBusy(false);
    if (error) setFailed(true); else setOn(!on);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={flip} disabled={busy} aria-pressed={on} className="btn btn-quiet min-h-9 px-3 text-sm">{on ? tx('Saved ✓') : tx('Save program')}</button>
      {failed && <span role="alert" className="text-sm text-danger">{tx('That change could not be saved. Try again.')}</span>}
    </span>
  );
}
