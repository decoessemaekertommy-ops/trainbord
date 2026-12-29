// Everybody's own Bella: her name, her colours and what she wears. What is kept is only what differs from the standard one.
import { contrast, isColour } from './brand.ts';

export type BellaHead = 'cap' | 'beanie';
export type BellaExtra = 'bow' | 'flower' | 'crown' | 'phones';
export type BellaEyes = 'lashes' | 'glasses' | 'shades';
export type BellaLook = { name?: string; main?: string; bell?: string; head?: BellaHead; extra?: BellaExtra; eyes?: BellaEyes; blush?: boolean };

export const BELLA_MAINS = ['#C5A267', '#B4734A', '#D9776B', '#E3A6B8', '#A78BC4', '#5B86C9', '#4FA3A5', '#6FA97C', '#E0B84C', '#C9CDD2'];
export const BELLA_BELLS = ['#1B1A18', '#F3ECDD', '#5A1F2B', '#1F3A2E', '#1D2B4A', '#4A2F55', '#8A4B32', '#6C7076'];
export const BELLA_HEADS: [BellaHead | undefined, string][] = [[undefined, 'Headband'], ['cap', 'Cap'], ['beanie', 'Beanie']];
export const BELLA_EXTRAS: [BellaExtra | undefined, string][] = [[undefined, 'Nothing'], ['bow', 'Bow'], ['flower', 'Flower'], ['crown', 'Crown'], ['phones', 'Headphones']];
export const BELLA_EYES: [BellaEyes | undefined, string][] = [[undefined, 'Plain'], ['lashes', 'Lashes'], ['glasses', 'Glasses'], ['shades', 'Sunglasses']];

export const bellaName = (s: unknown): string => (typeof s === 'string' ? s.replace(/[^\p{L} '’-]/gu, '').replace(/\s+/g, ' ').replace(/^[^\p{L}]+/u, '').slice(0, 14).trim() : '');
const one = <T,>(list: readonly (readonly [T | undefined, string])[], v: unknown): T | undefined => list.find(([k]) => k !== undefined && k === v)?.[0];

/** Only what is known, whatever was kept or came in. */
export function cleanLook(x: unknown): BellaLook {
  if (!x || typeof x !== 'object') return {};
  const o = x as Record<string, unknown>, out: BellaLook = {}, name = bellaName(o.name);
  if (name && name !== 'Bella') out.name = name;
  if (isColour(o.main)) out.main = o.main;
  if (isColour(o.bell) && o.bell.toLowerCase() !== BELLA_BELLS[0].toLowerCase()) out.bell = o.bell;
  const head = one(BELLA_HEADS, o.head), extra = one(BELLA_EXTRAS, o.extra), eyes = one(BELLA_EYES, o.eyes);
  if (head) out.head = head; if (extra) out.extra = extra; if (eyes) out.eyes = eyes;
  if (o.blush === true) out.blush = true;
  return out;
}
/** Her face has to be readable on her own colour. */
export const faceOn = (bell: string): 'light' | 'dark' => (contrast(bell, '#F6F0E4') >= contrast(bell, '#1B1A18') ? 'light' : 'dark');
/** Something at random, for who cannot choose. */
export function anyLook(r: () => number, name?: string): BellaLook {
  const pick = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)];
  return cleanLook({ name, main: pick(BELLA_MAINS), bell: pick(BELLA_BELLS), head: pick(BELLA_HEADS)[0], extra: pick(BELLA_EXTRAS)[0], eyes: pick(BELLA_EYES)[0], blush: r() < 0.4 });
}
