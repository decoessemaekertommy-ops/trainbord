'use client';
import { exName, exText } from '@/lib/i18n/exercises';
import { useLang, useT } from '@/lib/i18n';
// Tap an exercise in a session: how it is done, an easier and a harder version, and, when the rack is taken,
// a similar exercise to do instead. The swap keeps the sets and reps; it only changes the exercise.
import { useEffect, useState } from 'react';
import { type GenExercise, similarTo } from '@trainbord/core/generator';
import { Modal } from '@/components/modal';
import { gear, stepsIn } from '@/components/exercise-library';
import { holdCue } from '@trainbord/core/stretching';
import { useAlone } from '@/lib/my-coaches';
import { useRole } from '@/lib/role';
import { loadData } from '@/lib/generator';
import { supabase } from '@/lib/supabase';
import { EasierHarder } from '@/components/easier-harder';
import { ExerciseVideo } from '@/components/exercise-video';
import { MuscleMap } from '@/components/muscle-map';
import { doable } from '@trainbord/core/places';
import type { Place } from '@/lib/places';
import Link from 'next/link';

import type { Media } from '@/components/exercise-video';
type Db = { id: string; name: string; equipment: string[]; primary_muscles: string[]; secondary_muscles: string[]; instructions: Record<string, string[]>; media: Media };

/** The library exercise for a name from a program: its exact name, or the checked list ("Back squat" is "Squat met langhalter"). */
async function findExercise(name: string): Promise<Db | null> {
  const { data: id } = await supabase.rpc('find_exercise', { p_name: name });
  if (!id) return null;
  const { data } = await supabase.from('exercises').select('id, name, equipment, primary_muscles, secondary_muscles, instructions, media').eq('id', id as string).single();
  return (data as unknown as Db) ?? null;
}

export function ExerciseInfo({ name, canSwap, onSwap, onClose, preview = false, swapOnly = false, place }: {
  /** Where they train today: only exercises that can be done there. */
  place?: Place;
  name: string; canSwap: boolean; onSwap: (to: string, id: string | null) => Promise<string | null>; onClose: () => void;
  /** Looking at a program before training: no swap, and no note about logged sets. */
  preview?: boolean;
  /** Straight from the "Other exercise" button: only the similar exercises to swap to. */
  swapOnly?: boolean;
}) {
  const tx = useT(), coach = useRole() === 'coach', alone = useAlone(canSwap && !coach);
  const [db, setDb] = useState<Db | null | undefined>(undefined);
  const [gen, setGen] = useState<{ say?: string; me: GenExercise | null; all: GenExercise[]; alts: GenExercise[] } | null>(null);
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    findExercise(name).then((d) => { if (live) setDb(d); });
    loadData().then((d) => {
      if (!live) return;
      const flat = (n: string) => n.trim().toLowerCase().replace(/’/g, "'"), key = flat(name);
      // a stretch or warm-up move is not in the exercise list, but has its explanation too
      const say = [...d.stretch, ...d.warmup, ...d.cooldown].find((e) => e.q && flat(e.n) === key)?.q ?? holdCue(name);
      setGen({ say, me: d.ex.find((e) => flat(e.n) === key) ?? null, all: d.ex, alts: similarTo(name, d, 6, place && !place.gear.includes('gym') ? (e) => doable(e.m, place.gear) : undefined) });
    }).catch(() => { if (live) setGen({ me: null, all: [], alts: [] }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the place does not change while this is open
  }, [name]);

  const lang = useLang(), { steps, dutch } = stepsIn(db?.instructions, lang);
  const me = gen?.me;
  async function pick(to: GenExercise) {
    setBusy(true); setState(tx('Swapping…'));
    const found = await findExercise(to.n);
    const err = await onSwap(to.n, found?.id ?? null);
    setBusy(false);
    if (err) return setState(err);
    onClose();
  }

  return (
    <Modal title={swapOnly ? tx('Instead of {x}', { x: exName(name) }) : exName(name)} onClose={onClose}>
      {db === undefined || !gen ? <p className="text-muted">{tx('Loading…')}</p> : (
        <>
          {swapOnly && !gen.alts.length && <p className="text-muted">{place && !place.gear.includes('gym') ? tx('No similar exercise that you can do at {x}. Skip it, or choose another place.', { x: place.name }) : tx('No similar exercise found for this one. Ask your coach what to do instead, or skip it.')}</p>}
          {!swapOnly && <>
          <ExerciseVideo media={db?.media ?? null} name={exName(db?.name ?? name)} />
          {db && <p className="text-sm text-muted">{db.equipment.length ? db.equipment.map(gear).join(', ') : tx('No equipment')}</p>}
          {db && db.name.toLowerCase() !== name.trim().toLowerCase() && <p className="mt-1 text-sm text-muted">{tx('From the library:')}{' '}{exName(db.name)}</p>}
          {(me?.q || gen.say) && <p className="mt-3 text-lg">{exText(me?.q || gen.say)}</p>}
          <EasierHarder name={name} own={me ?? gen.all.find((e) => e.n === db?.name)} />
          {steps.length > 0 && (
            <>
              <h3 className="mt-5 font-semibold">{tx('How to')}</h3>
              {dutch && <p className="mt-1 text-sm text-muted">{tx('The full steps are only in Dutch for now.')}</p>}
              <ol lang={dutch ? 'nl' : undefined} className="mt-2 list-decimal space-y-2 pl-5">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </>
          )}
          {!me?.q && !gen.say && !steps.length && <p className="mt-2 text-muted">{tx('No explanation for this exercise yet. Ask your coach, or look at the similar exercises below.')}</p>}
          <MuscleMap primary={db?.primary_muscles.length ? db.primary_muscles : me?.mu.slice(0, 1) ?? []}
            secondary={db?.primary_muscles.length ? db.secondary_muscles : [...(me?.mu.slice(1) ?? []), ...(me?.mu2 ?? [])]} />
          </>}

          {gen.alts.length > 0 && (
            <section className={swapOnly ? '' : 'mt-6'} aria-labelledby="h-swap">
              <h3 id="h-swap" className="font-semibold">{canSwap ? tx('Equipment taken? Do this instead') : tx('Similar exercises')}</h3>
              {!canSwap && !preview && <p className="mt-1 text-sm text-muted">{tx('You already logged sets of this exercise, so it stays. You can still look at the others.')}</p>}
              <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
                {gen.alts.map((a) => (
                  <li key={a.n} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block font-semibold">{exName(a.n)}</span>
                      <span className="block truncate text-sm text-muted">{a.m.length ? a.m.map(gear).join(', ') : tx('No equipment')}{a.q ? ` · ${exText(a.q)}` : ''}</span>
                    </span>
                    {canSwap && <button disabled={busy} onClick={() => pick(a)} className="btn btn-quiet min-h-10 shrink-0">{tx('Swap')}</button>}
                  </li>
                ))}
              </ul>
              {canSwap && (place ? !place.gear.includes('gym') && <p className="mt-2 text-xs text-muted">{tx('Only exercises you can do at {x}.', { x: place.name })}</p>
                : !coach && <p className="mt-2 text-xs text-muted"><Link href="/app/settings#places" className="underline underline-offset-4">{tx('Save what material you have at home, then you only see what is possible there.')}</Link></p>)}
              {canSwap && <p className="mt-2 text-xs text-muted">{alone || coach ? tx('The sets and reps stay the same.') : tx('The sets and reps stay the same. Your coach sees what you did instead.')}</p>}
              <p className="mt-1 text-sm text-muted" aria-live="polite">{tx(state)}</p>
            </section>
          )}
        </>
      )}
    </Modal>
  );
}
