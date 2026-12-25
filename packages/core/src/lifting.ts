// Small helpers for the gym floor: supersets, warm-up sets and which plates go on the bar.

// ── supersets: neighbours with labels like A1 and A2 (a letter alone is a block of a generated training, not a superset) ──
type Labelled = { group_label?: string | null };
const letter = (x: Labelled) => /^([A-Z])\d$/.exec(x.group_label ?? '')?.[1] ?? null;
export type Block<T> = { superset: string | null; items: T[] };

/** The exercises in order, with those of one superset together. One exercise left of a superset is just an exercise. */
export function blocks<T extends Labelled>(items: T[]): Block<T>[] {
  const out: Block<T>[] = [];
  for (const it of items) {
    const l = letter(it), last = out.at(-1);
    if (l && last?.superset === l) last.items.push(it); else out.push({ superset: l, items: [it] });
  }
  return out.map((b) => (b.items.length > 1 ? b : { ...b, superset: null }));
}

/** Join an exercise to the one before it, or take it off again: the labels that change. */
export function toggleSuperset<T extends Labelled & { id: string }>(items: T[], index: number): { id: string; group_label: string | null }[] {
  if (index < 1 || index >= items.length) return [];
  const joined = items.map((x, i) => i > 0 && !!letter(x) && letter(x) === letter(items[i - 1]));
  joined[index] = !joined[index];
  const groups: number[][] = [];
  items.forEach((_, i) => { if (i && joined[i]) groups.at(-1)!.push(i); else groups.push([i]); });
  const label = new Map<number, string | null>();
  let n = 0;
  for (const g of groups) {
    if (g.length < 2) { label.set(g[0], letter(items[g[0]]) ? null : items[g[0]].group_label ?? null); continue; }
    const l = String.fromCharCode(65 + (n++ % 26));
    g.forEach((i, k) => label.set(i, `${l}${Math.min(9, k + 1)}`));
  }
  return items.map((x, i) => ({ id: x.id, group_label: label.get(i) ?? null })).filter((c, i) => c.group_label !== (items[i].group_label ?? null));
}

// ── the bar ──
const NOT_BAR = /dumbbell|kettlebell|machine|smith|trap bar|hex|band|elastiek|goblet|hack|kabel|cable|trx|landmine|single|één|swiss|step-up|jump|push-up|met pauze op één/i;
/** Done with a long bar and plates, going by the name. */
export const isBarbell = (name: string) => !NOT_BAR.test(name.split(' of ')[0])
  && /barbell|langhalter|\bstang\b|back squat|front squat|box squat|pause squat|speed squat|^squat:|bench press|deadlift|overhead press|push press|hip thrust|power clean|\bclean\b|snatch|\bjerk\b|bent-over row|good morning/i.test(name.split(' of ')[0]);

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** The plates for one side, heaviest first; `left`: what cannot be made with them (per bar). Null when the bar alone is too heavy. */
export function platesPerSide(kg: number, bar: number): { plates: number[]; left: number } | null {
  if (!(kg >= bar) || kg > 500) return null;
  let side = Math.round(((kg - bar) / 2) * 1000);
  const plates: number[] = [];
  for (const p of PLATES) while (side >= p * 1000) { plates.push(p); side -= p * 1000; }
  return { plates, left: (side * 2) / 1000 };
}

/** Warm-up sets towards a working weight: few, getting heavier with fewer reps, so you arrive warm and not tired. */
export function warmupSets(name: string, kg: number, bar = 20): { kg: number; reps: number }[] {
  const barbell = isBarbell(name), to = barbell ? 2.5 : 2;
  const at = (p: number) => Math.max(barbell ? bar : to, Math.round((kg * p) / to) * to);
  const plan: [number, number][] = barbell && kg >= bar * 2 ? [[0, 10], [0.5, 8], [0.7, 5], [0.85, 2]] : barbell ? [[0, 10], [0.75, 5]] : [[0.5, 10], [0.75, 5]];
  const out: { kg: number; reps: number }[] = [];
  for (const [p, reps] of plan) { const w = at(p); if (w < kg && w > (out.at(-1)?.kg ?? 0)) out.push({ kg: w, reps }); }
  return out;
}

/** One step up in the workout: inside a superset the two swap, otherwise the exercise (with its whole superset) goes above
 *  the exercise or superset before it, so a superset is never split. Returns the place and label of each exercise that changes. */
export function moveUp<T extends Labelled & { id: string; position: number }>(items: T[], index: number): { id: string; position: number; group_label: string | null }[] {
  if (index < 1 || index >= items.length) return [];
  const bs = blocks(items), at = bs.findIndex((b) => b.items.includes(items[index])), k = bs[at].items.indexOf(items[index]);
  const swap = <U,>(list: U[], i: number) => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; };
  if (k > 0) swap(bs[at].items, k); else swap(bs, at);
  let n = 0;
  return bs.flatMap((b) => {
    const l = b.superset && String.fromCharCode(65 + (n++ % 26));
    return b.items.map((x, i) => ({ x, group_label: l ? `${l}${Math.min(9, i + 1)}` : letter(x) ? null : x.group_label ?? null }));
  }).map(({ x, group_label }, position) => ({ x, id: x.id, position, group_label }))
    .filter((c) => c.x.position !== c.position || (c.x.group_label ?? null) !== c.group_label)
    .map(({ id, position, group_label }) => ({ id, position, group_label }));
}
