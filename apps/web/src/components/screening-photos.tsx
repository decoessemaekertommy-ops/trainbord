'use client';
// Photos with the posture and movement screening, per view (from behind, the front, the side, the squats).
// Each view shows the photos of this screening and those of earlier screenings, oldest first, so the coach and the
// client see how it was at the start and what changed. A photo opens large, with a plumb line that can be moved,
// or next to the first photo of that view. Same private bucket and folder rules as the test photos.
import { CHECK_SEP, PHOTOS_PER_VIEW, type PhotoView, checked, photosOf } from '@trainbord/core/assessment';
import { type Analysis, BONES, type View, VIEW_FIELD, analyze } from '@trainbord/core/posture';
import { useState, useSyncExternalStore } from 'react';
import { dateLocale, useT } from '@/lib/i18n';
import { type Found, findPose } from '@/lib/pose';
import { supabase } from '@/lib/supabase';
import { shrink, useSigned } from './test-photos';

const BUCKET = 'test-photos';
/** A phone or tablet (a finger, no mouse): there a separate button opens the camera straight away. */
const COARSE = '(pointer: coarse)';
const useOnPhone = () => useSyncExternalStore(
  (cb) => { const m = window.matchMedia(COARSE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
  () => window.matchMedia(COARSE).matches, () => false);
export type Earlier = { id: string; held_on: string; photos: string[] };
type Open = { path: string; mine: boolean; label: string; view: string } | null;
type Answers = Record<string, string | number>;

/** <athlete>/<screening>/<view>-<time>-<random>.jpg: the folder the storage rules guard, the view the database checks. */
function photoPath(athlete: string, screening: string, view: string) {
  return `${athlete}/${screening}/${view}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
}
const num = (n: number) => n.toLocaleString(dateLocale(), { maximumFractionDigits: 1 });
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * The photos of one section of the screening. `ensureId` saves the screening first when it has no row yet,
 * because a photo is kept in the folder of its screening.
 */
export function ScreeningPhotos({ views, athleteId, photos, heldOn, earlier, ensureId, onChange, answers, onAnswer, consent }: {
  views: PhotoView[]; athleteId: string; photos: string[]; heldOn: string; earlier: Earlier[];
  ensureId: () => Promise<string | null>; onChange: (p: string[]) => void;
  answers: Answers; onAnswer: (key: string, v: string) => void;
  /** the client's answer at the intake: true agreed, false not agreed (no new photos), null not asked */
  consent: boolean | null;
}) {
  const tx = useT();
  // earlier screenings with a photo of one of these views, oldest first
  const past = earlier.filter((e) => views.some((v) => photosOf(e.photos, v.key).length)).sort((a, b) => a.held_on.localeCompare(b.held_on));
  const urls = useSigned([...photos, ...past.flatMap((e) => e.photos)].filter((p) => views.some((v) => photosOf([p], v.key).length)));
  const [state, setState] = useState('');
  const phone = useOnPhone();
  const [open, setOpen] = useState<Open>(null);
  const [compare, setCompare] = useState<{ first: string; firstLabel: string; now: string; view: string } | null>(null);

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
      {consent === false && <p className="mt-2 font-semibold text-danger">{tx('The client did not agree to photos at the intake. Change it in the intake if they agree now.')}</p>}
      {consent === null && <p className="mt-2 text-sm">{tx('Ask the client first whether you may take photos, and note it in the intake under Practical.')}</p>}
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
                    <button type="button" onClick={() => setOpen({ path: p!, mine: false, label: day(e.held_on), view: v.key })} className="block h-28 w-20 overflow-hidden rounded-md border border-line bg-ground" aria-label={`${tx('Open photo')} ${day(e.held_on)}`}>
                      {urls[p!] && <img src={urls[p!]} alt="" className="size-full object-cover" />}
                    </button>
                    <figcaption className="mt-1 text-[11px] text-muted">{i === 0 ? tx('At the start') : ''} {day(e.held_on)}</figcaption>
                  </figure>
                ))}
                {before.length > 0 && <span aria-hidden className="self-center pb-5 text-muted">→</span>}
                {mine.map((p) => (
                  <figure key={p}>
                    <button type="button" onClick={() => setOpen({ path: p, mine: true, label: day(heldOn), view: v.key })} className="block h-28 w-20 overflow-hidden rounded-md border-2 border-ink bg-ground" aria-label={tx('Open photo')}>
                      {urls[p] && <img src={urls[p]} alt="" className="size-full object-cover" />}
                    </button>
                    <figcaption className="mt-1 text-[11px] font-semibold">{tx('Now')}</figcaption>
                  </figure>
                ))}
                {mine.length < PHOTOS_PER_VIEW && consent !== false && phone && (
                  <label className="flex h-28 w-20 cursor-pointer flex-col items-center justify-center rounded-md border border-ink bg-ink text-center text-[11px] font-semibold leading-tight text-surface">
                    <span aria-hidden className="text-lg leading-none">◉</span>{tx('Camera')}
                    <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`${tx('Take a photo')}: ${tx(v.label)}`}
                      onChange={(e) => { add(v.key, e.target.files); e.target.value = ''; }} />
                  </label>
                )}
                {mine.length < PHOTOS_PER_VIEW && consent !== false && (
                  <label className="flex h-28 w-20 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-line text-center text-[11px] font-semibold leading-tight text-muted hover:border-ink hover:text-ink">
                    <span aria-hidden className="text-lg leading-none">+</span>{tx('Photo')}
                    <input type="file" accept="image/*" multiple className="sr-only" aria-label={`${tx('Add a photo')}: ${tx(v.label)}`}
                      onChange={(e) => { add(v.key, e.target.files); e.target.value = ''; }} />
                  </label>
                )}
              </div>
              {first && mine[0] && (
                <button type="button" onClick={() => setCompare({ first: first.p!, firstLabel: day(first.e.held_on), now: mine[0], view: v.key })} className="mt-2 text-sm underline underline-offset-4">
                  {tx('Compare with the start')}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {state && <p className="mt-2 text-xs text-muted" aria-live="polite">{state}</p>}

      {open && (
        <Viewer title={open.label} view={open.view as View} onClose={() => setOpen(null)} panes={[{ url: urls[open.path], label: open.label }]}
          answers={answers} onAnswer={open.mine ? onAnswer : undefined}
          onMeasured={open.mine ? (a) => onAnswer(`pose_${open.view}`, JSON.stringify({ p: open.path, m: Object.fromEntries(a.measures.map((x) => [x.key, x.value])) })) : undefined}
          action={open.mine ? <button type="button" onClick={() => remove(open.path)} className="btn btn-quiet bg-surface">{tx('Delete photo')}</button> : null} />
      )}
      {compare && (
        <Viewer title={tx('Start against now')} view={compare.view as View} answers={answers} onClose={() => setCompare(null)}
          panes={[{ url: urls[compare.first], label: `${tx('At the start')} · ${compare.firstLabel}` }, { url: urls[compare.now], label: `${tx('Now')} · ${day(heldOn)}` }]} />
      )}
    </div>
  );
}

/**
 * One or two photos large. A plumb line the coach can move, and an analysis: MediaPipe finds the body points,
 * the skeleton and the plumb line are drawn on the photo, the measurements are listed (next to each other when
 * two photos are compared) and findings that match the form can be ticked with one click.
 */
function Viewer({ title, view, panes, onClose, action, answers, onAnswer, onMeasured }: {
  title: string; view: View; panes: { url?: string; label: string }[]; onClose: () => void; action?: React.ReactNode;
  answers: Answers; onAnswer?: (key: string, v: string) => void; onMeasured?: (a: Analysis) => void;
}) {
  const tx = useT();
  const [line, setLine] = useState(false);
  const [x, setX] = useState(50);
  const [found, setFound] = useState<(Found & { a: Analysis } | null)[] | null>(null);
  const [busy, setBusy] = useState('');
  const field = VIEW_FIELD[view];

  async function run() {
    setBusy(tx('Looking for the body points… the first time this takes a little longer.'));
    try {
      const res = await Promise.all(panes.map(async (p) => {
        if (!p.url) return null;
        const f = await findPose(p.url);
        return f ? { ...f, a: analyze(view, f.points) } : null;
      }));
      setFound(res);
      const last = res[res.length - 1];
      if (res.length === 1 && last && !last.a.wrong) onMeasured?.(last.a);
      setBusy(res.every((r) => !r) ? tx('No person found on the photo. Use a photo of the whole body, feet to head.') : '');
    } catch {
      setBusy(tx('The analysis could not start. Check your connection and try again.'));
    }
  }
  const ticked = checked(answers[field]);
  const tick = (option: string) => onAnswer?.(field, [...ticked, option].join(CHECK_SEP));
  const now = found?.[found.length - 1];

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-4" onClick={onClose}>
      <div className="mx-auto flex min-h-full max-w-5xl flex-col items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
        <div className={`grid w-full gap-3 ${panes.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {panes.map((p, i) => {
            const f = found?.[i];
            return (
              <figure key={p.label} className="flex flex-col items-center">
                <div className="relative inline-block">
                  {p.url && <img src={p.url} alt={p.label} className="max-h-[62dvh] max-w-full rounded-md object-contain" />}
                  {f && <Skeleton f={f} />}
                  {line && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-volt" style={{ left: `${x}%` }} />}
                </div>
                <figcaption className="mt-1 text-sm text-white/85">{p.label}</figcaption>
              </figure>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={run} disabled={!!busy && !found} className="btn btn-volt">{found ? tx('Analyse again') : tx('Analyse posture')}</button>
          <button type="button" aria-pressed={line} onClick={() => setLine(!line)} className="btn btn-quiet bg-surface aria-pressed:border-volt">{tx('Plumb line')}</button>
          {line && (
            <label className="flex items-center gap-2 text-sm text-white">{tx('Move the line')}
              <input type="range" min={0} max={100} step={0.5} value={x} onChange={(e) => setX(Number(e.target.value))} className="w-40" />
            </label>
          )}
          {action}
          <button type="button" onClick={onClose} className="btn btn-primary">{tx('Close')}</button>
        </div>
        {busy && <p className="text-sm text-white" aria-live="polite">{busy}</p>}
        {found && found.some(Boolean) && (
          <section className="w-full max-w-3xl rounded-lg bg-surface p-4 text-sm text-ink" aria-label={tx('Analysis')}>
            <p className="font-semibold">{tx('Analysis')}</p>
            <p className="text-xs text-muted">{tx('Measured on the photo, in 2D: an estimate to help you look, never a diagnosis. Check it against what you saw yourself.')}</p>
            {found.map((f, i) => f?.a.wrong ? <p key={i} className="mt-2 font-semibold text-danger">{panes.length > 1 ? `${panes[i].label}: ` : ''}{tx(f.a.wrong)}</p> : null)}
            {found.some((f) => f && !f.a.wrong) && <table className="mt-3 w-full text-left">
              <thead><tr className="text-xs text-muted"><th className="py-1 font-normal">{tx('Measurement')}</th>{panes.map((p) => <th key={p.label} className="py-1 font-normal">{p.label}</th>)}</tr></thead>
              <tbody>
                {(found.find((f) => f && !f.a.wrong)?.a.measures ?? []).map((m) => (
                  <tr key={m.key} className="border-t border-line">
                    <td className="py-1.5 pr-3">{tx(m.label)}</td>
                    {found.map((f, i) => {
                      const v = f?.a.measures.find((x) => x.key === m.key);
                      return <td key={i} className="figure py-1.5 pr-3">{v ? <>{num(v.value)}{v.unit}{v.note && <span className="text-muted"> · {tx(v.note)}</span>}</> : '–'}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>}
            {now && now.a.missing.length > 0 && <p className="mt-2 text-xs text-muted">{tx('Not clear enough on the photo:')}{' '}{now.a.missing.map((m) => tx(m)).join(', ')}</p>}
            {now && !now.a.wrong && (
              <div className="mt-3">
                <p className="font-semibold">{panes.length > 1 ? tx('Possible findings now') : tx('Possible findings')}</p>
                {now.a.flags.length === 0 && <p className="text-muted">{tx('Nothing above the limits. Still look yourself: feet, pelvis tilt and the curves of the back do not show well on a photo.')}</p>}
                <ul className="mt-1 space-y-1.5">
                  {now.a.flags.map((fl) => {
                    const on = ticked.includes(fl.option);
                    return (
                      <li key={fl.option + fl.text} className="flex flex-wrap items-center gap-2">
                        <span>{tx(fl.text, { v: fl.v == null ? '' : num(fl.v) })}</span>
                        <span className="text-muted">→ {tx(fl.option)}</span>
                        {onAnswer && <button type="button" disabled={on} onClick={() => tick(fl.option)} className="btn btn-quiet min-h-8 px-3 text-xs disabled:opacity-60">{on ? tx('Ticked') : tx('Tick it')}</button>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** The skeleton and the points the analysis used, drawn over the photo in the photo's own pixels. */
function Skeleton({ f }: { f: Found & { a: Analysis } }) {
  const ok = (i: number) => (f.points[i]?.v ?? 0) >= 0.5;
  const w = Math.max(2, f.width / 250);
  return (
    <svg aria-hidden viewBox={`0 0 ${f.width} ${f.height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
      {f.a.plumbX != null && <line x1={f.a.plumbX} x2={f.a.plumbX} y1={0} y2={f.height} stroke="#ff4d2e" strokeWidth={w} strokeDasharray={`${w * 4} ${w * 3}`} />}
      {BONES.filter(([a, b]) => ok(a) && ok(b)).map(([a, b]) => (
        <line key={`${a}-${b}`} x1={f.points[a].x} y1={f.points[a].y} x2={f.points[b].x} y2={f.points[b].y} stroke="#d4ff3a" strokeWidth={w} strokeLinecap="round" />
      ))}
      {f.points.map((p, i) => (i > 10 && ok(i) ? <circle key={i} cx={p.x} cy={p.y} r={w * 1.6} fill="#fff" stroke="#111" strokeWidth={w / 2} /> : null))}
    </svg>
  );
}
