// Short confirmations and errors that go away by themselves ("Link copied.", "Could not save."). One place for all of
// them, shown by <Toaster> (in <UxHelpers>). Messages that must stay until read belong in the page, not in a toast.
import { t } from '@/lib/i18n';

export type ToastKind = 'success' | 'error' | 'info';
export type Toast = { id: number; text: string; kind: ToastKind; ms: number };
const EVENT = 'tb-toast';
let next = 1;

/** Shows a toast. Errors stay longer (8 s) than confirmations (4 s); hovering, focusing or touching one pauses it. */
export function toast(text: string, kind: ToastKind = 'success', ms = kind === 'error' ? 8000 : 4000) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<Toast>(EVENT, { detail: { id: next++, text: t(text), kind, ms } }));
}
export const TOAST_EVENT = EVENT;
