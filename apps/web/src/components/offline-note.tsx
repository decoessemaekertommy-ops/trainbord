'use client';
import { useT } from '@/lib/i18n';
import { useOnline } from '@/lib/online';
import { usePendingSets } from '@/lib/offline-sets';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** The service worker keeps the app's pages on this device, so it also opens in a gym without signal.
 *  Once per visit it is asked to keep the main screens up to date (the workout screen above all). */
export function registerOffline() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (location.hostname === 'localhost' && !location.port) return;   // the phone app serves its own files
  navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).then(async () => {
    try { if (sessionStorage.getItem('tb-warm') === '1') return; } catch {}
    const reg = await navigator.serviceWorker.ready;
    reg.active?.postMessage({ type: 'warm', pages: ['/app/', '/app/workout/', '/app/calendar/', '/app/progress/', '/app/settings/', '/app/start/'] });
    try { sessionStorage.setItem('tb-warm', '1'); } catch {}
  }).catch(() => { /* not allowed here (private mode): the app still works online */ });
}

/** A quiet line at the top when there is no connection, so nobody thinks their training is lost. */
export function OfflineNote() {
  const tx = useT();
  const online = useOnline();
  const waiting = usePendingSets();
  if (online && !waiting) return null;
  return (
    <p role="status" className="mb-6 rounded-md border border-line bg-surface px-4 py-3 text-sm print:hidden">
      {online
        ? <>{tx('Sending what was saved on this phone…')}</>
        : <><span className="font-semibold">{tx('No connection.')}</span> {tx('Workouts of the coming week still open, and what you log is saved on this phone')}{waiting ? ` (${tx('{n} waiting', { n: waiting })})` : ''}.</>}
    </p>
  );
}
