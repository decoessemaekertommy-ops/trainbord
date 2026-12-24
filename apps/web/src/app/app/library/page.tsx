'use client';
import { useT } from '@/lib/i18n';
// The coach's library: exercises, programs and saved workouts (mine and the team's), as tabs (?tab=programs, ?tab=workouts).
import { useRouter, useSearchParams } from 'next/navigation';
import { ExerciseLibrary } from '@/components/exercise-library';
import { ProgramsView } from '@/components/programs-view';
import { SavedWorkouts } from '@/components/saved-workouts';

const TABS = [['exercises', 'Exercises'], ['programs', 'Programs'], ['workouts', 'Workouts']] as const;

export default function Page() {
  const tx = useT();
  const asked = useSearchParams().get('tab');
  const tab = asked === 'programs' || asked === 'workouts' ? asked : 'exercises';
  const router = useRouter();
  return (
    <>
      <title>{tx('Library · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Library')}</h1>
      <div role="tablist" aria-label={tx('Library')} className="mt-4 mb-6 inline-flex rounded-md border border-line bg-surface p-1">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k}
            onClick={() => router.replace(k === 'exercises' ? '/app/library' : `/app/library?tab=${k}`, { scroll: false })}
            className="min-h-10 rounded px-4 text-sm font-medium text-muted aria-selected:bg-raised aria-selected:text-ink">{tx(l)}</button>
        ))}
      </div>
      {tab === 'exercises' ? <ExerciseLibrary /> : tab === 'programs' ? <ProgramsView embedded /> : <SavedWorkouts heading={false} />}
    </>
  );
}
