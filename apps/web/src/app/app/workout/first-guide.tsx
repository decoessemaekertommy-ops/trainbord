'use client';
// The first training ever: a few words at the moment they are needed. First the warm-up, then the weight, the reps and the tick, then the
// rest, then on to the next exercise. After the first exercise nobody needs it any more. Off for good with one tap.
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

const KEY = 'tb-first-guide-off';
export type Stage = 'warm' | 'set' | 'rest' | 'next';

/** Whether this is somebody's first training; false until that is known, and without a connection. */
export function useFirstGuide(athlete: string | null, workout: string): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!athlete) return;
    try { if (localStorage.getItem(KEY) === '1') return; } catch { /* storage blocked: show it */ }
    let live = true;
    supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete).eq('status', 'completed').neq('id', workout)
      .then(({ count, error }) => { if (live && !error && count === 0) setOn(true); });
    return () => { live = false; };
  }, [athlete, workout]);
  return [on && !!athlete, () => { try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked */ } setOn(false); }];
}

export function FirstGuide({ stage, weight, filled, superset, rest, onOff }: { stage: Stage; weight: boolean; filled: boolean; superset: boolean; rest: boolean; onOff: () => void }) {
  const tx = useT();
  const title = { warm: tx('First the warm-up'), set: tx('Your first set'), rest: tx('Well done, set 1 is in'), next: tx('This exercise is done') }[stage];
  const lines = {
    warm: [tx('Do what it says here, at an easy pace.'), tx('Ready? Tap Mark done, and then Next at the bottom.')],
    set: [
      ...(weight ? [filled ? tx('Your weight is already filled in, as a first guess. After the set you should be able to do 2 or 3 more. If not, change it.') : tx('Fill in your weight in kg. Not sure? Start light: after the set you should be able to do 2 or 3 more.')] : []),
      tx('Do your set. Fill in how many reps you did. Leave it empty when you did what was asked.'),
      superset ? tx('Tap the circle. Then you go straight on to the next exercise.') : rest ? tx('Tap the circle behind it. Your rest starts by itself.') : tx('Tap the circle behind it. Then do the next set.'),
    ],
    rest: superset ? [tx('This is a superset: do one set of the other exercise now. After that you rest.')]
      : [rest ? tx('Your rest is counting down at the bottom. Ready sooner? Tap Skip rest.') : tx('Take a breath, then do set 2.'), tx('Was it too light or too heavy? Change the weight of the next set.')],
    next: [tx('Tap Next at the bottom. Every exercise works like this.'), tx('At the end you tap Finish workout. Then the app works out your weights for next time.')],
  }[stage];
  return (
    <div role="status" className="mt-4 rounded-lg border border-gold bg-surface p-4 print:hidden">
      <p className="font-semibold">{title}</p>
      {lines.length > 1 && stage === 'set'
        ? <ol className="mt-2 space-y-2">{lines.map((l, i) => <li key={l} className="flex gap-3"><span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-surface">{i + 1}</span><span>{l}</span></li>)}</ol>
        : lines.map((l) => <p key={l} className="mt-1.5">{l}</p>)}
      {stage === 'set' && <p className="mt-3 text-sm text-muted">{tx('Never done this exercise? Tap How do I do this?')}</p>}
      <button type="button" onClick={onOff} className="mt-2 min-h-10 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Got it, hide this help')}</button>
    </div>
  );
}
