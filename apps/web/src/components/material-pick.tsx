'use client';
// The material for a program: one tap on a place of your own, and the generator knows what is there. Or choose it by hand.
import { useState } from 'react';
import { generatorGear } from '@trainbord/core/places';
import type { Gear } from '@trainbord/core/strength-plan';
import { useT } from '@/lib/i18n';
import { PLACE_GEAR, loadPlaces, usePlaces } from '@/lib/places';
import { supabase } from '@/lib/supabase';

const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';
const HOME = PLACE_GEAR.filter(([k]) => k !== 'gym') as [Gear, string][];
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
export const gearLabel = (k: string) => PLACE_GEAR.find(([x]) => x === k)?.[1] ?? k;

export function MaterialPick({ athlete, gear, setGear }: { athlete: string | null; gear: Gear[]; setGear: (g: Gear[]) => void }) {
  const tx = useT(), [places, setPlaces] = usePlaces(athlete), gym = gear.includes('gym');
  const [other, setOther] = useState(false), [asked, setAsked] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const list = [...places].sort((a, b) => a.name.localeCompare(b.name));
  const at = other ? undefined : list.find((p) => p.id === asked && same(generatorGear(p.gear), gear)) ?? list.find((p) => same(generatorGear(p.gear), gear));
  async function keep() {
    if (!athlete) return;
    setBusy(true); setMsg('');
    const { data, error } = await supabase.from('training_places').insert({ athlete_id: athlete, name: tx('At home'), gear }).select('id');
    if (error || !data?.length) setMsg(tx('This place could not be saved. Try again.'));
    else { try { setPlaces(await loadPlaces(athlete)); } catch { setMsg(tx('Saved')); } }
    setBusy(false);
  }
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{list.length ? tx('Where do you train?') : tx('Material')}</legend>
      {list.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {list.map((p) => <button key={p.id} type="button" aria-pressed={at?.id === p.id} onClick={() => { setOther(false); setAsked(p.id); setGear(generatorGear(p.gear)); }} className={pill}>{p.name}</button>)}
          <button type="button" aria-pressed={!at} onClick={() => setOther(true)} className={pill}>{tx('Somewhere else')}</button>
        </div>
      )}
      {at ? <p aria-live="polite" className="mt-2 text-sm"><span className="text-muted">{tx('What is there:')}</span> {gear.map((k) => tx(gearLabel(k))).join(', ') || tx('No material')}</p> : (
        <div className={list.length ? 'mt-4' : ''}>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={gym} onClick={() => setGear(['gym'])} className={pill}>{tx('Full gym')}</button>
            <button type="button" aria-pressed={!gym} onClick={() => gym && setGear([])} className={pill}>{tx('At home')}</button>
          </div>
          {!gym && <>
            <p className="mb-1.5 mt-3 text-sm text-muted">{tx('What do you have at home? Nothing is fine too.')}</p>
            <div className="flex flex-wrap gap-1.5">{HOME.map(([k, l]) => <button key={k} type="button" aria-pressed={gear.includes(k)} onClick={() => setGear(gear.includes(k) ? gear.filter((x) => x !== k) : [...gear, k])} className={pill}>{tx(l)}</button>)}</div>
            {athlete && !list.length && gear.length > 0 && <button type="button" disabled={busy} onClick={() => void keep()} className="mt-2 min-h-11 text-sm underline underline-offset-4">{tx('Save this as a place, then next time one tap is enough')}</button>}
          </>}
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}
    </fieldset>
  );
}
