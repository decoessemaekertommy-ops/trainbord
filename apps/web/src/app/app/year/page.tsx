'use client';
// A year in Trainbord: a few full screens, one number each, and a picture to share at the end. The numbers come from the
// database (my_year), over the person's own finished trainings only.
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { bellaNow } from '@trainbord/core/bella-level';
import { useDone } from '@/components/badges';
import { BellaFigure } from '@/components/bella-figure';
import { ShareSheet } from '@/components/share-card';
import { comma, dateLocale, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { calm } from '@/lib/motion';
import { supabase } from '@/lib/supabase';

type Year = { year: number; sessions: number; days: number; minutes: number; kg: number; reps: number; metres: number; records: number; months: number[]; weekday: number | null;
  favourite: { name: string; sets: number } | null; gain: { name: string; kg: number; best: number } | null };
const LATER = 6500;

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><YearShow /></Suspense>;
}

function YearShow() {
  const tx = useT(), router = useRouter(), ask = Number(useSearchParams().get('y')), done = useDone();
  const [year] = useState(() => (ask >= 2020 && ask <= new Date().getFullYear() ? ask : new Date().getFullYear()));
  const [d, setD] = useState<Year | null>(null), [error, setError] = useState(false), [at, setAt] = useState(0), [share, setShare] = useState(false), [hold, setHold] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { let live = true; supabase.rpc('my_year', { p_year: year }).then(({ data, error }) => { if (!live) return; if (error || !data) setError(true); else setD(data as unknown as Year); }); return () => { live = false; }; }, [year]);
  const close = () => router.push('/app/progress');
  const n = (x: number) => x.toLocaleString(dateLocale());
  const month = (i: number, long = true) => new Date(2026, i, 15).toLocaleDateString(dateLocale(), { month: long ? 'long' : 'narrow' });
  const bella = done ? bellaNow(done) : null;

  type Slide = { key: string; over: string; big: string; under: string; more?: React.ReactNode };
  const slides: Slide[] = !d || !d.sessions ? [] : [
    { key: 'days', over: tx('Your {y} in Trainbord', { y: year }), big: n(d.sessions), under: d.sessions === 1 ? tx('training finished') : tx('trainings finished'), more: d.days > 1 ? tx('On {n} different days you chose to start.', { n: d.days }) : undefined },
    ...(d.minutes >= 60 ? [{ key: 'time', over: tx('Time for yourself'), big: n(Math.round(d.minutes / 60)), under: Math.round(d.minutes / 60) === 1 ? tx('hour of training') : tx('hours of training'), more: d.weekday ? tx('Most often on a {d}.', { d: new Date(2026, 5, d.weekday).toLocaleDateString(dateLocale(), { weekday: 'long' }) }) : undefined }] : []),
    ...(d.kg >= 500 ? [{ key: 'kg', over: tx('You moved'), big: `${n(d.kg)} kg`, under: tx('of weight'), more: d.kg >= 5000 ? tx('That is as much as {n} small cars.', { n: n(Math.round(d.kg / 1000)) }) : undefined }] : []),
    ...(d.metres >= 3000 ? [{ key: 'km', over: tx('You ran'), big: `${comma(Math.round(d.metres / 100) / 10)} km`, under: tx('step by step') }] : []),
    ...(Math.max(...d.months) > 0 && d.months.filter(Boolean).length > 1 ? [{ key: 'months', over: tx('Your best month'), big: month(d.months.indexOf(Math.max(...d.months))), under: Math.max(...d.months) === 1 ? tx('with 1 training') : tx('with {n} trainings', { n: Math.max(...d.months) }), more: <Months list={d.months} label={(i) => month(i, false)} /> }] : []),
    ...(d.gain ? [{ key: 'gain', over: exName(d.gain.name), big: `+${comma(d.gain.kg)} kg`, under: tx('stronger than when you started'), more: tx('Your best is now {a} kg (estimated 1RM).', { a: comma(d.gain.best) }) }] : []),
    ...(d.favourite && d.favourite.sets >= 5 ? [{ key: 'fav', over: tx('You did this one the most'), big: exName(d.favourite.name), under: tx('{n} sets', { n: n(d.favourite.sets) }) }] : []),
  ];
  const total = slides.length + 1, last = at >= slides.length;
  const next = () => setAt((x) => Math.min(total - 1, x + 1)), back = () => setAt((x) => Math.max(0, x - 1));
  useEffect(() => { if (slides.length && !ref.current?.open) { ref.current?.showModal(); ref.current?.focus(); } }, [slides.length]);
  useEffect(() => {   // goes on by itself, unless you hold it or ask your device for less motion
    if (last || hold || share || !d || calm()) return;
    const t = setTimeout(() => setAt((x) => x + 1), LATER);
    return () => clearTimeout(t);
  }, [at, last, hold, share, d]);

  if (error) return <p role="alert" className="text-danger">{tx('Your year could not be loaded. Check your connection and try again.')}</p>;
  if (!d) return <p className="text-muted">{tx('Loading your year…')}</p>;
  if (!slides.length) return (
    <div className="max-w-[60ch]"><h1 className="text-[clamp(40px,5vw,56px)]">{tx('Your {y} in Trainbord', { y: year })}</h1><p className="mt-3 text-muted">{tx('No finished trainings in {y} yet. After your first one, this page fills up.', { y: year })}</p></div>
  );
  const s = slides[at];
  return (
    <dialog ref={ref} tabIndex={-1} onClose={(e) => { if (e.target === ref.current) close(); }} aria-label={tx('Your {y} in Trainbord', { y: year })} data-theme="dark"
      onKeyDown={(e) => { if (share) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') back(); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-ground p-0 text-ink outline-none">
      <div className="mx-auto flex h-full max-w-[560px] flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+1rem)]"
        style={{ backgroundImage: 'radial-gradient(120% 50% at 50% -8%, color-mix(in srgb, var(--gold) 28%, transparent), transparent)' }}>
        <div className="flex gap-1.5" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-line"><span className={`block h-full bg-gold ${i === at && !last ? 'year-bar' : ''}`} style={{ width: i <= at ? '100%' : 0, animationDuration: `${LATER}ms`, animationPlayState: hold || share ? 'paused' : 'running' }} /></span>)}</div>
        <button onClick={() => ref.current?.close()} className="mt-2 min-h-11 self-end text-sm underline underline-offset-4">{tx('Close')}</button>
        {!last ? (
          <div className="relative flex flex-1 select-none flex-col justify-center" onPointerDown={() => setHold(true)} onPointerUp={() => setHold(false)} onPointerCancel={() => setHold(false)} onPointerLeave={() => setHold(false)}>
            <div key={s.key} className="stage" aria-live="polite">
              <p className="text-xl text-muted">{s.over}</p>
              <p className="mt-3 font-display leading-[1.02] text-gold [overflow-wrap:anywhere]" style={{ fontSize: s.big.length > 14 ? 'clamp(40px,11vw,68px)' : `min(136px, ${Math.min(24, 150 / s.big.length).toFixed(1)}vw)`, whiteSpace: s.big.length > 14 ? undefined : 'nowrap' }}>{s.big}</p>
              <p className="mt-3 text-2xl">{s.under}</p>
              {s.more && <div className="mt-6 text-muted">{s.more}</div>}
            </div>
            <button onClick={back} disabled={!at} aria-label={tx('Back')} className="absolute inset-y-0 left-0 w-1/3" /><button onClick={next} aria-label={tx('Next')} className="absolute inset-y-0 right-0 w-2/3" />
          </div>
        ) : (
          <div className="stage flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto text-center">
            <BellaFigure mood="happy" level={bella?.now.level} kg={bella?.now.kg} size={190} />
            <h1 className="mt-6 text-[clamp(36px,10vw,56px)] leading-tight">{tx('That was your {y}', { y: year })}</h1>
            <p className="mt-2 text-muted">{d.records > 0 ? (d.records === 1 ? tx('With 1 record on the way. On to the next year!') : tx('With {n} records on the way. On to the next year!', { n: d.records })) : tx('On to the next year!')}</p>
            <button onClick={() => setShare(true)} className="btn btn-primary mt-8 min-h-14 w-full">{tx('Share your year')}</button>
            <button onClick={() => setAt(0)} className="btn mt-3 min-h-12 w-full border border-line hover:border-ink">{tx('Watch again')}</button>
          </div>
        )}
      </div>
      {share && <ShareSheet onClose={() => setShare(false)} card={{ over: tx('My year of training'), title: String(year), big: { value: n(d.sessions), label: d.sessions === 1 ? tx('training finished') : tx('trainings finished') },
        stats: ([[d.minutes >= 60 ? `${n(Math.round(d.minutes / 60))}` : '', tx('hours')], [d.kg >= 500 ? `${n(d.kg)} kg` : '', tx('weight moved')], [d.metres >= 3000 ? `${comma(Math.round(d.metres / 100) / 10)}` : '', tx('km run')], [d.records ? String(d.records) : '', tx('records')]] as [string, string][]).filter((x) => x[0]).slice(0, 3),
        lines: d.gain ? { head: tx('Stronger'), items: [`${exName(d.gain.name)}: +${comma(d.gain.kg)} kg`] } : null, foot: 'trainbord.github.io' }} />}
    </dialog>
  );
}

function Months({ list, label }: { list: number[]; label: (i: number) => string }) {
  const top = Math.max(...list);
  return <span className="flex h-28 items-end gap-1.5" aria-hidden="true">{list.map((v, i) => <span key={i} className="flex h-full flex-1 flex-col justify-end text-center text-xs"><span className={`rounded-sm ${v === top ? 'bg-gold' : 'bg-line'}`} style={{ height: `${Math.max(2, (v / top) * 78)}%` }} /><span className="mt-1.5">{label(i)}</span></span>)}</span>;
}
