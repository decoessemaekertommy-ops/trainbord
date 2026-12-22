// Fitness tests: what they measure, in which unit, and whether lower or higher is better.
// A test exercise in a program ("Test: sprint 10 m") is recognised by its name, so the athlete fills in the result right there.

export type Unit = 'time' | 's' | 'cm' | 'm' | 'reps' | 'kg' | 'bpm' | 'errors';
export type Group = 'cardio' | 'stability' | 'strength' | 'balance' | 'agility' | 'jump' | 'speed' | 'hyrox' | 'run';
/** `how`: the protocol in a few lines, so a coach can run the test the same way every time. */
/** `max`: a maximal effort (only with a clean health check); `advanced`: only for clients with training experience. */
export type TestDef = { k: string; label: string; unit: Unit; lower: boolean; match?: RegExp; hint: string; group?: Group; how?: string; max?: boolean; advanced?: boolean };
export const GROUP_LABEL: Record<Group, string> = {
  cardio: 'Cardio', stability: 'Core stability', strength: 'Strength', balance: 'Balance', agility: 'Agility and control',
  jump: 'Jumping power', speed: 'Speed', hyrox: 'Hyrox', run: 'Running',
};

export const TESTS: TestDef[] = [
  { k: 'sprint_10m', max: true, label: 'Sprint 10 m', unit: 's', lower: true, group: 'speed', match: /^test: sprint 10 m/i, hint: 'Best time in seconds, e.g. 2,05' },
  { k: 'sprint_30m', max: true, label: 'Sprint 30 m', unit: 's', lower: true, group: 'speed', match: /^test: sprint 30 m/i, hint: 'Best time in seconds, e.g. 4,6' },
  { k: 'long_jump', max: true, label: 'Standing long jump', unit: 'cm', lower: false, group: 'jump', match: /verspringen uit stand/i, hint: 'Best jump in cm',
    how: 'Both feet behind the line, swing the arms back and jump as far forward as possible. Measure from the line to the nearest landing contact. Three tries, keep the best.' },
  { k: 'vertical_jump', max: true, label: 'Vertical jump', unit: 'cm', lower: false, group: 'jump', match: /verticale sprong/i, hint: 'Height above your reach, in cm',
    how: 'Side to the wall, feet flat: touch as high as possible (standing reach). Then jump with an arm swing and touch as high as possible. Score = jump height minus standing reach. Three tries, keep the best.' },
  { k: 'approach_jump', max: true, label: 'Approach jump', unit: 'cm', lower: false, group: 'jump', match: /aanloopsprong/i, hint: 'Height above your reach, in cm' },
  { k: 'shuttle_5105', max: true, label: '5-10-5 shuttle', unit: 's', lower: true, group: 'agility', match: /5-10-5/i, hint: 'Best time in seconds' },
  { k: 't_test', max: true, label: 'T-test', unit: 's', lower: true, group: 'agility', match: /^test: t-test/i, hint: 'Best time in seconds',
    how: 'Cones in a T: 9,1 m forward, 4,6 m to each side. Sprint forward and touch the middle cone, shuffle left and touch, shuffle right and touch, shuffle back to the middle, run backwards over the start. Two tries with 1–2 min rest, best time to 0,1 s. Invalid when a cone is not touched, the feet cross or the athlete turns.' },
  { k: 'hexagon', max: true, label: 'Hexagon test', unit: 's', lower: true, group: 'agility', hint: 'Best time in seconds',
    how: 'Tape a hexagon with sides of 0,6 m. Facing forward the whole time, jump with both feet over the front line and back to the middle, then clockwise over the other five lines. Three rounds without stopping. Three tries with 1–2 min rest, keep the best.' },
  { k: 'left_test', max: true, label: 'LEFT test', unit: 's', lower: true, group: 'agility', hint: 'Time in seconds',
    how: 'Two cones 9,14 m (10 yards) apart. From cone 1: sprint to cone 2, backpedal back, side shuffle there and back, carioca there and back, and finish with a sprint to cone 2.' },
  { k: 'zigzag', max: true, label: 'Zigzag run', unit: 's', lower: true, group: 'agility', hint: 'Time in seconds, e.g. 7,4',
    how: 'Five cones in a zigzag course of 3 m long and 4,85 m wide. Run it as fast as possible; a missed cone means a new try after rest. Time to 0,1 s.' },
  { k: 'shark_skill', label: 'Shark skill test', unit: 's', lower: true, group: 'agility', hint: 'Best time in seconds, with penalties',
    how: 'One leg in the middle of a 3 × 3 grid of 30 × 30 cm, hands on the hips. Hop to each square and back to the middle every time. Practise first, then twice per leg. Add 0,10 s for each fault: the other foot touches down, hands leave the hips, a wrong square, not back to the middle.' },
  { k: 'hyrox_half_1', max: true, label: 'Half Hyrox, stations 1-4', unit: 'time', lower: true, group: 'hyrox', match: /4× 1 km lopen \+ station 1 tot 4/i, hint: 'Total time, e.g. 32:15' },
  { k: 'hyrox_half_2', max: true, label: 'Half Hyrox, stations 5-8', unit: 'time', lower: true, group: 'hyrox', match: /4× 1 km lopen \+ station 5 tot 8/i, hint: 'Total time, e.g. 35:40' },
  { k: 'hyrox_full', max: true, label: 'Hyrox simulation', unit: 'time', lower: true, group: 'hyrox', match: /8× 1 km lopen \+ alle 8 stations/i, hint: 'Total time, e.g. 1:12:30' },
  { k: 'run_5k', max: true, label: '5 km run', unit: 'time', lower: true, group: 'run', hint: 'Time, e.g. 27:30' },
  { k: 'run_10k', max: true, label: '10 km run', unit: 'time', lower: true, group: 'run', hint: 'Time, e.g. 55:10' },
  { k: 'cooper', max: true, label: 'Cooper test (12 min)', unit: 'm', lower: false, group: 'cardio', hint: 'Metres in 12 minutes',
    how: 'After a good warm-up: run as far as possible in 12 minutes on a 400 m track or a treadmill, pacing well. Note the distance in metres.' },
  { k: 'ymca_hr', label: 'YMCA step test', unit: 'bpm', lower: true, group: 'cardio', hint: 'Heart rate 1 minute after, e.g. 112',
    how: 'Step on and off a 30 cm step for 3 minutes at 96 beats a minute on a metronome. Stop, stand still, and measure the heart rate exactly 1 minute after the end. A lower heart rate means a better recovery.' },
  { k: 'rockport_time', label: 'Rockport walk test: time', unit: 'time', lower: true, group: 'cardio', hint: 'Time for 1,61 km, e.g. 14:20',
    how: 'After a warm-up, walk 1 mile (1,61 km) as fast as they can control, on a treadmill. Walking only, no running. Note the time, and the heart rate at the finish as "Rockport walk test: heart rate". With weight, age and sex in the profile, Trainbord estimates the VO2max.' },
  { k: 'rockport_hr', label: 'Rockport walk test: heart rate', unit: 'bpm', lower: true, group: 'cardio', hint: 'Heart rate at 1,61 km, e.g. 140' },
  { k: 'plank', label: 'Prone bridge (plank, max)', unit: 'time', lower: false, group: 'stability', hint: 'Time held, e.g. 1:45',
    how: 'Forearms on the mat, elbows under the shoulders, feet a bit narrower than the hips. Lift the pelvis: head, shoulders, hips, knees and ankles in one line, back neutral. Hold until the position is no longer correct or they stop.' },
  { k: 'side_bridge_r', label: 'Side bridge, right', unit: 'time', lower: false, group: 'stability', hint: 'Time held, e.g. 1:10',
    how: 'Not with low back pain. On the right side, elbow under the shoulder, legs straight with the top foot in front. Lift the pelvis so shoulders, hips and feet are in one line, free hand on the lower shoulder. Hold as long as correct. Rest 2 minutes and test the left side. Right divided by left between 0,96 and 1,04 is balanced.' },
  { k: 'side_bridge_l', label: 'Side bridge, left', unit: 'time', lower: false, group: 'stability', hint: 'Time held, e.g. 1:05' },
  { k: 'davies', label: 'Davies test', unit: 'reps', lower: false, group: 'stability', hint: 'Touches in 15 seconds',
    how: 'Two pieces of tape 77 cm (36 inches) apart. Push-up position with a hand on each tape. Touch the other hand and put the hand back, alternating, as fast as possible for 15 seconds. Count the touches of both hands. Three tries, note the best.' },
  { k: 'push_ups', label: 'Push-ups (max)', unit: 'reps', lower: false, group: 'strength', hint: 'Good reps in one go',
    how: 'Push-up position, shoulders above the middle of the hands, body in one line, elbows at about 60° to the trunk. Lower until the chin or nose touches the floor (or the upper arm is below parallel), then stretch the arms fully. Count only correct reps in 1 minute, or until they stop.' },
  { k: 'bench_1rm', max: true, advanced: true, label: 'Bench press, 1RM', unit: 'kg', lower: false, group: 'strength', hint: 'Estimated 1RM in kg, e.g. 62,5',
    how: 'Advanced test. Warm up light for 8–10 reps, rest 1 minute. Add 5–10% and do 3–5 reps, rest 2 minutes. Repeat until failure falls between 2 and 10 reps (ideally 3–5), then estimate the 1RM from that set. Trainbord also shows it per kg body weight.' },
  { k: 'squat_1rm', max: true, advanced: true, label: 'Back squat, 1RM', unit: 'kg', lower: false, group: 'strength', hint: 'Estimated 1RM in kg, e.g. 90',
    how: 'Advanced test. Warm up light for 8–10 reps, rest 1 minute. Add 5–10% and do 3–5 reps, rest 2 minutes. Repeat until failure falls between 2 and 10 reps (ideally 3–5), then estimate the 1RM from that set. Trainbord also shows it per kg body weight.' },
  { k: 'arm_hang', label: 'Flexed arm hang', unit: 'time', lower: false, group: 'strength', hint: 'Time held, e.g. 0:35',
    how: 'Bar higher than standing height, overhand grip, chin above the bar without touching it, chest close to the bar. Help them into the position if needed. Time until the chin drops below the bar.' },
  { k: 'sebt_ant_r', label: 'Star excursion, right leg (anterior reach)', unit: 'cm', lower: false, group: 'balance', hint: 'Average of 3 reaches in cm',
    how: 'Tape a star of 8 lines, 45° apart. Stand on one leg in the middle, hands on the hips. Reach slowly as far as possible along each line with the free foot, just above the floor, without moving the standing foot. Three tries per direction, take the average. Note the forward reach per leg: a difference of 4 cm or more between left and right is a real difference.' },
  { k: 'sebt_ant_l', label: 'Star excursion, left leg (anterior reach)', unit: 'cm', lower: false, group: 'balance', hint: 'Average of 3 reaches in cm' },
  { k: 'bess', label: 'Balance error scoring system (BESS)', unit: 'errors', lower: true, group: 'balance', hint: 'Total errors, 0–60',
    how: 'Six positions of 20 seconds, eyes closed, hands on the hips: feet together, one leg, tandem; first on the floor, then on a foam pad. Count an error for: eyes open, a step or stumble, hands off the hips, hip bent more than 30°, toes or heels lifting, 5 seconds or more out of the position. At most 10 per position; add them up. More errors means less balance control.' },
];
/** The tests in their groups, in the order of the screening: cardio, stability, strength, balance, agility, jumps. */
export const TEST_GROUPS = (Object.keys(GROUP_LABEL) as Group[]).map((g) => ({ g, label: GROUP_LABEL[g], tests: TESTS.filter((t) => t.group === g) })).filter((x) => x.tests.length);
export const testByKey = (k: string) => TESTS.find((t) => t.k === k) ?? null;
/** The test a program exercise measures, if it is one. */
export const testFor = (exercise: string) => TESTS.find((t) => t.match?.test(exercise)) ?? null;

/** "1:12:30", "32:15", "45" (seconds) or "2,05" → a number in the test's unit; null when it is not a sensible value. */
export function parseResult(t: TestDef, text: string): number | null {
  const s = text.trim().replace(',', '.');
  if (!s) return null;
  let v: number;
  if (t.unit === 'time' && s.includes(':')) {
    const parts = s.split(':').map(Number);
    if (parts.some((x) => !Number.isFinite(x) || x < 0) || parts.length > 3 || parts.slice(1).some((x) => x >= 60)) return null;
    v = parts.reduce((a, x) => a * 60 + x, 0);
  } else v = Number(s);
  if (!Number.isFinite(v) || v <= 0 || v >= 100000) return null;
  return Math.round(v * 100) / 100;
}

const comma = (n: number, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d).replace('.', ',');
export function formatResult(t: TestDef, v: number): string {
  if (t.unit === 'time') {
    const r = Math.round(v), h = Math.floor(r / 3600), m = Math.floor((r % 3600) / 60), s = r % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  }
  return `${comma(v)} ${t.unit}`;
}

/** First against latest result: the change and whether it is better. */
export function compare(t: TestDef, results: { value: number; measured_on: string }[]) {
  if (results.length < 2) return null;
  const sorted = [...results].sort((a, b) => a.measured_on.localeCompare(b.measured_on));
  const first = sorted[0].value, last = sorted[sorted.length - 1].value;
  const pct = ((last - first) / first) * 100;
  const better = t.lower ? last < first : last > first;
  return { first, last, pct: Math.round(pct * 10) / 10, better, same: first === last };
}

// ── what a result means: only what the test itself or a fixed formula says, never a diagnosis ─────────────────────────

/** `sporter`: does the client train and compete in a sport (intake); null = not known, compared with non-athletes. */
export type Who = { sex?: string | null; age?: number | null; weightKg?: number | null; sporter?: boolean | null };
export type Insight = { k: string; text: string; vars?: Record<string, string | number>; flag?: 'ok' | 'watch' };
const latest = (rows: { value: number; measured_on: string }[]) => [...rows].sort((a, b) => b.measured_on.localeCompare(a.measured_on))[0] ?? null;

/** Cooper: VO2max (ml/kg/min) = (metres − 505) / 45. */
export const cooperVo2 = (m: number) => Math.round(((m - 505) / 45) * 10) / 10;

/** Rockport walk (Kline): from time (min), heart rate, weight (lb), age and sex; the syllabus corrects under 30 years. */
export function rockportVo2(seconds: number, hr: number, who: Who): number | null {
  if (!who.weightKg || !who.age || (who.sex !== 'male' && who.sex !== 'female')) return null;
  const lb = who.weightKg * 2.2046226218488, min = seconds / 60, m = who.sex === 'male' ? 1 : 0;
  let v = 132.853 - 0.0769 * lb - 0.3877 * who.age + 6.315 * m - 3.2649 * min - 0.1565 * hr;
  if (who.age < 30) v *= m ? 0.83 : 0.78;
  return v > 0 ? Math.round(v * 10) / 10 : null;
}

/** Flexed arm hang, 17+: percentile from the reference table (seconds). */
const HANG: Record<'male' | 'female', number[]> = {
  // P0, P5, P10 … P95 (21 values), then P100
  male: [0, 5, 8, 11, 15, 17, 20, 23, 26, 29, 30, 33, 35, 37, 39, 41, 45, 49, 56, 64, 116],
  female: [0, 0, 0, 1, 2, 2, 4, 5, 5, 6, 7, 10, 11, 12, 15, 18, 20, 24, 29, 37, 127],
};
export function hangPercentile(seconds: number, sex?: string | null): number | null {
  if (sex !== 'male' && sex !== 'female') return null;
  const t = HANG[sex];
  let p = 0;
  for (let i = 0; i < t.length; i++) if (seconds >= t[i]) p = i * 5;
  return Math.min(100, p);
}

/**
 * Prone bridge: percentiles of the time to fatigue (s) for non-athletes and athletes (rowers), from
 * "Norms for an isometric muscle endurance test" (Journal of Human Kinetics), as in the syllabus. P10 … P90.
 */
const PLANK: Record<'male' | 'female', Record<'sport' | 'none', number[]>> = {
  female: { none: [34, 47, 56, 62, 70, 79, 91, 103, 130], sport: [45, 59, 63, 74, 87, 97, 110, 162, 194] },
  male: { none: [49, 72, 83, 95, 103, 115, 125, 142, 189], sport: [74, 84, 94, 117, 125, 140, 157, 183, 228] },
};
/** Where a prone bridge time falls: below P10, between two percentiles, or above P90; null without a sex. */
export function plankBand(seconds: number, sex?: string | null, sporter?: boolean | null): { lo: number | null; hi: number | null } | null {
  if (sex !== 'male' && sex !== 'female') return null;
  const t = PLANK[sex][sporter ? 'sport' : 'none'];
  let i = 0;
  while (i < t.length && seconds >= t[i]) i++;
  return { lo: i === 0 ? null : i * 10, hi: i === t.length ? null : (i + 1) * 10 };
}
const GROUP_NAME = (sex: string, sporter?: boolean | null) =>
  `${sex === 'male' ? 'men' : 'women'} ${sporter ? 'who are athletes' : sporter === false ? 'who are not athletes' : 'who are not athletes (athlete or not is not filled in at the intake)'}`;

export function insights(byTest: Record<string, { value: number; measured_on: string }[]>, who: Who): Insight[] {
  const out: Insight[] = [];
  const last = (k: string) => latest(byTest[k] ?? []);
  const cooper = last('cooper');
  if (cooper && cooper.value > 505) out.push({ k: 'cooper', text: 'Cooper test: estimated VO2max {v} ml/kg/min.', vars: { v: String(cooperVo2(cooper.value)).replace('.', ',') } });
  const rt = last('rockport_time'), rh = last('rockport_hr');
  if (rt && rh && rt.measured_on === rh.measured_on) {
    const v = rockportVo2(rt.value, rh.value, who);
    out.push(v != null
      ? { k: 'rockport', text: 'Rockport walk test: estimated VO2max {v} ml/kg/min.', vars: { v: String(v).replace('.', ',') } }
      : { k: 'rockport', text: 'Rockport walk test: add weight, birth date and sex to the profile to estimate the VO2max.' });
  }
  const plank = last('plank');
  if (plank) {
    const b = plankBand(plank.value, who.sex, who.sporter);
    if (!b) out.push({ k: 'plank', text: 'Prone bridge: add the sex to the profile to compare with the reference table.' });
    else {
      const vars = { s: Math.round(plank.value), g: GROUP_NAME(who.sex!, who.sporter), lo: b.lo ?? 0, hi: b.hi ?? 0 };
      out.push(b.lo == null ? { k: 'plank', text: 'Prone bridge {s} s: below percentile 10 for {g}. A clear point to work on.', vars, flag: 'watch' }
        : b.hi == null ? { k: 'plank', text: 'Prone bridge {s} s: above percentile 90 for {g}.', vars, flag: 'ok' }
        : { k: 'plank', text: 'Prone bridge {s} s: between percentile {lo} and {hi} for {g}.', vars, flag: b.lo < 50 ? 'watch' : 'ok' });
    }
  }
  const r = last('side_bridge_r'), l = last('side_bridge_l');
  if (r && l && l.value > 0) {
    const ratio = Math.round((r.value / l.value) * 100) / 100, ok = ratio >= 0.96 && ratio <= 1.04;
    out.push({ k: 'side_bridge', text: ok ? 'Side bridge right/left {r}: balanced (0,96–1,04).' : ratio < 0.96 ? 'Side bridge right/left {r}: not balanced, the right side is weaker (balanced is 0,96–1,04). Train it a little more.' : 'Side bridge right/left {r}: not balanced, the left side is weaker (balanced is 0,96–1,04). Train it a little more.', vars: { r: String(ratio).replace('.', ',') }, flag: ok ? 'ok' : 'watch' });
  }
  const sr = last('sebt_ant_r'), sl = last('sebt_ant_l');
  if (sr && sl) {
    const d = Math.round(Math.abs(sr.value - sl.value) * 10) / 10;
    out.push({ k: 'sebt', text: d >= 4 ? 'Star excursion: {d} cm difference between the legs. From 4 cm it is a real difference.' : 'Star excursion: {d} cm difference between the legs, within a few centimetres.', vars: { d: String(d).replace('.', ',') }, flag: d >= 4 ? 'watch' : 'ok' });
  }
  for (const [k, name] of [['bench_1rm', 'Bench press'], ['squat_1rm', 'Back squat']] as const) {
    const x = last(k);
    if (x && who.weightKg) out.push({ k, text: '{n}: {v} kg per kg body weight.', vars: { n: name, v: String(Math.round((x.value / who.weightKg) * 100) / 100).replace('.', ',') } });
  }
  const hang = last('arm_hang');
  if (hang && (who.age ?? 18) >= 17) {
    const p = hangPercentile(hang.value, who.sex);
    if (p != null) out.push({ k: 'arm_hang', text: 'Flexed arm hang: around percentile {p} for their sex (17 years and older).', vars: { p } });
  }
  const zz = last('zigzag');
  if (zz) out.push({ k: 'zigzag', text: 'Zigzag run: reference average {pro} s for professional and {am} s for amateur athletes.', vars: { pro: '6,86', am: '7,67' } });
  return out;
}

// ── choosing the tests for one client ─────────────────────────────────────────────────────────────────────────────────
// Not every client does every test: the coach picks the tests that fit their goal and situation (syllabus 3.2:
// relevant, specific to the goal, practical, safe). Trainbord suggests a set; the coach changes it.

export type Focus = 'health' | 'strength' | 'endurance' | 'hyrox' | 'speed' | 'core' | 'fitness';
export const FOCUS_LABEL: Record<Focus, string> = {
  health: 'Fat loss and health', strength: 'Strength and muscle', endurance: 'Running and endurance', hyrox: 'Hyrox',
  speed: 'Team sport, speed and jumping', core: 'Core, mobility and balance', fitness: 'General fitness',
};
const SUGGEST: Record<Focus, string[]> = {
  health: ['plank', 'side_bridge_r', 'side_bridge_l', 'push_ups', 'ymca_hr'],
  strength: ['plank', 'side_bridge_r', 'side_bridge_l', 'push_ups', 'arm_hang', 'bench_1rm', 'squat_1rm'],
  endurance: ['sebt_ant_r', 'sebt_ant_l', 'plank', 'side_bridge_r', 'side_bridge_l', 'cooper'],
  hyrox: ['plank', 'push_ups', 'long_jump', 'cooper'],
  speed: ['sebt_ant_r', 'sebt_ant_l', 'plank', 'long_jump', 'vertical_jump', 't_test', 'sprint_10m'],
  core: ['bess', 'sebt_ant_r', 'sebt_ant_l', 'plank', 'side_bridge_r', 'side_bridge_l', 'davies'],
  fitness: ['plank', 'side_bridge_r', 'side_bridge_l', 'push_ups', 'ymca_hr'],
};
/** Instead of a maximal test, its safer counterpart. */
const SAFER: Record<string, string> = { cooper: 'ymca_hr', run_5k: 'ymca_hr', run_10k: 'ymca_hr', bench_1rm: 'push_ups', squat_1rm: '', sprint_10m: '', t_test: '', long_jump: '', vertical_jump: '' };

/** A first guess of the focus, from the sport in the profile and the goal in the coach's or client's own words. */
export function guessFocus(sport: string, goal: string): Focus {
  const g = goal.toLowerCase();
  if (/afval|afslank|gewicht|kilo|\bkg\b|lose|weight|fat|vet|maigr|poids|gezond|health|santé/.test(g)) return 'health';
  if (sport === 'hyrox' || /hyrox/.test(g)) return 'hyrox';
  if (['running', 'cycling', 'swimming', 'triathlon'].includes(sport) || /lop|run|marathon|km|fiets|cycl|zwem|swim|uithoud|endur/.test(g)) return 'endurance';
  if (sport === 'team_sport' || /sprint|snel|speed|spring|jump|voetbal|basket|volley|hockey/.test(g)) return 'speed';
  if (sport === 'strength' || /kracht|spier|strong|strength|muscle|force|muscl/.test(g)) return 'strength';
  if (/core|rug|back|mobil|stabil|evenwicht|balans|balance/.test(g)) return 'core';
  return 'fitness';
}

export type Situation = { level?: string | null; healthYes?: boolean; doctorOk?: boolean; age?: number | null };
/** Why a test does not fit this client now, or null. */
export function unsuitable(t: TestDef, who: Situation): string | null {
  if (t.max && who.healthYes && !who.doctorOk) return 'A maximal test: wait for the doctor\u2019s OK after a yes in the health check.';
  if (t.advanced && (!who.level || who.level === 'beginner')) return 'For clients with training experience: a beginner does a submaximal test.';
  if (t.max && (who.age ?? 0) >= 65) return 'A maximal test: from 65 a submaximal test is safer.';
  return null;
}

/** The suggested tests for a focus and situation, in the order to take them. */
export function suggestTests(focus: Focus, who: Situation): string[] {
  const out: string[] = [];
  for (const k of SUGGEST[focus]) {
    const t = testByKey(k);
    if (!t) continue;
    const pick = unsuitable(t, who) ? SAFER[k] : k;
    if (pick && !out.includes(pick) && !unsuitable(testByKey(pick)!, who)) out.push(pick);
  }
  return inTestOrder(out);
}

/**
 * The order to take them (syllabus 3.2): low intensity and skill first, strength before endurance, cardio last.
 * Balance, core stability, strength, agility, jumps, speed, then the long efforts.
 */
const ORDER: Group[] = ['balance', 'stability', 'strength', 'agility', 'jump', 'speed', 'cardio', 'run', 'hyrox'];
export function inTestOrder(keys: string[]): string[] {
  const rank = (k: string) => { const t = testByKey(k); return t?.group ? ORDER.indexOf(t.group) * 1000 + TESTS.indexOf(t) : 99999; };
  return [...new Set(keys)].sort((a, b) => rank(a) - rank(b));
}
