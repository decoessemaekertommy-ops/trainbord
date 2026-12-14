// Training, recovery and food as one system: from the sessions of the last days, today's plan, how the person
// slept and feels, and the last follow-up review, a recovery status, a training hint and food for recovery.
// General guidelines for healthy adults, not a diet or medical advice: the wording says so, and no tip ever asks
// to eat less because someone recovers badly or rests. Allergies, conditions or a specific diet go to a dietitian.

export type Done = { day: string; minutes: number; kind: string; rpe: number | null; title: string };
export type DayLoad = 'rest' | 'light' | 'moderate' | 'hard';
export type Status = 'recovered' | 'recovering' | 'strained';

const HYROX = /hyrox/i;
/** Usual effort when no RPE was logged: an easy run is not a strength session is not a HYROX simulation. */
const DEFAULT_RPE: Record<string, number> = { mobility: 3, run: 5, conditioning: 7, hybrid: 7, strength: 6 };
const rpeOf = (s: Pick<Done, 'kind' | 'rpe' | 'title'>) => s.rpe ?? (HYROX.test(s.title) ? 7.5 : DEFAULT_RPE[s.kind] ?? 6);

/** Session load: minutes × RPE (the common "session RPE"). */
export const sessionLoad = (s: Done) => Math.max(0, s.minutes) * rpeOf(s);

/** The load of one day. A HYROX session of 30 minutes or more is never "light". */
export function dayLoad(sessions: Done[]): DayLoad {
  if (!sessions.length) return 'rest';
  const total = sessions.reduce((a, s) => a + sessionLoad(s), 0);
  const hyrox = sessions.some((s) => HYROX.test(s.title) && s.minutes >= 30);
  if (total >= 400 || sessions.some((s) => rpeOf(s) >= 8 && s.minutes >= 30)) return 'hard';
  if (total >= 180 || hyrox) return 'moderate';
  return 'light';
}

const shift = (day: string, n: number) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export type Feel = { sleep?: number | null; energy?: number | null; soreness?: number | null; stress?: number | null };   // 1–5
export type Input = {
  today: string; done: Done[];
  planned?: { kind: string; title: string; minutes: number | null } | null;
  readiness?: number | null;            // 0–100 from the watch or the daily check
  feel?: Feel | null;                   // the last check-in
  review?: { tired: boolean; reasons: string[] } | null;   // the last follow-up review
  water?: { ml: number; goal: number | null } | null;
  weightKg?: number | null;
};
export type Plan = {
  status: Status; title: string; reasons: string[];
  load: { today: DayLoad; yesterday: DayLoad; week: number; hardInRow: number; sessions7: number };
  training: string | null;
  food: { title: string; tips: string[] };
  water: string;
};

/** Hard days in a row, ending today or yesterday. */
export function hardInRow(done: Done[], today: string): number {
  const by = (d: string) => dayLoad(done.filter((s) => s.day === d));
  let d = by(today) === 'hard' ? today : shift(today, -1), n = 0;
  while (by(d) === 'hard' && n < 14) { n++; d = shift(d, -1); }
  return n;
}

export function recoveryPlan(x: Input): Plan {
  const on = (d: string) => x.done.filter((s) => s.day === d);
  const today = dayLoad(on(x.today)), yesterday = dayLoad(on(shift(x.today, -1)));
  const week7 = x.done.filter((s) => s.day > shift(x.today, -7) && s.day <= x.today);
  const week = Math.round(week7.reduce((a, s) => a + sessionLoad(s), 0));
  const row = hardInRow(x.done, x.today);
  const f = x.feel ?? {};
  const reasons: string[] = [];
  if (row >= 3) reasons.push(`${row} hard days in a row`);
  if (x.readiness != null && x.readiness < 45) reasons.push('low readiness score');
  if ((f.soreness ?? 0) >= 4) reasons.push('very sore');
  if (f.sleep != null && f.sleep <= 2) reasons.push('poor sleep');
  if (f.energy != null && f.energy <= 2) reasons.push('low energy');
  if (x.review?.tired) reasons.push(...x.review.reasons.map((r) => `${r} at the last review`));
  const strained = row >= 3 || (x.readiness != null && x.readiness < 45) || ((f.soreness ?? 0) >= 4 && yesterday === 'hard') || reasons.length >= 3;
  const recovering = !strained && (today === 'hard' || yesterday === 'hard' || reasons.length > 0 || (x.readiness != null && x.readiness < 70));
  const status: Status = strained ? 'strained' : recovering ? 'recovering' : 'recovered';
  const title = status === 'strained' ? 'Your body asks for recovery' : status === 'recovering' ? 'Recovering from recent training' : 'Recovered and ready';

  // training hint
  const plannedHard = !!x.planned && (HYROX.test(x.planned.title) || ['conditioning', 'hybrid'].includes(x.planned.kind) || (x.planned.minutes ?? 0) >= 75);
  let training: string | null = null;
  if (status === 'strained') training = x.planned ? `Today "${x.planned.title}" is planned. Make it lighter (fewer sets, lower intensity) or swap it for a recovery routine, and tell your coach.` : 'Plan a rest day or a recovery routine before the next hard session.';
  else if (row === 2) training = 'Two hard days in a row: make the next one easy or a rest day.';
  else if (status === 'recovering' && plannedHard) training = `"${x.planned!.title}" is hard: warm up well and keep the hardest parts under control.`;

  // food for recovery: by what was done today or yesterday, and what is planned
  const tips: string[] = [];
  const recent = [...on(x.today), ...on(shift(x.today, -1))];
  const hardHyrox = recent.some((s) => HYROX.test(s.title) && s.minutes >= 30);
  const hardCardio = recent.some((s) => ['conditioning', 'hybrid', 'run'].includes(s.kind) && sessionLoad(s) >= 300);
  const strength = recent.some((s) => s.kind === 'strength');
  const proteinMeal = x.weightKg ? `about ${Math.round((x.weightKg * 0.3) / 5) * 5} g` : '20–40 g';
  let foodTitle: string;
  if (today === 'rest' && yesterday === 'rest') {
    foodTitle = 'Rest day: eat normally';
    tips.push('Your muscles rebuild on rest days. Eat your normal meals: there is no need to eat less because you do not train.');
    tips.push('Protein in every meal (meat, fish, eggs, dairy, tofu, legumes) supports that repair.');
  } else if (hardHyrox) {
    foodTitle = 'After HYROX: refill and repair';
    tips.push(`A meal with carbohydrates and protein within about 2 hours: rice, pasta, potatoes or bread with ${proteinMeal} of protein.`);
    tips.push('Running plus stations empties your energy stores: be generous with carbohydrates today and at the next meals.');
  } else if (hardCardio) {
    foodTitle = 'After hard conditioning: refill';
    tips.push('Carbohydrates refill the energy you used: include rice, pasta, potatoes, bread, oats or fruit in the next meals.');
    tips.push(`Add ${proteinMeal} of protein to the meal after training.`);
  } else if (strength) {
    foodTitle = 'After strength: protein for repair';
    tips.push(`${proteinMeal} of protein in the meal after training, and protein spread over 3 to 5 meals a day.`);
    tips.push('Carbohydrates around training help you train hard again next time.');
  } else {
    foodTitle = 'Balanced meals for steady recovery';
    tips.push('Each meal: a source of protein, vegetables or fruit, and a source of carbohydrates.');
  }
  if (x.planned && today !== 'hard') tips.push(plannedHard ? 'Hard session today: a meal with carbohydrates 2–3 hours before, or a light snack (banana, yoghurt, bread) 1 hour before.' : 'Training today: eat a normal meal 2–3 hours before or a small snack an hour before.');
  if (status !== 'recovered') tips.push('Recovering badly is a reason to eat enough, not less. Sleep and regular meals do more than any supplement.');

  // water
  const sweaty = recent.some((s) => s.minutes >= 60 || HYROX.test(s.title) || ['conditioning', 'hybrid', 'run'].includes(s.kind));
  const long = recent.some((s) => s.minutes >= 90);
  let water = sweaty ? 'Drink to thirst and about half a litre extra per hour of sweaty training.' : 'Drink to thirst; pale yellow urine is a good sign.';
  if (long) water += ' After 90 minutes or more of sweating, salt in your meal or a sports drink replaces what you lost.';
  if (x.water?.goal) {
    const left = x.water.goal - x.water.ml;
    water = left > 0 ? `${(x.water.ml / 1000).toFixed(1).replace('.', ',')} of ${(x.water.goal / 1000).toFixed(1).replace('.', ',')} litres so far today. ${water}` : `Water goal reached today. ${water}`;
  }

  return { status, title, reasons, load: { today, yesterday, week, hardInRow: row, sessions7: week7.length }, training, food: { title: foodTitle, tips }, water };
}

export const GENERAL_NOTE = 'General guidelines for healthy adults, not personal dietary advice. With a medical condition, allergy or a specific diet, ask a dietitian or doctor.';
