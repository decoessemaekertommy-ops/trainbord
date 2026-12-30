'use client';
// Where somebody trains: at home, in the gym, at work, with the material that is there. Used in the settings and by the coach.
import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { PLACE_GEAR, type Place, loadPlaces, usePlaces } from '@/lib/places';
import { supabase } from '@/lib/supabase';

const pill = 'min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

export function Places({ athleteId }: { athleteId: string }) {
  const tx = useT(), [list, setList] = usePlaces(athleteId);
  const [edit, setEdit] = useState<{ id: string | null; name: string; gear: string[] } | null>(null);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const names = (g: string[]) => (g.includes('gym') ? tx('Full gym') : PLACE_GEAR.filter(([k]) => g.includes(k)).map(([, l]) => tx(l)).join(', ') || tx('No material'));
  async function save() {
    if (!edit) return;
    const name = edit.name.trim();
    if (!name) return setMsg({ ok: false, t: tx('Give this place a name, for example Home.') });
    setBusy(true); setMsg(null);
    const row = { name, gear: edit.gear.includes('gym') ? ['gym'] : edit.gear };
    const { data, error } = edit.id ? await supabase.from('training_places').update(row).eq('id', edit.id).select('id') : await supabase.from('training_places').insert({ ...row, athlete_id: athleteId }).select('id');
    if (error || !data?.length) { setBusy(false); return setMsg({ ok: false, t: tx('This place could not be saved. Try again.') }); }
    await refresh(); setEdit(null); setMsg({ ok: true, t: tx('Saved') });
  }
  async function refresh() { try { setList(await loadPlaces(athleteId)); } finally { setBusy(false); } }
  async function remove(p: Place) {
    if (!confirm(tx('Delete {x}?', { x: p.name }))) return;
    setBusy(true); setMsg(null);
    const { data, error } = await supabase.from('training_places').delete().eq('id', p.id).select('id');
    if (error || !data?.length) { setBusy(false); return setMsg({ ok: false, t: tx('This place could not be deleted. Try again.') }); }
    await refresh(); setEdit(null);
  }
  return (
    <div className="max-w-[720px]">
      {list.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {[...list].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="min-w-0"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{names(p.gear)}</span></span>
              <button type="button" onClick={() => { setEdit({ id: p.id, name: p.name, gear: p.gear }); setMsg(null); }} aria-label={tx('Change {x}', { x: p.name })} className="btn btn-quiet min-h-10 shrink-0 px-3 text-sm">{tx('Change')}</button>
            </li>
          ))}
        </ul>
      )}
      {edit ? (
        <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="mt-3 rounded-lg border border-line bg-surface p-4">
          <label className="block max-w-xs"><span className="mb-1.5 block text-sm font-semibold">{tx('Name')}</span>
            <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={40} placeholder={tx('At home')} className="field" /></label>
          <fieldset className="mt-4"><legend className="mb-2 text-sm font-semibold">{tx('What is there?')}</legend>
            <div className="flex flex-wrap gap-1.5">{PLACE_GEAR.filter(([k]) => k === 'gym' || !edit.gear.includes('gym')).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={edit.gear.includes(k)} onClick={() => setEdit({ ...edit, gear: edit.gear.includes(k) ? edit.gear.filter((x) => x !== k) : [...edit.gear, k] })} className={pill}>{tx(l)}</button>))}</div>
            <p className="mt-2 text-xs text-muted">{tx('Nothing at all is fine too: then you get exercises with your own body weight.')}</p>
          </fieldset>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button disabled={busy} className="btn btn-primary">{busy ? tx('Saving…') : tx('Save')}</button>
            <button type="button" onClick={() => { setEdit(null); setMsg(null); }} className="btn btn-quiet">{tx('Cancel')}</button>
            {edit.id && <button type="button" disabled={busy} onClick={() => { const p = list.find((x) => x.id === edit.id); if (p) void remove(p); }} className="min-h-11 text-sm text-danger underline underline-offset-4">{tx('Delete')}</button>}
          </div>
        </form>
      ) : list.length < 6 && <button type="button" onClick={() => { setEdit({ id: null, name: '', gear: [] }); setMsg(null); }} className="btn btn-quiet mt-3">{tx('Add a place')}</button>}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-sm ${msg.ok ? 'text-muted' : 'text-danger'}`}>{msg.t}</p>}
    </div>
  );
}

/** Before a workout: where are you today? The choice stays until another one is made. */
export function PlacePick({ list, setList, missing, className = '' }: { list: Place[]; setList: (l: Place[]) => void; missing: number; className?: string }) {
  const tx = useT(), now = list[0];
  if (!now) return null;
  async function take(p: Place) {
    if (p.id === now.id) return;
    const at = new Date().toISOString();
    setList([{ ...p, used_at: at }, ...list.filter((x) => x.id !== p.id)]);   // at once; without a connection it counts for this visit
    await supabase.from('training_places').update({ used_at: at }).eq('id', p.id);
  }
  const shown = [...list].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <fieldset className={className}>
      <legend className="mb-1.5 text-sm font-semibold">{tx('Where do you train today?')}</legend>
      <div className="flex flex-wrap gap-1.5">{shown.map((p) => <button key={p.id} type="button" aria-pressed={p.id === now.id} onClick={() => void take(p)} className={pill}>{p.name}</button>)}</div>
      {missing > 0 && <p role="status" className="mt-2 text-sm">{missing === 1 ? tx('1 exercise needs material that is not here. It is marked, and you can swap it.') : tx('{n} exercises need material that is not here. They are marked, and you can swap them.', { n: missing })}</p>}
    </fieldset>
  );
}
