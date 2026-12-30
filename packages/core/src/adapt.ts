// Adapting a program to how someone is doing. After a follow-up review the coach gets a proposal for the next
// block (lighter, a deload week, heavier, more or less conditioning, exercises swapped around pain) and approves it.
// Athletes who train without a coach get the same rules from their own session feedback, applied automatically,
// with a note and an undo.
// The program itself never changes: an adjustment is stored on the person's assignment and applied to the targets
// of their sessions, so it can be undone and only touches their own planned (not started) sessions.

import { PAIN_LIMIT } from './feedback.ts';

export type WeekKind = 'deload' | 'lighter' | 'same' | 'progress';
export type Adjust = {
  source: 'coach' | 'auto';
  from: string; until: string;          // yyyy-mm-dd, until exclusive
  weeks: WeekKind[];                    // per week from `from`; after the list, the last entry holds
  conditioning: 'more' | 'same' | 'less';
  swaps: { from: string; to: string; zone: string }[];
  note: string;
};
export type Target = { sets?: number; reps_min?: number; reps_max?: number; load_kg?: number; load_pct_1rm?: number; rpe?: number; rest_s?: number; duration_s?: number; distance_m?: number; pace_s_per_km?: number; tempo?: string };

const r05 = (n: number) => Math.round(n * 2) / 2;
const shift = (day: string, n: number) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Which kind of week a session on `day` falls in, or null outside the block. */
export function weekOf(a: Pick<Adjust, 'from' | 'until' | 'weeks'>, day: string): WeekKind | null {
  if (day < a.from || day >= a.until || !a.weeks.length) return null;
  const i = Math.floor((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${a.from}T12:00:00Z`)) / (7 * 864e5));
  return a.weeks[Math.min(i, a.weeks.length - 1)];
}

/**
 * One target adjusted. Strength: deload = one set less and about 15% lighter, lighter = one set less and 10%
 * lighter, progress = 2.5% heavier (or one rep more without a load). Conditioning: ±10% distance or time.
 */
export function adjustTarget(t: Target, week: WeekKind | null, conditioning: Adjust['conditioning'], isConditioning: boolean): Target {
  const o: Target = { ...t };
  const strength = o.reps_min != null || o.reps_max != null || o.load_kg != null || o.load_pct_1rm != null;
  if (strength && week && week !== 'same') {
    if (week === 'progress') {
      if (o.load_kg) o.load_kg = r05(o.load_kg * 1.025);
      else if (o.load_pct_1rm) o.load_pct_1rm = Math.min(100, o.load_pct_1rm + 2.5);
      else { if (o.reps_min != null) o.reps_min += 1; if (o.reps_max != null) o.reps_max += 1; }
    } else {
      const f = week === 'deload' ? 0.85 : 0.9;
      if (o.sets && o.sets >= 2) o.sets -= 1;
      if (o.load_kg) o.load_kg = r05(o.load_kg * f);
      if (o.load_pct_1rm) o.load_pct_1rm = Math.max(40, o.load_pct_1rm - (week === 'deload' ? 15 : 10));
      if (o.rpe) o.rpe = Math.max(5, o.rpe - (week === 'deload' ? 2 : 1));
    }
  }
  const lighterWeek = week === 'deload' || week === 'lighter';
  const c = lighterWeek ? 'less' : conditioning;
  if (!strength && (isConditioning || o.distance_m != null) && c !== 'same') {
    const f = c === 'more' ? 1.1 : 0.9;
    if (o.distance_m) o.distance_m = Math.round((o.distance_m * f) / 10) * 10;
    else if (o.duration_s) o.duration_s = Math.round((o.duration_s * f) / 5) * 5;
    if (c === 'less' && o.sets && o.sets >= 3) o.sets -= 1;
  }
  return o;
}

// ── swaps around pain ───────────────────────────────────────────────────────────────────────────────────
/** Pain zones and the words that point at them (session feedback areas, Dutch and English free text). */
export const ZONES: Record<string, RegExp> = {
  knee: /knee|knie/i, back: /lower back|onderrug|\brug\b|back/i, shoulder: /shoulder|schouder/i, hip: /\bhip|heup/i,
  ankle: /ankle|enkel|foot|voet/i, hamstring: /hamstring/i, calf: /calf|kuit|achilles/i, wrist: /wrist|pols|elbow|elleboog/i, neck: /neck|nek/i,
};
export function zonesIn(text: string): string[] {
  return Object.entries(ZONES).filter(([, re]) => re.test(text)).map(([z]) => z);
}

/** An exercise that loads the zone → a version that loads it less. First match wins. */
const SWAPS: Record<string, [RegExp, string][]> = {
  knee: [[/jump|sprong|box jump|pogo|bound|burpee/i, 'Glute bridge'], [/lunge|uitval|split squat|bulgarian|step.?up/i, 'Hip thrust'], [/back squat|front squat|^squat|goblet squat|jump squat/i, 'Box squat naar een hoge bank'], [/leg extension/i, 'Hamstring curl'], [/run|loop|sprint/i, 'Fietsen (zelfde tijd, zelfde inspanning)']],
  back: [[/deadlift|rdl|roemeen|romanian|good morning/i, 'Hip thrust'], [/back squat|front squat/i, 'Goblet squat'], [/bent.?over row|barbell row/i, 'Borst-ondersteunde dumbbell row'], [/overhead press|military|push press/i, 'Zittende dumbbell press met rugleuning'], [/swing/i, 'Glute bridge']],
  shoulder: [[/overhead|shoulder press|military|push press|arnold|handstand/i, 'Landmine press'], [/bench|bankdruk/i, 'Floor press met dumbbells'], [/dips?\b/i, 'Triceps pushdown'], [/pull.?up|chin.?up|optrek/i, 'Lat pulldown met neutrale greep'], [/wall ?ball|snatch|clean/i, 'Goblet squat']],
  hip: [[/lunge|uitval|split squat|bulgarian/i, 'Glute bridge'], [/deep squat|back squat|front squat/i, 'Box squat naar een hoge bank']],
  ankle: [[/jump|sprong|pogo|bound|skip|rope|touw/i, 'Fietsen of roeien'], [/run|loop|sprint/i, 'Fietsen (zelfde tijd, zelfde inspanning)'], [/lunge|uitval/i, 'Glute bridge']],
  hamstring: [[/sprint/i, 'Fietsen of roeien'], [/deadlift|rdl|roemeen|romanian|nordic|good morning/i, 'Glute bridge'], [/leg curl|hamstring curl/i, 'Isometrische hamstring bridge']],
  calf: [[/run|loop|sprint/i, 'Fietsen (zelfde tijd, zelfde inspanning)'], [/jump|sprong|pogo|bound|skip|rope|touw/i, 'Fietsen of roeien'], [/calf raise|kuitheffen/i, 'Isometrische kuitheffen (vasthouden)']],
  wrist: [[/push.?up|opdruk/i, 'Push-ups op dumbbells (neutrale pols)'], [/front squat/i, 'Goblet squat'], [/bench|bankdruk/i, 'Dumbbell press met neutrale greep'], [/curl/i, 'Hammer curl']],
  neck: [[/shrug/i, 'Face pull'], [/overhead|military/i, 'Landmine press']],
};
export function swapsFor(names: string[], zones: string[]): Adjust['swaps'] {
  const out: Adjust['swaps'] = [];
  for (const n of [...new Set(names)]) {
    for (const z of zones) {
      const hit = SWAPS[z]?.find(([re]) => re.test(n));
      if (hit && hit[1].toLowerCase() !== n.toLowerCase()) { out.push({ from: n, to: hit[1], zone: z }); break; }
    }
  }
  return out;
}

// ── from a follow-up review (coach approves) ────────────────────────────────────────────────────────────
export type Proposal = { adjust: Adjust | null; reasons: string[]; perWeek: string | null };

/**
 * The proposal for the next block, from the review answers. Null adjust: nothing to change (the program goes on).
 */
export function fromReview(a: Record<string, unknown>, block: { from: string; until: string }, exerciseNames: string[]): Proposal {
  const low = (k: string) => typeof a[k] === 'number' && (a[k] as number) <= 2;
  const lows = ['recovery', 'energy', 'sleep'].filter(low);
  const stronger = a.strength === 'Stronger', weaker = a.strength === 'Less strong';
  const reasons: string[] = [];
  let weeks: WeekKind[] = [];
  if (lows.length >= 2 || (weaker && lows.length)) {
    weeks = ['deload', 'same'];
    reasons.push(`${lows.length ? `Low ${lows.join(', ')}` : 'Tired'}${weaker ? ' and less strong' : ''}: a deload week first, then the program as planned.`);
  } else if (lows.length === 1) {
    weeks = ['lighter', 'same'];
    reasons.push(`Low ${lows[0]}: the first week a bit lighter.`);
  } else if (stronger) {
    weeks = ['progress'];
    reasons.push('Stronger and recovering well: main lifts 2.5% heavier (or one rep more) than the program.');
  }
  let conditioning: Adjust['conditioning'] = 'same';
  if (a.fitness === 'Better' && !lows.length) { conditioning = 'more'; reasons.push('Fitness better: runs and intervals 10% longer.'); }
  else if (a.fitness === 'Less' || lows.length >= 2) { conditioning = 'less'; reasons.push('Conditioning 10% shorter until recovery is back.'); }
  const zones = zonesIn(String(a.pain ?? ''));
  const swaps = swapsFor(exerciseNames, zones);
  if (swaps.length) reasons.push(`Pain mentioned (${zones.join(', ')}): ${swaps.length} exercise${swaps.length === 1 ? '' : 's'} swapped for one that loads it less. If the pain stays, refer to a doctor or physio.`);
  const perWeek = typeof a.per_week === 'string' && a.per_week ? `Next block: ${a.per_week} sessions a week. Check that the program matches.` : null;
  if (a.goal_status === 'Goal adjusted' || a.goal_status === 'Goal reached: new goal') reasons.push('The goal changed: check whether another program fits the new goal better.');
  const changes = weeks.length || conditioning !== 'same' || swaps.length;
  return {
    adjust: changes ? { source: 'coach', from: block.from, until: block.until, weeks: weeks.length ? weeks : ['same'], conditioning, swaps, note: '' } : null,
    reasons, perWeek,
  };
}

// ── from session feedback (athletes without a coach: automatic) ─────────────────────────────────────────
export type Feedback = { day: string; rpe: number | null; feeling: number | null; pain_area: string; pain_level: number | null; planned_rpe?: number | null };

/**
 * One week ahead, from the last 7 days of feedback. Lighter after hard and bad-feeling sessions or pain;
 * heavier only after at least three sessions that felt good and not too hard. Null: nothing to change.
 */
export function fromFeedback(list: Feedback[], today: string, exerciseNames: string[]): { adjust: Adjust; why: string } | null {
  const week = list.filter((f) => f.day > shift(today, -7) && f.day <= today && (f.rpe != null || f.feeling != null || f.pain_level));
  if (!week.length) return null;
  const hard = week.filter((f) => (f.rpe ?? 0) >= 9 || (f.feeling ?? 3) <= 2).length;
  const pain = week.filter((f) => (f.pain_level ?? 0) >= 3);
  const zones = [...new Set(pain.flatMap((p) => zonesIn(p.pain_area)))];
  const swaps = swapsFor(exerciseNames, zones);
  const base = { source: 'auto' as const, from: today, until: shift(today, 7), conditioning: 'same' as const, note: '' };
  if (hard >= 2 || pain.some((p) => (p.pain_level ?? 0) >= PAIN_LIMIT)) {
    return { adjust: { ...base, weeks: ['lighter'], conditioning: 'less', swaps }, why: hard >= 2 ? `${hard} sessions this week felt very hard or bad` : 'you reported strong pain' };
  }
  if (swaps.length) return { adjust: { ...base, weeks: ['same'], swaps }, why: `you reported pain (${zones.join(', ')})` };
  const good = week.filter((f) => (f.rpe ?? 10) <= 7 && (f.feeling ?? 0) >= 4 && !(f.pain_level ?? 0));
  if (good.length >= 3 && good.length === week.length) return { adjust: { ...base, weeks: ['progress'], swaps: [] }, why: `${good.length} sessions felt good and not too hard` };
  return null;
}

/** A short line on what an adjustment does, for the athlete and the coach. */
export function describe(a: Adjust): string {
  const parts: string[] = [];
  const first = a.weeks[0];
  if (first === 'deload') parts.push('a deload week: one set less and about 15% lighter');
  if (first === 'lighter') parts.push('lighter: one set less and 10% less weight');
  if (first === 'progress' || a.weeks.slice(1).includes('progress')) parts.push('main lifts 2.5% heavier or one rep more');
  if (a.conditioning === 'more') parts.push('runs and intervals 10% longer');
  if (a.conditioning === 'less' && first !== 'deload' && first !== 'lighter') parts.push('runs and intervals 10% shorter');
  for (const s of a.swaps) parts.push(`${s.from} → ${s.to}`);
  return parts.join('; ');
}
