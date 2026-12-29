'use client';
// What Bella needs besides her own knowledge: the exercise data with its names, and, for somebody who trains, their own numbers.
// Everything is read with the person's own account (the database only gives what is theirs) and stays on the device.
import type { Ctx } from '@trainbord/core/bella-coach';
import { exerciseKey } from '@trainbord/core/exercise-key';
import type { Body } from '@trainbord/core/start-load';
import { gear } from '@/components/exercise-library';
import { loadData } from '@/lib/generator';
import { comma, dateLocale, type Lang, t } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { basePath, supabase } from '@/lib/supabase';

type Names = Record<string, string>;
const names: Partial<Record<'en' | 'fr', Promise<Names>>> = {};
const load = (l: 'en' | 'fr') => (names[l] ??= fetch(`${basePath}/exercises-${l}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d: { n: Names }) => d.n).catch((e) => { delete names[l]; throw e; }));

/** The exercises with their names in Dutch, English and, for somebody who uses it, French. */
export async function coachData(lang: Lang): Promise<Omit<Ctx, 'last' | 'seed' | 'body'>> {
  exName('Squats');   // the texts in the chosen language start loading too
  const none = () => ({} as Names), [data, en, fr] = await Promise.all([loadData(), load('en').catch(none), lang === 'fr' ? load('fr').catch(none) : none()]), own = lang === 'en' ? en : lang === 'fr' ? fr : {};
  return { data, names: [en, fr], name: (n) => own[n] ?? exName(n), text: (s) => exText(s), gear };
}

/** Sex, body weight, age and level, for a first weight that makes sense. */
export async function myBody(): Promise<Body | null> {
  const id = await myAthleteId();
  const [who, weight] = await Promise.all([supabase.from('athletes').select('sex, birth_date, level').eq('id', id).maybeSingle(),
    supabase.from('body_metrics').select('weight_kg').eq('athlete_id', id).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle()]);
  if (!who.data) return null;
  return { sex: who.data.sex, kg: weight.data?.weight_kg != null ? Number(weight.data.weight_kg) : null, age: who.data.birth_date ? Math.floor((Date.now() - new Date(who.data.birth_date).getTime()) / (365.25 * 864e5)) : null,
    level: ({ beginner: 1, intermediate: 2, advanced: 3 } as const)[who.data.level as 'beginner'] ?? null };
}

const day = (at: string) => new Date(at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' });
/** "Last time (3 December): 3 × 10 at 40 kg." and the best estimated 1RM; empty when there is nothing yet. */
export async function mySets(name: string): Promise<string[]> {
  const id = await myAthleteId(), key = exerciseKey(name);
  const { data: recent } = await supabase.from('workouts').select('id, started_at, scheduled_at').eq('athlete_id', id).eq('status', 'completed').order('scheduled_at', { ascending: false, nullsFirst: false }).limit(75);
  const when = new Map((recent ?? []).map((w) => [w.id, w.started_at ?? w.scheduled_at ?? '']));
  const [rows, prs] = await Promise.all([when.size ? supabase.from('workout_exercises').select('exercise_name, workout_id, workout_sets(load_kg, reps, completed, kind)').in('workout_id', [...when.keys()]) : Promise.resolve({ data: [] }),
    supabase.from('personal_records').select('exercise_name, value, achieved_at').eq('athlete_id', id).eq('metric', 'e1rm').limit(1000)]);
  type Row = { exercise_name: string; workout_id: string; workout_sets: { load_kg: number | null; reps: number | null; completed: boolean; kind: string }[] };
  const out: string[] = [], last = ((rows.data ?? []) as unknown as Row[]).filter((r) => exerciseKey(r.exercise_name) === key && r.workout_sets.some((s) => s.completed && s.reps && s.kind !== 'warmup')).sort((a, b) => (when.get(b.workout_id) ?? '').localeCompare(when.get(a.workout_id) ?? ''))[0];
  if (last) out.push(t('Your last time ({d}): {s}.', { d: day(when.get(last.workout_id)!), s: last.workout_sets.filter((s) => s.completed && s.reps && s.kind !== 'warmup').slice(0, 6).map((s) => (s.load_kg ? `${comma(Number(s.load_kg))} kg × ${s.reps}` : `${s.reps} ${t('reps')}`)).join(', ') }));
  const best = (prs.data ?? []).filter((p) => exerciseKey(p.exercise_name) === key).sort((a, b) => Number(b.value) - Number(a.value))[0];
  if (best) out.push(t('Your best estimated 1RM: {k} kg, on {d}.', { k: comma(Math.round(Number(best.value) * 10) / 10), d: day(best.achieved_at) }));
  return out;
}

/** The next workout in the calendar. */
export async function myNext(): Promise<string | null> {
  const id = await myAthleteId(), from = new Date(); from.setHours(0, 0, 0, 0);
  const { data } = await supabase.from('workouts').select('title, scheduled_at, planned_minutes').eq('athlete_id', id).in('status', ['planned', 'in_progress']).gte('scheduled_at', from.toISOString()).order('scheduled_at').limit(1).maybeSingle();
  if (!data?.scheduled_at) return null;
  const at = new Date(data.scheduled_at), today = at.toDateString() === new Date().toDateString();
  return t('Your next workout: {w}, {d}.', { w: exText(data.title), d: today ? t('today') : at.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }) });
}
