'use client';
import { t as tr, useT } from '@/lib/i18n';
import type { HomeWorkout } from '@trainbord/core/home-workouts';
import { prescription } from '@trainbord/core/workout';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Modal } from '@/components/modal';
import { kindBar } from '@/lib/data';
import { supabase } from '@/lib/supabase';

// Ready-made workouts the athlete starts on their own (home workouts, recovery routines). Starting one creates
// a session of their own (no coach) with the exercises filled in, and opens it on the workout page to log it.

export function useStartOwn(athleteId: string) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  async function start(w: HomeWorkout) {
    setBusy(w.id); setError('');
    const { data: wo, error } = await supabase.from('workouts').insert({
      athlete_id: athleteId, title: w.title, kind: w.kind, format: 'self', source: 'manual',
      scheduled_at: new Date().toISOString(), planned_minutes: w.minutes,
    }).select('id').single();
    if (!error && wo) {
      const { error: exErr } = await supabase.from('workout_exercises').insert(w.exercises.map((e, i) => ({
        workout_id: wo.id, position: i, exercise_name: e.name, notes: e.notes ?? '',
        target: Object.fromEntries(Object.entries(e.target).filter(([, v]) => v != null)),
      })));
      if (!exErr) return router.push(`/app/workout?id=${wo.id}`);
      await supabase.from('workouts').delete().eq('id', wo.id);   // no half-made session left behind
    }
    setBusy('');
    setError(tr('The workout could not be started. Check your connection and try again.'));
  }
  return { busy, error, start };
}

/** A popup with a list of ready-made workouts: one line each, exercises on demand, Start. */
export function OwnWorkoutsDialog({ title, intro, list, athleteId, onClose }:
  { title: string; intro: string; list: HomeWorkout[]; athleteId: string; onClose: () => void }) {
  const tx = useT();
  const { busy, error, start } = useStartOwn(athleteId);
  return (
    <Modal title={tx(title)} onClose={onClose}>
      <p className="text-sm text-muted">{intro}</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{tx(error)}</p>}
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
        {list.map((w) => (
          <li key={w.id} className="flex gap-3 px-4 py-3">
            <span className={`w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{tx(w.title)}</p>
              <p className="text-sm text-muted">{w.minutes} {tx('min ·')}{' '}{tx(w.level)} · {w.needs}</p>
              <details className="mt-1 text-sm">
                <summary className="cursor-pointer text-muted underline-offset-4 hover:text-ink hover:underline">{w.about ? tx('More') : tx('{n} exercises', { n: w.exercises.length })}</summary>
                {w.about && <p className="mt-2">{w.about}</p>}
                <ol className="mt-2 space-y-1">
                  {w.exercises.map((e) => (
                    <li key={e.name} className="flex justify-between gap-3">
                      <span>{e.name}</span>
                      <span className="shrink-0 tabular-nums text-muted">{prescription(e.target)[0]?.value}</span>
                    </li>
                  ))}
                </ol>
              </details>
            </div>
            <button onClick={() => start(w)} disabled={!!busy} className="btn btn-primary min-h-10 self-start px-4">
              {busy === w.id ? tx('Starting…') : tx('Start')}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
