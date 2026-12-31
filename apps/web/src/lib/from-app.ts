// A link in a mail opens the browser, also when the account was made in the app. The mail link then carries where it came from, so the
// page it opens can send people back. 2: the phone app that can be opened with trainbord://, 1: an older phone app, h: the home-screen app.
import { inApp } from './health';
import { basePath } from './supabase';

export type From = '2' | '1' | 'h';
export function fromApp(): From | null {
  if (typeof window === 'undefined') return null;
  if (inApp()) return /TrainbordApp\/[2-9]/.test(navigator.userAgent) ? '2' : '1';
  return window.matchMedia('(display-mode: standalone)').matches ? 'h' : null;
}
/** Where a mail link has to go when it was asked for in the app; null in a normal browser. */
export const backLink = (page: 'confirmed' | 'reset') => { const f = fromApp(); return f ? `${location.origin}${basePath}/${page}/?app=${f}` : null; };
export const readFrom = (q: string | null): From | null => (q === '2' || q === '1' || q === 'h' ? q : null);
export const OPEN_APP = 'trainbord://open';

/** The address that still has to be confirmed: when the phone closed the app in the meantime, it is filled in again. */
const WAIT = 'tb-confirming';
export const setWaiting = (email: string) => { try { if (email) localStorage.setItem(WAIT, email); else localStorage.removeItem(WAIT); } catch { /* storage blocked */ } };
export const waitingFor = () => { try { return localStorage.getItem(WAIT) ?? ''; } catch { return ''; } };
