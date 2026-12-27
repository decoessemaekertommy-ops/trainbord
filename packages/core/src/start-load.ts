// A first weight for a strength exercise, for somebody who has not done it in the app yet. It depends on sex, body weight,
// level and age. Women are on average less strong than men, and more so in the upper body (50 to 60% of men) than in the
// lower body (60 to 70%) (Nuzzo 2023, J Strength Cond Res 37(2)). Per kg of body weight the gap is smaller, because women
// weigh less: about 65% for the upper and 80% for the lower body. It is an average: some women are stronger than some men.
// The strength per exercise is our own choice, on the careful side; after the first workout the real sets take over.
import type { Say } from './running.ts';

export type Body = { sex: string | null; kg: number | null; age: number | null; level: 1 | 2 | 3 | null };
type Tool = 'bar' | 'curlbar' | 'hand' | 'one' | 'kettle' | 'stack';   // hand: per dumbbell, one: one weight in both hands
type Lift = [match: RegExp, ratio: number, area: 'up' | 'low', tool: Tool];   // ratio: one-rep maximum of a beginning man, per kg of body weight

// the first match counts, so the special ones come first
const LIFTS: Lift[] = [
  [/lateral raise machine|reverse fly machine/i, 0.12, 'up', 'stack'], [/chest press machine/i, 0.5, 'up', 'stack'], [/shoulder press machine/i, 0.3, 'up', 'stack'], [/standing calf raise machine/i, 0.6, 'low', 'stack'], [/kuitpress/i, 0.9, 'low', 'stack'],
  [/dumbbell split squat/i, 0.11, 'low', 'hand'], [/dumbbell fly/i, 0.07, 'up', 'hand'], [/floor press met dumbbells/i, 0.17, 'up', 'hand'], [/barbell step-ups/i, 0.3, 'low', 'bar'], [/barbell glute bridge/i, 0.8, 'low', 'bar'], [/^pull-through$/i, 0.35, 'low', 'stack'],
  [/^box squat$/i, 0.65, 'low', 'bar'], [/^cable curl$/i, 0.22, 'up', 'stack'], [/preacher curl$|skull crusher met (ez|langhalter)/i, 0.2, 'up', 'curlbar'], [/houthakker aan de kabel|staande lift aan de kabel/i, 0.12, 'up', 'stack'], [/zijwaarts buigen met dumbbell/i, 0.15, 'up', 'one'], [/^russian twist$/i, 0.06, 'up', 'one'],
  [/kettlebell (swing|clean|high pull)|kettlebell swings/i, 0.3, 'low', 'kettle'],
  [/goblet split squat|reverse lunge met kettlebell|single-leg rdl/i, 0.16, 'low', 'kettle'],
  [/front squat met kettlebell|goblet squat|box squat met dumbbell/i, 0.27, 'low', 'one'],
  [/kettlebell deadlift|romanian deadlift met kettlebell/i, 0.45, 'low', 'kettle'],
  [/kettlebell row/i, 0.22, 'up', 'kettle'], [/kettlebell press/i, 0.13, 'up', 'kettle'],
  [/(roemeense|romanian) deadlift.*dumbbell|dumbbell (romanian )?deadlift/i, 0.24, 'low', 'hand'],
  [/op één been|single-leg/i, 0, 'low', 'hand'],
  [/roemeense deadlift|romanian deadlift/i, 0.65, 'low', 'bar'], [/trap bar deadlift|sumo deadlift|^deadlift/i, 0.9, 'low', 'bar'],
  [/front squat/i, 0.55, 'low', 'bar'], [/back squat|pause squat|^squat(:|$)/i, 0.7, 'low', 'bar'], [/hip thrust( \(stang\))?$/i, 0.8, 'low', 'bar'],
  [/hack squat/i, 0.7, 'low', 'stack'], [/leg press/i, 1.1, 'low', 'stack'], [/leg extension/i, 0.42, 'low', 'stack'], [/leg curl(?! op)/i, 0.35, 'low', 'stack'], [/seated calf raise/i, 0.45, 'low', 'stack'],
  [/abductorentoestel|abductor machine|adductorentoestel/i, 0.45, 'low', 'stack'], [/cable kickback|kickback aan de kabel/i, 0.1, 'low', 'stack'],
  [/bulgarian split squat|^split squat|dumbbell (walking )?lunges/i, 0.11, 'low', 'hand'],
  [/incline dumbbell (bench )?press/i, 0.16, 'up', 'hand'], [/dumbbell (bench|floor|chest) press/i, 0.18, 'up', 'hand'], [/dumbbell shoulder press|dumbbell push press/i, 0.12, 'up', 'hand'], [/arnold press/i, 0.1, 'up', 'hand'],
  [/close-grip bench press|incline bench press/i, 0.45, 'up', 'bar'], [/bench press/i, 0.55, 'up', 'bar'], [/overhead press|push press/i, 0.35, 'up', 'bar'], [/machine chest press/i, 0.5, 'up', 'stack'],
  [/chest-supported row|dumbbell row/i, 0.22, 'up', 'hand'], [/single-arm cable row/i, 0.22, 'up', 'stack'], [/barbell row|bent-over row \(stang\)/i, 0.5, 'up', 'bar'], [/seated (cable )?row/i, 0.5, 'up', 'stack'],
  [/lat pulldown/i, 0.5, 'up', 'stack'], [/straight-arm pulldown/i, 0.2, 'up', 'stack'],
  [/barbell curl/i, 0.25, 'up', 'curlbar'], [/hammer curl|biceps curl|dumbbell curl/i, 0.1, 'up', 'hand'], [/overhead triceps extension/i, 0.15, 'up', 'one'], [/triceps pushdown/i, 0.25, 'up', 'stack'],
  [/cable lateral raise/i, 0.05, 'up', 'stack'], [/lateral raise|rear delt fl/i, 0.05, 'up', 'hand'], [/face pull(?!.*elastiek)/i, 0.17, 'up', 'stack'], [/cable fl/i, 0.12, 'up', 'stack'],
  [/pallof press/i, 0.12, 'up', 'stack'], [/cable crunch/i, 0.3, 'up', 'stack'], [/externe rotatie aan de kabel/i, 0.05, 'up', 'stack'],
];
const PER_KG = { up: 0.65, low: 0.8 }, LEVEL = [1, 1.35, 1.9], AVERAGE = { male: 80, female: 67 };
const LEAST: Record<Tool, number> = { bar: 20, curlbar: 10, hand: 1, one: 2, kettle: 4, stack: 2.5 };

export type Start = { kg: number | null; about: number; perHand: boolean; k: Say };
const nl = (n: number) => `${String(n).replace('.', ',')} kg`;
/** Rounded down to a weight that exists: dumbbells per 1 kg up to 10 and per 2 above, kettlebells per 4 (4, 6, 8, 12 …), the rest per 2.5. */
export function realWeight(kg: number, tool: Tool): number {
  if (tool === 'kettle') return [4, 6, 8, 12, 16, 20, 24, 28, 32].filter((x) => x <= kg).at(-1) ?? 4;
  const by = tool === 'hand' || tool === 'one' ? (kg < 10 ? 1 : 2) : 2.5;
  return Math.max(LEAST[tool], Math.floor(kg / by + 1e-9) * by);
}
/** Null when there is nothing honest to say: no sex known, an exercise without a weight, or somebody under 16. */
export function startLoad(name: string, reps: number, rpe: number | null | undefined, b: Body | null): Start | null {
  if (!b || !['male', 'female', 'other'].includes(b.sex ?? '') || (b.age != null && b.age < 16)) return null;
  const first = name.split(/ of (?!band)/)[0], hit = LIFTS.find(([m]) => m.test(first));
  if (!hit || !hit[1]) return null;
  const [, ratio, area, tool] = hit, woman = b.sex !== 'male';   // 'other': the careful side
  const body = Math.min(b.kg ?? AVERAGE[woman ? 'female' : 'male'], woman ? 85 : 105);          // extra body weight is not extra strength
  const old = b.age && b.age > 45 ? Math.max(0.6, 1 - (b.age - 45) * 0.01) : 1;
  const max = body * ratio * (woman ? PER_KG[area] : 1) * LEVEL[(b.level ?? 1) - 1] * old;
  const raw = max / (1 + (reps + 10 - (rpe ?? 7)) / 30) * 0.9;                                    // 10% under it: the first set may feel easy
  const v = { a: nl(Math.max(1, Math.round(raw))) }, perHand = tool === 'hand';
  if ((tool === 'bar' || tool === 'curlbar') && raw < LEAST[tool]) return { kg: null, about: raw, perHand, k: { k: tool === 'bar' ? 'First time: an estimate is about {a}. That is lighter than an empty bar of 20 kg: take a bar of 10 or 15 kg, or dumbbells.' : 'First time: an estimate is about {a}. Take a light bar or two dumbbells.', v } };
  return { kg: realWeight(raw, tool), about: raw, perHand, k: { k: perHand ? 'to start with, per hand. An estimate: too easy or too heavy? Change it after the first set.' : 'to start with. An estimate: too easy or too heavy? Change it after the first set.', v: {} } };
}
