'use client';
// Photos with the posture and movement screening, per view (from behind, the front, the side, the squats).
// Each view shows the photos of this screening and those of earlier screenings, oldest first, so the coach and the
// client see how it was at the start and what changed. A photo opens large, with a plumb line that can be moved,
// or next to the first photo of that view. Same private bucket and folder rules as the test photos.
import { PHOTOS_PER_VIEW, type PhotoView, photosOf } from '@trainbord/core/assessment';
import { useState } from 'react';
import { dateLocale, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { shrink, useSigned } from './test-photos';

const BUCKET = 'test-photos';
export type Earlier = { id: string; held_on: string; photos: string[] };
type Open = { path: string; mine: boolean; label: string } | null;

/** <athlete>/<screening>/<view>-<time>-<random>.jpg: the folder the storage rules guard, the view the database checks. */
function photoPath(athlete: string, screening: string, view: string) {
  return `${athlete}/${screening}/${view}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
}
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * The photos of one section of the screening. `ensureId` saves the screening first when it has no row yet,
 * because a photo is kept in the folder of its screening.
 */
export function ScreeningPhotos({ views, athleteId, photos, heldOn, earlier, ensureId, onChange }: {
  views: PhotoView[]; athleteId: string; photos: string[]; heldOn: string; earlier: Earlier[];
  ensureId: () => Promise<string | null>; onChange: (p: string[]) => void;
}) {
  const tx = useT();
  // earlier screenings with a photo of one of these views, oldest first
  const past = earlier.filter((e) => views.some((v) => photosOf(e.photos, v.key).length)).sort((a, b) => a.held_on.localeCompare(b.held_on));
  const urls = useSigned([...photos, ...past.flatMap((e) => e.photos)].filter((p) => views.some((v) => photosOf([p], v.key).length)));
  const [state, setState] = useState('');
  const [open, setOpen] = useState<Open>(null);
  const [compare, setCompare] = useState<{ first: string; firstLabel: string; now: string } | null>(null);

  async function add(view: string, files: FileList | null) {
    const room = PHOTOS_PER_VIEW - photosOf(photos, view).length;
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)).slice(0, room);
    if (!list.length) return;
    setState(tx('Uploading…'));
    const id = await ensureId();
    if (!id) return setState(tx('The screening is not saved yet. Check your connection and try again.'));
    const added: string[] = [];
    for (const f of list) {
      let blob: Blob;
      try { blob = await shrink(f); } catch { setState(tx('This photo could not be read. Try a JPG or PNG.')); continue; }
      const path = photoPath(athleteId, id, view);
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
      if (error) { setState(tx('The photo was not uploaded. Try again.')); continue; }
      added.push(path);
    }
    if (!added.length) return;
    const next = [...photos, ...added];
    const { error } = await supabase.from('coach_assessments').update({ photos: next }).eq('id', id);
    if (error) { await supabase.storage.from(BUCKET).remove(added); return setState(tx('The photo was not saved. Try again.')); }
    onChange(next); setState('');
  }

  async function remove(p: string) {
    if (!confirm(tx('Delete this photo?'))) return;
    const id = await ensureId();
    if (!id) return;
    const next = photos.filter((x) => x !== p);
    const { error } = await supabase.from('coach_assessments').update({ photos: next }).eq('id', id);
    if (error) return setState(tx('The photo could not be deleted. Try again.'));
    await supabase.storage.from(BUCKET).remove([p]);
    onChange(next); setOpen(null);
  }

  return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-4">
      <p className="text-sm font-semibold">{tx('Photos')}</p>
      <p className="text-sm text-muted">{tx('Barefoot, in tight-fitting clothes, 3 to 5 m away. Blur the face before you use a photo outside Trainbord.')}</p>
      <div className="mt-3 space-y-5">
        {views.map((v) => {
          const mine = photosOf(photos, v.key);
          const before = past.map((e) => ({ e, p: photosOf(e.photos, v.key)[0] })).filter((x) => x.p);
          const first = before[0];
          return (
            <div key={v.key}>
              <p className="text-sm font-semibold">{tx(v.label)} <span className="font-normal text-muted">· {tx(v.hint)}</span></p>
              <div className="mt-2 flex flex-wrap items-end gap-3">
                {before.map(({ e, p }, i) => (
                  <figure key={p}>
                    <button type="button" onClick={() => setOpen({ path: p!, mine: false, label: day(e.held_on) })} className="block h-28 w-20 overflow-hidden rounded-md border border-line bg-ground" aria-label={`${tx('Open photo')} ${day(e.held_on)}`}>
                      {urls[p!] && <img src={urls[p!]} alt="" className="size-full object-cover" />}
                    </button>
                    <figcaption className="mt-1 text-[11px] text-muted">{i === 0 ? tx('At the start') : ''} {day(e.held_on)}</figcaption>
                  </figure>
                ))}
                {before.length > 0 && <span aria-hidden className="self-center pb-5 text-muted">→</span>}
                {mine.map((p) => (
                  <figure key={p}>
                    <button type="button" onClick={() => setOpen({ path: p, mine: true, label: day(heldOn) })} className="block h-28 w-20 overflow-hidden rounded-md border-2 border-ink bg-ground" aria-label={tx('Open photo')}>
                      {urls[p] && <img src={urls[p]} alt="" className="size-full object-cover" />}
                    </button>
                    <figcaption className="mt-1 text-[11px] font-semibold">{tx('Now')}</figcaption>
                  </figure>
                ))}
                {mine.length < PHOTOS_PER_VIEW && (
                  <label className="flex h-28 w-20 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-line text-center text-[11px] font-semibold leading-tight text-muted hover:border-ink hover:text-ink">
                    <span aria-hidden className="text-lg leading-none">+</span>{tx('Photo')}
                    <input type="file" accept="image/*" multiple className="sr-only" aria-label={`${tx('Add a photo')}: ${tx(v.label)}`}
                      onChange={(e) => { add(v.key, e.target.files); e.target.value = ''; }} />
                  </label>
                )}
              </div>
              {first && mine[0] && (
                <button type="button" onClick={() => setCompare({ first: first.p!, firstLabel: day(first.e.held_on), now: mine[0] })} className="mt-2 text-sm underline underline-offset-4">
                  {tx('Compare with the start')}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {state && <p className="mt-2 text-xs text-muted" aria-live="polite">{state}</p>}

      {open && (
        <Viewer title={open.label} onClose={() => setOpen(null)} panes={[{ url: urls[open.path], label: open.label }]}
          action={open.mine ? <button type="button" onClick={() => remove(open.path)} className="btn btn-quiet bg-surface">{tx('Delete photo')}</button> : null} />
      )}
      {compare && (
        <Viewer title={tx('Start against now')} onClose={() => setCompare(null)}
          panes={[{ url: urls[compare.first], label: `${tx('At the start')} · ${compare.firstLabel}` }, { url: urls[compare.now], label: `${tx('Now')} · ${day(heldOn)}` }]} />
      )}
    </div>
  );
}

/** One or two photos large, with a plumb line the coach can move to line up the ankle, knee, hip, shoulder and ear. */
function Viewer({ title, panes, onClose, action }: { title: string; panes: { url?: string; label: string }[]; onClose: () => void; action?: React.ReactNode }) {
  const tx = useT();
  const [line, setLine] = useState(false);
  const [x, setX] = useState(50);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4" onClick={onClose}>
      <div className={`grid w-full max-w-5xl gap-3 ${panes.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`} onClick={(e) => e.stopPropagation()}>
        {panes.map((p) => (
          <figure key={p.label} className="flex flex-col items-center">
            <div className="relative inline-block">
              {p.url && <img src={p.url} alt={p.label} className="max-h-[72dvh] max-w-full rounded-md object-contain" />}
              {line && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-volt" style={{ left: `${x}%` }} />}
            </div>
            <figcaption className="mt-1 text-sm text-white/85">{p.label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-pressed={line} onClick={() => setLine(!line)} className="btn btn-quiet bg-surface aria-pressed:border-volt">{tx('Plumb line')}</button>
        {line && (
          <label className="flex items-center gap-2 text-sm text-white">{tx('Move the line')}
            <input type="range" min={0} max={100} step={0.5} value={x} onChange={(e) => setX(Number(e.target.value))} className="w-48" />
          </label>
        )}
        {action}
        <button type="button" onClick={onClose} className="btn btn-primary">{tx('Close')}</button>
      </div>
    </div>
  );
}
