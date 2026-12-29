'use client';
// Language of the app: English, Dutch or French. Texts are written in English in the code and looked up in
// the Dutch and French lists; a text that is not translated yet shows in English rather than breaking.
// The choice is kept on this device and in the profile (profiles.locale), so it follows the person to a new phone.
import { useSyncExternalStore } from 'react';
import { NL } from './nl';
import { FR } from './fr';
import { PROGRAMS_EN, PROGRAMS_FR } from './programs';

export type Lang = 'en' | 'nl' | 'fr';
export const LANGS: { v: Lang; l: string }[] = [{ v: 'nl', l: 'Nederlands' }, { v: 'en', l: 'English' }, { v: 'fr', l: 'Français' }];
const KEY = 'tb-lang';
const DICT: Record<Lang, Record<string, string>> = { en: PROGRAMS_EN, nl: NL, fr: { ...PROGRAMS_FR, ...FR } };

function fromDevice(): Lang {
  try { const n = navigator.language.slice(0, 2).toLowerCase(); return n === 'fr' ? 'fr' : n === 'en' ? 'en' : 'nl'; } catch { return 'nl'; }
}
function stored(): Lang | null {
  try { const v = localStorage.getItem(KEY); return v === 'en' || v === 'nl' || v === 'fr' ? v : null; } catch { return null; }
}

let current: Lang = typeof window === 'undefined' ? 'en' : (stored() ?? fromDevice());
const listeners = new Set<() => void>();
if (typeof document !== 'undefined') document.documentElement.lang = current;

/** Has this person picked a language themselves (on this device)? */
export function langChosen(): boolean { return stored() !== null; }

/** Switch the language now; `remember` keeps it on this device. */
export function setLang(l: Lang, remember = true) {
  if (remember) { try { localStorage.setItem(KEY, l); } catch { /* blocked: this visit only */ } }
  if (l === current) return;
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  for (const f of listeners) f();
}
export function getLang(): Lang { return current; }
let appName: string | null = null;
/** A company that shows only its own name: the app is called after it. Texts about privacy, accounts and the phone app keep saying Trainbord, because that is who keeps the data and what the phone app is called. */
export function setAppName(n: string | null) { if (n === appName) return; appName = n; texts++; for (const f of listeners) f(); }
export const getAppName = () => appName ?? 'Trainbord';
let petName: string | null = null;
/** Somebody's own name for Bella: she is called that in every text of the app. */
export function setBellaName(n: string | null) { if (n === petName) return; petName = n; texts++; for (const f of listeners) f(); }
const NAMED = /^Trainbord$|· Trainbord$|^Trainbord, home$|^How Trainbord looks/;
let texts = 0;
/** The exercise texts of this language have arrived (see exercises.ts): show them everywhere. */
export function textsLoaded() { texts++; for (const f of listeners) f(); }

/** Use the language in the profile when nothing was chosen on this device (a new phone). */
export function adoptProfileLang(locale: string | null | undefined) {
  if (stored() || (locale !== 'nl' && locale !== 'fr' && locale !== 'en')) return;
  if (locale === 'en' && fromDevice() !== 'en') return;   // 'en' is the default of every profile: not a choice
  setLang(locale);
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function useLang(): Lang { return useSyncExternalStore(subscribe, getLang, () => 'en'); }

/** Translate one text, filling in {name} placeholders. */
export function translate(lang: Lang, s: string, vars?: Record<string, string | number>): string {
  if (appName) s = s === 'How Trainbord works' ? 'How the app works' : s === 'Your {y} in Trainbord' ? 'Your {y}' : s;
  let out = DICT[lang][s] ?? s;
  if (appName && NAMED.test(s)) out = out.replace('Trainbord', () => appName!);
  if (petName) out = out.replace(/\bBella\b/g, () => petName!);
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
/** Outside components (helpers, error texts): the current language. */
export function t(s: string, vars?: Record<string, string | number>): string { return translate(current, s, vars); }

/** The app's own translation of a text, or undefined when there is none. */
export function known(lang: Lang, s: string): string | undefined { return Object.hasOwn(DICT[lang], s) ? DICT[lang][s] : undefined; }

/** In a component: re-renders when the language changes. */
export function useT(): (s: string, vars?: Record<string, string | number>) => string {
  const lang = useLang();
  useSyncExternalStore(subscribe, () => texts, () => 0);
  return (s, vars) => translate(lang, s, vars);
}

/** The locale for dates and numbers in the chosen language. */
/** The decimal sign of the language: 7,5 in Dutch and French, 7.5 in English. */
export function comma(n: number | string): string { return current === 'en' ? String(n) : String(n).replace('.', ','); }
export function dateLocale(lang: Lang = current): string { return lang === 'nl' ? 'nl-BE' : lang === 'fr' ? 'fr-BE' : 'en-GB'; }
export function useDateLocale(): string { return dateLocale(useLang()); }
