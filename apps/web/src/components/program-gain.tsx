'use client';
// At the end of a program: how much stronger somebody became, from the sets they logged themselves.
import { type Gain, gainsOf } from '@trainbord/core/gains';
import { useEffect, useState } from 'react';
import { dateLocale, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { supabase } from '@/lib/supabase';

export function ProgramGain({ assignment, bare = false }: { assignment: string; bare?: boolean }) {
  const tx = useT();
  const [list, setList] = useState<Gain[]>([]);
  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('workouts').select('scheduled_at, ended_at, workout_exercises(exercise_name, workout_sets(reps, load_kg, completed, kind))').eq('assignment_id', assignment).eq('status', 'completed').eq('kind', 'strength').limit(200);
      const sets = (data ?? []).flatMap((w) => w.workout_exercises.flatMap((e) => e.workout_sets.filter((s) => s.completed && s.kind !== 'warmup').map((s) => ({ name: e.exercise_name, at: w.ended_at ?? w.scheduled_at ?? '', kg: s.load_kg == null ? null : Number(s.load_kg), reps: s.reps }))));
      if (live) setList(gainsOf(sets.filter((s) => s.at)));
    })().catch(() => { /* the program page works without it */ });
    return () => { live = false; };
  }, [assignment]);
  if (!list.length) return null;
  const kg = (n: number) => `${n.toLocaleString(dateLocale())} kg`;
  return (
    <section aria-labelledby="gain" className={bare ? 'mt-4' : 'mt-4 rounded-lg border border-line bg-surface px-5 py-4'}>
      <h2 id="gain" className={bare ? 'font-sans text-base font-semibold' : 'text-2xl'}>{tx('What this program did')}</h2>
      <ul className="mt-2 divide-y divide-line">
        {list.map((g) => (
          <li key={g.name} className="flex items-baseline gap-3 py-2.5">
            <span className="min-w-0 flex-1"><span className="block font-semibold">{exName(g.name)}</span><span className="text-sm tabular-nums text-muted">{kg(g.first.kg)} × {g.first.reps} → {kg(g.last.kg)} × {g.last.reps}</span></span>
            <span className="shrink-0 font-semibold tabular-nums">{g.plus > 0 ? `+${g.plus} kg` : g.plus < 0 ? `−${-g.plus} kg` : tx('the same')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">{tx('Your best set at the start and at the end. The kilos on the right are the difference in estimated 1RM. In the first weeks you train further from your limit, so part of it can come from that.')}</p>
    </section>
  );
}
