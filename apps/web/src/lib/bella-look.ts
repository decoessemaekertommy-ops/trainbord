'use client';
// The look of this person's own Bella, for every place she shows up. Kept in the account (profiles.bella), with a copy on
// this device so she looks right at once.
import { useSyncExternalStore } from 'react';
import { type BellaLook, cleanLook } from '@trainbord/core/bella-look';
import { readLasting, writeLasting } from '@/lib/cache';
import { setBellaName } from '@/lib/i18n';
import { supabase, userId } from '@/lib/supabase';

const NONE: BellaLook = {};
let now: BellaLook = NONE;
const ears = new Set<() => void>();
function put(l: BellaLook) { if (JSON.stringify(l) === JSON.stringify(now)) return; now = l; setBellaName(l.name ?? null); for (const f of ears) f(); }
const subscribe = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const useBellaLook = (): BellaLook => useSyncExternalStore(subscribe, () => now, () => NONE);

/** Called once by the app after signing in; `out` when somebody signs out. */
export async function loadBellaLook() {
  const kept = readLasting<BellaLook>('bella-look'); if (kept) put(cleanLook(kept));
  const { data, error } = await supabase.from('profiles').select('bella').eq('id', await userId()).maybeSingle();
  if (error) return;
  const l = cleanLook(data?.bella); writeLasting('bella-look', l); put(l);
}
export const forgetBellaLook = () => put(NONE);

export async function saveBellaLook(l: BellaLook): Promise<boolean> {
  const c = cleanLook(l), { data, error } = await supabase.from('profiles').update({ bella: Object.keys(c).length ? c : null }).eq('id', await userId()).select('id');
  if (error || !data?.length) return false;
  writeLasting('bella-look', c); put(c); return true;
}
