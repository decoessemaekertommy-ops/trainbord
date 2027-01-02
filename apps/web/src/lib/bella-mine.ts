'use client';
// What Bella needs besides her own knowledge: the exercise data with its names, and, for somebody who trains, their own numbers.
// Everything is read with the person's own account (the database only gives what is theirs) and stays on the device.
import type { Ctx } from '@trainbord/core/bella-coach';
import type { Own } from '@trainbord/core/bella-facts';
import { exerciseKey } from '@trainbord/core/exercise-key';
import type { Body } from '@trainbord/core/start-load';
import { gear } from '@/components/exercise-library';
import { loadData } from '@/lib/generator';
import { comma, dateLocale, type Lang, t } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { isoDay } from '@/lib/data';
import { fmt, goalsFor, myAthleteId } from '@/lib/nutrition';
import { nice, type Rec, recordsIn, recValue, totals, weeksInRow, WORKOUT_COLS, type WRow } from '@/lib/overview';
import { thisWeek } from '@/lib/week';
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

/** What somebody asked about their own training: how often, how far, the last one, weeks in a row, weight, food today, records. */
export async function myNumbers({ what, period }: Own): Promise<string[]> {
  const id = await myAthleteId(), now = new Date(), long = (x: string) => new Date(x).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const ok = <T,>(r: { data: T; error: unknown }): T => { if (r.error) throw r.error; return r.data; };
  if (what === 'weight') {
    const rows = ok(await supabase.from('body_metrics').select('weight_kg, measured_on').eq('athlete_id', id).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(60)) ?? [];
    if (!rows.length) return [t('You have not filled in a weight yet. Do that under Progress.')];
    const last = rows[0], first = rows.at(-1)!, d = Number(last.weight_kg) - Number(first.weight_kg);
    return [t('Your last weight: {k} kg, on {d}.', { k: nice(Number(last.weight_kg)), d: day(last.measured_on) }), ...(rows.length > 1 ? [t('Since {d}: {k} kg.', { d: day(first.measured_on), k: `${d > 0 ? '+' : ''}${nice(d)}` })] : [])];
  }
  if (what === 'food') {
    const today = isoDay(now), [diary, goal] = await Promise.all([supabase.from('food_diary').select('food_diary_items(kcal, protein_g)').eq('athlete_id', id).eq('day', today).maybeSingle(), goalsFor(id, today)]);
    const items = ok(diary)?.food_diary_items ?? [], sum = (k: 'kcal' | 'protein_g') => items.reduce((n, i) => n + Number(i[k] ?? 0), 0);
    const line = (have: number, aim: number | null | undefined, unit: string) => (aim ? t('{h} of {a} {u}, {l} to go.', { h: fmt(have), a: fmt(aim), u: unit, l: fmt(Math.max(0, aim - have)) }) : `${fmt(have)} ${unit}.`);
    return [...(items.length ? [] : [t('You have not logged any food today.')]), line(sum('kcal'), goal?.kcal, t('kcal')), line(sum('protein_g'), goal?.protein_g, t('g protein'))].filter((x, i) => items.length || i === 0 || (i === 1 ? goal?.kcal : goal?.protein_g));
  }
  if (what === 'records') {
    const from = new Date(now.getTime() - 90 * 864e5), rows = ok(await supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', id).order('achieved_at', { ascending: false }).limit(1000)) ?? [];
    const list: Rec[] = recordsIn(rows, from); if (!list.length) return [t('No new record in the last 3 months yet. Under Progress you see your best so far.')];
    return [t('Your newest records:'), ...list.slice(0, 5).map((r) => `${exName(r.exercise_name)}: ${recValue(r, r.value)} (${day(r.achieved_at)})`)];
  }
  if (what === 'last') {
    const w = ok(await supabase.from('workouts').select(`title, ${WORKOUT_COLS}`).eq('athlete_id', id).eq('status', 'completed').order('started_at', { ascending: false, nullsFirst: false }).limit(1).maybeSingle()) as unknown as (WRow & { title: string }) | null;
    if (!w) return [t('You have not finished a workout yet.')];
    const s = totals([w]), names = w.workout_exercises.filter((e) => !e.skipped && e.workout_sets.some((x) => x.completed)).slice(0, 5).map((e) => exName(e.exercise_name));
    return [t('Your last workout: {w}, {d}.', { w: exText(w.title), d: long(w.started_at ?? w.scheduled_at ?? '') }), [`${fmt(s.minutes)} ${t('min')}`, ...(s.kg ? [`${fmt(s.kg)} kg`] : []), ...(s.km ? [`${nice(s.km)} km`] : [])].join(' · '), ...(names.length ? [names.join(', ')] : [])];
  }
  const start = what === 'streak' ? new Date(now.getTime() - 400 * 864e5) : period === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1) : period === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(`${thisWeek()}T00:00`);
  const rows = (ok(await supabase.from('workouts').select(WORKOUT_COLS).eq('athlete_id', id).eq('status', 'completed').or(`started_at.gte.${start.toISOString()},and(started_at.is.null,scheduled_at.gte.${start.toISOString()})`).limit(500)) ?? []) as unknown as WRow[], s = totals(rows);
  if (what === 'streak') {
    const n = s.days.some((d) => d >= isoDay(new Date(new Date(`${thisWeek()}T12:00`).getTime() - 7 * 864e5))) ? weeksInRow(s.days) : 0;   // this week may still come
    return [n === 0 ? t('No weeks in a row right now. One workout this week and you start again.') : n === 1 ? t('1 week in a row with at least one workout.') : t('{n} weeks in a row with at least one workout.', { n })];
  }
  const when = t(period === 'month' ? 'This month' : period === 'year' ? 'This year' : 'This week');
  if (!s.n) return [t('{w}: no workout finished yet.', { w: when })];
  if (what === 'km') return [t('{w}: {k} km.', { w: when, k: nice(s.km) })];
  return [s.n === 1 ? t('{w}: 1 workout.', { w: when }) : t('{w}: {n} workouts.', { w: when, n: s.n }), [`${fmt(s.minutes)} ${t('min')}`, ...(s.kg ? [`${fmt(s.kg)} kg`] : []), ...(s.km ? [`${nice(s.km)} km`] : [])].join(' · ')];
}
