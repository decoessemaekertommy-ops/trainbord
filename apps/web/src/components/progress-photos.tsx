'use client';
// Photos before and after, next to each other with a slider. Only the person themself puts them in; a photo stays private
// until they share that photo with their coach. The database guards this, and keeps it for people of 18 and older.
import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/modal';
import { shrink } from '@/components/test-photos';
import { isoDay } from '@/lib/data';
import { dateLocale, t as tr, useT } from '@/lib/i18n';
import { ageOn } from '@/lib/privacy';
import { supabase, userId } from '@/lib/supabase';

const BUCKET = 'progress-photos';
type Pose = 'front' | 'side' | 'back';
type P = { id: string; taken_on: string; pose: Pose; path: string; shared: boolean };
const POSES: [Pose, string][] = [['front', 'Front'], ['side', 'Side'], ['back', 'From behind']];
const day = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
const chip = 'min-h-10 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

/** Everything of this person's own files, for when they delete their account. */
export async function removeMyPhotos() {
  const { data: a } = await supabase.from('athletes').select('id').eq('user_id', await userId()).maybeSingle();
  if (!a) return;
  const { data } = await supabase.from('progress_photos').select('path').eq('athlete_id', a.id);
  if (data?.length) await supabase.storage.from(BUCKET).remove(data.map((x) => x.path));
}

export function ProgressPhotos({ athleteId, self, name, coached }: { athleteId: string; self: boolean; name?: string; coached: boolean }) {
  const tx = useT();
  const [list, setList] = useState<P[] | null>(null), [urls, setUrls] = useState<Record<string, string>>({}), [adult, setAdult] = useState(true), [v, setV] = useState(0);
  const [pose, setPose] = useState<Pose>('front'), [pair, setPair] = useState<[string, string] | null>(null), [adding, setAdding] = useState(false), [state, setState] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const [{ data }, me] = await Promise.all([supabase.from('progress_photos').select('id, taken_on, pose, path, shared').eq('athlete_id', athleteId).order('taken_on').order('created_at'),
        self ? supabase.from('profiles').select('birth_date').eq('id', await userId()).maybeSingle() : Promise.resolve(null)]);
      const rows = (data ?? []) as P[];
      const signed = rows.length ? (await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600)).data ?? [] : [];
      if (!live) return;
      const m: Record<string, string> = {}; for (const s of signed) if (s.path && s.signedUrl) m[s.path] = s.signedUrl;
      const born = me?.data?.birth_date; setAdult(!self || (!!born && ageOn(born) >= 18));
      setUrls(m); setList(rows);
      setPose((p) => (rows.some((r) => r.pose === p) ? p : rows[rows.length - 1]?.pose ?? 'front'));
    })().catch(() => { /* the rest of the page works without */ });
    return () => { live = false; };
  }, [athleteId, self, v]);
  if (!list || !adult || (!self && !list.length)) return null;
  const of = list.filter((p) => p.pose === pose), a = of.find((p) => p.id === pair?.[0]) ?? of[0], b = of.find((p) => p.id === pair?.[1]) ?? of[of.length - 1];

  async function change(p: P, patch: Partial<P>) {
    const { data, error } = await supabase.from('progress_photos').update(patch).eq('id', p.id).select('id');
    if (error || !data?.length) return setState(tx('Not saved. Try again.'));
    setList((l) => l!.map((x) => (x.id === p.id ? { ...x, ...patch } : x))); setState('');
  }
  async function remove(p: P) {
    if (!confirm(tr('Delete this photo?'))) return;
    const gone = await supabase.storage.from(BUCKET).remove([p.path]);
    if (gone.error) return setState(tx('The photo could not be deleted. Try again.'));
    const { error } = await supabase.from('progress_photos').delete().eq('id', p.id);
    if (error) return setState(tx('The photo could not be deleted. Try again.'));
    setPair(null); setV((x) => x + 1);
  }
  const pickDay = (i: 0 | 1, id: string) => setPair(i ? [a.id, id] : [id, b.id]);
  return (
    <section aria-labelledby="h-photos" className="mt-10 rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="h-photos" className="text-[26px]">{tx('Before and after')}</h2>
          <p className="max-w-[60ch] text-sm text-muted">{self ? (coached ? tx('Only you see your photos. Your coach sees a photo only when you share it.') : tx('Only you see your photos.')) : tx('Shared with you by {n}. Handle them with care.', { n: name || tr('your client') })}</p></div>
        {self && <button onClick={() => setAdding(true)} className="btn btn-quiet min-h-10">{tx('Add photo')}</button>}
      </div>
      {list.length > 0 && <div role="group" aria-label={tx('View')} className="mt-4 flex gap-2">{POSES.filter(([k]) => list.some((p) => p.pose === k)).map(([k, l]) => <button key={k} type="button" aria-pressed={pose === k} onClick={() => { setPose(k); setPair(null); }} className={chip}>{tx(l)}</button>)}</div>}
      {!list.length && <p className="mt-5 rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{tx('Take one today and one every four weeks, in the same light and the same clothes. Then you see what the scale does not show.')}</p>}
      {of.length > 0 && (
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,380px)_1fr]">
          {of.length > 1 && a.id !== b.id ? <Compare a={urls[a.path]} b={urls[b.path]} la={day(a.taken_on)} lb={day(b.taken_on)} />
            // eslint-disable-next-line @next/next/no-img-element -- a private photo through a link that expires
            : <div className="aspect-[3/4] overflow-hidden rounded-md bg-raised">{urls[a.path] && <img src={urls[a.path]} alt={day(a.taken_on)} className="size-full object-cover" />}</div>}
          <div>
            {of.length > 1 && <div className="flex gap-3">{([0, 1] as const).map((i) => <label key={i} className="flex-1 text-sm"><span className="mb-1 block font-semibold">{i ? tx('After') : tx('Before')}</span>
              <select value={(i ? b : a).id} onChange={(e) => pickDay(i, e.target.value)} className="field">{of.map((p) => <option key={p.id} value={p.id}>{day(p.taken_on)}</option>)}</select></label>)}</div>}
            {of.length === 1 && <p className="text-sm text-muted">{tx('Add a second photo from the same side to compare them.')}</p>}
            {self && <ul className="mt-4 divide-y divide-line border-y border-line text-sm">{of.map((p) => (
              <li key={p.id} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1"><span>{day(p.taken_on)}</span>
                <span className="flex items-center gap-4">{coached && <label className="flex min-h-10 cursor-pointer items-center gap-2"><input type="checkbox" checked={p.shared} onChange={(e) => change(p, { shared: e.target.checked })} />{tx('Share with my coach')}</label>}
                  <button onClick={() => remove(p)} className="min-h-10 text-muted underline underline-offset-4">{tx('Delete')}</button></span></li>))}</ul>}
          </div>
        </div>
      )}
      <p role="alert" className="mt-2 text-sm text-danger">{state}</p>
      {adding && <AddPhoto athleteId={athleteId} pose={pose} onClose={() => setAdding(false)} onSaved={(p) => { setAdding(false); setPose(p); setPair(null); setV((x) => x + 1); }} />}
    </section>
  );
}

/** The old photo on the left of the line, the new one on the right; drag the line, or use the arrow keys. */
function Compare({ a, b, la, lb }: { a?: string; b?: string; la: string; lb: string }) {
  const tx = useT(), [x, setX] = useState(50), box = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); setX(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))); };
  const img = 'pointer-events-none absolute inset-0 size-full select-none object-cover';
  return (
    <div ref={box} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.buttons) move(e); }}
      className="relative aspect-[3/4] cursor-ew-resize touch-pan-y overflow-hidden rounded-md bg-raised">
      {/* eslint-disable @next/next/no-img-element -- private photos through links that expire */}
      {b && <img src={b} alt={`${tx('After')}: ${lb}`} draggable={false} className={img} />}
      {a && <img src={a} alt={`${tx('Before')}: ${la}`} draggable={false} className={img} style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} />}
      {/* eslint-enable @next/next/no-img-element */}
      <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-gold" style={{ left: `${x}%` }} aria-hidden="true"><span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full border border-gold bg-[#111] text-gold">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg></span></span>
      <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">{la}</span><span className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/60 px-2 py-1 text-xs text-white">{lb}</span>
      <input type="range" min={0} max={100} value={Math.round(x)} onChange={(e) => setX(Number(e.target.value))} aria-label={tx('Slide between before and after')} className="sr-only" />
    </div>
  );
}

function AddPhoto({ athleteId, pose: was, onClose, onSaved }: { athleteId: string; pose: Pose; onClose: () => void; onSaved: (p: Pose) => void }) {
  const tx = useT(), [today] = useState(() => isoDay(new Date()));
  const [pose, setPose] = useState<Pose>(was), [on, setOn] = useState(today), [pic, setPic] = useState<{ blob: Blob; url: string } | null>(null), [state, setState] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);
  async function choose(f?: File) {
    if (!f) return;
    setState('');
    try { const blob = await shrink(f); setPic({ blob, url: URL.createObjectURL(blob) }); } catch { setState(tx('This photo could not be read. Try a JPG or PNG.')); }
  }
  async function save() {
    if (!pic) return;
    setBusy(true); setState('');
    const path = `${athleteId}/${crypto.randomUUID()}.jpg`, up = await supabase.storage.from(BUCKET).upload(path, pic.blob, { contentType: 'image/jpeg' });
    if (up.error) { setBusy(false); return setState(tx('The photo was not uploaded. Try again.')); }
    const { error } = await supabase.from('progress_photos').insert({ athlete_id: athleteId, pose, taken_on: on || today, path });
    if (error) { await supabase.storage.from(BUCKET).remove([path]); setBusy(false); return setState(tx('The photo was not saved. Try again.')); }
    onSaved(pose);
  }
  return (
    <Modal title={tx('Add photo')} onClose={onClose}>
      <label className="grid aspect-[3/4] max-h-[46dvh] w-full cursor-pointer place-items-center overflow-hidden rounded-md border border-dashed border-line bg-ground text-center font-semibold hover:border-ink focus-within:border-ink">
        {/* eslint-disable-next-line @next/next/no-img-element -- the photo on this device */}
        {pic ? <img src={pic.url} alt="" className="size-full object-contain" /> : <span>{tx('Take or choose a photo')}</span>}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} /></label>
      <div role="group" aria-label={tx('View')} className="mt-4 flex gap-2">{POSES.map(([k, l]) => <button key={k} type="button" aria-pressed={pose === k} onClick={() => setPose(k)} className={chip}>{tx(l)}</button>)}</div>
      <label className="mt-4 block"><span className="mb-1 block text-sm font-semibold">{tx('Date of the photo')}</span><input type="date" value={on} max={today} onChange={(e) => setOn(e.target.value)} className="field" /></label>
      <p className="mt-3 text-sm text-muted">{tx('The photo is made smaller, and the place and device in it are removed. Nobody else sees it.')}</p>
      <p role="alert" className="mt-2 text-sm text-danger">{state}</p>
      <button onClick={save} disabled={!pic || busy} className="btn btn-primary mt-3 w-full">{busy ? tx('Uploading…') : tx('Save photo')}</button>
    </Modal>
  );
}
