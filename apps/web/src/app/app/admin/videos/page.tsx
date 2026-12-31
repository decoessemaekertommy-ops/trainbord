'use client';
// For the platform admin: film the exercises, one by one, starting with the ones that are used most.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { type Media, ExerciseVideo, mediaUrl } from '@/components/exercise-video';
import { Modal } from '@/components/modal';
import { useCompanies } from '@/lib/company';
import { useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { LONGEST, canShrink, shrinkVideo } from '@/lib/shrink-video';
import { supabase } from '@/lib/supabase';

type Ex = { id: string; name: string; media: Media; plans: number };
const BUCKET = 'exercise-videos';

export default function VideosPage() {
  const tx = useT(), { platformAdmin, loading } = useCompanies();
  const [q, setQ] = useState(''), [list, setList] = useState<Ex[] | 'failed' | null>(null), [open, setOpen] = useState<Ex | null>(null), [v, setV] = useState(0), [msg, setMsg] = useState('');
  useEffect(() => {
    if (!platformAdmin) return;
    let live = true;
    const t = setTimeout(() => { supabase.rpc('admin_video_exercises', { p_q: q.trim() }).then(({ data, error }) => { if (live) setList(error ? 'failed' : (data as unknown as Ex[])); }); }, q ? 300 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [platformAdmin, q, v]);
  if (loading) return <p className="text-muted">{tx('Loading…')}</p>;
  if (!platformAdmin) return <p className="text-muted">{tx('This page is for platform admins.')}</p>;
  const rows = Array.isArray(list) ? list : [], has = rows.filter((x) => x.media?.video).length;
  return (
    <article className="max-w-[860px] pb-24">
      <title>{`${tx('Exercise videos')} · Trainbord`}</title>
      <Link href="/app/admin" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {tx('Platform')}</Link>
      <h1 className="mt-6 text-[clamp(36px,5vw,52px)]">{tx('Exercise videos')}</h1>
      <p className="mt-2 max-w-[65ch] text-muted">{tx('Film an exercise with your phone and everybody sees it with that exercise. The most used ones are on top.')}</p>
      <details className="mt-4 rounded-lg border border-line bg-surface px-4 py-3"><summary className="cursor-pointer font-semibold">{tx('This is how you film it well')}</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{[tx('Hold your phone sideways and put it down somewhere, so the picture is still.'), tx('Film from the side, with your whole body in the picture.'), tx('Do 2 or 3 calm repetitions. 5 to 10 seconds is enough.'), tx('Choose a light place with a calm background, always the same one.'), tx('Only you in the picture, and no music: the sound is removed.')].map((x) => <li key={x}>{x}</li>)}</ul></details>
      {!canShrink() && <p role="alert" className="mt-4 rounded-md border border-line bg-raised px-4 py-3 text-sm">{tx('This browser cannot prepare a video. Use Trainbord on your phone, or in Chrome or Safari.')}</p>}
      <label className="mt-6 block"><span className="sr-only">{tx('Search an exercise')}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search an exercise')} className="field" /></label>
      {msg && <p role="status" className="mt-3 text-sm font-semibold text-turf">{msg}</p>}
      {list === null ? <p className="mt-6 text-muted">{tx('Loading…')}</p> : list === 'failed' ? <p className="mt-6 text-danger">{tx('The exercises could not be loaded. Reload the page.')}</p> : (<>
        {!q.trim() && <p className="mt-6 text-sm text-muted">{tx('{a} of the {b} most used exercises have a video.', { a: has, b: rows.length })}</p>}
        {!rows.length ? <p className="mt-6">{tx('No exercise found.')}</p> : (
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">{rows.map((x) => (
            <li key={x.id}><button type="button" onClick={() => { setMsg(''); setOpen(x); }} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small still from our own storage */}
              {x.media?.poster ? <img src={mediaUrl(x.media.poster)} alt="" className="h-11 w-16 shrink-0 rounded bg-ink object-cover" /> : <span aria-hidden="true" className="grid h-11 w-16 shrink-0 place-items-center rounded border border-dashed border-line text-muted">+</span>}
              <span className="min-w-0 flex-1"><span className="block font-semibold">{exName(x.name)}</span><span className="block text-sm text-muted">{x.media?.video ? tx('Has a video') : tx('No video yet')}{x.plans > 0 ? ` · ${tx(x.plans === 1 ? 'in 1 program' : 'in {n} programs', { n: x.plans })}` : ''}</span></span>
              <span aria-hidden="true" className="text-muted">›</span></button></li>))}</ul>)}
      </>)}
      {open && <Film ex={open} onClose={(done) => { setOpen(null); if (done) { setMsg(done); setV((n) => n + 1); } }} />}
    </article>
  );
}

function Film({ ex, onClose }: { ex: Ex; onClose: (done: string) => void }) {
  const tx = useT(), [file, setFile] = useState<{ f: File; url: string } | null>(null), [len, setLen] = useState(0), [cut, setCut] = useState<[number, number]>([0, 0]);
  const [part, setPart] = useState<number | null>(null), [step, setStep] = useState(''), [error, setError] = useState(''), [sure, setSure] = useState(false), see = useRef<HTMLVideoElement>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const busy = !!step, sec = (n: number) => `${n.toFixed(1).replace('.', ',')} s`;
  const paths = (m: Media) => [m?.video, m?.poster].filter((p): p is string => !!p?.startsWith(`${BUCKET}/`)).map((p) => p.slice(BUCKET.length + 1));
  const show = (at: number) => { const v = see.current; if (v) { v.pause(); v.currentTime = at; } };
  async function save() {
    if (!file) return;
    setError(''); setStep(tx('Making it smaller…')); setPart(0);
    try {
      const small = await shrinkVideo(file.f, cut[0], cut[1], setPart);
      setPart(null); setStep(tx('Uploading…'));
      const base = `${ex.id}/${crypto.randomUUID()}`, box = supabase.storage.from(BUCKET), made = [`${base}.mp4`, `${base}.jpg`];
      const up = [await box.upload(made[0], small.video, { contentType: 'video/mp4', cacheControl: '31536000' }), await box.upload(made[1], small.poster, { contentType: 'image/jpeg', cacheControl: '31536000' })];
      const { error } = up.some((x) => x.error) ? { error: true } : await supabase.rpc('admin_set_exercise_video', { p_exercise: ex.id, p_video: `${BUCKET}/${made[0]}`, p_poster: `${BUCKET}/${made[1]}` });
      if (error) { await box.remove(made); setStep(''); return setError(tx('The upload failed. Check your connection and try again.')); }
      const old = paths(ex.media); if (old.length) await box.remove(old);
      onClose(tx('Saved. Everybody now sees your video with {x}.', { x: exName(ex.name) }));
    } catch { setStep(''); setPart(null); setError(tx('This video could not be prepared. Keep this page open while it is busy, or try another clip.')); }
  }
  async function remove() {
    setError(''); setStep(tx('Deleting…'));
    const { error } = await supabase.rpc('admin_set_exercise_video', { p_exercise: ex.id, p_video: null, p_poster: null });
    if (error) { setStep(''); return setError(tx('The video could not be deleted. Try again.')); }
    const old = paths(ex.media); if (old.length) await supabase.storage.from(BUCKET).remove(old);
    onClose(tx('The video is gone.'));
  }
  const slide = (label: string, i: 0 | 1) => (
    <label className="block text-sm"><span className="flex justify-between"><span>{label}</span><span className="tabular-nums text-muted">{sec(cut[i])}</span></span>
      <input type="range" min={0} max={len} step={0.1} value={cut[i]} disabled={busy} className="mt-1 w-full accent-[var(--ink)]"
        onChange={(e) => { const n = Number(e.target.value); setCut(i ? [Math.max(0, Math.min(cut[0], n - 1), n - LONGEST), Math.max(1, n)] : [Math.min(n, len - 1), Math.min(len, Math.max(cut[1], n + 1), n + LONGEST)]); show(n); }} /></label>);
  return (
    <Modal title={exName(ex.name)} onClose={() => onClose('')}>
      {!file && <ExerciseVideo media={ex.media} name={exName(ex.name)} />}
      {file && <video ref={see} src={file.url} muted playsInline controls preload="auto" className="mb-4 aspect-video w-full rounded-md bg-ink object-contain" onError={() => setError(tx('This video cannot be played here. Try another clip.'))}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) { setLen(d); setCut([0, Math.min(d, LONGEST)]); } }} />}
      {file && len > 1 && <div className="mb-4 space-y-3">{slide(tx('Starts at'), 0)}{slide(tx('Ends at'), 1)}<p className="text-sm text-muted">{tx('{n} seconds are kept.', { n: (cut[1] - cut[0]).toFixed(0) })}</p></div>}
      {step ? <p role="status" className="mb-3">{step}{part != null && ` ${Math.round(part * 100)}%`}</p> : (
        <label className={`btn w-full cursor-pointer ${file ? 'btn-quiet' : 'btn-primary'}`}>{file ? tx('Another video') : ex.media?.video ? tx('Film again or choose another') : tx('Film or choose a video')}
          <input type="file" accept="video/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; setError(''); setLen(0); setFile({ f, url: URL.createObjectURL(f) }); e.target.value = ''; }} /></label>)}
      {file && !step && len > 1 && <button type="button" onClick={save} className="btn btn-primary mt-3 w-full">{tx('Save with this exercise')}</button>}
      {!file && ex.media?.video && !step && (sure
        ? <button type="button" onClick={remove} className="btn btn-quiet mt-3 w-full text-danger">{tx('Yes, delete this video')}</button>
        : <button type="button" onClick={() => setSure(true)} className="mt-3 min-h-11 w-full text-sm text-muted underline underline-offset-4">{tx('Delete video')}</button>)}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </Modal>
  );
}
