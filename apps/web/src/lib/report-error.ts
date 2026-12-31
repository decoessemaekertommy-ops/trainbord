'use client';
// When the app breaks for someone, a short technical note goes to the platform admin: what broke, where and on which kind of
// phone. Never what the person typed or who they are: the page goes without its ids, and the database removes ids and e-mail
// addresses from the text. A lost connection is not a fault, and the same fault is sent once per visit.
import { supabase } from '@/lib/supabase';

const NOISE = /failed to fetch|networkerror|network request failed|load failed|fetch failed|aborterror|aborted|timeout|resizeobserver|script error|chunkloaderror|loading (css )?chunk|not ?allowed ?error|extension:\/\//i;
const sent = new Set<string>();

export function device(): string {
  const u = navigator.userAgent;
  const os = /iPhone|iPad/.test(u) ? `iOS ${/OS (\d+)/.exec(u)?.[1] ?? ''}` : /Android/.test(u) ? `Android ${/Android (\d+)/.exec(u)?.[1] ?? ''}` : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'other';
  const app = /Edg\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'app';
  return `${os.trim()} · ${app} · ${window.innerWidth}px`;
}

export const pageNow = () => window.location.pathname.replace(/^.*?(?=\/app\/)/, '');

export function reportError(e: unknown) {
  try {
    const err = e as { message?: string; name?: string; stack?: string } | null;
    const message = typeof e === 'string' ? e : [err?.name && err.name !== 'Error' ? err.name : '', err?.message ?? ''].filter(Boolean).join(': ');
    if (!message || NOISE.test(message) || NOISE.test(err?.stack ?? '') || sent.has(message) || sent.size >= 5 || !navigator.onLine) return;
    sent.add(message);
    const place = (err?.stack ?? '').split('\n').filter((l) => l.includes('/_next/')).slice(0, 4).map((l) => l.trim().replace(/https?:\/\/[^/]+/g, '')).join('\n');
    void supabase.rpc('log_app_error', { p_message: message, p_place: place, p_page: pageNow(), p_device: device() }).then(() => {}, () => {});
  } catch { /* reporting must never cause a problem itself */ }
}

/** Everything that breaks outside a page's own error screen. Returns a function that stops listening. */
export function watchErrors(): () => void {
  const onError = (e: ErrorEvent) => reportError(e.error ?? e.message), onReject = (e: PromiseRejectionEvent) => reportError(e.reason);
  window.addEventListener('error', onError); window.addEventListener('unhandledrejection', onReject);
  return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
}
