'use client';
import { t } from '@/lib/i18n';
import { type BlockOptions, type FinFocus, type Focus, type Form, type GenData, type Goal, type Level, type Mode, type Options, type Session, type Space, lessonSplit, names } from '@trainbord/core/generator';
import type { Format, Kind } from './data';
import { basePath, supabase, userId } from './supabase';

// The generator in the app: labels, starting points per kind of training, the exercise data, and saving or planning a result.

export const MODES: { k: Mode; n: string; d: string }[] = [
  { k: 'pt', n: 'Personal training', d: 'One client, fully tailored: sets and reps, or a short circuit.' },
  { k: 'duo', n: 'Duo training', d: 'Two people together: partner work where one works and the other rests.' },
  { k: 'group', n: 'Group training', d: 'Stations, tabata and more for a whole group, with groups and timings worked out.' },
];
export const FORMS: Record<Form, { n: string; rounds: string; count: string; d: string }> = {
  klassikaal: { n: 'Together / sets', rounds: 'Rounds', count: 'Exercises', d: 'Everyone does the same exercise at the same time. For strength: sets and reps with rest.' },
  circuit: { n: 'Station circuit', rounds: 'Rounds', count: 'Stations', d: 'Small groups rotate through the stations.' },
  tabata: { n: 'Tabata', rounds: 'Tabatas', count: 'Exercises per tabata', d: '8 × 20 s work, 10 s rest. 4 minutes each.' },
  hiit: { n: 'HIIT', rounds: 'Rounds', count: 'Exercises', d: 'High-intensity intervals: all out on each exercise, then a short rest. 30/30 for beginners, 40/20 mixed, 45/15 advanced; 1 minute between rounds.' },
  emom: { n: 'EMOM', rounds: 'Rounds', count: 'Exercises', d: 'Every minute on the minute: do the reps, rest for the rest of the minute.' },
  amrap: { n: 'AMRAP', rounds: 'Minutes', count: 'Exercises', d: 'As many rounds as possible in the time.' },
  partner: { n: 'Partner', rounds: 'Rounds', count: 'Exercises', d: 'In pairs: one works, the other rests, then switch.' },
  segments: { n: 'Ride', rounds: 'Rounds', count: 'Parts', d: 'Timed parts in a fixed order.' },
  fortime: { n: 'For time', rounds: 'Rounds', count: 'Parts', d: 'Each part ends when it is done. Write down your times.' },
  piramide: { n: 'Pyramid', rounds: 'Minutes', count: 'Exercises', d: 'Reps go up and down again, e.g. 2-4-6-8-6-4-2.' },
};
export const MODE_FORMS: Record<Mode, Form[]> = {
  pt: ['klassikaal', 'circuit', 'hiit', 'emom', 'amrap', 'tabata', 'piramide'],
  duo: ['partner', 'klassikaal', 'circuit', 'hiit', 'emom', 'amrap', 'tabata', 'piramide'],
  group: ['circuit', 'klassikaal', 'hiit', 'tabata', 'emom', 'amrap', 'partner', 'piramide'],
};
export const GOAL_LABEL: Record<Goal, string> = {
  kracht: 'Strength', uithouding: 'Muscular endurance', cardio: 'Cardio', power: 'Power', snelheid: 'Speed & agility', mobiliteit: 'Mobility', balans: 'Balance', coord: 'Coordination',
};
export const FOCUS_LABEL: Record<Focus, string> = {
  full: 'Full body', upper: 'Upper body', lower: 'Lower body', core: 'Core', push: 'Push', pull: 'Pull', legs: 'Legs & glutes', armen: 'Arms', rug: 'Back & posture', post: 'Posterior chain',
};
export const FINISHER_LABEL: Record<FinFocus, string> = { core: 'Core', armen: 'Arms', benen: 'Legs & glutes', conditie: 'Conditioning', explosief: 'Explosive', grip: 'Grip' };
export const FINISHER_MINUTES = [4, 6, 8, 10];
export const SPACE_LABEL: Record<Space, string> = { fitness: 'Gym', turnzaal: 'Sports hall', buiten: 'Outside', klein: 'Small room' };
export const LEVEL_LABEL: Record<Level, string> = { beginner: 'Beginner', gemengd: 'Mixed', gevorderd: 'Advanced' };
export const INJURIES: [string, string][] = [['k', 'Knee'], ['e', 'Ankle'], ['s', 'Shoulder'], ['p', 'Wrist'], ['r', 'Lower back'], ['j', 'No jumping']];

const BLOCKS: Record<Mode, BlockOptions[]> = {
  pt: [{ form: 'klassikaal', goal: 'kracht', focus: 'full', rounds: 3, count: 4 }, { form: 'emom', goal: 'uithouding', focus: 'full', rounds: 2, count: 4 }],
  duo: [{ form: 'partner', goal: 'kracht', focus: 'full', rounds: 2, count: 5 }, { form: 'amrap', goal: 'cardio', focus: 'full', rounds: 10, count: 4 }],
  group: [{ form: 'circuit', goal: 'uithouding', focus: 'full', rounds: 3, count: 0 }, { form: 'tabata', goal: 'cardio', focus: 'full', rounds: 2, count: 2 }],
};
export function defaults(mode: Mode, mats: Record<string, number>): Options {
  return {
    // personal and duo follow the 1-on-1 lesson structure: 12 min warm-up, 43 min main part, 5 min cool-down
    mode, people: mode === 'pt' ? 1 : mode === 'duo' ? 2 : 12, ...(mode === 'group' ? { warmup: 10, core: 42, cooldown: 8 } : lessonSplit(60)),
    space: mode === 'group' ? 'turnzaal' : 'fitness', level: 'gemengd', mats, injuries: '', blocks: BLOCKS[mode], want: { goal: mode === 'pt' ? 'sterker' : 'afvallen', shape: 'mix' },
  };
}

// the last settings per kind of training, and the exercises of the last sessions (so the next one differs)
const KEY = (m: Mode) => `trainbord.gen.${m}`;
export function lastOptions(mode: Mode): Partial<Options> | null {
  try { return JSON.parse(localStorage.getItem(KEY(mode)) ?? 'null'); } catch { return null; }
}
export function rememberOptions(o: Options) {
  try { localStorage.setItem(KEY(o.mode), JSON.stringify({ ...o, recent: undefined, aims: undefined })); } catch { /* private mode */ }
}
export function recent(): string[] {
  try { return JSON.parse(localStorage.getItem('trainbord.gen.recent') ?? '[]'); } catch { return []; }
}
/** How often each exercise had a turn in the generator on this device: the ones with fewer turns go first. */
export function seen(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem('trainbord.gen.seen') ?? '{}') ?? {}; } catch { return {}; }
}
export function rememberSession(s: Session) {
  try {
    localStorage.setItem('trainbord.gen.recent', JSON.stringify(names(s).concat(recent()).slice(0, 60)));
    const n = seen();
    for (const b of s.blocks) for (const i of b.items) n[i.name] = (n[i.name] ?? 0) + 1;
    localStorage.setItem('trainbord.gen.seen', JSON.stringify(n));
  } catch { /* private mode */ }
}

let cache: Promise<GenData> | null = null;
export function loadData(): Promise<GenData> {
  cache ??= fetch(`${basePath}/generator.json`).then((r) => {
    if (!r.ok) throw new Error(t('The exercises could not be loaded. Check your connection and reload the page.'));
    return r.json();
  }).catch((e) => { cache = null; throw e; });
  return cache;
}

/** The coach's material from Settings, to start from. */
export async function myMaterial(): Promise<Record<string, number>> {
  const { data } = await supabase.from('trainer_profiles').select('mats').eq('trainer_id', await userId()).maybeSingle();
  return (data?.mats as Record<string, number> | null) ?? {};
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const minutes = (s: number) => `${Math.round(s / 60)} min`;
export { mmss };

export const kindOf = (s: Session): Kind => {
  const g = new Set(s.blocks.map((b) => b.goal));
  if (g.size === 1 && g.has('kracht')) return 'strength';
  if (g.size === 1 && g.has('mobiliteit')) return 'mobility';
  return g.has('kracht') ? 'hybrid' : 'conditioning';
};

/** The session as rows of a program or saved workout. */
export function sessionRows(s: Session): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  const step = (name: string, secs: number, notes: string) => rows.push({ position: rows.length, exercise_name: name.slice(0, 120), duration_s: secs, notes: notes.slice(0, 1000) });
  if (s.warmup.length) step(`Opwarming ${Math.round(s.warmup.reduce((a, w) => a + w.seconds, 0) / 60)} min`, s.warmup.reduce((a, w) => a + w.seconds, 0), s.warmup.map((w) => `${w.name} (${w.muscle ? `${w.muscle}, ` : ''}${mmss(w.seconds)})`).join(' · '));
  s.blocks.forEach((b, bi) => b.items.forEach((it, ii) => rows.push({
    position: rows.length, exercise_name: it.name.slice(0, 120), group_label: String.fromCharCode(65 + bi),
    sets: it.times ? Math.min(30, it.times.sides ? it.times.n / 2 : it.times.n) : b.form === 'segments' || b.form === 'amrap' || b.form === 'piramide' || b.form === 'tabata' || b.form === 'fortime' ? null : Math.min(30, b.rounds),
    reps_min: it.reps, reps_max: it.reps, duration_s: it.open || it.meters ? null : it.times ? it.times.work : it.reps == null && b.work ? b.work : b.form === 'segments' || it.slot === 'hx:run' ? it.est ?? null : null, rest_s: it.times?.rest || b.rest || null,
    ...(it.meters && !b.hyrox ? { distance_m: it.meters, pace_s_per_km: it.pace ?? null } : {}),
    notes: [ii === 0 ? (b.finisher ? `Finisher: ${b.how}` : b.how) : '', it.reps == null && !b.work ? it.dose : '', it.cue].filter(Boolean).join(' · ').slice(0, 1000),
  })));
  if (s.cooldown.length) step(`Cooldown ${Math.round(s.cooldown.reduce((a, w) => a + w.seconds, 0) / 60)} min`, s.cooldown.reduce((a, w) => a + w.seconds, 0), s.cooldown.map((w) => (w.muscle ? `${w.name} (${w.muscle}${w.dose ? `: ${w.dose.toLowerCase()}` : ''})` : w.name)).join(' · '));
  return rows;
}

/** Saves the session as a workout in the coach's library: it can be planned from the calendar any time. */
export async function saveWorkout(s: Session, title: string, opts: { saved?: boolean; company?: string | null } = {}): Promise<string> {
  const me = await userId();
  const { data: pw, error } = await supabase.from('plan_workouts').insert({
    owner_id: me, plan_id: null, saved: opts.saved ?? true, company_id: opts.company ?? null, title: title.slice(0, 120), kind: s.kind ?? kindOf(s), est_minutes: Math.max(1, Math.min(600, Math.round(s.seconds / 60))),
    notes: s.blocks.map((b, i) => `${b.title ?? `Blok ${i + 1}`}${b.how ? `: ${b.how}` : ''}`).join('\n').slice(0, 2000),
  }).select('id').single();
  if (error || !pw) throw new Error(t('The workout could not be saved. Try again.'));
  const rows = sessionRows(s).map((x) => ({ plan_workout_id: pw.id, ...x }));
  const { error: e2 } = await supabase.from('plan_items').insert(rows as never);
  if (e2) { await supabase.from('plan_workouts').delete().eq('id', pw.id); throw new Error(t('The workout could not be saved. Try again.')); }
  return pw.id;
}

/** Puts the session in the calendar for one or more athletes, as a planned PT, duo or group session. */
export async function planSession(s: Session, format: string, title: string, athletes: string[], when: Date): Promise<void> {
  const tpl = await saveWorkout(s, title, { saved: false });   // planned, not kept under Saved workouts
  const me = await userId();
  const group = athletes.length > 1 ? crypto.randomUUID() : null;
  const { data: wos, error } = await supabase.from('workouts').insert(athletes.map((id) => ({
    athlete_id: id, coach_id: me, title: title.slice(0, 120), kind: s.kind ?? kindOf(s), format: format as Format, group_id: group, scheduled_at: when.toISOString(),
    plan_workout_id: tpl, source: 'coach', planned_minutes: Math.max(1, Math.min(600, Math.round(s.seconds / 60))),
  }))).select('id');
  if (error || !wos?.length) throw new Error(t('The session could not be planned. Try again.'));
  const { data: items } = await supabase.from('plan_items').select('*').eq('plan_workout_id', tpl).order('position');
  if (items?.length) {
    const { error: e2 } = await supabase.from('workout_exercises').insert(wos.flatMap((wo) => items.map((it) => ({
      workout_id: wo.id, position: it.position, exercise_id: it.exercise_id, exercise_name: it.exercise_name, group_label: it.group_label, notes: it.notes,
      target: Object.fromEntries(Object.entries({ sets: it.sets, reps_min: it.reps_min, reps_max: it.reps_max, rest_s: it.rest_s, duration_s: it.duration_s, distance_m: it.distance_m, pace_s_per_km: it.pace_s_per_km }).filter(([, x]) => x != null)),
    }))));
    if (e2) throw new Error(t('The session was planned, but its exercises could not be added. Open it in the calendar to check.'));
  }
}
