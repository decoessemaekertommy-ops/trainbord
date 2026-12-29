'use client';
// Logging without signal (a gym in a basement): a set gets its id on the phone, so it can be saved later.
// When sending fails because there is no connection, the set waits on the phone (latest version per set)
// and is sent when the connection is back. Other errors (no access, a wrong value) are shown, never hidden.
import { t as tr } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SetRow = {
  id: string; workout_id: string; workout_exercise_id: string; position: number; kind: 'warmup' | 'working' | 'drop' | 'failure' | 'amrap';
  load_kg?: number | null; reps?: number | null; duration_s?: number | null; distance_m?: number | null;
  completed: boolean; completed_at: string | null;
};
const KEY = 'tb-pending-sets';
const PATCHES = 'tb-pending-patches';
const listeners = new Set<(n: number) => void>();

/** Changes to a workout or an exercise row made without signal (start, finish, notes, skip, how it went). */
export type PatchTable = 'workouts' | 'workout_exercises';
type Patch = { table: PatchTable; id: string; patch: Record<string, unknown> };
function readPatches(): Record<string, Patch> {
  try { return JSON.parse(localStorage.getItem(PATCHES) ?? '{}') as Record<string, Patch>; } catch { return {}; }
}
function writePatches(all: Record<string, Patch>) {
  try { localStorage.setItem(PATCHES, JSON.stringify(all)); } catch { /* storage full or blocked */ }
  notify();
}
function notify() { const n = waiting(); for (const l of listeners) l(n); }
/** Everything that waits on this phone: sets plus other changes. */
export function waiting(): number { return Object.keys(read()).length + Object.keys(readPatches()).length; }
/** The changes waiting for one row, to show the latest state when the page is opened again without signal. */
export function pendingPatch(table: PatchTable, id: string): Record<string, unknown> | null { return readPatches()[`${table}:${id}`]?.patch ?? null; }
/** The sets waiting for one workout. */
export function pendingSetsOf(workoutId: string): SetRow[] { return Object.values(read()).filter((r) => r.workout_id === workoutId); }

/** Save a change to a workout or an exercise row; waits on the phone when there is no signal. Returns 'saved', 'waiting' or an error text. */
export async function savePatch(table: PatchTable, id: string, patch: Record<string, unknown>): Promise<'saved' | 'waiting' | string> {
  const k = `${table}:${id}`;
  const all = readPatches();
  const queue = () => { const now = readPatches(); writePatches({ ...now, [k]: { table, id, patch: { ...(now[k]?.patch ?? {}), ...patch } } }); void flush(); return 'waiting' as const; };
  // keep the order: anything for this phone still waiting goes first (sets before a finished workout)
  if (all[k] || Object.keys(read()).length || (typeof navigator !== 'undefined' && !navigator.onLine)) return queue();
  const { error } = await supabase.from(table).update(patch as never).eq('id', id);
  if (!error) return 'saved';
  if (isOffline(error)) return queue();
  return tr('Not saved. Try again, or tell your coach if it keeps happening.');
}

function read(): Record<string, SetRow> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, SetRow>; } catch { return {}; }
}
function write(all: Record<string, SetRow>) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked: nothing more we can do here */ }
  notify();
}
/** No connection, as opposed to a refusal by the server. */
export function isOffline(error: { message?: string; code?: string } | null): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return !!error && !error.code && /fetch|network|load failed|timed? ?out/i.test(error.message ?? '');
}

/** The latest version of every set logged since the app was opened, so the numbers after a training need no signal. */
const here = new Map<string, SetRow>();
export const loggedHere = (workoutId: string): SetRow[] => [...here.values()].filter((r) => r.workout_id === workoutId);

/** Save one set. Returns 'saved', 'waiting' (on the phone, sent later) or an error text. */
export async function saveSet(row: SetRow): Promise<'saved' | 'waiting' | string> {
  const res = await send(row);
  if (res === 'saved' || res === 'waiting') here.set(row.id, row);
  return res;
}
async function send(row: SetRow): Promise<'saved' | 'waiting' | string> {
  const pending = read();
  if (pending[row.id] || (typeof navigator !== 'undefined' && !navigator.onLine)) {   // keep the order: an older version is still waiting
    write({ ...pending, [row.id]: row });
    void flush();
    return 'waiting';
  }
  const { error } = await supabase.from('workout_sets').upsert(row, { onConflict: 'id' });
  if (!error) return 'saved';
  if (isOffline(error)) { write({ ...read(), [row.id]: row }); return 'waiting'; }
  return tr('This set could not be saved. Try again, or tell your coach if it keeps happening.');
}

let flushing: Promise<void> | null = null;
/** Send what waits on the phone. Stops at the first connection problem; a refused set is dropped so the rest can go. */
export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    for (const row of Object.values(read())) {
      const { error } = await supabase.from('workout_sets').upsert(row, { onConflict: 'id' });
      if (error && isOffline(error)) break;
      const all = read();
      if (all[row.id] && JSON.stringify(all[row.id]) === JSON.stringify(row)) { delete all[row.id]; write(all); }
    }
    if (Object.keys(read()).length) return;   // sets first: a workout is only marked done once its sets are in
    for (const [k, p] of Object.entries(readPatches())) {
      const { error } = await supabase.from(p.table).update(p.patch as never).eq('id', p.id);
      if (error && isOffline(error)) break;
      const all = readPatches();
      if (all[k] && JSON.stringify(all[k]) === JSON.stringify(p)) { delete all[k]; writePatches(all); }
    }
  })().finally(() => { flushing = null; });
  return flushing;
}

/** How many sets and changes wait on this phone; sends them when the connection comes back and every 30 s while any wait. */
export function usePendingSets(): number {
  const [n, setN] = useState(() => (typeof window === 'undefined' ? 0 : waiting()));
  useEffect(() => {
    listeners.add(setN);
    const go = () => { void flush(); };
    window.addEventListener('online', go);
    const t = setInterval(() => { if (waiting()) go(); }, 30000);
    go();
    return () => { listeners.delete(setN); window.removeEventListener('online', go); clearInterval(t); };
  }, []);
  return n;
}
