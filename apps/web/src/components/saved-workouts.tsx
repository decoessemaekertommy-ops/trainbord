'use client';
// Saved workouts: the ones I saved from the generator or built by hand, and the ones colleagues of my company
// shared. Shown at the bottom of the generator and as a tab in the Library. Who may read, share or delete is
// decided by the database (saved_workouts(), own_workouts and plan_workouts rules); this only lists and asks.
import { exName } from '@/lib/i18n/exercises';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { kinds } from '@/lib/data';
import { useT, dateLocale } from '@/lib/i18n';
import { useCompanies } from '@/lib/company';
import { supabase } from '@/lib/supabase';

type Saved = { id: string; source: string; title: string; kind: string; minutes: number | null; owner_name: string | null; company_id: string | null; mine: boolean; updated_at: string; items: number };
type Item = { position: number; exercise_name: string; group_label: string | null; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null; rest_s: number | null; notes: string };
const OWN_KIND: Record<string, string> = { pt: 'Personal training', duo: 'Duo training', groep: 'Group training', les: 'Group class' };

function dose(it: Item): string {
  const reps = it.reps_min == null ? '' : it.reps_max && it.reps_max !== it.reps_min ? `${it.reps_min}–${it.reps_max}` : String(it.reps_min);
  const time = it.duration_s ? (it.duration_s >= 60 ? `${Math.round(it.duration_s / 60)} min` : `${it.duration_s} s`) : '';
  const what = reps || time;
  return [it.sets && what ? `${it.sets} × ${what}` : what || (it.sets ? `${it.sets} ×` : ''), it.rest_s ? `rest ${it.rest_s} s` : ''].filter(Boolean).join(' · ');
}

export function SavedWorkouts({ heading = true }: { heading?: boolean }) {
  const tx = useT();
  const { current } = useCompanies();
  const [rows, setRows] = useState<Saved[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'mine' | 'team'>('mine');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState('');
  const [items, setItems] = useState<Record<string, Item[]>>({});
  const [sure, setSure] = useState('');
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    supabase.rpc('saved_workouts').then(({ data, error: e }) => {
      if (!live) return;
      if (e) return setError(tx('Your saved workouts could not be loaded. Check your connection and try again.'));
      setRows((data ?? []) as Saved[]);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on change only
  }, [v]);

  const team = current?.is_coach ? current : null;   // the company a workout is shared with
  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (rows ?? []).filter((r) => (tab === 'mine' ? r.mine : !r.mine) && words.every((w) => `${r.title} ${r.owner_name ?? ''}`.toLowerCase().includes(w)));
  }, [rows, tab, q]);
  const mineN = (rows ?? []).filter((r) => r.mine).length, teamN = (rows ?? []).length - mineN;

  async function details(r: Saved) {
    if (open === r.id) return setOpen('');
    setOpen(r.id);
    if (r.source !== 'generator' || items[r.id]) return;
    const { data } = await supabase.from('plan_items').select('position, exercise_name, group_label, sets, reps_min, reps_max, duration_s, rest_s, notes').eq('plan_workout_id', r.id).order('position');
    setItems((x) => ({ ...x, [r.id]: (data ?? []) as Item[] }));
  }
  async function share(r: Saved, on: boolean) {
    setError('');
    const table = r.source === 'own' ? 'own_workouts' : 'plan_workouts';
    const { error: e } = await supabase.from(table).update({ company_id: on ? team?.company_id ?? null : null }).eq('id', r.id);
    if (e) return setError(tx('Sharing did not work. Only a coach of the company can share with it.'));
    setV((x) => x + 1);
  }
  async function remove(r: Saved) {
    if (sure !== r.id) return setSure(r.id);
    setSure(''); setError('');
    const table = r.source === 'own' ? 'own_workouts' : 'plan_workouts';
    const { error: e } = await supabase.from(table).delete().eq('id', r.id);
    // sessions already planned from it keep their exercises (they were copied when planned)
    if (e) return setError(tx('The workout could not be deleted. Try again.'));
    setV((x) => x + 1);
  }

  const kindLabel = (r: Saved) => tx(r.source === 'own' ? OWN_KIND[r.kind] ?? 'Workout' : kinds.find((k) => k.v === r.kind)?.l ?? 'Workout');

  return (
    <section aria-labelledby={heading ? 'h-saved' : undefined} className={heading ? 'mt-14' : ''}>
      {heading && <>
        <h2 id="h-saved" className="text-[28px]">{tx('Saved workouts')}</h2>
        <p className="mt-1 max-w-[62ch] text-muted">{tx('The workouts you saved from the generator or built yourself, and the ones colleagues of your team shared.')}</p>
      </>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={tx('Saved workouts')} className="inline-flex rounded-md border border-line bg-surface p-1">
          {(['mine', 'team'] as const).map((k) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
              className="min-h-10 rounded px-4 text-sm font-medium text-muted aria-selected:bg-raised aria-selected:text-ink">
              {k === 'mine' ? tx('My workouts') : tx('From the team')}{rows ? <span className="ml-1.5 text-muted">{k === 'mine' ? mineN : teamN}</span> : null}
            </button>
          ))}
        </div>
        {(rows?.length ?? 0) > 6 && (
          <label className="min-w-[200px] flex-1 sm:max-w-xs"><span className="sr-only">{tx('Search')}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search by name')} className="field" />
          </label>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {!rows && !error && <p className="mt-4 text-muted">{tx('Loading…')}</p>}
      {rows && list.length === 0 && (
        <p className="mt-4 max-w-[62ch] rounded-md border border-dashed border-line p-5 text-muted">
          {tab === 'mine'
            ? (q ? tx('No saved workout with that name.') : tx('Nothing saved yet. Make a workout in the generator and tap Save, or build your own: it appears here.'))
            : team ? tx('Your colleagues have not shared a workout yet. Share one of yours under My workouts, so your team can use it too.')
              : tx('You do not work in a company with colleagues yet. Workouts your team shares appear here.')}
        </p>
      )}
      {list.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
          {list.map((r) => (
            <li key={r.id} className="p-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <p className="font-semibold">{r.title}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {[kindLabel(r), r.minutes ? `${r.minutes} min` : '', r.source === 'own' ? (r.items === 1 ? tx('1 block') : tx('{n} blocks', { n: r.items })) : (r.items === 1 ? tx('1 exercise') : tx('{n} exercises', { n: r.items })),
                      !r.mine && r.owner_name ? tx('by {name}', { name: r.owner_name }) : '', r.mine && r.company_id ? tx('Shared with your team') : '',
                      new Date(r.updated_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.source === 'generator'
                    ? <>
                        <button type="button" onClick={() => details(r)} aria-expanded={open === r.id} className="btn btn-quiet min-h-10 px-3 text-sm">{open === r.id ? tx('Hide') : tx('Exercises')}</button>
                        <Link href={`/app/calendar?saved=${r.id}`} className="btn btn-primary min-h-10 px-3 text-sm">{tx('Plan')}</Link>
                      </>
                    : <Link href={`/app/generator?m=${r.kind === 'les' ? 'ownclass' : 'own'}&own=${r.id}`} className="btn btn-primary min-h-10 px-3 text-sm">{r.mine ? tx('Open') : tx('Open a copy')}</Link>}
                </div>
              </div>
              {open === r.id && r.source === 'generator' && (
                <ol className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                  {!items[r.id] && <li className="text-muted">{tx('Loading…')}</li>}
                  {items[r.id]?.length === 0 && <li className="text-muted">{tx('No exercises in this workout.')}</li>}
                  {items[r.id]?.map((it) => (
                    <li key={it.position} className="flex flex-wrap justify-between gap-x-4">
                      <span>{it.group_label ? <span className="mr-2 text-muted">{it.group_label}</span> : null}{exName(it.exercise_name)}</span>
                      <span className="figure text-muted">{dose(it)}</span>
                    </li>
                  ))}
                </ol>
              )}
              {r.mine && (
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  {team && (
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-2">
                      <input type="checkbox" checked={!!r.company_id} onChange={(e) => share(r, e.target.checked)} className="size-4 accent-ink" />
                      {tx('Share with {company}', { company: team.name || tx('your team') })}
                    </label>
                  )}
                  <button type="button" onClick={() => remove(r)} onBlur={() => setSure('')} className={`min-h-10 underline underline-offset-4 ${sure === r.id ? 'font-semibold text-danger' : 'text-muted hover:text-ink'}`}>
                    {sure === r.id ? tx('Tap again to delete') : tx('Delete')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
