'use client';
// "For whom": pick a client and the warm-up and cool-down aim at what their latest posture and movement screening
// showed. The coach sees which aims came from it and can switch each one off. Read through the normal rules: a coach
// only finds their own screenings.
import { AIM_LABEL, type Aim, aimsFromScreening } from '@trainbord/core/corrective';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { dateLocale, useT } from '@/lib/i18n';
import { type Place, loadPlaces } from '@/lib/places';
import { supabase } from '@/lib/supabase';

export function ForClient({ aims, onAims, onWho }: { aims: Aim[]; /** place: where this client trains now, just after choosing them */ onAims: (a: Aim[], place?: Place) => void; onWho: (id: string) => void }) {
  const tx = useT();
  const [list, setList] = useState<AthleteOption[] | null>(null);
  const [who, setWho] = useState('');
  const [found, setFound] = useState<{ aims: Aim[]; on: string } | null | 'none'>(null);
  useEffect(() => { myAthletes().then(setList).catch(() => setList([])); }, []);
  async function pick(id: string) {
    setWho(id); onWho(id); setFound(null);
    if (!id) return onAims([]);
    const [{ data }, places] = await Promise.all([supabase.from('coach_assessments').select('answers, held_on').eq('athlete_id', id).eq('kind', 'screening')
      .order('held_on', { ascending: false }).limit(1).maybeSingle(), loadPlaces(id).catch(() => [])]);
    if (!data) { setFound('none'); return onAims([], places[0]); }
    const a = aimsFromScreening((data.answers ?? {}) as Record<string, unknown>);
    setFound({ aims: a, on: data.held_on });
    onAims(a, places[0]);
  }
  if (!list?.length) return null;
  const link = list.find((x) => x.athlete === who)?.link;
  return (
    <div>
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('For whom')}{' '}<span className="font-normal text-muted">{tx('(optional)')}</span></span>
        <select value={who} onChange={(e) => pick(e.target.value)} className="field">
          <option value="">{tx('Nobody in particular')}</option>
          {list.map((a) => <option key={a.athlete} value={a.athlete}>{a.name}</option>)}
        </select>
      </label>
      {found === 'none' && link && <p className="mt-1.5 text-xs text-muted">{tx('No screening yet.')}{' '}<Link href={`/app/athletes/assess?id=${link}&kind=screening`} className="underline underline-offset-4">{tx('Start the screening')}</Link></p>}
      {found && found !== 'none' && (
        <div className="mt-2">
          <p className="text-xs text-muted">{found.aims.length
            ? tx('From the screening of {d}: the warm-up and cool-down work on this first.', { d: new Date(`${found.on}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }) })
            : tx('Nothing stood out in the screening of {d}.', { d: new Date(`${found.on}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }) })}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {found.aims.map((x) => {
              const on = aims.includes(x);
              return (
                <button key={x} type="button" aria-pressed={on} onClick={() => onAims(on ? aims.filter((y) => y !== x) : [...aims, x])}
                  className="min-h-8 rounded-full border border-line px-3 text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">{tx(AIM_LABEL[x])}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
