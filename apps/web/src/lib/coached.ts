// What someone who trains with a coach sees: not the program and not the workouts the coach will give them, but where
// they are in it, and everything once it is done. The database decides (row-level security); this only words it.
import { formatLabel } from './data';
import { t } from './i18n';
import { supabase } from './supabase';

export type CoachedProgram = { id: string; start_date: string; weeks: number | null; phases: { week: number; phase: number }[]; total: number; done: number };
/** closed: this person has a coach who keeps the program to themselves. */
export type Coached = { closed: boolean; programs: CoachedProgram[] };

export async function myCoached(): Promise<Coached> {
  const { data } = await supabase.rpc('my_coached_programs');
  const d = data as Partial<Coached> | null;
  return { closed: !!d?.closed, programs: d?.programs ?? [] };
}

/** A session whose content is still closed goes by its kind: "Personal training", not "Full body C". */
export function closedTitle<T extends { title: string; format: string; hidden_content?: boolean | null }>(s: T): T {
  return s.hidden_content ? { ...s, title: t(formatLabel(s.format)) } : s;
}
