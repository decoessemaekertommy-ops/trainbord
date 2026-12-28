// The ready-made programs, brought together: "10 km sneller" with 3, 4 or 5 days a week is one program with a setting, not three.
// And a category for each, so somebody first chooses what they want to do.

export type FamilyPlan = { id: string; title: string; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null };
export type Category = { key: string; label: string; goals: string[]; photo: string; generators?: ('program' | 'run' | 'tri' | 'hyroxplan' | 'combo' | 'bike' | 'swim' | 'mobility')[] };
export const CATEGORIES: Category[] = [
  { key: 'strength', label: 'Strength', goals: ['strength'], photo: 'strength', generators: ['program'] },
  { key: 'muscle', label: 'Muscle & athletic build', goals: ['muscle', 'athletic'], photo: 'muscle', generators: ['program'] },
  { key: 'fit', label: 'Lose weight & get fit', goals: ['fat_loss', 'boxing'], photo: 'fat_loss', generators: ['program'] },
  { key: 'running', label: 'Running', goals: ['running'], photo: 'running', generators: ['run', 'combo'] },
  { key: 'hyrox', label: 'Hyrox', goals: ['hyrox'], photo: 'hyrox', generators: ['hyroxplan'] },
  { key: 'triathlon', label: 'Triathlon', goals: ['triathlon'], photo: 'triathlon', generators: ['tri'] },
  { key: 'endurance', label: 'Cycling & swimming', goals: ['cycling', 'swimming'], photo: 'swimming', generators: ['bike', 'swim'] },
  { key: 'mobility', label: 'Mobility, core & stretching', goals: ['core_mobility', 'stretching'], photo: 'stretching', generators: ['mobility'] },
  { key: 'posture', label: 'Posture', goals: ['posture'], photo: 'posture' },
  { key: 'sport', label: 'Team sport & speed', goals: ['team_sport', 'speed'], photo: 'team_sport' },
];
export const categoryOf = (goal: string): Category | undefined => CATEGORIES.find((c) => c.goals.includes(goal));

/** The title without the number of days a week, in any of the three languages: "Marathon (4× per week)" → "Marathon". */
export const bareTitle = (t: string) => t.replace(/\s*\(\d× (?:per week|a week|par semaine)\)\s*$/i, '').replace(/^(Full body|Upper\/lower) \d× (?:per week|a week|par semaine)$/i, '$1');
/** Programs with the same key are one program with a different number of days. */
export const familyKey = (p: { title: string; goal: string }) => (p.goal === 'hyrox' && /^hyrox/i.test(p.title) && !/op maat/i.test(p.title) ? 'hyrox|Hyrox' : `${p.goal}|${bareTitle(p.title)}`);

export type Family<P extends FamilyPlan> = { key: string; goal: string; plans: P[]; main: P };   // plans: fewest days first; main: the one to open first
export function families<P extends FamilyPlan>(plans: P[], days = 3): Family<P>[] {
  const by = new Map<string, P[]>();
  for (const p of plans) { const k = familyKey(p); by.set(k, [...(by.get(k) ?? []), p]); }
  return [...by].map(([key, list]) => {
    const sorted = [...list].sort((a, b) => a.sessions_per_week - b.sessions_per_week || (a.level ?? 9) - (b.level ?? 9));
    // the one closest to the wanted days; the lighter one when it is a tie
    const main = [...sorted].sort((a, b) => Math.abs(a.sessions_per_week - days) - Math.abs(b.sessions_per_week - days))[0];
    return { key, goal: list[0].goal, plans: sorted, main };
  });
}
export const familyTitle = (f: { key: string; main: { title: string } }, translated: string) => (f.key === 'hyrox|Hyrox' ? 'Hyrox' : bareTitle(translated));
