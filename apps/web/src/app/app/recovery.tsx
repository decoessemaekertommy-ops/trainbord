'use client';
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
  const [routines, setRoutines] = useState(false);
  const [day] = useState(() => isoDay(new Date()));
  const l = load(done, day);
  const { loading, hasWatch, today: watch, r } = useWatchReadiness(athleteId);
  const app = useSyncExternalStore(noop, inApp, () => false);
  const plan = useRecoveryPlan(athleteId, r?.score ?? null);

  return (
    <section id="recovery" aria-labelledby="h-recovery" className="scroll-mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="h-recovery" className="text-[28px]">Recovery</h2>
        {app && <HealthConnect compact />}
      </div>

      {loading ? <p className="mt-4 text-muted">Loading…</p> : r ? (
        <div className={`mt-4 rounded-lg border-l-4 p-5 ${LEVEL[r.advice.level]}`}>
          <p className="text-sm text-muted">Today&apos;s readiness, from your watch</p>
          <p className="figure text-5xl">{r.score}<span className="text-2xl text-muted">/100</span></p>
          <p className="mt-2 text-lg font-semibold">{r.advice.title}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {r.parts.map((p) => (
              <li key={p.key} className="flex items-center gap-2">
                <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${p.value >= 0.7 ? 'bg-turf' : p.value >= 0.4 ? 'bg-lane' : 'bg-danger'}`} />
                <span><b>{PART[p.key]}:</b> {p.text}</span>
              </li>
            ))}
          </ul>
          {r.baselineDaysLeft > 0 && (
            <p className="mt-3 text-sm text-muted">HRV and resting heart rate count once your watch knows your normal: {r.baselineDaysLeft} more {r.baselineDaysLeft === 1 ? 'day' : 'days'} of wearing it at night.</p>
          )}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{r.advice.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-line bg-surface p-5">
          {hasWatch ? (
            <>
              <p className="font-semibold">No sleep or heart data from last night yet.</p>
              <p className="mt-1 text-sm text-muted">{app ? 'Open the app after you wake up, or sync now, and your readiness score appears here.' : 'It appears once the phone app has synced this morning.'} Wear your watch at night for sleep and HRV.</p>
            </>
          ) : (
            <>
              <p className="font-semibold">Get a readiness score every morning, without filling anything in</p>
              <p className="mt-1 text-sm text-muted">{app ? `Tap Connect ${providerName()} above.` : 'Connect Apple Health or Health Connect in the Trainbord app for iPhone or Android (works with Apple Watch, Garmin, Polar, Coros, Fitbit and more).'} From your sleep, HRV and resting heart rate you get a score and advice for today&apos;s training, and your coach sees how you recover.</p>
            </>
          )}
        </div>
      )}

      {watch && (watch.sleep_minutes || watch.resting_hr || watch.hrv_ms || watch.steps) ? (
        <dl aria-label="From your watch today" className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
          {watch.sleep_minutes ? <div><dt className="text-muted">Sleep</dt><dd className="figure text-lg">{hm(watch.sleep_minutes)}</dd></div> : null}
          {watch.resting_hr ? <div><dt className="text-muted">Resting HR</dt><dd className="figure text-lg">{watch.resting_hr} bpm</dd></div> : null}
          {watch.hrv_ms ? <div><dt className="text-muted">HRV</dt><dd className="figure text-lg">{watch.hrv_ms} ms</dd></div> : null}
          {watch.steps ? <div><dt className="text-muted">Steps</dt><dd className="figure text-lg">{watch.steps.toLocaleString('en-GB')}</dd></div> : null}
        </dl>
      ) : null}

      {plan && <FuelCard plan={plan} />}

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[[String(l.sessions), 'sessions in 7 days'], [`${Math.floor(l.minutes / 60)}:${String(l.minutes % 60).padStart(2, '0')}`, 'hours trained in 7 days'], [String(l.streak), l.streak === 1 ? 'day in a row' : 'days in a row']].map(([v, k]) => (
          <div key={k} className="rounded-lg border border-line bg-surface p-4">
            <dd className="figure text-3xl">{v}</dd><dt className="text-sm text-muted">{k}</dt>
          </div>
        ))}
      </dl>
      {l.streak >= 6 && <p className="mt-2 text-sm font-semibold">You trained {l.streak} days in a row. Plan a rest day soon: that is when you get stronger.</p>}

      <div className="mt-4 flex flex-wrap items-center gap-4 overflow-hidden rounded-lg border border-line bg-surface p-4">
        <span className="hidden size-20 shrink-0 overflow-hidden rounded-md bg-raised sm:block"><Photo name="recovery" alt="" sizes="80px" position="center 40%" /></span>
        <p className="flex-1"><span className="font-semibold">Recovery routines</span><br /><span className="text-sm text-muted">Foam rolling, mobility, HYROX recovery, after a strength day, an evening stretch, an easy walk or spin</span></p>
        <button onClick={() => setRoutines(true)} className="btn btn-quiet">Show routines</button>
      </div>
      {routines && <OwnWorkoutsDialog title="Recovery routines" list={RECOVERY_ROUTINES} athleteId={athleteId} onClose={() => setRoutines(false)}
        intro="Short and easy, for a rest day or after hard training. Start one and it is logged like any session." />}
    </section>
  );
}
