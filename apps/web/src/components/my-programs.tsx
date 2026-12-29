'use client';
// Somebody who trains on their own: the programs they made themselves and the ones they kept from the catalogue. (What they
// follow now is on the start page; here everything stays, also after they stopped.)
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DeleteProgram } from '@/components/delete-program';
import { useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { myAthleteId } from '@/lib/nutrition';
import { supabase, userId } from '@/lib/supabase';

type P = { id: string; title: string; duration_weeks: number | null; sessions_per_week: number };
type Row = P & { own: boolean; now: string | null };

export function MyPrograms() {
  const tx = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [v, setV] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      const f = 'id, title, duration_weeks, sessions_per_week', [me, athlete] = await Promise.all([userId(), myAthleteId()]);
      const [own, kept, on] = await Promise.all([
        supabase.from('plans').select(f).eq('owner_id', me).eq('is_public', false).is('archived_at', null).order('updated_at', { ascending: false }).limit(100),
        supabase.from('saved_plans').select(`plans(${f})`).order('created_at', { ascending: false }).limit(100),
        supabase.from('plan_assignments').select('id, plan_id').eq('athlete_id', athlete).eq('status', 'active'),
      ]);
      if (!live) return;
      if (own.error || kept.error) return setFailed(true);
      const now = new Map((on.data ?? []).map((a) => [a.plan_id, a.id])), mine = (own.data ?? []) as P[];
      setRows([...mine.map((p) => ({ ...p, own: true })), ...((kept.data ?? []) as unknown as { plans: P | null }[]).flatMap((x) => (x.plans && !mine.some((m) => m.id === x.plans!.id) ? [{ ...x.plans, own: false }] : []))].map((p) => ({ ...p, now: now.get(p.id) ?? null })).sort((a, b) => Number(!!b.now) - Number(!!a.now)));   // the one you follow first
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [v]);
  if (failed) return <p role="alert" className="mt-6 text-sm text-danger">{tx('Your programs could not be loaded. Reload the page to try again.')}</p>;
  if (!rows?.length) return null;
  return (
    <section aria-labelledby="h-mine" className="mt-8">
      <h2 id="h-mine" className="text-[28px]">{tx('My programs')}</h2>
      <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
        {rows.map((p) => (
          <li key={p.id} className="flex items-center"><Link href={p.now ? `/app/program?a=${p.now}` : `/app/programs/view?id=${p.id}`} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-4 px-4 py-3 hover:bg-raised">
            <span className="min-w-0"><span className="block font-semibold">{exText(p.title)}</span><span className="block text-sm text-muted">{[p.duration_weeks && tx('{n} weeks', { n: p.duration_weeks }), p.sessions_per_week > 0 && tx('{n}× per week', { n: p.sessions_per_week }), p.own ? tx('Made by you') : tx('Saved')].filter(Boolean).join(' · ')}</span></span>
            <span className="shrink-0 text-sm font-semibold">{p.now ? tx('Following') : <span aria-hidden="true" className="text-xl font-normal text-muted">›</span>}</span>
          </Link>{p.own && <span className="pr-2"><DeleteProgram icon solo planId={p.id} title={exText(p.title)} onDone={() => setV((x) => x + 1)} /></span>}</li>
        ))}
      </ul>
    </section>
  );
}
