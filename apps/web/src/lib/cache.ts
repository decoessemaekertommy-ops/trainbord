'use client';
// A small "show what we had, then refresh" cache for screens: the last loaded data of a screen appears at once
// when you come back to it (also after a reload, within the same browser tab), and is replaced by fresh data a
// moment later. Kept per signed-in user in sessionStorage, and wiped when anyone signs out.
import { supabase } from '@/lib/supabase';

const PREFIX = 'tb-cache:';
const mem = new Map<string, unknown>();
let uid: string | null = null;

function storage(): Storage | null { try { return window.sessionStorage; } catch { return null; } }

export function clearCache() {
  mem.clear(); uid = null;
  // the copies kept for use without signal belong to the person who signed out
  try { for (const k of Object.keys(window.localStorage)) if (/^tb-(offline-|profile:|brand:|bella-look:)/.test(k)) window.localStorage.removeItem(k); } catch {}
  const s = storage();
  if (!s) return;
  for (const k of Object.keys(s)) if (k.startsWith(PREFIX) || /^tb-(gen:|way$)/.test(k)) s.removeItem(k);   // also the answers in the generators and the way back
}

// who is signed in, read at once from the stored session so the first screen can use the cache before auth answers
function storedUser(): string | null {
  try {
    for (const k of Object.keys(window.localStorage)) if (/^sb-.*-auth-token$/.test(k)) return JSON.parse(window.localStorage.getItem(k) ?? 'null')?.user?.id ?? null;
  } catch {}
  return null;
}

if (typeof window !== 'undefined') {
  uid = storedUser();
  supabase.auth.onAuthStateChange((e, session) => {
    const next = session?.user.id ?? null;
    if (e === 'SIGNED_OUT' || (uid && next && next !== uid)) clearCache();
    uid = next;
  });
}

const full = (key: string) => `${PREFIX}${uid ?? '?'}:${key}`;

export function readCache<T>(key: string): T | null {
  if (!uid) return null;
  const k = full(key);
  if (mem.has(k)) return mem.get(k) as T;
  try { const raw = storage()?.getItem(k); if (raw) { const v = JSON.parse(raw) as T; mem.set(k, v); return v; } } catch {}
  return null;
}

/** A small copy that survives closing the app (localStorage), for opening it again without signal. */
export function readLasting<T>(key: string): T | null {
  if (!uid) return null;
  try { const raw = window.localStorage.getItem(`tb-${key}:${uid}`); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; }
}
export function writeLasting<T>(key: string, value: T) {
  if (!uid) return;
  try { window.localStorage.setItem(`tb-${key}:${uid}`, JSON.stringify(value)); } catch {}
}

export function writeCache<T>(key: string, value: T) {
  if (!uid) return;
  const k = full(key);
  mem.set(k, value);
  try { storage()?.setItem(k, JSON.stringify(value)); } catch { /* full or private mode: memory only */ }
}

/** One request shared by everyone who asks within a page session (who am I as an athlete, my athletes as a coach). */
const once = new Map<string, Promise<unknown>>();
export function shared<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const k = `${uid ?? '?'}:${key}`;
  if (!once.has(k)) once.set(k, fn().catch((e) => { once.delete(k); throw e; }));
  return once.get(k) as Promise<T>;
}
export function forgetShared(key: string) { once.delete(`${uid ?? '?'}:${key}`); }
/** Like `shared`, but asked again once the answer is older than `ms`. For what several parts of a screen want at the same time, and for the badges. */
const lately = new Map<string, { at: number; p: Promise<unknown> }>();
export function recent<T>(key: string, ms: number, fn: () => Promise<T>): Promise<T> {
  const k = `${uid ?? '?'}:${key}`, had = lately.get(k);
  if (had && Date.now() - had.at < ms) return had.p as Promise<T>;
  const p = fn().catch((e) => { if (lately.get(k)?.p === p) lately.delete(k); throw e; });
  lately.set(k, { at: Date.now(), p });
  return p;
}
export function forgetRecent(key: string) { lately.delete(`${uid ?? '?'}:${key}`); }
if (typeof window !== 'undefined') supabase.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { once.clear(); lately.clear(); } });
