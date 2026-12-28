// Recovery: the daily check ("how do you feel today?"), the advice it leads to, the training load of the
// last days and short recovery routines. The advice is training advice, not a diagnosis: pain sends the athlete
// to their coach or a doctor.

import type { HomeWorkout } from './home-workouts.ts';

export type Readiness = {
  sleep_hours: number | null; sleep_quality: number | null; energy: number | null; soreness: number | null; stress: number | null;
};

/** 0–100. Sleep, energy, soreness and stress (1–5 scales; soreness and stress count the other way). Null when nothing is filled in. */
export function readinessScore(r: Readiness): number | null {
  const parts: number[] = [];
  const up = (v: number | null) => (v == null ? null : (v - 1) / 4);          // 1 → 0, 5 → 1
  const down = (v: number | null) => (v == null ? null : (5 - v) / 4);        // 1 → 1, 5 → 0
  for (const p of [up(r.sleep_quality), up(r.energy), down(r.soreness), down(r.stress)]) if (p != null) parts.push(p);
  if (r.sleep_hours != null) parts.push(Math.max(0, Math.min(1, (r.sleep_hours - 4) / 4)));   // 4 h → 0, 8 h or more → 1
  if (!parts.length) return null;
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

export type Advice = { level: 'go' | 'steady' | 'easy'; title: string; tips: string[] };

/** What the athlete does with today's training, from their score and answers. */
export function advice(r: Readiness): Advice | null {
  const score = readinessScore(r);
  if (score == null) return null;
  const tips: string[] = [];
  if (r.sleep_hours != null && r.sleep_hours < 6) tips.push('Short night: keep the intensity a notch lower and aim for bed 30 minutes earlier tonight.');
  if (r.soreness != null && r.soreness >= 4) tips.push('Very sore: choose mobility or easy cardio, and give the sore muscles a day before loading them heavy again.');
  if (r.stress != null && r.stress >= 4) tips.push('A lot of stress: an easy session or a walk helps more than an all-out workout today.');
  if (r.energy != null && r.energy <= 2) tips.push('Low energy: eat something with carbohydrates 1–2 hours before training and drink enough.');
  tips.push('Pain that is sharp, gets worse while training or stays after a few days is not normal soreness: stop and tell your coach or see a doctor.');
  if (score >= 70) return { level: 'go', title: 'Ready to train. Go for it as planned.', tips };
  if (score >= 45) return { level: 'steady', title: 'Train, but keep the hard parts under control.', tips };
  return { level: 'easy', title: 'Take it easy today: an easy session or a recovery routine instead of the hard work.', tips };
}

/** One day from the watch (Apple Health or Health Connect). */
export type WatchDay = { day: string; sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null };
export type WatchReadiness = {
  score: number;
  /** what the score is made of, for the athlete: 0 (bad) to 1 (good) per part, and a short reason */
  parts: { key: 'sleep' | 'hrv' | 'rhr'; value: number; text: string }[];
  /** days of watch data still needed before HRV and resting heart rate count (they need the athlete's own normal) */
  baselineDaysLeft: number;
  advice: Advice;
};

const median = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const BASELINE_MIN = 5;   // days of history before HRV and resting heart rate count

/**
 * Today's readiness from the watch alone, no questions: last night's sleep, and today's HRV and resting heart rate
 * compared with the athlete's own normal (the median of up to 28 earlier days). HRV 20% under normal or a resting
 * heart rate 7 beats above it counts as fully bad. Null when there is nothing from the watch for today.
 */
export function watchReadiness(today: WatchDay | null, history: WatchDay[]): WatchReadiness | null {
  if (!today) return null;
  const before = history.filter((h) => h.day < today.day).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 28);
  const parts: WatchReadiness['parts'] = [];
  const weights: number[] = [];
  if (today.sleep_minutes) {
    const h = today.sleep_minutes / 60;
    parts.push({ key: 'sleep', value: clamp01((h - 5) / 3), text: h >= 7.5 ? 'You slept well.' : h >= 6 ? 'A bit short on sleep.' : 'Short night.' });
    weights.push(1);
  }
  const hrvs = before.map((h) => h.hrv_ms).filter((x): x is number => !!x);
  if (today.hrv_ms && hrvs.length >= BASELINE_MIN) {
    const ratio = today.hrv_ms / median(hrvs);
    parts.push({ key: 'hrv', value: clamp01((ratio - 0.8) / 0.2), text: ratio >= 0.97 ? 'HRV is normal for you.' : ratio >= 0.88 ? 'HRV is a bit lower than normal.' : 'HRV is clearly lower than normal: your body is still recovering.' });
    weights.push(1.5);
  }
  const rhrs = before.map((h) => h.resting_hr).filter((x): x is number => !!x);
  if (today.resting_hr && rhrs.length >= BASELINE_MIN) {
    const diff = today.resting_hr - median(rhrs);
    parts.push({ key: 'rhr', value: clamp01(1 - diff / 7), text: diff <= 2 ? 'Resting heart rate is normal for you.' : diff <= 5 ? 'Resting heart rate is a bit higher than normal.' : 'Resting heart rate is clearly higher than normal: tired, stressed or getting ill?' });
    weights.push(1);
  }
  if (!parts.length) return null;
  const score = Math.round((parts.reduce((a, p, i) => a + p.value * weights[i], 0) / weights.reduce((a, b) => a + b, 0)) * 100);
  const tips: string[] = [];
  const sleep = parts.find((p) => p.key === 'sleep'), hrv = parts.find((p) => p.key === 'hrv'), rhr = parts.find((p) => p.key === 'rhr');
  if (sleep && sleep.value < 0.5) tips.push('Short night: keep the intensity a notch lower and aim for bed 30 minutes earlier tonight.');
  if (hrv && hrv.value < 0.5) tips.push('Your HRV is down: a sign your body is busy recovering from training, stress or a cold coming on. Easy training helps more than hard training today.');
  if (rhr && rhr.value < 0.5) tips.push('A higher resting heart rate than normal often comes before a cold. Feeling ill? Skip training today.');
  tips.push('The score is a guide, not a rule: if you feel great, you can train; if you feel bad despite a good score, listen to your body.');
  const adv: Advice = score >= 70 ? { level: 'go', title: 'Ready to train. Go for it as planned.', tips }
    : score >= 45 ? { level: 'steady', title: 'Train, but keep the hard parts under control.', tips }
    : { level: 'easy', title: 'Take it easy today: an easy session or a recovery routine instead of the hard work.', tips };
  return { score, parts, baselineDaysLeft: Math.max(0, BASELINE_MIN - Math.max(hrvs.length, rhrs.length)), advice: adv };
}

export type Done = { day: string; minutes: number };   // day: yyyy-mm-dd (local)

/** Sessions and minutes of the last 7 days, and how many days in a row the athlete trained (up to today). */
export function load(done: Done[], today: string): { sessions: number; minutes: number; streak: number } {
  const day = (iso: string, back: number) => { const d = new Date(`${iso}T12:00`); d.setDate(d.getDate() - back); return d.toISOString().slice(0, 10); };
  const week = new Set(Array.from({ length: 7 }, (_, i) => day(today, i)));
  const recent = done.filter((x) => week.has(x.day));
  const days = new Set(done.map((x) => x.day));
  let streak = 0;
  // today without training does not break the streak yet: count from yesterday then
  for (let i = days.has(today) ? 0 : 1; days.has(day(today, i)); i++) streak++;
  return { sessions: recent.length, minutes: recent.reduce((a, x) => a + x.minutes, 0), streak };
}

const r = (name: string, s: number, notes: string) => ({ name, target: { duration_s: s }, notes });

/** Short routines for a recovery day or the evening. Started like a home workout (the athlete's own training). */
export const RECOVERY_ROUTINES: HomeWorkout[] = [
  {
    id: 'rec-foam', title: 'Foam rolling', kind: 'mobility', minutes: 9, level: 'All levels', focus: 'Legs and back', needs: 'Foam roller',
    about: 'Na een zware training of op een rustdag: rustig rollen, nooit op gewrichten of pijnlijke plekken.',
    exercises: [
      r('Kuiten', 90, '45 s per been. Langzaam rollen, blijf 10 s op een stijve plek.'),
      r('Hamstrings', 90, '45 s per been, been licht naar binnen en naar buiten draaien.'),
      r('Quadriceps', 90, '45 s per been, op je buik op de roller.'),
      r('Bilspieren', 90, '45 s per kant, enkel op de andere knie.'),
      r('Bovenrug', 90, 'Handen achter je hoofd, rol van onder de schouderbladen tot halverwege de rug. Niet op de onderrug.'),
      r('Rustig ademen', 60, 'Op je rug, 4 s in, 6 s uit.'),
    ],
  },
  {
    id: 'rec-mobility', title: 'Mobility flow', kind: 'mobility', minutes: 9, level: 'All levels', focus: 'Hips, back and shoulders', needs: 'No equipment',
    about: 'Soepel bewegen na het zitten of op een rustdag. Rustig, zonder te forceren.',
    exercises: [
      r('Cat-cow', 60, 'Op handen en knieën: rug bol en hol, mee met je ademhaling.'),
      r('World\'s greatest stretch', 120, '5 per kant: grote uitvalspas, elleboog naar de voet, dan arm naar het plafond draaien.'),
      r('90/90 heupen', 120, 'Zittend, beide knieën 90°, langzaam van kant wisselen.'),
      r('Thread the needle', 90, '45 s per kant: op handen en knieën, arm onder je door schuiven en de bovenrug draaien.'),
      r('Deep squat hold', 90, '3× 30 s in een diepe squat, hielen op de grond, ellebogen tegen de knieën.'),
      r('Child\'s pose', 60, 'Billen naar de hielen, armen ver voor je, rustig ademen.'),
    ],
  },
  {
    id: 'rec-evening', title: 'Evening stretch', kind: 'mobility', minutes: 8, level: 'All levels', focus: 'Whole body, before bed', needs: 'No equipment',
    about: 'Rustig afbouwen voor het slapengaan, helpt om beter in te slapen.',
    exercises: [
      r('Liggende hamstring-stretch', 60, '30 s per been, met een handdoek rond je voet.'),
      r('Liggende bilstretch (figuur 4)', 60, '30 s per kant.'),
      r('Liggende twist', 60, '30 s per kant, schouders op de grond.'),
      r('Borst openen tegen de muur', 60, '30 s per kant.'),
      r('Benen tegen de muur', 120, 'Op je rug, benen omhoog tegen de muur, ogen dicht.'),
      r('Ademhaling 4-7-8', 120, '4 s in door de neus, 7 s vasthouden, 8 s uit door de mond.'),
    ],
  },
  {
    id: 'rec-hyrox', title: 'HYROX recovery stretch', kind: 'mobility', minutes: 11, level: 'All levels', focus: 'Calves, hips, legs and upper back', needs: 'No equipment, a wall',
    about: 'De dag na een HYROX-training of -wedstrijd: lopen, sled, lunges en wall balls belasten vooral kuiten, heupen, bovenbenen en bovenrug.',
    exercises: [
      r('Kuitstretch tegen de muur', 120, 'Kuiten · 2 × 30 s per been: eerst been gestrekt, dan knie licht gebogen (diepe kuitspier).'),
      r('Heupbuigerstretch in halfknielend', 120, 'Heupbuigers · 2 × 30 s per kant, bil aanspannen, heup naar voren.'),
      r('Quadricepsstretch staand', 90, 'Quadriceps · 45 s per been, knieën naast elkaar.'),
      r('Hamstringstretch met voet op verhoging', 90, 'Hamstrings · 45 s per been, rug recht.'),
      r('Figuur 4 liggend', 90, 'Bilspieren · 45 s per kant.'),
      r('Lat-stretch tegen de muur', 90, 'Rug en lats · 45 s per kant, heup naar achter duwen.'),
      r('Rustig ademen', 60, 'Op je rug, 4 s in, 6 s uit.'),
    ],
  },
  {
    id: 'rec-strength', title: 'After a strength day', kind: 'mobility', minutes: 9, level: 'All levels', focus: 'Hips, back, chest and shoulders', needs: 'No equipment',
    about: 'Op de dag na zware kracht: bewegen zonder belasting en de grote spiergroepen rustig rekken.',
    exercises: [
      r('Cat-cow', 60, 'Rug · 10 trage herhalingen, mee met je ademhaling.'),
      r('World\'s greatest stretch', 120, 'Heupen en bovenrug · 5 per kant.'),
      r('Bilstretch zittend', 90, 'Bilspieren · 45 s per kant.'),
      r('Hamstringstretch liggend', 90, 'Hamstrings · 45 s per been, met een handdoek rond je voet.'),
      r('Borst openen tegen de muur', 90, 'Borst en schouders · 45 s per kant.'),
      r('Child\'s pose', 60, 'Onderrug en lats · 60 s, armen ver voor je.'),
    ],
  },
  {
    id: 'rec-walk', title: 'Recovery walk or easy spin', kind: 'conditioning', minutes: 25, level: 'All levels', focus: 'Blood flow, easy legs', needs: 'Shoes or a bike',
    about: 'Actief herstel: zo rustig dat je makkelijk kan praten (zone 1).',
    exercises: [
      r('Rustig wandelen of fietsen', 1200, 'Zone 1: 50–60% van je maximale hartslag. Praten moet makkelijk gaan.'),
      r('Kuiten en heupen losmaken', 300, 'Kuitstretch tegen een muur, heupen zwaaien, 30 s per oefening.'),
    ],
  },
];

const WHY = { sleep: 'Short night.', hrv: 'Your HRV is low.', rhr: 'Your resting heart rate is high.' };
/** When Bella speaks up before a training. 'rest': HRV or resting heart rate say the body is still busy, or six days in a row were
 *  trained. 'light': a short night alone; that asks for an easier training, not for a day off. Null: nothing to say. */
export function restAdvice(r: WatchReadiness | null, streak: number): { kind: 'rest' | 'light'; why: string[] } | null {
  const low = (r?.parts ?? []).filter((p) => p.value < 0.5);
  if (r && r.score < 45) return { kind: low.some((p) => p.key !== 'sleep') ? 'rest' : 'light', why: low.map((p) => WHY[p.key]) };
  return streak >= 6 ? { kind: 'rest', why: ['You trained {n} days in a row.'] } : null;
}
