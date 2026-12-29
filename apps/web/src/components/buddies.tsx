'use client';
// Training buddies: friends who both said yes see each other's first name, mascot and the days they trained this week. No
// weights, no times, no health. One cheer a day.
import { useEffect, useState } from 'react';
import { type BellaLook, cleanLook } from '@trainbord/core/bella-look';
import { BellaFigure } from '@/components/bella-figure';
import { CheckIcon } from '@/components/icons';
import { inviteBuddy } from '@/lib/buddies';
import { friendly } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

type Buddy = { id: string; name: string; bella: unknown; days: number[]; clapped: boolean };
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function InviteBuddy({ plan, className = 'btn btn-quiet', label }: { plan?: { id: string; title: string }; className?: string; label: string }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <><button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(await inviteBuddy(plan)); setBusy(false); }} className={className}>{label}</button>{error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}</>;
}

export function Buddies() {
  const tx = useT(), [list, setList] = useState<Buddy[] | null>(null), [v, setV] = useState(0), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    supabase.rpc('my_buddies').then(({ data, error }) => { if (live && !error) setList(data as unknown as Buddy[]); });
    return () => { live = false; };
  }, [v]);
  async function run(what: 'clap_buddy' | 'remove_buddy', id: string) {
    setError(''); const { error } = await supabase.rpc(what, { p_id: id });
    if (error) return setError(friendly(error));
    setV((x) => x + 1);
  }
  if (!list) return null;
  const today = (new Date().getDay() + 6) % 7;
  return (
    <section id="buddies" aria-labelledby="h-buddies" className="mt-10 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 id="h-buddies" className="text-[26px]">{tx('Training buddies')}</h2>{list.length > 0 && <InviteBuddy label={tx('Invite a buddy')} />}</div>
      <p className="max-w-[65ch] text-sm text-muted">{tx('You see each other\'s first name, mascot and the days you trained this week. Nothing else.')}</p>
      {!list.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-5"><BellaFigure mood="hello" size={84} /><div className="min-w-0 flex-1 basis-52"><p className="font-semibold">{tx('Training together is easier to keep up')}</p><p className="text-sm text-muted">{tx('Send a friend a link, on whatever program they train.')}</p><div className="mt-3"><InviteBuddy label={tx('Invite a buddy')} className="btn btn-primary" /></div></div></div>
      ) : <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">{list.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
          <BellaFigure look={cleanLook(b.bella) as BellaLook} mood={b.days.length ? 'happy' : 'calm'} size={64} />
          <div className="min-w-0 flex-1 basis-40"><p className="truncate text-lg font-semibold">{b.name}</p>
            <ol className="mt-1.5 flex gap-1.5" aria-label={tx('{n} trainings this week', { n: b.days.length })}>{DAY.map((d, i) => { const on = b.days.includes(i + 1); return <li key={d} aria-hidden="true" title={tx(d)} className={`grid size-6 place-items-center rounded-full text-[10px] ${on ? 'bg-turf text-surface' : i === today ? 'border border-ink' : 'border border-line text-muted'}`}>{on ? <CheckIcon size={12} /> : tx(d)[0]}</li>; })}</ol></div>
          <div className="flex items-center gap-3">
            <button type="button" disabled={b.clapped} onClick={() => run('clap_buddy', b.id)} className="btn btn-quiet min-h-10 px-3 text-sm">{b.clapped ? tx('Cheered today') : tx('Cheer on')}</button>
            <button type="button" onClick={() => { if (confirm(tx('Stop training along with {n}? You no longer see each other\'s days.', { n: b.name }))) run('remove_buddy', b.id); }} className="min-h-10 text-sm text-muted underline underline-offset-4">{tx('Remove')}</button></div>
        </li>))}</ul>}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
