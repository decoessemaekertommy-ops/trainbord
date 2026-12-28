'use client';
// Badges: medals for trainings done, weeks in a row, records beaten and kilos lifted. Which ones are earned is worked
// out in @trainbord/core/badges from the finished trainings; this file only draws and shows them.
import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { type Badge, type DoneSession, FAMILIES, type Family, badges, lastBadge, nextBadge, weeksNow } from '@trainbord/core/badges';
import { dateLocale, useT } from '@/lib/i18n';
import { badgeArt } from '@/lib/badge-art';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';

/** Two cards on one screen ask once. */
let asked: { at: number; r: Promise<{ data: unknown; error: unknown }> } | null = null;
function readDone() {
  if (!asked || Date.now() - asked.at > 2000) asked = { at: Date.now(), r: Promise.resolve(supabase.rpc('my_badge_sessions')) };
  return asked.r;
}

/** The signed-in athlete's finished trainings, as numbers; null while loading or when it could not be read. */
export function useDone(): DoneSession[] | null {
  const [done, setDone] = useState<DoneSession[] | null>(() => readCache<DoneSession[]>('badges'));
  useEffect(() => {
    let live = true;
    readDone().then(({ data, error }) => {
      if (error || !Array.isArray(data)) return;   // a bonus: the screen works without it
      writeCache('badges', data);
      if (live) setDone(data as unknown as DoneSession[]);
    });
    return () => { live = false; };
  }, []);
  return done;
}
export function useBadges() {
  const done = useDone();
  if (!done) return null;
  const { list, now } = badges(done);
  return { list, now: { ...now, weeks: weeksNow(done, isoDay(new Date())) } };
}

const label = (b: Badge) => (b.family === 'kilos' ? `${b.goal / 1000} t` : String(b.goal));

/** One badge: a coin once earned, an outline until then. `shine`: light passes over it once. */
export function Medal({ badge: b, size = 80, className = '', shine = false }: { badge: Badge; size?: number; className?: string; shine?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="-56 -56 112 112" width={size} height={size} aria-hidden="true" className={`${shine ? 'badge-shine' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: badgeArt(b.family, b.tier, label(b), id, !!b.day) }} />   // our own drawings only, no typed text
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
      <Medal badge={show} size={80} className="shrink-0" />
      <span className="min-w-0 flex-1">
        {last && <span className="block font-display text-[22px] leading-tight">{tx(last.name)}</span>}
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
                      <Medal badge={b} size={80} />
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
            <Medal badge={open} size={184} shine />
            <p className="mt-3 text-lg">{tx(open.note)}</p>
            <p className="mt-1 text-sm text-muted">{open.day ? tx('Earned on {d}', { d: new Date(`${open.day}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) }) : tx('Not earned yet. Keep going!')}</p>
          </div>
        </Modal>
      )}
    </section>
  );
}

/** Right after a training: the medals it earned, or how far the next one is. */
export function BadgeMoment({ workoutId }: { workoutId: string }) {
  const tx = useT();
  const d = useBadges();
  if (!d) return null;
  const fresh = d.list.filter((b) => b.session === workoutId), next = nextBadge(d.list, d.now);
  if (!fresh.length) return next ? <div className="mt-5 flex items-center gap-4 rounded-md bg-ground/10 p-4"><Medal badge={next} size={60} className="shrink-0" /><div className="flex-1"><Next badge={next} now={d.now[next.family]} dark /></div></div> : null;
  return (
    <div className="relative mt-5 overflow-hidden rounded-md bg-ground/10 px-4 py-6 text-center" role="status">
      <p className="text-sm font-semibold text-gold">{tx(fresh.length === 1 ? 'New badge' : 'New badges')}</p>
      <ul className="mt-4 flex flex-wrap justify-center gap-6">
        {fresh.map((b) => (
          <li key={b.key} className="w-44">
            <Medal badge={b} size={148} className="badge-pop mx-auto" shine />
            <p className="mt-4 font-display text-[26px] leading-tight">{tx(b.name)}</p>
            <p className="mt-1 text-sm text-ground/70">{tx(b.note)}</p>
          </li>
        ))}
      </ul>
      <Link href="/app/progress#badges" className="relative mt-4 inline-block text-sm font-semibold underline underline-offset-4">{tx('All my badges')}</Link>
    </div>
  );
}
