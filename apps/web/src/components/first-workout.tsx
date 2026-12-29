'use client';
// Someone new who trains on their own: two taps and the first workout is open. The intake and a program come after it.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PLACE_LABEL, type Place, type Quick } from '@trainbord/core/quick';
import { makeQuick, saveQuick } from '@/components/quick-workout';
import { useT } from '@/lib/i18n';

const chip = 'min-h-11 rounded-md border border-ground/30 px-4 text-sm font-semibold text-ground hover:border-ground aria-pressed:border-ground aria-pressed:bg-ground aria-pressed:text-ink';

export function FirstWorkout({ athleteId }: { athleteId: string }) {
  const tx = useT(), router = useRouter();
  const [q, setQ] = useState<Quick>({ minutes: 20, place: 'home', focus: 'full', goal: 'kracht' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true); setError('');
    try {
      const id = await saveQuick(athleteId, q, await makeQuick(q), new Date());
      if (id) return router.push(`/app/workout?id=${id}`);
    } catch { /* no signal: told below */ }
    setBusy(false); setError(tx('The workout could not be made. Check your connection and try again.'));
  }
  return (
    <section aria-labelledby="h-first" className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
      <h2 id="h-first" className="text-[clamp(28px,3vw,36px)]">{tx('Your first workout')}</h2>
      <p className="mt-1 text-ground/75">{tx('Full body, with warm-up and cool-down. Where, and how long?')}</p>
      <div role="group" aria-label={tx('Where')} className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(PLACE_LABEL) as Place[]).map((k) => <button key={k} type="button" aria-pressed={q.place === k} onClick={() => setQ({ ...q, place: k })} className={chip}>{tx(PLACE_LABEL[k])}</button>)}
      </div>
      <div role="group" aria-label={tx('Time')} className="mt-2 flex flex-wrap gap-2">
        {([20, 30, 45] as const).map((m) => <button key={m} type="button" aria-pressed={q.minutes === m} onClick={() => setQ({ ...q, minutes: m })} className={chip}>{m} min</button>)}
      </div>
      <button type="button" onClick={go} disabled={busy} className="btn btn-volt mt-5 min-h-12 w-full text-lg sm:w-auto sm:px-10">{busy ? tx('Making…') : tx('Start now')}</button>
      {error && <p role="alert" className="mt-2 text-sm text-volt">{error}</p>}
      <p className="mt-3 text-sm text-ground/70">{tx('Heart trouble, an injury or pregnant?')} <Link href="/app/intake" className="underline underline-offset-4">{tx('Do the health check first')}</Link></p>
      <p className="mt-4 border-t border-ground/15 pt-4"><Link href="/app/programs" className="font-semibold underline underline-offset-4">{tx('Rather a program of several weeks?')}</Link></p>
    </section>
  );
}
