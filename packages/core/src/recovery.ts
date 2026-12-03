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
    id: 'rec-walk', title: 'Recovery walk or easy spin', kind: 'conditioning', minutes: 25, level: 'All levels', focus: 'Blood flow, easy legs', needs: 'Shoes or a bike',
    about: 'Actief herstel: zo rustig dat je makkelijk kan praten (zone 1).',
    exercises: [
      r('Rustig wandelen of fietsen', 1200, 'Zone 1: 50–60% van je maximale hartslag. Praten moet makkelijk gaan.'),
      r('Kuiten en heupen losmaken', 300, 'Kuitstretch tegen een muur, heupen zwaaien, 30 s per oefening.'),
    ],
  },
];
