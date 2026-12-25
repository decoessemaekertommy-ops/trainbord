'use client';
import { dateLocale, useT } from '@/lib/i18n';
import { RECOVERY_ROUTINES, type Readiness, type WatchDay, load, watchReadiness } from '@trainbord/core/recovery';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FuelCard } from '@/components/fuel-card';
import { HealthConnect } from '@/components/health-connect';
import { Photo } from '@/components/photo';
import { isoDay } from '@/lib/data';
import { useRecoveryPlan } from '@/lib/fuel';
import { HEALTH_EVENT, hm, inApp, providerName } from '@/lib/health';
import { supabase } from '@/lib/supabase';
import { OwnWorkoutsDialog } from './home-workouts';

const noop = () => () => {};

// Recovery on the athlete's home screen: a readiness score from the watch (no questions), what that means for
// today's training, the load of the last 7 days and short recovery routines. Feelings go in the weekly check-in.

export type Today = Readiness & { note: string };
const LEVEL = { go: 'bg-turf-soft text-ink border-turf', steady: 'bg-surface text-ink border-lane', easy: 'bg-lane-soft text-ink border-lane' };
const PART: Record<'sleep' | 'hrv' | 'rhr', string> = { sleep: 'Sleep', hrv: 'HRV', rhr: 'Resting heart rate' };

/**
 * Today's readiness straight from the watch: no questions. Loads the last 5 weeks of watch days and refreshes
 * when the phone app finishes a sync. `today` is the newest values, for showing them.
 */
export function useWatchReadiness(athleteId: string) {
  const [days, setDays] = useState<WatchDay[] | null>(null);
  const [day] = useState(() => isoDay(new Date()));
  useEffect(() => {
    let live = true;
    const from = new Date(); from.setDate(from.getDate() - 35);
    const get = () => supabase.from('health_daily').select('day, sleep_minutes, resting_hr, hrv_ms, steps').eq('athlete_id', athleteId).gte('day', isoDay(from)).order('day')
      .then(({ data }) => { if (live) setDays((data ?? []) as WatchDay[]); });
    get();
    window.addEventListener(HEALTH_EVENT, get);
    return () => { live = false; window.removeEventListener(HEALTH_EVENT, get); };
  }, [athleteId]);
  const today = days?.find((d) => d.day === day) ?? null;
  return { loading: days == null, hasWatch: !!days?.length, today: today as (WatchDay & { steps?: number | null }) | null, r: days ? watchReadiness(today, days) : null };
}

export function Recovery({ athleteId, done }: { athleteId: string; done: { day: string; minutes: number }[] }) {
  const tx = useT();
  const [routines, setRoutines] = useState(false);
  const [day] = useState(() => isoDay(new Date()));
  const l = load(done, day);
  // rest days count too: recovery is part of training (a streak of days would push the wrong way)
  const week = new Set(Array.from({ length: 7 }, (_, i) => { const x = new Date(`${day}T12:00`); x.setDate(x.getDate() - i); return isoDay(x); }));
  const rest = 7 - new Set(done.map((w) => w.day).filter((x) => week.has(x))).size;
  const { loading, hasWatch, today: watch, r } = useWatchReadiness(athleteId);
  const app = useSyncExternalStore(noop, inApp, () => false);
  const plan = useRecoveryPlan(athleteId, r?.score ?? null);

  return (
    <section id="recovery" aria-labelledby="h-recovery" className="scroll-mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="h-recovery" className="text-[28px]">{tx('Recovery')}</h2>
        {app && <HealthConnect compact />}
      </div>

      {loading ? <p className="mt-4 text-muted">{tx('Loading…')}</p> : r ? (
        <div className={`mt-4 rounded-lg border-l-4 p-5 ${tx(LEVEL[r.advice.level])}`}>
          <p className="text-sm text-muted">{tx('Today\'s readiness, from your watch')}</p>
          <p className="figure text-5xl">{r.score}<span className="text-2xl text-muted">/100</span></p>
          <p className="mt-2 text-lg font-semibold">{tx(r.advice.title)}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {r.parts.map((p) => (
              <li key={p.key} className="flex items-center gap-2">
                <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${p.value >= 0.7 ? 'bg-turf' : p.value >= 0.4 ? 'bg-lane' : 'bg-danger'}`} />
                <span><b>{tx(PART[p.key])}:</b> {tx(p.text)}</span>
              </li>
            ))}
          </ul>
          {r.baselineDaysLeft > 0 && (
            <p className="mt-3 text-sm text-muted">{tx('HRV and resting heart rate count once your watch knows your normal:')}{' '}{r.baselineDaysLeft} {tx('more')}{' '}{r.baselineDaysLeft === 1 ? tx('day') : tx('days')} {tx('of wearing it at night.')}</p>
          )}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{r.advice.tips.map((t) => <li key={t}>{tx(t)}</li>)}</ul>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-line bg-surface p-5">
          {hasWatch ? (
            <>
              <p className="font-semibold">{tx('No sleep or heart data from last night yet.')}</p>
              <p className="mt-1 text-sm text-muted">{app ? tx('Open the app after you wake up, or sync now, and your readiness score appears here.') : tx('It appears once the phone app has synced this morning.')} {tx('Wear your watch at night for sleep and HRV.')}</p>
            </>
          ) : (
            <>
              <p className="font-semibold">{tx('Get a readiness score every morning, without filling anything in')}</p>
              <p className="mt-1 text-sm text-muted">{app ? tx('Tap Connect {a} above.', { a: providerName() }) : tx('Connect Apple Health or Health Connect in the Trainbord app for iPhone or Android (works with Apple Watch, Garmin, Polar, Coros, Fitbit and more).')} {tx('From your sleep, HRV and resting heart rate you get a score and advice for today\'s training, and your coach sees how you recover.')}</p>
            </>
          )}
        </div>
      )}

      {watch && (watch.sleep_minutes || watch.resting_hr || watch.hrv_ms || watch.steps) ? (
        <dl aria-label={tx('From your watch today')} className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
          {watch.sleep_minutes ? <div><dt className="text-muted">{tx('Sleep')}</dt><dd className="figure text-lg">{hm(watch.sleep_minutes)}</dd></div> : null}
          {watch.resting_hr ? <div><dt className="text-muted">{tx('Resting HR')}</dt><dd className="figure text-lg">{watch.resting_hr} {tx('bpm')}</dd></div> : null}
          {watch.hrv_ms ? <div><dt className="text-muted">{tx('HRV')}</dt><dd className="figure text-lg">{watch.hrv_ms} {tx('ms')}</dd></div> : null}
          {watch.steps ? <div><dt className="text-muted">{tx('Steps')}</dt><dd className="figure text-lg">{watch.steps.toLocaleString(dateLocale())}</dd></div> : null}
        </dl>
      ) : null}

      {plan && <FuelCard plan={plan} />}

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[[String(l.sessions), tx('sessions in 7 days')], [`${Math.floor(l.minutes / 60)}:${String(l.minutes % 60).padStart(2, '0')}`, tx('hours trained in 7 days')], [String(rest), rest === 1 ? tx('rest day in 7 days') : tx('rest days in 7 days')]].map(([v, k]) => (
          <div key={k} className="rounded-lg border border-line bg-surface p-4">
            <dd className="figure text-3xl">{v}</dd><dt className="text-sm text-muted">{tx(k)}</dt>
          </div>
        ))}
      </dl>
      {l.streak >= 6 && <p className="mt-2 text-sm font-semibold">{tx('You trained')}{' '}{l.streak} {tx('days in a row. Plan a rest day soon: that is when you get stronger.')}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-4 overflow-hidden rounded-lg border border-line bg-surface p-4">
        <span className="hidden size-20 shrink-0 overflow-hidden rounded-md bg-raised sm:block"><Photo name="rest" alt="" sizes="80px" position="center 30%" /></span>
        <p className="flex-1"><span className="font-semibold">{tx('Recovery routines')}</span><br /><span className="text-sm text-muted">{tx('Foam rolling, mobility, HYROX recovery, after a strength day, an evening stretch, an easy walk or spin')}</span></p>
        <button onClick={() => setRoutines(true)} className="btn btn-quiet">{tx('Show routines')}</button>
      </div>
      {routines && <OwnWorkoutsDialog title={tx('Recovery routines')} list={RECOVERY_ROUTINES} athleteId={athleteId} onClose={() => setRoutines(false)}
        intro={tx("Short and easy, for a rest day or after hard training. Start one and it is logged like any session.")} />}
    </section>
  );
}
