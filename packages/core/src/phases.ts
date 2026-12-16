// The five training phases of the OPT model (NASM), as the personal trainer course teaches them: a program is built
// in blocks of about four weeks, each with its own reps, sets, tempo, intensity and rest. Most clients only need
// phase 1 and 2; hypertrophy, maximal strength and power are for a smaller group with that goal.

export type Phase = 1 | 2 | 3 | 4 | 5;
export type PhaseRules = {
  name: string;          // English key; translated in the app
  focus: string;         // one line on what the phase is for
  reps: [number, number];
  sets: [number, number];
  tempo: string;         // eccentric/pause/concentric, X = explosive
  intensity: string;     // % of 1RM
  rest: [number, number]; // seconds
  rpe: number;           // the effort that fits the intensity, for the app's RPE field
};

export const PHASES: Record<Phase, PhaseRules> = {
  1: { name: 'Stabilisation endurance', focus: 'Correct compensations, posture, balance, joint stability and muscular endurance.', reps: [12, 20], sets: [1, 3], tempo: '4/2/1', intensity: '50–70%', rest: [0, 90], rpe: 6 },
  2: { name: 'Strength endurance', focus: 'General strength and work capacity: a strength exercise in a superset with a stability one.', reps: [8, 12], sets: [2, 4], tempo: '2/0/2', intensity: '70–80%', rest: [0, 60], rpe: 7 },
  3: { name: 'Hypertrophy', focus: 'More muscle mass.', reps: [6, 12], sets: [3, 5], tempo: '2/0/2', intensity: '75–85%', rest: [0, 60], rpe: 8 },
  4: { name: 'Maximal strength', focus: 'As much force as possible: recruit as many motor units as possible.', reps: [1, 5], sets: [4, 6], tempo: 'X/X/X', intensity: '85–100%', rest: [180, 300], rpe: 8.5 },
  5: { name: 'Power', focus: 'Produce force fast: a heavy exercise in a superset with an explosive one.', reps: [1, 5], sets: [3, 5], tempo: 'X/X/X', intensity: '85–100% / 30–45%', rest: [60, 120], rpe: 8 },
};

export const PHASE_SHORT: Record<Phase, string> = { 1: 'Stabilisation', 2: 'Strength endurance', 3: 'Hypertrophy', 4: 'Maximal strength', 5: 'Power' };

/** Weeks with the same phase put together: [{ phase: 1, from: 1, to: 4 }, { phase: 2, from: 5, to: 8 }]. */
export function phaseBlocks(weeks: { week: number; phase: number | null }[]): { phase: Phase; from: number; to: number }[] {
  const out: { phase: Phase; from: number; to: number }[] = [];
  for (const w of [...weeks].filter((x) => x.phase).sort((a, b) => a.week - b.week)) {
    const last = out[out.length - 1];
    if (last && last.phase === w.phase && last.to === w.week - 1) last.to = w.week;
    else out.push({ phase: w.phase as Phase, from: w.week, to: w.week });
  }
  return out;
}

/** The reps, sets and tempo of a phase as one short line: "12–20 reps · 1–3 sets · tempo 4/2/1 · rest up to 90 s". */
export function phaseLine(p: Phase): string {
  const r = PHASES[p];
  const rest = r.rest[0] ? `rest ${r.rest[0] / 60}–${r.rest[1] / 60} min` : `rest up to ${r.rest[1]} s`;
  return `${r.reps[0]}–${r.reps[1]} reps · ${r.sets[0]}–${r.sets[1]} sets · tempo ${r.tempo} · ${r.intensity} · ${rest}`;
}
