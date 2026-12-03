'use client';
// In the phone app: syncs Apple Health / Health Connect when the app opens and each time it comes back to the
// front (at most every 15 minutes, see lib/health). Renders nothing; in a browser it does nothing.
import { useEffect } from 'react';
import { inApp, syncHealth } from '@/lib/health';

export function HealthSync() {
  useEffect(() => {
    if (!inApp()) return;
    const run = () => { if (document.visibilityState === 'visible') syncHealth().catch(() => { /* next time */ }); };
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, []);
  return null;
}
