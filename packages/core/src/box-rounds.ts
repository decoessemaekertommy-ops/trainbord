// Boxing rounds (boxfit, no sparring) that other sessions can use too: a block of rounds on the pads in a personal
// or duo training, or on the bags in a group. Only types come from the generator, so this file has no runtime cycle.
import type { Block, Item, Level } from './generator.ts';

export type Drill = { n: string; q: string; hold: string; lv: 0 | 1 | 2 };
export const DRILLS: Drill[] = [
  { n: 'Jab-cross (1-2)', q: 'Handen hoog, kin laag, na elke stoot de hand terug naar het gezicht', hold: 'Pads op schouderhoogte, de jab-pad iets naar voren', lv: 0 },
  { n: 'Dubbele jab, cross (1-1-2)', q: 'Twee snelle jabs, dan de cross met heupdraai', hold: 'Pads stevig, meegeven met de stoot', lv: 0 },
  { n: 'Speed: 1-2 op de tel', q: 'Snel en licht, 30 s zo snel mogelijk, dan 30 s rustiger', hold: 'Pads dicht bij elkaar, snel ritme', lv: 0 },
  { n: 'Jab-cross-hoek (1-2-3)', q: 'Bij de hoek draait de voorste voet mee, elleboog op schouderhoogte', hold: 'Hoek-pad naar binnen gedraaid', lv: 0 },
  { n: 'Jab naar het lichaam, cross naar het hoofd', q: 'Door de knieën zakken voor de lage jab, niet voorover buigen', hold: 'Eén pad laag voor de buik, één hoog', lv: 1 },
  { n: 'Uppercuts en cross (5-6-2)', q: 'Kort van onderuit, kracht uit de benen', hold: 'Pads met de palm naar beneden, op borsthoogte', lv: 1 },
  { n: 'Jab-cross-hoek-cross (1-2-3-2)', q: 'Vloeiend, steeds terug naar je stance', hold: 'Pads op dezelfde plek, rustig tempo aangeven', lv: 1 },
  { n: 'Dubbele hoek (3-3) en cross', q: 'Eerste hoek laag naar het lichaam, tweede hoog', hold: 'Hoek-pad eerst laag, dan hoog', lv: 1 },
  { n: 'Power-ronde: 10 s alles, 10 s rustig', q: 'Rechte stoten op volle kracht, dan los en ademen', hold: 'Pads stevig, armen licht gebogen', lv: 1 },
  { n: '1-2, ontwijken (slip), 2-3', q: 'Kort zijwaarts uit de lijn met het hoofd, meteen terug stoten', hold: 'Zachte zwaai met de pad over het hoofd als signaal om te ontwijken', lv: 2 },
  { n: '1-2-3, wegduiken (roll), 3-2', q: 'Door de knieën onder de denkbeeldige hoek, ogen naar voren', hold: 'Langzame zwaai met de pad op hoofdhoogte als signaal', lv: 2 },
  { n: 'Hoek-uppercut-hoek (3-6-3)', q: 'Korte stoten dichtbij, voeten blijven bewegen', hold: 'Pads dicht bij je lichaam', lv: 2 },
];

export type RoundsType = 'pads' | 'partner' | 'bag';
const LV = { beginner: 0, gemengd: 1, gevorderd: 2 } as const;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const ITEM = { cue: '', easier: '', harder: '', dose: '', reps: null, perSide: false, cal: false, slot: '', use: [] as string[] };

/** A block of boxing rounds that lasts exactly `seconds`: rounds by level (1:30, 2:00, 2:30), 45 s rest between them. */
export function roundsBlock(type: RoundsType, level: Level, seconds: number, rand: () => number): Block {
  const L = LV[level];
  const work = [90, 120, 150][L], rest = 45;
  const n = Math.max(1, Math.floor((seconds + rest) / (work + rest)));
  const pool = DRILLS.filter((d) => d.lv <= L).sort(() => rand() - 0.5);
  const items: Item[] = [];
  for (let r = 0; r < n; r++) {
    const d = pool[r % pool.length];
    const role = type === 'partner' ? ` · ${r % 2 ? 'B stoot, A houdt de pads' : 'A stoot, B houdt de pads'}` : type === 'bag' ? ' · op de bokszak' : ' · op de pads van de coach';
    items.push({ ...ITEM, use: [], name: `Ronde ${r + 1}: ${d.n}`, cue: type === 'bag' ? d.q : `${d.q}. Pads: ${d.hold}`, dose: `${clock(work)}${role}`, est: work, slot: 'seg', rpe: 7 });
    if (r < n - 1) items.push({ ...ITEM, use: [], name: 'Rust', cue: 'Drinken, schouders los', dose: `${rest} s`, est: rest, slot: 'rest', rpe: 3 });
  }
  // what is left is shared over the rounds (in steps of 5 s), the last few seconds go to the last round
  const rounds = items.filter((i) => i.slot === 'seg');
  const left = Math.max(0, seconds - items.reduce((a, i) => a + (i.est ?? 0), 0));
  const each = Math.floor(left / rounds.length / 5) * 5;
  rounds.forEach((r, k) => { r.est = (r.est ?? 0) + each + (k === rounds.length - 1 ? left - each * rounds.length : 0); r.dose = `${clock(r.est)}${r.dose.slice(r.dose.indexOf(' ·'))}`; });
  const roundTime = clock(rounds[0].est ?? work);
  return {
    form: 'segments', goal: 'cardio', focus: 'full', rounds: 1, count: items.length, work: 0, rest: 0, items, seconds, loose: false,
    title: 'Boksen', how: `${n} ${n === 1 ? 'ronde' : 'rondes'} · ${roundTime} werken / ${rest} s rust · geen sparren, alleen op ${type === 'bag' ? 'de bokszak' : 'de pads'}`,
  };
}
