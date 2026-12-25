'use client';
import { dateLocale, useT } from '@/lib/i18n';
// For athletes without a coach: their own program adapts to how last week went (session feedback), automatically.
// Shown on the home screen while it is active: what changed, why, and an undo.
import { describe } from '@trainbord/core/adapt';
import { useEffect, useState } from 'react';
import { type AutoResult, autoAdapt, setAdjust } from '@/lib/adapt';
import { userId } from '@/lib/supabase';
import { toast } from '@/lib/toast';

const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'short' });

export function AutoAdapt({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [r, setR] = useState<AutoResult>(null);
  useEffect(() => {
    let live = true;
    userId().then((me) => autoAdapt(athleteId, me)).then((x) => { if (live) setR(x); }).catch(() => { /* a bonus: the home screen works without it */ });
    return () => { live = false; };
  }, [athleteId]);
  if (!r) return null;
  const lighter = r.adjust.weeks[0] === 'lighter' || r.adjust.weeks[0] === 'deload';
  async function undo() {
    try { await setAdjust(r!.assignmentId, null); setR(null); toast(tx('{a} is back as written.', { a: r!.title })); }
    catch (e) { toast(e instanceof Error ? e.message : tx('Not saved.'), 'error'); }
  }
  return (
    <aside className={`mt-6 rounded-lg border border-l-4 border-line bg-surface p-4 ${lighter ? 'border-l-lane' : 'border-l-turf'}`} aria-label={tx('Your program was adapted')}>
      <p className="font-semibold">{lighter ? tx('We made your program lighter this week') : tx('Your program goes up a step this week')}</p>
      <p className="mt-1 text-sm">{tx('Because')}{' '}{tx(r.why)}: {describe(r.adjust)}{tx('. Until')}{' '}{day(r.adjust.until)}{tx(', in')}{' '}{tx(r.title)}.</p>
      {r.adjust.swaps.length > 0 && <p className="mt-1 text-sm text-muted">{tx('Pain that stays or gets worse: stop and see a doctor or physio.')}</p>}
      <button type="button" onClick={undo} className="mt-2 text-sm font-semibold underline underline-offset-4">{tx('Undo, keep the program as written')}</button>
    </aside>
  );
}
