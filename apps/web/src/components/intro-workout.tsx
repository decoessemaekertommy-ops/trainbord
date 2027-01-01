'use client';
// Straight after signing up: ten easy minutes without equipment, so the first training is done before anything has to be filled in.
import Link from 'next/link';
import { INTRO } from '@trainbord/core/home-workouts';
import { useStartOwn } from '@/app/app/home-workouts';
import { useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';

export function IntroWorkout({ athleteId, checked }: { athleteId: string; checked: boolean }) {
  const tx = useT(), { busy, error, start } = useStartOwn(athleteId);
  return (
    <section aria-labelledby="h-intro" className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
      <h2 id="h-intro" className="text-[clamp(30px,5vw,42px)] leading-tight">{tx('Start with 10 minutes')}</h2>
      <p className="mt-2 text-ground/75">{tx('Three easy exercises, no equipment. You learn how the app works while you train.')}</p>
      <ul className="mt-4 divide-y divide-ground/15 border-y border-ground/15">{INTRO.exercises.slice(1).map((e) => <li key={e.name} className="flex justify-between gap-4 py-2.5"><span>{exName(e.name)}</span><span className="tabular-nums text-ground/70">{e.target.sets} × {e.target.reps_min}</span></li>)}</ul>
      <button type="button" onClick={() => start(INTRO)} disabled={!!busy} className="btn btn-volt mt-5 min-h-12 w-full text-lg sm:w-auto sm:px-10">{busy ? tx('Starting…') : tx('Start now')}</button>
      {error && <p role="alert" className="mt-2 text-sm text-volt">{error}</p>}
      {!checked && <p className="mt-3 text-sm text-ground/70">{tx('Heart trouble, an injury or pregnant?')} <Link href="/app/intake" className="underline underline-offset-4">{tx('Do the health check first')}</Link></p>}
    </section>
  );
}
