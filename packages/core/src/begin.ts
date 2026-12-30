// How a new strength program starts, from what somebody did lately. The base (stabilisation) is not done all over again right
// after a program: one calm week and then on. It does come back after about four weeks without training, or with pain.
import { PAIN_LIMIT } from './feedback.ts';
import type { Begin } from './strength-plan.ts';
import type { Say } from './running.ts';

export type Did = { at: string; pain: number | null };   // a finished strength workout: the day (YYYY-MM-DD) and the pain from 0 to 10
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);

/** Null when too little is known: then the level decides, as for everybody who is new. */
export function beginFrom(list: Did[], today: string): { begin: Begin; why: Say } | null {
  const l = [...list].filter((x) => x.at <= today).sort((a, b) => b.at.localeCompare(a.at)), last = l[0];
  if (!last) return null;
  const n = days(last.at, today), a = l.length, hurt = l.find((x) => days(x.at, today) <= 14 && (x.pain ?? 0) >= PAIN_LIMIT);
  if (hurt) return { begin: 'base', why: { k: 'Pain of {p}/10 was reported in the last two weeks. So first the calm base again, with technique. Does the pain stay? Then see a doctor or physiotherapist.', v: { p: hurt.pain! } } };
  if (a < 8 || days(l.at(-1)!.at, last.at) < 21) return null;   // fewer than about four weeks of training is no base yet
  if (n > 28) return { begin: 'base', why: { k: 'The last strength workout was {n} days ago. After about four weeks without training you start with the calm base again.', v: { n } } };
  return { begin: 'on', why: { k: '{a} strength workouts done, the last one {n} days ago. The base is there: one calm week to recover, then the program builds on.', v: { a, n } } };
}
