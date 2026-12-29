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

// The order of the front page, and the shelves inside a category: from the first step to the hardest, like with like.
export const GROUPS: { label: string; keys: string[] }[] = [
  { label: 'Stronger and fitter', keys: ['strength', 'muscle', 'fit'] },
  { label: 'Running and endurance', keys: ['running', 'triathlon', 'endurance', 'hyrox'] },
  { label: 'Supple and good posture', keys: ['mobility', 'posture'] },
  { label: 'For your sport', keys: ['sport'] },
];
type Shelf = { label: string; has: string[] };   // has: how the titles start, in the order they stand on the shelf
const SHELVES: Record<string, Shelf[]> = {
  strength: [
    { label: 'To begin with', has: ['Kracht voor beginners', 'Full body', 'Kracht en balans voor 50-plussers'] },
    { label: 'Getting stronger', has: ['Sterker worden', 'Upper/lower', 'Powerbuilding', 'Kracht 5×', 'Kracht 6×'] },
    { label: 'At home or with little equipment', has: ['Kracht thuis', 'Calisthenics', 'Kettlebell'] },
    { label: 'Strength next to running', has: ['Kracht voor lopers', 'Hybride'] },
  ],
  muscle: [
    { label: 'Whole body', has: ['Spieropbouw full body', 'Spieropbouw (hypertrofie)', 'Push / pull / legs', 'Athletic build'] },
    { label: 'Upper body', has: ['Spieropbouw bovenlichaam'] },
    { label: 'Glutes and legs', has: ['Billen en benen thuis', 'Billen en benen'] },
  ],
  fit: [
    { label: 'Losing weight and getting fit', has: ['Fit in 2×', 'Afvallen en fit', 'Afvallen intensief', 'Vetverlies en conditie'] },
    { label: 'Bootcamp and functional', has: ['Bootcamp', 'Functional fitness'] },
    { label: 'Boxing', has: ['Boksfit', 'Boksconditie', 'Boksen + kracht'] },
  ],
  running: [
    { label: 'To begin with', has: ['Beginnen met lopen'] },
    { label: '5 km', has: ['5 km in', '5 km sneller'] },
    { label: '10 km', has: ['10 km in', '10 km sneller'] },
    { label: 'Half marathon', has: ['Halve marathon'] },
    { label: 'Marathon', has: ['Marathon'] },
    { label: 'Hills and trail', has: ['Sneller lopen met heuvels', 'Trailrunning'] },
  ],
  triathlon: [{ label: 'From short to long', has: ['Sprinttriatlon', 'Olympische', 'Halve triatlon', 'Hele triatlon'] }],
  endurance: [
    { label: 'Cycling', has: ['Fietsconditie', 'Sneller fietsen', 'Wielrennen', 'Cyclo'] },
    { label: 'Swimming', has: ['Beter borstcrawl', 'Zwemconditie', 'Zwemmen gevorderd', 'Zwemmen voor triatlon', 'Zwemmen competitie'] },
  ],
  mobility: [
    { label: 'Core and back', has: ['Gezonde rug', 'Core thuis', 'Core en rug', 'Core en mobiliteit'] },
    { label: 'More supple', has: ['Dagelijks stretchen', 'Stretching voor beginners', 'Mobiliteit en stretching', 'Soepele heupen', 'Diepe flexibiliteit'] },
    { label: 'Next to your sport', has: ['Stretching na krachttraining', 'Stretching voor lopers', 'Yoga voor sporters'] },
  ],
  sport: [
    { label: 'Team sport, through the season', has: ['Off-season', 'Pre-season', 'In-season'] },
    { label: 'Faster, higher, more agile', has: ['Sneller sprinten', 'Sneller en explosiever', 'Hoger springen', 'Wendbaarheid'] },
  ],
};
const easiest = (f: Family<FamilyPlan>) => Math.min(9, ...f.plans.map((p) => p.level ?? 9));
/** The programs of a category on their shelves. What fits nowhere comes last, easy ones first. No label: there is only one shelf. */
export function shelves<P extends FamilyPlan>(cat: string, list: Family<P>[]): { label: string; items: Family<P>[] }[] {
  const def = SHELVES[cat] ?? [], left = new Set(list), out: { label: string; items: Family<P>[] }[] = [];
  // the longest start wins: "Billen en benen thuis" is not "Billen en benen"
  const place = (f: Family<P>) => { let best: [number, number, number] | null = null; def.forEach((s, i) => s.has.forEach((h, j) => { if (f.main.title.toLowerCase().startsWith(h.toLowerCase()) && (!best || h.length > best[2])) best = [i, j, h.length]; })); return best as [number, number, number] | null; };
  const at = new Map(list.map((f) => [f, place(f)]));
  def.forEach((s, i) => {
    const items = list.filter((f) => at.get(f)?.[0] === i).sort((a, b) => at.get(a)![1] - at.get(b)![1] || easiest(a) - easiest(b));
    items.forEach((f) => left.delete(f));
    if (items.length) out.push({ label: s.label, items });
  });
  const rest = [...left].sort((a, b) => easiest(a) - easiest(b) || a.key.localeCompare(b.key, 'nl', { numeric: true }));
  if (rest.length) out.push({ label: out.length ? 'Other' : '', items: rest });
  if (out.length === 1 && cat !== 'triathlon') out[0].label = '';
  return out;
}
