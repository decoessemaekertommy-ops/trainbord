'use client';
// Reminders in the phone app. The app cannot receive web push, so the phone itself gets the coming trainings in its own agenda of
// notifications: every time the home screen loads they are made again, so a moved or finished training never gives a wrong reminder.
import { Capacitor } from '@capacitor/core';
import { type Coming, remindersFor } from '@trainbord/core/remind';
import { exText } from '@/lib/i18n/exercises';
import { t as tr } from '@/lib/i18n';
import { supabase, userId } from '@/lib/supabase';

type Plan = { list: Coming[]; checkin: boolean };   // checkin: there is a coach who waits for the weekly check-in
const FIRST = 7100, MAX = 14, CHECKIN = FIRST + MAX, TEST = CHECKIN + 1, OFF = 'tb-remind-off', LIST = 'tb-remind-list';
const ids = Array.from({ length: MAX + 1 }, (_, i) => ({ id: FIRST + i }));
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };
// in a box: a plugin answers to every name, also to `then`, so a promise may never resolve to the plugin itself
const plugin = async () => ({ p: Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications') ? (await import('@capacitor/local-notifications')).LocalNotifications : null });

export async function phoneState(): Promise<'unsupported' | 'blocked' | 'off' | 'on'> {
  const { p } = await plugin(); if (!p) return 'unsupported';
  const { display } = await p.checkPermissions();
  return display === 'denied' ? 'blocked' : display === 'granted' && get(OFF) !== '1' ? 'on' : 'off';
}
export async function phoneOn(): Promise<void> {
  const { p } = await plugin(); if (!p) throw new Error(tr('This version of the app cannot show reminders. Install the app again.'));
  let { display } = await p.checkPermissions();
  if (display !== 'granted') ({ display } = await p.requestPermissions());
  if (display !== 'granted') throw new Error(tr('Notifications are off for Trainbord. Turn them on in the settings of your phone.'));
  put(OFF, null);
  await syncReminders();
}
export async function phoneOff(): Promise<void> { put(OFF, '1'); await clear(); }
async function clear() { const { p } = await plugin(); if (p) await p.cancel({ notifications: ids }).catch(() => {}); }
/** Signing out: the next person on this phone does not get these. */
export async function forgetReminders(): Promise<void> { put(LIST, null); await clear().catch(() => {}); }
export async function phoneTest(): Promise<string> {
  const { p } = await plugin(); if (!p) return tr('This version of the app cannot show reminders. Install the app again.');
  await p.schedule({ notifications: [{ id: TEST, title: 'Trainbord', body: tr('This is how your reminder looks.'), schedule: { at: new Date(Date.now() + 4000), allowWhileIdle: true } }] });
  return '';
}

let queue: Promise<void> = Promise.resolve();
/** Puts the coming trainings in the phone. Without a list: the last one again, after a change in the settings. */
export function syncReminders(plan?: Plan): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  if (plan) put(LIST, JSON.stringify(plan));
  queue = queue.then(run).catch(() => { /* no signal: what was planned stays */ });
  return queue;
}
async function run() {
  const { p } = await plugin(); if (!p || (await phoneState()) !== 'on') return;
  const plan = JSON.parse(get(LIST) ?? 'null') as Plan | null; if (!plan) return;
  const { data: s, error } = await supabase.from('reminder_settings').select('checkin_on, checkin_dow, checkin_hour, workout_on, workout_hour').eq('user_id', await userId()).maybeSingle();
  if (error) return;
  const now = new Date(), out = s?.workout_on === false ? [] : remindersFor(plan.list, s?.workout_hour ?? 8, now, MAX).map((r, i) => ({
    id: FIRST + i, title: tr('Today: {x}', { x: exText(r.title) }),
    body: r.clock ? tr('At {t}, {n} minutes. Have a good training!', { t: r.clock, n: r.minutes ?? 45 }) : tr('{n} minutes. Open Trainbord and start.', { n: r.minutes ?? 45 }),
    schedule: { at: r.at, allowWhileIdle: true },
  }));
  if (plan.checkin && s?.checkin_on !== false) {
    const at = new Date(now); at.setHours(s?.checkin_hour ?? 18, 0, 0, 0); at.setDate(at.getDate() + (((s?.checkin_dow ?? 7) % 7) - at.getDay() + 7) % 7);
    if (at > now) out.push({ id: CHECKIN, title: tr('Weekly check-in'), body: tr('How was your week? Your coach reads it to adjust your training.'), schedule: { at, allowWhileIdle: true } });
  }
  await clear();
  if (out.length) await p.schedule({ notifications: out });
}
