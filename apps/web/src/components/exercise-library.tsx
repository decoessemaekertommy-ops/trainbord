'use client';
import { exSteps, exName, exSearch, exText } from '@/lib/i18n/exercises';
import { type Lang, t as tr, useLang, useT } from '@/lib/i18n';
// The exercise library: all exercises, searchable by name and filtered by body part, muscle and equipment.
// The list (names and tags) loads once; the instructions of one exercise load when you open it.
import { MATERIALS } from '@trainbord/core/materials';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/modal';
import { loadData } from '@/lib/generator';
import { supabase } from '@/lib/supabase';
import { ExerciseVideo } from '@/components/exercise-video';
import { EasierHarder } from '@/components/easier-harder';
import { MuscleMap } from '@/components/muscle-map';

type Ex = { id: string; name: string; names: { en?: string; fr?: string } | null; category: string; tracking: string; equipment: string[]; primary_muscles: string[]; secondary_muscles: string[]; is_unilateral: boolean };

const CATEGORIES = [['', 'All'], ['upper', 'Upper body'], ['lower', 'Lower body'], ['core', 'Core'], ['full_body', 'Full body'], ['cardio', 'Cardio']] as const;
const catLabel = (c: string) => CATEGORIES.find(([k]) => k === c)?.[1] ?? c;
const MUSCLES: Record<string, string> = {
  shoulders: 'Shoulders', chest: 'Chest', back: 'Back muscles', triceps: 'Triceps', biceps: 'Biceps', quads: 'Quads', abs: 'Abs',
  glutes: 'Glutes', hamstrings: 'Hamstrings', calves: 'Calves', forearms: 'Forearms', obliques: 'Obliques', lowerback: 'Lower back',
  traps: 'Traps', cardio: 'Heart and lungs', adductors: 'Adductors', abductors: 'Abductors', neck: 'Neck',
};
export const muscle = (m: string) => tr(MUSCLES[m] ?? m);
/** The steps of an exercise in the chosen language; `dutch`: they are not translated yet. */
export function stepsIn(i: Record<string, string[]> | null | undefined, lang: Lang): { steps: string[]; dutch: boolean } {
  const own = i?.[lang];
  if (own?.length) return { steps: own, dutch: false };
  const mine = lang !== 'nl' && i?.nl?.length ? exSteps(i.nl) : null;
  if (mine) return { steps: mine, dutch: false };
  const steps = i?.nl ?? i?.en ?? Object.values(i ?? {})[0] ?? [];
  return { steps, dutch: steps.length > 0 && lang !== 'nl' && !!i?.nl };
}
const MAT = new Map(MATERIALS.map((m) => [m.k, m.n]));
/** "el|loop" means either of the two. */
export const gear = (e: string) => e.split('|').map((k) => exText(MAT.get(k) ?? k)).join(` ${tr('or')} `);
const TRACKING: Record<string, string> = { weight_reps: 'Weight × reps', reps: 'Reps', time: 'Time', distance: 'Distance', distance_time: 'Distance and time' };
const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const PAGE = 60;

export function ExerciseLibrary() {
  const tx = useT();
  const [all, setAll] = useState<Ex[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [mus, setMus] = useState('');
  const [eq, setEq] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<Ex | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const cols = 'id, name, names, category, tracking, equipment, primary_muscles, secondary_muscles, is_unilateral';
      const out: Ex[] = [];
      for (let from = 0; ; from += 1000) {   // the API hands out at most 1000 rows at a time
        const { data, error: e } = await supabase.from('exercises').select(cols).eq('hidden', false).order('name').range(from, from + 999);   // odd variants and doubles stay out
        if (e) { if (live) setError(tr('The exercises could not be loaded. Reload the page to try again.')); return; }
        out.push(...(data as Ex[]));
        if (!data || data.length < 1000) break;
      }
      if (live) setAll(out);
    })();
    return () => { live = false; };
  }, []);

  // equipment you can filter on: every single item that occurs, by name
  const equipment = useMemo(() => {
    const keys = new Set((all ?? []).flatMap((x) => x.equipment.flatMap((e) => e.split('|'))));
    return [...keys].map((k) => [k, MAT.get(k) ?? k] as const).sort((a, b) => a[1].localeCompare(b[1]));
  }, [all]);

  const list = useMemo(() => {
    const terms = words(q).split(/\s+/).filter(Boolean);
    return (all ?? []).filter((x) =>
      (!cat || x.category === cat)
      && (!mus || x.primary_muscles.includes(mus) || x.secondary_muscles.includes(mus))
      && (!eq || x.equipment.some((e) => e.split('|').includes(eq)))
      && terms.every((t) => words(`${exSearch(x.name)} ${x.names?.en ?? ''} ${x.names?.fr ?? ''}`).includes(t)));   // the name in any of the three languages
  }, [all, q, cat, mus, eq]);

  const reset = (f: () => void) => { f(); setShown(PAGE); };

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <label className="sm:col-span-3"><span className="sr-only">{tx('Search exercises')}</span>
          <input type="search" value={q} onChange={(e) => reset(() => setQ(e.target.value))} placeholder={tx('Search in Dutch, English or French, e.g. squat, roeien, plank')} className="field" />
        </label>
        <div role="group" aria-label={tx('Body part')} className="flex flex-wrap gap-1.5 sm:col-span-3">
          {CATEGORIES.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={cat === k} onClick={() => reset(() => setCat(k))}
              className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
          ))}
        </div>
        <label><span className="mb-1.5 block text-sm">{tx('Muscle')}</span>
          <select value={mus} onChange={(e) => reset(() => setMus(e.target.value))} className="field">
            <option value="">{tx('All muscles')}</option>
            {Object.entries(MUSCLES).map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{tx('Equipment')}</span>
          <select value={eq} onChange={(e) => reset(() => setEq(e.target.value))} className="field">
            <option value="">{tx('Any equipment')}</option>
            {equipment.map(([k, l]) => <option key={k} value={k}>{exText(l)}</option>)}
          </select>
        </label>
      </div>

      {error ? <p role="alert" className="mt-6 text-danger">{error}</p> : !all ? <p className="mt-6 text-muted">{tx('Loading exercises…')}</p> : (
        <>
          <p className="mt-6 text-sm text-muted" aria-live="polite">{list.length} {list.length === 1 ? tx('exercise') : tx('exercises')}</p>
          {!list.length ? <p className="mt-3">{tx('No exercise matches. Try fewer words or clear a filter.')}</p> : (
            <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">
              {list.slice(0, shown).map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setOpen(x)} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{exName(x.name)}</span>
                      <span className="block truncate text-sm text-muted">{[tx(catLabel(x.category)), ...x.primary_muscles.map(muscle)].join(' · ')}</span>
                    </span>
                    <span aria-hidden className="text-muted">›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {list.length > shown && (
            <button type="button" className="btn btn-quiet mt-4 w-full" onClick={() => setShown((n) => n + PAGE)}>
              {tx('Show more (')}{list.length - shown} {tx('left)')}
            </button>
          )}
        </>
      )}
      {open && <ExerciseDetail ex={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ExerciseDetail({ ex, onClose }: { ex: Ex; onClose: () => void }) {
  const tx = useT();
  const lang = useLang();
  const [how, setHow] = useState<Record<string, string[]> | null>(null);
  const [short, setShort] = useState<{ q?: string; e?: string; h?: string } | null>(null);
  const cue = short?.q ?? '';
  const [media, setMedia] = useState<{ video?: string; poster?: string } | null>(null);
  useEffect(() => {
    let live = true;
    supabase.from('exercises').select('instructions, media').eq('id', ex.id).single().then(({ data }) => {
      if (live) { setHow((data?.instructions ?? {}) as Record<string, string[]>); setMedia((data?.media ?? null) as { video?: string; poster?: string } | null); }
    });
    loadData().then((d) => { if (live) setShort([...d.ex, ...d.stretch].find((e) => e.n.toLowerCase() === ex.name.toLowerCase()) ?? null); }).catch(() => { /* the short explanation is extra */ });
    return () => { live = false; };
  }, [ex.id, ex.name]);
  const { steps, dutch } = stepsIn(how, lang);
  const row = (label: string, value: string) => (value ? <div className="grid grid-cols-[110px_1fr] gap-3 py-2"><dt className="text-muted">{tx(label)}</dt><dd>{value}</dd></div> : null);
  return (
    <Modal title={exName(ex.name)} onClose={onClose}>
      <ExerciseVideo media={media} name={exName(ex.name)} />
      {cue && <p className="mb-3 text-lg">{exText(cue)}</p>}
      <dl className="divide-y divide-line text-sm">
        {row(tx('Body part'), tx(catLabel(ex.category)))}
        {row(tx('Main muscles'), ex.primary_muscles.map(muscle).join(', '))}
        {row(tx('Also works'), ex.secondary_muscles.filter((m) => !ex.primary_muscles.includes(m)).map(muscle).join(', '))}
        {row(tx('Equipment'), ex.equipment.map(gear).join(', ') || tx('None'))}
        {row(tx('Track'), `${tx(TRACKING[ex.tracking] ?? ex.tracking)}${ex.is_unilateral ? tx(', per side') : ''}`)}
      </dl>
      <EasierHarder name={ex.name} own={short} />
      <MuscleMap primary={ex.primary_muscles} secondary={ex.secondary_muscles} />
      <h3 className="mt-5 font-semibold">{tx('How to')}</h3>
      {!how ? <p className="mt-2 text-sm text-muted">{tx('Loading…')}</p> : !steps.length ? <p className="mt-2 text-sm text-muted">{tx('No instructions yet.')}</p> : (
        <>{dutch && <p className="mt-1 text-sm text-muted">{tx('The full steps are only in Dutch for now.')}</p>}
        <ol lang={dutch ? 'nl' : undefined} className="mt-2 list-decimal space-y-2 pl-5">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol></>
      )}
    </Modal>
  );
}
