'use client';
// The rest timer keeps counting when the phone screen goes off: it works from the end time, and here we
// (1) keep the screen awake while resting (Wake Lock, where the browser has it) and
// (2) in the phone app, schedule a notification for the end of the rest, so it sounds even when the screen is off.
import { t as tr } from '@/lib/i18n';
import { Capacitor } from '@capacitor/core';

const ID = 7001;
type Lock = { release: () => Promise<void> };

export async function keepAwake(): Promise<() => void> {
  let lock: Lock | null = null;
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Lock> } }).wakeLock;
    if (wl) lock = await wl.request('screen');
  } catch { /* not allowed (battery saver, hidden tab): the timer still works */ }
  return () => { lock?.release().catch(() => {}); };
}

/** Plans the "rest is over" notification in the phone app; returns a function that cancels it. */
export async function restAlarm(end: number): Promise<() => void> {
  if (!Capacitor.isNativePlatform() || end <= Date.now() + 2000) return () => {};
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'prompt') perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return () => {};
    await LocalNotifications.cancel({ notifications: [{ id: ID }] }).catch(() => {});
    await LocalNotifications.schedule({ notifications: [{ id: ID, title: tr('Rest is over'), body: tr('Time for your next set.'), schedule: { at: new Date(end), allowWhileIdle: true } }] });
    return () => { LocalNotifications.cancel({ notifications: [{ id: ID }] }).catch(() => {}); };
  } catch { return () => {}; }
}
