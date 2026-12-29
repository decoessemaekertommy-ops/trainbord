'use client';
// The logo and colour of the company somebody trains with or works for. They replace the champagne marks and stand next to
// the Trainbord mark. Who may read a company is decided by the database; only its admin can change it.
import { useEffect, useState } from 'react';
import { type Brand, brandColours } from '@trainbord/core/brand';
import { readLasting, shared, forgetShared, writeLasting } from '@/lib/cache';
import { supabase, userId } from '@/lib/supabase';

export type CompanyBrand = { id: string; name: string; logo: string | null; accent: string | null; colours: { light: Brand; dark: Brand } | null };
const EVENT = 'tb-brand';

async function load(): Promise<CompanyBrand | null> {
  const me = await userId();
  const team = await supabase.from('company_members').select('company_id').eq('user_id', me).eq('status', 'active').order('joined_at');
  if (team.error) throw team.error;
  let id: string | undefined;
  if (team.data.length) {
    let picked: string | null = null;
    try { picked = localStorage.getItem(`tb-company:${me}`); } catch { /* the first one then */ }
    id = (team.data.find((c) => c.company_id === picked) ?? team.data[0]).company_id;
  } else {   // a client: the company they train with, when it is one
    const { data } = await supabase.from('company_clients').select('company_id, athletes!inner(user_id)').eq('athletes.user_id', me).in('status', ['active', 'invited', 'paused']);
    if (data?.length === 1) id = data[0].company_id;
  }
  if (!id) return null;
  const { data: c } = await supabase.from('companies').select('id, name, logo, accent, status').eq('id', id).maybeSingle();
  if (!c || c.status !== 'active' || (!c.logo && !c.accent)) return null;
  return { id: c.id, name: c.name, logo: c.logo, accent: c.accent, colours: c.accent ? brandColours(c.accent) : null };
}
export function refreshBrand() { forgetShared('brand'); window.dispatchEvent(new Event(EVENT)); }

/** null: no own look, so Trainbord's. */
export function useBrand(): CompanyBrand | null {
  const [b, setB] = useState<CompanyBrand | null>(null);
  useEffect(() => {
    let live = true;
    queueMicrotask(() => { const kept = readLasting<CompanyBrand>('brand'); if (live && kept) setB(kept); });   // after the first paint, which is the same for everybody
    const read = () => { shared('brand', load).then((x) => { writeLasting('brand', x); if (live) setB(x); }).catch(() => { /* no signal: what was kept on this device */ }); };
    read();
    const other = () => { forgetShared('brand'); read(); };   // working for another company now
    window.addEventListener(EVENT, read); window.addEventListener('tb-company', other);
    return () => { live = false; window.removeEventListener(EVENT, read); window.removeEventListener('tb-company', other); };
  }, []);
  return b;
}

/** The colours of the company on the whole app, for as long as this is on screen. */
export function useBrandColours(b: CompanyBrand | null) {
  const c = b?.colours, key = c ? JSON.stringify(c) : '';
  useEffect(() => {
    if (!key) return;
    const v = JSON.parse(key) as { light: Brand; dark: Brand }, vars = (x: Brand) => `--gold:${x.gold};--gold-ink:${x.goldInk};--gold-soft:${x.goldSoft}`;
    const s = document.createElement('style');
    s.textContent = `:root,[data-theme="light"]{${vars(v.light)}}[data-theme="dark"]{${vars(v.dark)}}`;
    document.head.appendChild(s);
    return () => s.remove();
  }, [key]);
}
