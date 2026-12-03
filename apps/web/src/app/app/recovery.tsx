'use client';
import { RECOVERY_ROUTINES, type Readiness, advice, load, readinessScore } from '@trainbord/core/recovery';
import { useEffect, useState } from 'react';
import { isoDay } from '@/lib/data';
import { HEALTH_EVENT, hm } from '@/lib/health';
import { supabase } from '@/lib/supabase';
import { OwnWorkoutsDialog } from './home-workouts';

// Recovery on the athlete's home screen: how do you feel today (30 seconds), what that means for today's
// training, the load of the last 7 days and short recovery routines.

export type Today = Readiness & { note: string };
const SCALES = [
  ['sleep_quality', 'Sleep quality', 'Bad', 'Great'], ['energy', 'Energy', 'Low', 'High'],
  ['soreness', 'Muscle soreness', 'None', 'A lot'], ['stress', 'Stress', 'Low', 'High'],
] as const;
type Watch = { sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null; steps: number | null };
const LEVEL = { go: 'bg-turf-soft text-ink border-turf', steady: 'bg-surface text-ink border-lane', easy: 'bg-lane-soft text-ink border-lane' };

export function Recovery({ athleteId, today, done }: { athleteId: string; today: Today | null; done: { day: string; minutes: number }[] }) {
  const [row, setRow] = useState<Today | null>(today);
  const [editing, setEditing] = useState(!today);
  const [msg, setMsg] = useState('');
  const [routines, setRoutines] = useState(false);
  const [day] = useState(() => isoDay(new Date()));
  const l = load(done, day);
  const tip = row ? advice(row) : null;
  const score = row ? readinessScore(row) : null;
  const [watch, setWatch] = useState<Watch | null>(null);

  // values from the watch (phone app); refreshed when a sync finishes
  useEffect(() => {
    let live = true;
    const get = () => supabase.from('health_daily').select('sleep_minutes, resting_hr, hrv_ms, steps').eq('athlete_id', athleteId).eq('day', day).maybeSingle()
      .then(({ data }) => { if (live) setWatch(data); });
    get();
    window.addEventListener(HEALTH_EVENT, get);
    return () => { live = false; window.removeEventListener(HEALTH_EVENT, get); };
  }, [athleteId, day]);
  const watchSleep = watch?.sleep_minutes ? Math.round(watch.sleep_minutes / 6) / 10 : null;   // hours, one decimal

  async function save(f: FormData) {
    setMsg('');
    const n = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
    const hours = String(f.get('sleep_hours') ?? '').replace(',', '.').trim();
    const next: Today = { sleep_hours: hours ? Number(hours) : null, sleep_quality: n('sleep_quality'), energy: n('energy'), soreness: n('soreness'), stress: n('stress'), note: '' };
    if (next.sleep_hours != null && !(next.sleep_hours >= 0 && next.sleep_hours <= 16)) return setMsg('Enter your hours of sleep, between 0 and 16.');
    if (readinessScore(next) == null) return setMsg('Answer at least one question.');
    const { error } = await supabase.from('readiness').upsert({ athlete_id: athleteId, day, ...next }, { onConflict: 'athlete_id,day' });
    if (error) return setMsg('Your answers were not saved. Check your connection and try again.');
    setRow(next); setEditing(false);
  }

  return (
    <section id="recovery" aria-labelledby="h-recovery" className="scroll-mt-6">
      <h2 id="h-recovery" className="text-[28px]">Recovery</h2>

      {editing ? (
        <form key={watchSleep ?? 'none'} action={save} className="mt-4 rounded-lg border border-line bg-surface p-5">
          <p className="font-semibold">How do you feel today?</p>
          <p className="text-sm text-muted">Takes 30 seconds. You get advice for today&apos;s training{row ? '' : ', and your coach sees how you are doing'}.</p>
          <label className="mt-4 flex items-center gap-3">
            <span className="text-sm font-semibold">Hours of sleep last night</span>
            <input name="sleep_hours" inputMode="decimal" defaultValue={row?.sleep_hours ?? watchSleep ?? ''} placeholder="7.5" className="field w-24" />
            {watchSleep != null && row?.sleep_hours == null && <span className="text-sm text-muted">from your watch</span>}
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {SCALES.map(([k, label, lo, hi]) => (
              <fieldset key={k}>
                <legend className="text-sm font-semibold">{label}</legend>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <label key={v} className="grid size-10 cursor-pointer place-items-center rounded-md border border-line bg-raised text-sm font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-ground has-focus-visible:ring-2 has-focus-visible:ring-ember">
                      <input type="radio" name={k} value={v} defaultChecked={row?.[k] === v} className="sr-only" />{v}
                    </label>
                  ))}
                </div>
                <p className="mt-1 flex justify-between text-xs text-muted" style={{ width: 'calc(5 * 2.5rem + 4 * 0.375rem)' }}><span>{lo}</span><span>{hi}</span></p>
              </fieldset>
            ))}
          </div>
          {msg && <p role="alert" className="mt-3 text-sm text-danger">{msg}</p>}
          <div className="mt-4 flex gap-2">
            <button className="btn btn-primary">See my advice</button>
            {row && <button type="button" onClick={() => setEditing(false)} className="btn btn-quiet">Cancel</button>}
          </div>
        </form>
      ) : tip && (
        <div className={`mt-4 rounded-lg border-l-4 p-5 ${LEVEL[tip.level]}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted">Today&apos;s readiness</p>
              <p className="figure text-5xl">{score}<span className="text-2xl text-muted">/100</span></p>
            </div>
            <button onClick={() => setEditing(true)} className="text-sm font-semibold underline underline-offset-4">Change</button>
          </div>
          <p className="mt-2 text-lg font-semibold">{tip.title}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{tip.tips.map((t) => <li key={t}>{t}</li>)}</ul>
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

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[[String(l.sessions), 'sessions in 7 days'], [`${Math.floor(l.minutes / 60)}:${String(l.minutes % 60).padStart(2, '0')}`, 'hours trained in 7 days'], [String(l.streak), l.streak === 1 ? 'day in a row' : 'days in a row']].map(([v, k]) => (
          <div key={k} className="rounded-lg border border-line bg-surface p-4">
            <dd className="figure text-3xl">{v}</dd><dt className="text-sm text-muted">{k}</dt>
          </div>
        ))}
      </dl>
      {l.streak >= 6 && <p className="mt-2 text-sm font-semibold">You trained {l.streak} days in a row. Plan a rest day soon: that is when you get stronger.</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
        <p><span className="font-semibold">Recovery routines</span><br /><span className="text-sm text-muted">Foam rolling, mobility, an evening stretch, an easy walk or spin</span></p>
        <button onClick={() => setRoutines(true)} className="btn btn-quiet">Show routines</button>
      </div>
      {routines && <OwnWorkoutsDialog title="Recovery routines" list={RECOVERY_ROUTINES} athleteId={athleteId} onClose={() => setRoutines(false)}
        intro="Short and easy, for a rest day or after hard training. Start one and it is logged like any session." />}
    </section>
  );
}
