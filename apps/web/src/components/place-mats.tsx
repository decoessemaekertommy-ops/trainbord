'use client';
// One tap on a place, and the generator of a single workout has the material that is there.
import { placeMats } from '@trainbord/core/places';
import { useT } from '@/lib/i18n';
import { type Place, usePlaces } from '@/lib/places';

const keys = (m: Record<string, number>) => Object.keys(m).sort().join();
/** What a place changes in the settings of a workout. */
export const fromPlace = (p: Pick<Place, 'gear'>) => ({ mats: placeMats(p.gear), space: (p.gear.includes('gym') ? 'fitness' : 'klein') as 'fitness' | 'klein', must: [] as string[] });

export function PlaceMats({ athlete, mats, onPick }: { athlete: string | null; mats: Record<string, number>; onPick: (x: ReturnType<typeof fromPlace>) => void }) {
  const tx = useT(), [list] = usePlaces(athlete);
  if (!list.length) return null;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{tx('Where do you train?')}</legend>
      <div className="flex flex-wrap gap-1.5">{[...list].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
        <button key={p.id} type="button" aria-pressed={keys(placeMats(p.gear)) === keys(mats)} onClick={() => onPick(fromPlace(p))}
          className="min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{p.name}</button>
      ))}</div>
    </fieldset>
  );
}
