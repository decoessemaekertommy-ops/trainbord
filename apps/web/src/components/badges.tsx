'use client';
// Badges: medals for trainings done, weeks in a row, records beaten and kilos lifted. Which ones are earned is worked
// out in @trainbord/core/badges from the finished trainings; this file only draws and shows them.
import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { type Badge, type DoneSession, FAMILIES, type Family, badges, lastBadge, nextBadge, weeksNow } from '@trainbord/core/badges';
import { dateLocale, useT } from '@/lib/i18n';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';

/** The signed-in athlete's finished trainings, as numbers; null while loading or when it could not be read. */
export function useBadges() {
  const [done, setDone] = useState<DoneSession[] | null>(() => readCache<DoneSession[]>('badges'));
  useEffect(() => {
    let live = true;
    supabase.rpc('my_badge_sessions').then(({ data, error }) => {
      if (error || !Array.isArray(data)) return;   // a bonus: the screen works without it
      writeCache('badges', data);
      if (live) setDone(data as unknown as DoneSession[]);
    });
    return () => { live = false; };
  }, []);
  if (!done) return null;
  const { list, now } = badges(done);
  return { list, now: { ...now, weeks: weeksNow(done, isoDay(new Date())) } };
}

// metals from bronze to black-and-gold: light, middle, dark, and the colour of the figure
const TIER = [
  ['#F3CFA6', '#C07F48', '#7C4722', '#4A260E'], ['#FFFFFF', '#C3C8CE', '#7D858E', '#2E343B'], ['#FFF0B8', '#DDB24A', '#94701B', '#4F3906'],
  ['#C8EBD8', '#3F9A70', '#1C5A3E', '#FFFFFF'], ['#CFE3FA', '#3F7CC4', '#1C4275', '#FFFFFF'], ['#F9CDC6', '#C2453B', '#6D211B', '#FFFFFF'], ['#8A8172', '#26231E', '#0B0A08', '#F0CD74'],
] as const;
const ICON: Record<Family, React.ReactNode> = {
  trainings: <path d="M-13 0H13M-13-5V5M-9-8V8M9-8V8M13-5V5" />,
  weeks: <path d="M0-10c5 5 8 8 8 12a8 8 0 0 1-16 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 1-5 2-8Z" />,
  records: <path d="M-6-9H6V-3a6 6 0 0 1-12 0ZM-6-7h-4c0 4 1 6 4 6M6-7h4c0 4-1 6-4 6M0 3V7M-5 9H5" />,
  kilos: <path d="M-9 9-7-3H7L9 9ZM-4-3a4 4 0 1 1 8 0" />,
};
/** A closed outline around (0,0): `n` points between two radii. */
const ring = (n: number, r1: number, r2: number, turn = 0) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (Math.PI * i) / n + turn - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
}).join(' ');
const SHAPE: Record<Family, string> = { trainings: ring(6, 50, 45), weeks: ring(16, 50, 45), records: ring(8, 51, 43), kilos: ring(24, 49, 47) };
const figure = (b: Badge) => (b.family === 'kilos' ? `${b.goal / 1000}t` : String(b.goal));

export function Medal({ badge: b, size = 88, className = '' }: { badge: Badge; size?: number; className?: string }) {
  const id = useId();
  const won = !!b.day, [hi, mid, lo, ink] = TIER[Math.min(b.tier, TIER.length - 1)], f = figure(b);
  const url = (k: string) => `url(#${id}${k})`;
  return (
    <svg viewBox="-60 -56 120 132" width={size} height={size * 1.1} className={className} aria-hidden="true">
      {won && (
        <defs>
          <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset=".5" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
          <linearGradient id={`${id}r`} x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor={hi} /><stop offset=".55" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
          <clipPath id={`${id}c`}><circle r="36" /></clipPath>
        </defs>
      )}
      {won ? (
        <>
          <path d="M-24 30-34 72-20 65-11 75-3 36ZM24 30 34 72 20 65 11 75 3 36Z" fill={lo} />
          <path d="M-18 34-25 66-19 63.500-9 36ZM18 34 25 66 19 63.500 9 36Z" fill={mid} />
          <polygon points={SHAPE[b.family]} fill={url('m')} stroke={lo} strokeWidth="1.5" strokeLinejoin="round" />
          <circle r="39" fill={lo} opacity=".55" /><circle r="37" fill={url('r')} />
          <g clipPath={url('c')}><path d="M-50-8 20-60 40-44-34 18Z" fill="#fff" opacity=".2" /></g>
        </>
      ) : (
        <>
          <polygon points={SHAPE[b.family]} fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" strokeLinejoin="round" />
          <circle r="37" fill="none" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="3 4" />
        </>
      )}
      <g fill="none" stroke={won ? ink : 'var(--muted)'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -18)" opacity={won ? 1 : 0.55}>{ICON[b.family]}</g>
      <text y="21" textAnchor="middle" fontSize={f.length > 3 ? 23 : 29} fontWeight="700" letterSpacing="-1" fill={won ? ink : 'var(--muted)'} opacity={won ? 1 : 0.7} style={{ fontFamily: 'var(--font-text), system-ui, sans-serif' }}>{f}</text>
    </svg>
  );
}

const LEFT: Record<Family, [one: string, more: string]> = {
  trainings: ['1 more training', '{n} more trainings'], weeks: ['1 more week with 2 trainings', '{n} more weeks in a row with 2 trainings'],
  records: ['1 more record', '{n} more records'], kilos: ['{n} kg to go', '{n} kg to go'],
};
function Next({ badge: b, now, dark = false }: { badge: Badge; now: number; dark?: boolean }) {
  const tx = useT();
  const left = Math.max(1, b.goal - now), share = Math.min(1, now / b.goal);
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold">{tx('Next: {b}', { b: tx(b.name) })}</p>
      <div className={`mt-1.5 h-2 overflow-hidden rounded-full ${dark ? 'bg-ground/20' : 'bg-raised'}`} aria-hidden="true"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(3, share * 100)}%` }} /></div>
      <p className={`mt-1 text-xs ${dark ? 'text-ground/70' : 'text-muted'}`}>{tx(LEFT[b.family][left === 1 ? 0 : 1], { n: Math.round(left).toLocaleString(dateLocale()) })}</p>
    </div>
  );
}

/** On the home screen: the newest medal and the one that is closest. */
export function BadgeStrip() {
  const tx = useT();
  const d = useBadges();
  if (!d) return null;
  const last = lastBadge(d.list), next = nextBadge(d.list, d.now), won = d.list.filter((b) => b.day).length;
  const show = last ?? next;
  if (!show) return null;
  return (
    <Link href="/app/progress#badges" className="mt-3 flex items-center gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-muted sm:p-5">
      <Medal badge={show} size={84} className="shrink-0" />
      <span className="min-w-0 flex-1">
        {last && <span className="block text-lg leading-tight font-semibold">{tx(last.name)}</span>}
        <span className="mb-2 block text-xs text-muted">{last ? tx(won === 1 ? '1 badge earned' : '{n} badges earned', { n: won }) : tx('Your first badge is waiting for you.')}</span>
        {next && <Next badge={next} now={d.now[next.family]} />}
      </span>
    </Link>
  );
}

const FAMILY: Record<Family, string> = { trainings: 'Trainings', weeks: 'Weeks in a row', records: 'Records', kilos: 'Kilos lifted' };
/** Every badge, earned and still to earn. */
export function BadgeWall() {
  const tx = useT();
  const d = useBadges();
  const [open, setOpen] = useState<Badge | null>(null);
  const loaded = !!d;
  useEffect(() => { if (loaded && window.location.hash === '#badges') document.getElementById('badges')?.scrollIntoView(); }, [loaded]);
  if (!d) return null;
  const won = d.list.filter((b) => b.day).length;
  return (
    <section id="badges" aria-labelledby="h-badges" className="mt-10 scroll-mt-20">
      <h2 id="h-badges" className="text-[26px]">{tx('Badges')}</h2>
      <p className="text-sm text-muted">{tx('{n} of {t} earned. Tap one to see what it is for.', { n: won, t: d.list.length })}</p>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {FAMILIES.map((f) => {
          const mine = d.list.filter((b) => b.family === f), next = mine.find((b) => !b.day);
          return (
            <div key={f} className="min-w-0 rounded-lg border border-line bg-surface p-4 sm:p-5">
              <h3 className="font-semibold">{tx(FAMILY[f])}</h3>
              <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4">
                {mine.map((b) => (
                  <li key={b.key}>
                    <button onClick={() => setOpen(b)} className="flex w-full flex-col items-center gap-1 rounded-md text-center">
                      <Medal badge={b} size={78} />
                      <span className={`text-xs leading-tight ${b.day ? 'font-semibold' : 'text-muted'}`}>{tx(b.name)}<span className="sr-only">: {b.day ? tx('earned') : tx('not earned yet')}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
              {next && <div className="mt-4 border-t border-line pt-3"><Next badge={next} now={d.now[f]} /></div>}
            </div>
          );
        })}
      </div>
      {open && (
        <Modal title={tx(open.name)} onClose={() => setOpen(null)}>
          <div className="flex flex-col items-center pb-3 text-center">
            <Medal badge={open} size={190} />
            <p className="mt-3 text-lg">{tx(open.note)}</p>
            <p className="mt-1 text-sm text-muted">{open.day ? tx('Earned on {d}', { d: new Date(`${open.day}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) }) : tx('Not earned yet. Keep going!')}</p>
          </div>
        </Modal>
      )}
    </section>
  );
}

const PAPER = ['#DDB24A', '#C2453B', '#3F9A70', '#3F7CC4', '#FFFFFF'];
/** Right after a training: the medals it earned, or how far the next one is. */
export function BadgeMoment({ workoutId }: { workoutId: string }) {
  const tx = useT();
  const d = useBadges();
  if (!d) return null;
  const fresh = d.list.filter((b) => b.session === workoutId), next = nextBadge(d.list, d.now);
  if (!fresh.length) return next ? <div className="mt-5 flex items-center gap-4 rounded-md bg-ground/10 p-4"><Medal badge={next} size={56} className="shrink-0" /><div className="flex-1"><Next badge={next} now={d.now[next.family]} dark /></div></div> : null;
  return (
    <div className="relative mt-5 overflow-hidden rounded-md bg-ground/10 px-4 py-6 text-center" role="status">
      <div aria-hidden="true" className="badge-paper">
        {Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: PAPER[i % 5], animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2 + (i % 5) * 0.35}s` }} />)}
      </div>
      <p className="text-sm font-semibold text-gold">{tx(fresh.length === 1 ? 'New badge' : 'New badges')}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-6">
        {fresh.map((b, i) => (
          <li key={b.key} className="w-40">
            <Medal badge={b} size={136} className="badge-pop mx-auto" />
            <p className="mt-1 text-lg leading-tight font-semibold" style={{ animationDelay: `${i * 0.2}s` }}>{tx(b.name)}</p>
            <p className="mt-1 text-sm text-ground/70">{tx(b.note)}</p>
          </li>
        ))}
      </ul>
      <Link href="/app/progress#badges" className="relative mt-4 inline-block text-sm font-semibold underline underline-offset-4">{tx('All my badges')}</Link>
    </div>
  );
}
