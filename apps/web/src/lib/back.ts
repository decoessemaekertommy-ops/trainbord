'use client';
// Going back. The phone app has no back button of its own, so the app keeps the way somebody came and always offers an arrow.
// When there is nothing to go back to (opened from a link or a notification), the arrow goes one level up.
const KEY = 'tb-way';
const read = (): string[] => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } };
const write = (w: string[]) => { try { sessionStorage.setItem(KEY, JSON.stringify(w.slice(-60))); } catch { /* private mode: only one level up */ } };

let popped = 0;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { popped = Date.now(); });
/** This screen was reached by going back (not by a tap on a link). */
export const cameBack = () => Date.now() - popped < 2500;

export function track(url: string) {
  const w = read();
  if (w[w.length - 1] === url) return;
  const was = cameBack() ? w.lastIndexOf(url) : -1;
  write(was >= 0 ? w.slice(0, was + 1) : [...w, url]);
}

/** One level up, for when there is no way back. */
export function above(path: string, search: string, coach: boolean): string {
  const p = path.replace(/\/$/, ''), q = new URLSearchParams(search);
  if (p === '/app/generator' && q.get('m')) return '/app/generator';
  if (p.startsWith('/app/athletes/')) return '/app/athletes';
  if (p.startsWith('/app/programs/') || p === '/app/program') return coach ? '/app/library?tab=programs' : '/app/programs';
  if (p === '/app/programs' && q.get('c')) return '/app/programs';
  if (p === '/app/messages' && q.get('c') && coach) return '/app/messages';
  if (p === '/app/workout') return '/app/calendar';
  if (p.startsWith('/app/nutrition/')) return p === '/app/nutrition/recipe' ? '/app/nutrition/recipes' : '/app/nutrition';
  if (p === '/app/year' || p === '/app/month') return '/app/progress';
  if (p === '/app/intake-questions') return '/app/athletes';
  return '/app';
}

type Nav = { currentEntry?: { index: number } | null; entries?: () => { url: string | null }[] };
/** Goes back inside the app; false when there is nothing to go back to. */
export function stepBack(): boolean {
  const nav = (window as unknown as { navigation?: Nav }).navigation;
  if (nav?.entries && nav.currentEntry) {   // the browser knows it exactly
    const before = nav.entries()[nav.currentEntry.index - 1]?.url;
    if (!before) return false;
    const u = new URL(before);
    if (u.origin !== location.origin || !/^\/app(\/|$)/.test(u.pathname)) return false;
  } else if (read().length < 2) return false;
  history.back();
  return true;
}
