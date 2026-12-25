// Apple Health (iPhone) and Health Connect (Android), read through the Trainbord phone app.
// In a browser none of this runs: `inApp()` is false and the plugin is never loaded.
// The phone reads, summarises per day and sends it to import_health(); Supabase decides what to store.
import { t } from '@/lib/i18n';
import { needsParent } from './guardian';
import { Capacitor } from '@capacitor/core';
import type { HealthDataType } from '@capgo/capacitor-health';
import { type DayOut, averagePerDay, clamp, localDay, sleepPerDay, workoutOut } from '@trainbord/core/health';
import { supabase } from './supabase';

export type Provider = 'apple_health' | 'health_connect';
const READ: HealthDataType[] = ['sleep', 'restingHeartRate', 'heartRateVariability', 'steps', 'calories', 'heartRate', 'workouts'];
const KEY = 'trainbord.health';
const EVERY_MS = 15 * 60 * 1000;   // at most one automatic sync per 15 minutes
/** Fired on window after a sync, so screens showing watch data can reload. */
export const HEALTH_EVENT = 'trainbord:health-synced';

export const inApp = () => Capacitor.isNativePlatform();
export const provider = (): Provider => (Capacitor.getPlatform() === 'ios' ? 'apple_health' : 'health_connect');
export const providerName = () => (provider() === 'apple_health' ? 'Apple Health' : 'Health Connect');

type State = { connected: boolean; last?: number; result?: string };
function load(): State {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '') as State; } catch { return { connected: false }; }
}
function store(s: State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: sync still works this session */ } }
export const healthState = () => load();

const plugin = async () => (await import('@capgo/capacitor-health')).Health;

/** Asks the phone for read access. Returns a message for the athlete when that is not possible. */
export async function connectHealth(): Promise<string | null> {
  const Health = await plugin();
  const av = await Health.isAvailable();
  if (!av.available) {
    return provider() === 'health_connect'
      ? t('Health Connect is not on this phone. Install "Health Connect" from the Play Store, then try again.')
      : t('Apple Health is not available on this device.');
  }
  await Health.requestAuthorization({ read: READ, write: [], requestHistoryAccess: false });
  // iOS never says which types were refused (privacy); Android does. Either way a sync shows what came in.
  store({ ...load(), connected: true, last: 0 });
  return null;
}

/** Stops syncing and removes everything that came from the phone. Access itself is revoked in the phone's settings. */
export async function disconnectHealth(): Promise<string | null> {
  const { error } = await supabase.rpc('clear_health_data');
  if (error) return 'Your health data could not be removed. Check your connection and try again.';
  store({ connected: false });
  return null;
}

/**
 * Reads the last `days` days and sends them. Automatic syncs (force = false) run at most every 15 minutes.
 * Returns a short line for the athlete, or null when nothing ran.
 */
export async function syncHealth(force = false, days = 7): Promise<string | null> {
  const st = load();
  if (!inApp() || !st.connected) return null;
  if (!force && st.last && Date.now() - st.last < EVERY_MS) return null;
  const Health = await plugin();

  const end = new Date();
  const start = new Date(end); start.setDate(start.getDate() - (days - 1)); start.setHours(0, 0, 0, 0);
  const sleepFrom = new Date(start.getTime() - 12 * 3600 * 1000);   // the night before the first day
  const range = { startDate: start.toISOString(), endDate: end.toISOString() };
  const safe = <T,>(p: Promise<T>, empty: T) => p.catch(() => empty);   // a refused type just stays empty

  const [sleep, hrv, rhr, steps, kcal, wk] = await Promise.all([
    safe(Health.readSamples({ dataType: 'sleep', startDate: sleepFrom.toISOString(), endDate: range.endDate, limit: 2000 }), { samples: [] }),
    safe(Health.readSamples({ dataType: 'heartRateVariability', ...range, limit: 2000 }), { samples: [] }),
    safe(Health.queryAggregated({ dataType: 'restingHeartRate', ...range, bucket: 'day', aggregation: 'average' }), { samples: [] }),
    safe(Health.queryAggregated({ dataType: 'steps', ...range, bucket: 'day', aggregation: 'sum' }), { samples: [] }),
    safe(Health.queryAggregated({ dataType: 'calories', ...range, bucket: 'day', aggregation: 'sum' }), { samples: [] }),
    safe(Health.queryWorkouts({ ...range, limit: 50 }), { workouts: [] }),
  ]);

  const sleepMin = sleepPerDay(sleep.samples), hrvAvg = averagePerDay(hrv.samples);
  const agg = (xs: { startDate: string; value: number }[]) => new Map(xs.map((x) => [localDay(x.startDate), x.value]));
  const rhrD = agg(rhr.samples), stepsD = agg(steps.samples), kcalD = agg(kcal.samples);

  const out: DayOut[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = localDay(d);
    const row: DayOut = {
      day, sleep_minutes: clamp(sleepMin.get(day), 1, 1440), resting_hr: clamp(rhrD.get(day), 20, 150),
      hrv_ms: clamp(hrvAvg.get(day), 1, 400), steps: clamp(stepsD.get(day), 0, 200_000), active_kcal: clamp(kcalD.get(day), 0, 20_000),
    };
    if (Object.values(row).some((v, i) => i > 0 && v != null)) out.push(row);
  }

  // heart rate during each workout (the newest 20; older ones were sent before)
  const recent = [...wk.workouts].sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 20);
  const workouts = await Promise.all(recent.map(async (w) => {
    const hr = await safe(Health.readSamples({ dataType: 'heartRate', startDate: w.startDate, endDate: w.endDate, limit: 5000 }), { samples: [] });
    return workoutOut(w, hr.samples.map((s) => s.value));
  }));

  const { data, error } = await supabase.rpc('import_health', {
    p_provider: provider(), p_days: out, p_workouts: workouts, p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  if (error && needsParent(error)) { store({ ...st, result: t('Waiting for a parent to agree') }); return t('Under 18, a parent has to agree first. Ask them in Settings.'); }
  if (error) { store({ ...st, result: t('Last sync failed') }); return t('{a} could not be synced. Try again later.', { a: providerName() }); }
  const r = data as { days: number; new: number; matched: number };
  const parts = [r.days === 1 ? t('1 day') : t('{n} days', { n: r.days })];
  if (r.matched) parts.push(t('planned sessions ticked off: {n}', { n: r.matched }));
  if (r.new) parts.push(t('new workouts: {n}', { n: r.new }));
  const line = t('Synced: {a}.', { a: parts.join(', ') });
  store({ connected: true, last: Date.now(), result: line });
  window.dispatchEvent(new Event(HEALTH_EVENT));
  return line;
}

export { hm } from '@trainbord/core/health';
