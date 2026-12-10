'use client';
// Logging without signal (a gym in a basement): a set gets its id on the phone, so it can be saved later.
// When sending fails because there is no connection, the set waits on the phone (latest version per set)
// and is sent when the connection is back. Other errors (no access, a wrong value) are shown, never hidden.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SetRow = {
  id: string; workout_id: string; workout_exercise_id: string; position: number; kind: 'warmup' | 'working' | 'drop' | 'failure' | 'amrap';
  load_kg?: number | null; reps?: number | null; duration_s?: number | null; distance_m?: number | null;
  completed: boolean; completed_at: string | null;
};
const KEY = 'tb-pending-sets';
const listeners = new Set<(n: number) => void>();

function read(): Record<string, SetRow> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, SetRow>; } catch { return {}; }
}
function write(all: Record<string, SetRow>) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked: nothing more we can do here */ }
  for (const l of listeners) l(Object.keys(all).length);
}
/** No connection, as opposed to a refusal by the server. */
export function isOffline(error: { message?: string; code?: string } | null): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return !!error && !error.code && /fetch|network|load failed|timed? ?out/i.test(error.message ?? '');
}

/** Save one set. Returns 'saved', 'waiting' (on the phone, sent later) or an error text. */
export async function saveSet(row: SetRow): Promise<'saved' | 'waiting' | string> {
  const pending = read();
  if (pending[row.id] || (typeof navigator !== 'undefined' && !navigator.onLine)) {   // keep the order: an older version is still waiting
    write({ ...pending, [row.id]: row });
    void flush();
    return 'waiting';
  }
  const { error } = await supabase.from('workout_sets').upsert(row, { onConflict: 'id' });
  if (!error) return 'saved';
  if (isOffline(error)) { write({ ...read(), [row.id]: row }); return 'waiting'; }
  return 'This set could not be saved. Try again, or tell your coach if it keeps happening.';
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
  })().finally(() => { flushing = null; });
  return flushing;
}

/** How many sets wait on this phone; sends them when the connection comes back and every 30 s while any wait. */
export function usePendingSets(): number {
  const [n, setN] = useState(() => (typeof window === 'undefined' ? 0 : Object.keys(read()).length));
  useEffect(() => {
    listeners.add(setN);
    const go = () => { void flush(); };
    window.addEventListener('online', go);
    const t = setInterval(() => { if (Object.keys(read()).length) go(); }, 30000);
    go();
    return () => { listeners.delete(setN); window.removeEventListener('online', go); clearInterval(t); };
  }, []);
  return n;
}
