'use client';
import { t as tr } from '@/lib/i18n';
import { inApp } from './health';
import { supabase } from './supabase';
import { phoneOff, phoneOn, phoneState, phoneTest } from './training-reminders';

// Push reminders on this device: a service worker plus a push subscription stored in push_subscriptions.
// The private key is only on the server (Supabase Vault); this public key identifies the server to the browser.

export const VAPID_PUBLIC = 'BH-kS-Y2vAG2VEXDXHgxOqisQ83C6FGAOMcpEJknndySDdpCh58OBafv9xLWeGraOxkQ2e73klKlTF9VL9tAPUs';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

export type PushState = 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

const key = () => {
  const s = VAPID_PUBLIC.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(s + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
};
const b64u = (buf: ArrayBuffer | null) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');

async function registration() {
  return navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` });
}

export async function pushState(): Promise<PushState> {
  if (typeof window === 'undefined') return 'unsupported';
  if (inApp()) return phoneState();
  if (isIos() && !standalone()) return 'install-first';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const reg = await navigator.serviceWorker.getRegistration(`${BASE}/`);
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return 'off';
  // make sure the server knows this subscription (it may have been removed when it expired)
  const { data } = await supabase.from('push_subscriptions').select('id').eq('endpoint', sub.endpoint).maybeSingle();
  return data ? 'on' : 'off';
}

/** Asks permission, subscribes this device and stores it. Throws with a message the person can act on. */
export async function turnOn(): Promise<void> {
  if (inApp()) return phoneOn();
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error(tr('Notifications are blocked. Allow them for this site in your browser settings.'));
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }));
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);   // own old row, if any
  const { error } = await supabase.from('push_subscriptions').insert({
    endpoint: sub.endpoint, p256dh: b64u(sub.getKey('p256dh')), auth: b64u(sub.getKey('auth')),
    device: navigator.userAgent.replace(/^Mozilla\/5\.0 \(([^)]*)\).*$/, '$1').slice(0, 120),
  });
  if (error) {
    await sub.unsubscribe();
    throw new Error(tr('This device could not be registered. Try again, or sign out and in if someone else used it before.'));
  }
  await supabase.from('reminder_settings').upsert({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Brussels' }, { onConflict: 'user_id', ignoreDuplicates: true });
}

export async function turnOff(): Promise<void> {
  if (inApp()) return phoneOff();
  const reg = await navigator.serviceWorker.getRegistration(`${BASE}/`);
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

/** Sends a real push through the server to every device of this person. */
export async function sendTest(): Promise<string> {
  if (inApp()) return phoneTest();
  const { error } = await supabase.functions.invoke('reminders', { body: { test: true } });
  if (!error) return '';
  try { const body = await (error as { context?: Response }).context?.json(); if (body?.error) return body.error; } catch {}
  return tr('The test notification could not be sent. Try again in a moment.');
}
