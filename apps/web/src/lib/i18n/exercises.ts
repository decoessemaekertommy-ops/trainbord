'use client';
// Exercise names and explanations in the chosen language. The data itself stays Dutch (names are the keys of the
// generator and the database); only what is shown is translated. The English and French lists load when needed, and
// every component that uses useT() shows them as soon as they are there.
import { type ExerciseTexts, exerciseName, exerciseText, stretchText, titleNl, translateSteps } from '@trainbord/core/exercise-text';
import { basePath } from '../supabase';
import { getLang, known, textsLoaded } from './index';

type L = 'en' | 'fr';
const have: Partial<Record<L, ExerciseTexts>> = {};
const asked: Partial<Record<L, number>> = {};
function texts(l: L): ExerciseTexts | null {
  if (!have[l] && typeof window !== 'undefined' && Date.now() - (asked[l] ?? 0) > 10_000) {   // after a failure: again at the earliest 10 s later
    asked[l] = Date.now();
    fetch(`${basePath}/exercises-${l}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: ExerciseTexts) => { have[l] = d; textsLoaded(); }).catch(() => { /* Dutch until it loads */ });
  }
  return have[l] ?? null;
}

/** The name of an exercise in the chosen language. */
export function exName(name: string): string {
  const l = getLang();
  if (l === 'nl') return name;
  const d = texts(l), hit = exerciseName(name, d);
  return d && hit === name ? exText(name) : hit;   // "Plank 40 s", "30 min rustig lopen"
}
/** Any text of a training: cue, dose, tip, title, warning. */
export function exText(text: string | null | undefined): string {
  if (!text) return '';
  const l = getLang(), own = known(l, text);
  if (own) return own;
  if (l === 'nl') return titleNl(text).split('\n').map((x) => x.split(' · ').map((p) => stretchText(p, 'nl')).join(' · ')).join('\n');
  const d = texts(l);
  if (!d) return text;
  return exerciseText(text, l, d, l === 'fr' ? (s) => { const t = stretchText(s, 'fr', (x) => known('fr', x)); return t === s ? undefined : t; } : undefined);
}
/** The Dutch name plus the name in the chosen language, to search in. */
export const exSearch = (name: string) => `${name} ${exName(name)}`;
/** Dutch names of the exercises whose name in the chosen language has all the words of the search. */
export function exFind(q: string, max: number): string[] {
  const l = getLang(), d = l === 'nl' ? null : texts(l), flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = flat(q).split(/\s+/).filter(Boolean);
  if (!d || !words.length) return [];
  return Object.entries(d.n).filter(([, v]) => { const h = flat(v); return words.every((w) => h.includes(w)); }).sort((a, b) => a[1].length - b[1].length).slice(0, max).map(([k]) => k);
}

const steps: Partial<Record<L, Record<string, string>>> = {};
const stepsAsked: Partial<Record<L, number>> = {};
/** The steps of an exercise in the chosen language; null while the list loads or when they have no translation. */
export function exSteps(list: string[]): string[] | null {
  const l = getLang();
  if (l === 'nl') return list;
  if (!steps[l] && typeof window !== 'undefined' && Date.now() - (stepsAsked[l] ?? 0) > 10_000) {
    stepsAsked[l] = Date.now();
    fetch(`${basePath}/steps-${l}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Record<string, string>) => { steps[l] = d; textsLoaded(); }).catch(() => { /* Dutch until it loads */ });
  }
  return steps[l] ? translateSteps(list, steps[l]) : null;
}

const programs: Partial<Record<L, ExerciseTexts>> = {};
const programsAsked: Partial<Record<L, number>> = {};
const done = new Map<string, string>();
/** The description of a program in the chosen language. What somebody wrote themselves stays as it is. */
export function exProgram(text: string | null | undefined): string {
  const l = getLang();
  if (!text || l === 'nl') return text ?? '';
  const d = texts(l);
  if (!programs[l] && typeof window !== 'undefined' && Date.now() - (programsAsked[l] ?? 0) > 10_000) {
    programsAsked[l] = Date.now();
    fetch(`${basePath}/programs-${l}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((s: Record<string, string>) => { programs[l] = { n: {}, s }; textsLoaded(); }).catch(() => { /* Dutch until it loads */ });
  }
  const p = programs[l];
  if (!d || !p) return text;
  const key = `${l}:${text}`;
  if (!done.has(key)) done.set(key, exerciseText(text, l, { ...d, s: { ...d.s, ...p.s } }));
  return done.get(key)!;
}
