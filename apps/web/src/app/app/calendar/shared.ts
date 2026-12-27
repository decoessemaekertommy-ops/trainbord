import { t as tr, dateLocale } from '@/lib/i18n';
// Types and small helpers the calendar page and its dialogs share.
import { type Kind, classTitle, formatLabel, formats } from '@/lib/data';
import { type Assignment, type Linked, type PlanWorkout } from '@/lib/program';

export type Athlete = { first_name: string; last_name: string; phone: string; email: string };
export type Session = {
  id: string; athlete_id: string; plan_workout_id: string | null; group_id: string | null; format: string; purpose: 'intake' | 'review' | 'nutrition' | null; title: string; kind: Kind; status: string; scheduled_at: string;
  ended_at: string | null; started_at: string | null; planned_minutes: number;
  hidden_content?: boolean | null;
  athletes: Athlete | null; workout_exercises: { exercise_name: string; position: number }[];
  plan_workouts: { week: number; day: number | null; title: string; plans: { title: string; duration_weeks: number | null } | null } | null;
};
/** A group class the coach published (group training, spinning, Swiss Jump). */
export type Cls = { id: string; format: string; title: string; starts_at: string; ends_at: string; location: string; capacity: number; booked: number; info: string };
/** One block in the calendar: a single session, or all rows of a duo/group session. A class nobody booked has no rows (all = []). */
export type Unit = { key: string; s: Session; all: Session[]; cls?: Cls };
/** A program workout the athlete has not planned yet. */
export type Todo = { a: Assignment; pw: PlanWorkout; plan: string; day: string };
export type Mine = { assigns: (Assignment & { plans: { title: string; duration_weeks: number | null } | null })[]; workouts: PlanWorkout[]; linked: (Linked & { assignment_id: string | null })[] };
export type Template = { id: string; plan_id: string | null; week: number; day: number | null; position: number; title: string; kind: Kind; est_minutes: number | null; saved?: boolean; owner_id?: string };
export const SAVED = 'saved';   // the "program" choice for saved workouts (generator saves, mine and the team's)
export type PlanRow = { id: string; title: string; duration_weeks: number | null };
export type Assign = { id: string; athlete_id: string; plan_id: string; start_date: string };
export type DoneLink = { athlete_id: string; plan_workout_id: string | null; status: string };
/** Everything the plan dialog needs to show who is on which program and where they are. */
export type Programs = { plans: PlanRow[]; templates: Template[]; assigns: Assign[]; links: DoneLink[] };
export type Ev = { u: Unit; st: number; en: number; lane: number; lanes: number };

export const PX = 52;                       // pixels per hour
export const HOURS = [...Array(24).keys()];
export const SEL = 'id, athlete_id, plan_workout_id, group_id, format, purpose, title, kind, status, scheduled_at, started_at, ended_at, planned_minutes, hidden_content, athletes(first_name, last_name, phone, email), workout_exercises(exercise_name, position), plan_workouts(week, day, title, plans(title, duration_weeks))';
export const monday = (d: Date) => { const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const hhmm = (t: number | string | Date) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
export const status = (s: string) => tr(s === 'completed' ? 'Done' : s === 'in_progress' ? 'In progress' : s === 'skipped' ? 'Skipped' : 'Planned');

/** overlapping sessions get side-by-side lanes */
export function lanes(list: Omit<Ev, 'lane' | 'lanes'>[]): Ev[] {
  const out: Ev[] = []; let grp: Ev[] = [], end = 0;
  const flush = () => { const l: number[] = []; for (const e of grp) { let i = l.findIndex((x) => x <= e.st); if (i < 0) { i = l.length; l.push(0); } l[i] = e.en; e.lane = i; } grp.forEach((e) => (e.lanes = l.length)); out.push(...grp); grp = []; };
  for (const e of list) { if (grp.length && e.st >= end) { flush(); end = 0; } grp.push({ ...e, lane: 0, lanes: 1 }); end = Math.max(end, e.en); }
  flush();
  return out;
}

/** Rows of one duo or group session (same group_id) become one block; a class shows even before anyone booked it. */
export function units(list: Session[], classes: Cls[]): Unit[] {
  const by = new Map<string, Session[]>();
  for (const s of list) { const k = s.group_id ?? s.id; by.set(k, [...(by.get(k) ?? []), s]); }
  const cl = new Map(classes.map((c) => [c.id, c]));
  const out: Unit[] = [...by].map(([key, all]) => ({ key, s: all[0], all, cls: cl.get(key) }));
  for (const c of classes) if (!by.has(c.id)) out.push({ key: c.id, all: [], cls: c, s: classSession(c) });
  return out;
}
export const classMinutes = (c: Cls) => Math.round((new Date(c.ends_at).getTime() - new Date(c.starts_at).getTime()) / 60e3);
export const classSession = (c: Cls): Session => ({
  id: c.id, athlete_id: '', plan_workout_id: null, group_id: c.id, format: c.format, purpose: null, title: classTitle(c), kind: 'conditioning', status: 'planned',
  scheduled_at: c.starts_at, started_at: null, ended_at: null, planned_minutes: classMinutes(c), athletes: null, workout_exercises: [], plan_workouts: null,
});

/** Who is in it, as short as fits a calendar block. */
export function who(u: Unit, coach: boolean) {
  if (u.cls) return `${classTitle(u.cls)} · ${u.cls.booked}/${u.cls.capacity}`;
  if (!coach) return u.s.format === 'self' ? u.s.title : formatLabel(u.s.format);
  if (u.s.format === 'self') return tr('{a} (own)', { a: u.s.athletes?.first_name ?? tr('Athlete') });
  if (u.s.format === 'pt') return u.s.athletes?.first_name ?? 'Athlete';
  if (u.all.length <= 2) return u.all.map((x) => x.athletes?.first_name ?? 'Athlete').join(' & ');
  return `${formats.find((f) => f.v === u.s.format)?.short ?? 'Group'} · ${u.all.length}`;
}
