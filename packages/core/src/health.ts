// Summaries of Apple Health / Health Connect data, before they go to Supabase (import_health).
// Shapes follow @capgo/capacitor-health; kept structural so this file has no dependency on the plugin.

export type Sample = {
  value: number; startDate: string; endDate: string;
  sourceId?: string; sourceName?: string;
  sleepState?: string; stages?: { stage: string; durationMinutes: number }[];
};
export type WatchWorkout = {
  workoutType: string; startDate: string; endDate: string;
  totalDistance?: number; totalEnergyBurned?: number; sourceName?: string; platformId?: string;
};
export type DayOut = { day: string; sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null; steps: number | null; active_kcal: number | null };
export type WorkoutOut = { id: string; sport: string; source: string; start: string; end: string; distance_m: number | null; kcal: number | null; avg_hr: number | null; max_hr: number | null };

/** The local calendar day of a moment, "2026-12-04". */
export function localDay(at: string | Date): string {
  const d = typeof at === 'string' ? new Date(at) : at;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** A whole number within [lo, hi], or null for anything missing or out of range (the database refuses those). */
export const clamp = (v: number | undefined | null, lo: number, hi: number): number | null =>
  v == null || !Number.isFinite(v) || v < lo || v > hi ? null : Math.round(v);

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

const NOT_ASLEEP = new Set(['awake', 'inBed']);

/** Minutes asleep per day, counted on the day you wake up. With several sources (watch and phone) the fullest one counts, so nights are not added twice. */
export function sleepPerDay(samples: Sample[]): Map<string, number> {
  const byDay = new Map<string, Map<string, number>>();   // day → source → minutes
  for (const s of samples) {
    let min: number;
    if (s.stages?.length) min = s.stages.filter((x) => !NOT_ASLEEP.has(x.stage)).reduce((a, x) => a + x.durationMinutes, 0);
    else if (s.sleepState && NOT_ASLEEP.has(s.sleepState)) continue;
    else min = (new Date(s.endDate).getTime() - new Date(s.startDate).getTime()) / 60000;
    if (!(min > 0)) continue;
    const day = localDay(s.endDate), src = s.sourceId ?? s.sourceName ?? '';
    const m = byDay.get(day) ?? new Map<string, number>();
    m.set(src, (m.get(src) ?? 0) + min);
    byDay.set(day, m);
  }
  return new Map([...byDay].map(([day, m]) => [day, Math.max(...m.values())]));
}

/** Per day: the average of the values measured that day (HRV comes as several readings a day). */
export function averagePerDay(samples: Sample[]): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const s of samples) { const d = localDay(s.startDate); by.set(d, [...(by.get(d) ?? []), s.value]); }
  return new Map([...by].map(([d, xs]) => [d, mean(xs)!]));
}

/** One watch workout as sent to import_health, with average and peak heart rate from its samples. */
export function workoutOut(w: WatchWorkout, hr: number[]): WorkoutOut {
  return {
    id: (w.platformId || `${w.startDate}|${w.workoutType}`).slice(0, 200),
    sport: w.workoutType, source: (w.sourceName ?? '').slice(0, 120),
    start: w.startDate, end: w.endDate,
    distance_m: clamp(w.totalDistance, 0, 1_000_000), kcal: clamp(w.totalEnergyBurned, 0, 20_000),
    avg_hr: clamp(mean(hr), 30, 250), max_hr: clamp(hr.length ? Math.max(...hr) : null, 30, 250),
  };
}

/** "7 h 20" */
export const hm = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}`;
