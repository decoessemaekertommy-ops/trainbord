// Before somebody without a coach starts a program: the health check. With a coach, the coach does it at the intake.
// The check opens over the screen (components/health-first.tsx); the start goes on when it is done.
import type { Screening } from '@/components/health-screening';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

export type HealthAsk = { athlete: string; screening: Screening; done: (ok: boolean) => void };
let host: ((a: HealthAsk) => void) | null = null;
export const onHealthAsk = (f: ((a: HealthAsk) => void) | null) => { host = f; };

/** All answered, and after a yes the doctor's OK. */
export const healthOk = (s: Screening) => !!s && (!s.any_yes || s.doctor_ok);

/** True when the program may start. Asks for the health check when it is missing; false when it was closed without finishing. */
export async function healthFirst(): Promise<boolean> {
  const athlete = await myAthleteId();
  const [links, check] = await Promise.all([
    supabase.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete).neq('status', 'ended'),
    supabase.from('health_screenings').select('answers, any_yes, doctor_ok, note, completed_at, entered_by').eq('athlete_id', athlete).maybeSingle(),
  ]);
  if (links.error) throw links.error;
  if (check.error) throw check.error;
  const screening = (check.data as unknown as Screening) ?? null;
  if (links.count || healthOk(screening)) return true;
  if (!host) return false;
  return new Promise((done) => host!({ athlete, screening, done }));
}
