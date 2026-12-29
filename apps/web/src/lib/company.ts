'use client';
// Where a coach works right now: the companies they are in, and the one they picked. The pick is kept on this device
// per account; every screen that works per company (athletes, invites, team, intake questions) follows it.
// What a coach may see is decided by the database, not by this pick: switching only chooses which company a screen shows.
import { useEffect, useState } from 'react';
import { forgetRecent, clearCache, shared, forgetShared } from '@/lib/cache';
import { supabase, userId } from '@/lib/supabase';

export type Membership = { company_id: string; name: string; is_admin: boolean; is_coach: boolean; active: boolean };
type State = { list: Membership[]; platformAdmin: boolean; me: string };

const EVENT = 'tb-company';
const key = (me: string) => `tb-company:${me}`;

async function load(): Promise<State> {
  const me = await userId();
  const [m, p] = await Promise.all([
    supabase.from('company_members').select('company_id, is_admin, is_coach, companies(name, status)').eq('user_id', me).eq('status', 'active').order('joined_at'),
    supabase.from('platform_admins').select('user_id').eq('user_id', me).maybeSingle(),
  ]);
  const list = (m.data ?? []).map((r) => {
    const c = r.companies as unknown as { name: string; status: string } | null;
    return { company_id: r.company_id, name: c?.name ?? '', is_admin: r.is_admin, is_coach: r.is_coach, active: c?.status === 'active' };
  }).filter((r) => r.active);
  return { list, platformAdmin: !!p.data, me };
}

/** Call after joining or leaving a company, or renaming one. */
export function refreshCompanies() {
  forgetShared('companies');
  window.dispatchEvent(new Event(EVENT));
}

export function pickCompany(id: string) {
  shared('companies', load).then((s) => {
    try { localStorage.setItem(key(s.me), id); } catch { /* private mode: this page only */ }
    clearCache();   // screens cached for the other company
    for (const k of ['badge-athletes', 'coach-counts']) forgetRecent(k);
    forgetShared('companies');
    window.dispatchEvent(new Event(EVENT));
  });
}

/**
 * The company coach screens show: only for someone in more than one company; null means "everything", as with one company.
 * Data access is decided by the database either way; this only narrows what a screen lists.
 */
export async function workingCompany(): Promise<string | null> {
  const s = await shared('companies', load);
  if (s.list.length < 2) return null;
  let picked: string | null = null;
  try { picked = localStorage.getItem(key(s.me)); } catch {}
  return (s.list.find((c) => c.company_id === picked) ?? s.list[0]).company_id;
}

/** The companies of the signed-in user and the one picked (the first one until they pick). undefined while loading. */
export function useCompanies() {
  const [s, setS] = useState<(State & { picked: string | null }) | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const read = () => shared('companies', load).then((st) => {
      let picked: string | null = null;
      try { picked = localStorage.getItem(key(st.me)); } catch {}
      if (live) setS({ ...st, picked });
    }).catch(() => { if (live) setS({ list: [], platformAdmin: false, me: '', picked: null }); });
    read();
    window.addEventListener(EVENT, read);
    return () => { live = false; window.removeEventListener(EVENT, read); };
  }, []);
  const current = s ? (s.list.find((c) => c.company_id === s.picked) ?? s.list[0] ?? null) : undefined;
  return { list: s?.list, current, platformAdmin: s?.platformAdmin ?? false, loading: !s };
}

// ── coach or own training ──────────────────────────────────────────────────────────────────────────────
// A coach also trains. "My training" shows the app as an athlete sees it, with their own profile.
const VIEW = 'tb-view';
export function readView(): 'coach' | 'athlete' {
  try { return localStorage.getItem(VIEW) === 'athlete' ? 'athlete' : 'coach'; } catch { return 'coach'; }
}
export function setView(v: 'coach' | 'athlete') {
  try { localStorage.setItem(VIEW, v); } catch {}
  window.dispatchEvent(new Event(VIEW));
}
export function useView() {
  const [v, setV] = useState<'coach' | 'athlete'>('coach');
  useEffect(() => {
    const read = () => setV(readView());
    read();
    window.addEventListener(VIEW, read);
    return () => window.removeEventListener(VIEW, read);
  }, []);
  return v;
}

/** Whether this athlete trains with a coach or a gym. Then the coach does the intake with them and the app never asks for it. */
export async function hasCoach(athlete: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    supabase.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete).neq('status', 'ended'),
    supabase.from('company_clients').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete).neq('status', 'ended'),
  ]);
  return !!a.error || !!b.error || (a.count ?? 0) + (b.count ?? 0) > 0;   // unknown (no signal): do not ask
}
