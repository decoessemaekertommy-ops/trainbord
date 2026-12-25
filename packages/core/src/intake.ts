// Intake for a new athlete: a short health screening and the programs from the catalogue that fit their profile.
// The questions cover the topics of the usual pre-exercise screening (PAR-Q), in our own words.
// A "yes" never means "you may not train": it means "talk to your doctor first". No diagnosis, ever.

export const SCREENING = [
  { k: 'heart', q: 'Has a doctor ever told you that you have a heart condition or high blood pressure?' },
  { k: 'chest', q: 'Do you feel pain or pressure in your chest at rest, in daily life or when you exercise?' },
  { k: 'dizzy', q: 'Have you lost your balance through dizziness, or fainted, in the last 12 months?' },
  { k: 'chronic', q: 'Do you have another long-term condition, such as diabetes, asthma or epilepsy?' },
  { k: 'meds', q: 'Do you take medication for a long-term condition?' },
  { k: 'joints', q: 'Do you have a problem with a bone, joint, muscle or tendon that could get worse if you train more?' },
  { k: 'supervised', q: 'Has a doctor ever said you should only exercise under medical supervision?' },
  { k: 'pregnant', q: 'Are you pregnant, or did you give birth in the last 6 months?' },
] as const;
export type Answers = Partial<Record<(typeof SCREENING)[number]['k'], boolean>>;

export const screeningDone = (a: Answers) => SCREENING.every((s) => typeof a[s.k] === 'boolean');
export const anyYes = (a: Answers) => SCREENING.some((s) => a[s.k] === true);

/** What the athlete reads after the screening. */
export function screeningAdvice(a: Answers, doctorOk: boolean): string {
  if (!anyYes(a)) return 'You can start. Build up gradually, and tell your coach if anything changes.';
  if (doctorOk) return 'Good: your doctor said you may train. Tell your coach what they advised, and if anything changes.';
  return 'Talk to your doctor before you start or train harder, and tell them what you plan to do. Your coach can see that you answered yes and will take it into account.';
}

// ---- program suggestions -------------------------------------------------------------------------------
export type CatalogPlan = { id: string; title: string; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null };
export type Profile = { sport: string; sports?: string[]; level: string; goal: string; training_days: number[] };

const BY_SPORT: Record<string, string[]> = {
  strength: ['strength', 'muscle'], running: ['running'], hyrox: ['hyrox'], cycling: ['cycling'], swimming: ['swimming'],
  triathlon: ['triathlon'], team_sport: ['team_sport', 'speed'], boxing: ['boxing', 'fat_loss'], fitness: ['fat_loss', 'strength', 'muscle', 'core_mobility'], other: [],
};
const BY_WORDS: [RegExp, string][] = [
  [/afval|gewicht|vet\b|vetverlies|lose|weight|fat|slank/i, 'fat_loss'], [/sneller|snelheid|sprint|spring|jump|explosi|speed/i, 'speed'],
  [/spier|muscle|bulk|hypertro|bovenlichaam/i, 'muscle'], [/sterk|kracht|strength|squat|deadlift|bench/i, 'strength'],
  [/k[yi]fos|kyphos|lordos|flat ?back|sway ?back|pronati|x-ben/i, 'posture'],
  [/mobil|lenig|core|buik|rug|back|posture|houding/i, 'core_mobility'], [/marathon|\b5 ?km|\b10 ?km|lopen|run/i, 'running'],
  [/hyrox/i, 'hyrox'], [/triatlon|triathlon/i, 'triathlon'], [/zwem|swim/i, 'swimming'], [/fiets|cycl|wielr/i, 'cycling'],
  [/boks|\bboxing|kickbox/i, 'boxing'],
];
const LEVEL: Record<string, number> = { beginner: 1.5, intermediate: 3, advanced: 4.5 };
// distances named in the goal: the program title should match
const DIST: [RegExp, RegExp][] = [[/\b5 ?km/i, /\b5 km/i], [/\b10 ?km/i, /\b10 km/i], [/halve marathon|half marathon/i, /halve marathon/i], [/(?<!halve |half )marathon/i, /^marathon/i]];

/** The best fitting catalogue programs, best first, each with the reason in plain words. */
export function suggestPrograms(p: Profile, plans: CatalogPlan[], n = 3): { plan: CatalogPlan; why: string }[] {
  const words = BY_WORDS.filter(([r]) => r.test(p.goal)).map(([, g]) => g);
  const sport = [...new Set((p.sports?.length ? p.sports : [p.sport]).flatMap((x) => BY_SPORT[x] ?? []))];
  const days = p.training_days.length || null;
  const lv = LEVEL[p.level] ?? null;
  const scored = plans.map((plan) => {
    let s = 0;
    const why: string[] = [];
    if (words.includes(plan.goal)) { s += 12; why.push('fits your goal'); } else if (sport.includes(plan.goal)) { s += 8; why.push('fits your sport'); }
    if (s > 0) for (const [g, t] of DIST) if (g.test(p.goal) && t.test(plan.title)) { s += 6; why.push('your distance'); }   // only within the right sport
    if (days != null) {
      const d = Math.abs(plan.sessions_per_week - days);
      s -= d * 3;
      if (d === 0) why.push(`${days}× a week, as you planned`);
    }
    if (lv != null && plan.level != null) {
      const d = Math.abs(plan.level - lv);
      s -= d * 2;
      if (d <= 0.5) why.push('your level');
      if (p.level === 'beginner' && plan.level >= 4) s -= 6;   // never an advanced plan for a beginner
    }
    return { plan, s, why };
  });
  return scored.filter((x) => x.s > 0 && x.why.length).sort((a, b) => b.s - a.s || a.plan.title.localeCompare(b.plan.title)).slice(0, n)
    .map(({ plan, why }) => ({ plan, why: why.join(', ').replace(/^./, (c) => c.toUpperCase()) }));
}
