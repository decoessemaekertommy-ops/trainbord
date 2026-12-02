'use client';
import { HOME_WORKOUTS, type HomeWorkout } from '@trainbord/core/home-workouts';
import { prescription } from '@trainbord/core/workout';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { kindBar } from '@/lib/data';
import { supabase } from '@/lib/supabase';

// Ready-made workouts the athlete starts on their own. Starting one creates a session of their own
// (no coach) with the exercises filled in, and opens it on the workout page to log it.

export function HomeWorkouts({ athleteId }: { athleteId: string }) {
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
    setError('The workout could not be started. Check your connection and try again.');
  }

  return (
    <section aria-labelledby="h-home">
      <h2 id="h-home" className="text-[28px]">Workouts at home</h2>
      <p className="mt-1 text-muted">No gym needed. Start one and log it like any session.</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {HOME_WORKOUTS.map((w) => (
          <li key={w.id} className="flex flex-col rounded-lg border border-line bg-surface">
            <div className="flex flex-1 gap-4 p-5">
              <span className={`w-1 shrink-0 rounded-full ${kindBar[w.kind]}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="font-sans text-lg leading-snug font-semibold tracking-normal">{w.title}</h3>
                <p className="mt-1 text-sm text-muted">{w.minutes} min · {w.level} · {w.needs}</p>
                <p className="mt-2 text-sm">{w.about}</p>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-muted underline-offset-4 hover:text-ink hover:underline">{w.exercises.length} exercises</summary>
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
            </div>
            <button onClick={() => start(w)} disabled={!!busy} className="btn btn-primary m-5 mt-0">
              {busy === w.id ? 'Starting…' : 'Start'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
