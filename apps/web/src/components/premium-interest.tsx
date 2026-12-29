'use client';
// Premium cannot be bought yet. Whoever wants it can say so; they get a notification in the app once it is there.
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { supabase, userId } from '@/lib/supabase';

export function PremiumInterest({ className = '' }: { className?: string }) {
  const tx = useT(), [on, setOn] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('premium_interest').select('user_id').maybeSingle().then(({ data, error }) => { if (live && !error) setOn(!!data); });
    return () => { live = false; };
  }, []);
  async function set(want: boolean) {
    setBusy(true); setError('');
    try {
      const me = await userId();
      const { error } = want ? await supabase.from('premium_interest').insert({ user_id: me }) : await supabase.from('premium_interest').delete().eq('user_id', me);
      if (error && error.code !== '23505') throw error;   // 23505: already asked, on another device
      setOn(want);
    } catch { setError(tx('Not saved. Try again.')); }
    setBusy(false);
  }
  if (on === null) return null;
  return (
    <div className={className} aria-live="polite">
      {on ? <p className="text-sm">{tx('We will let you know in the app once Premium is here.')} <button type="button" disabled={busy} onClick={() => set(false)} className="min-h-9 underline underline-offset-4">{tx('Undo')}</button></p>
        : <button type="button" disabled={busy} onClick={() => set(true)} className="btn btn-primary">{tx('Let me know')}</button>}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
