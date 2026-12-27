'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { levelLabel, sportsLabel } from '@/lib/sport';
import { supabase, userId } from '@/lib/supabase';
import { InviteDialog } from './invite';
import { NewAthlete } from '@/components/new-athlete';
import { useCompanies } from '@/lib/company';
import { t as tr, useT, dateLocale } from '@/lib/i18n';

const statusLabel = { active: 'Active', invited: 'Invited', paused: 'Paused', ended: 'Ended' } as const;
type Row = { id: string; athlete_id: string; status: keyof typeof statusLabel; started_on: string; athletes: { first_name: string; last_name: string; email: string; phone: string; user_id: string | null; sport: string; level: string; goal: string } | null };

// Why a client may need the coach now; each reason comes from a real record, never a guess.
type Signals = { program: Set<string>; checkin: Set<string>; unread: Set<string>; pain: Set<string>; idle: Set<string> };
type Filter = 'all' | 'active' | 'attention' | 'noprogram' | 'new';
const DAY = 864e5;

async function loadSignals(rows: Row[], me: string): Promise<Signals> {
  const ids = rows.map((r) => r.athlete_id), links = rows.map((r) => r.id);
  const since = new Date(Date.now() - 14 * DAY).toISOString();
  const [plans, checks, msgs, pain, recent] = await Promise.all([
    supabase.from('plan_assignments').select('athlete_id').in('athlete_id', ids).eq('status', 'active'),
    supabase.from('check_ins').select('coach_athlete_id').in('coach_athlete_id', links).not('submitted_at', 'is', null).is('reviewed_at', null),
    supabase.from('messages').select('coach_athlete_id').in('coach_athlete_id', links).neq('sender_id', me).is('read_at', null),
    supabase.from('workouts').select('athlete_id').in('athlete_id', ids).eq('status', 'completed').gt('pain_level', 0).gte('ended_at', since),
    supabase.from('workouts').select('athlete_id').in('athlete_id', ids).eq('status', 'completed').gte('ended_at', since),
  ]);
  const err = plans.error ?? checks.error ?? msgs.error ?? pain.error ?? recent.error;
  if (err) throw err;
  const program = new Set((plans.data ?? []).map((x) => x.athlete_id));
  const moved = new Set((recent.data ?? []).map((x) => x.athlete_id));
  return {
    program,
    checkin: new Set((checks.data ?? []).map((x) => x.coach_athlete_id)),
    unread: new Set((msgs.data ?? []).map((x) => x.coach_athlete_id)),
    pain: new Set((pain.data ?? []).map((x) => x.athlete_id)),
    // only counts for clients with a program: they were meant to train and have not for two weeks
    idle: new Set(rows.filter((r) => r.status === 'active' && program.has(r.athlete_id) && !moved.has(r.athlete_id) && Date.now() - Date.parse(r.started_on) > 14 * DAY).map((r) => r.athlete_id)),
  };
}

function reasons(r: Row, s: Signals | null): string[] {
  if (!s) return [];
  const out: string[] = [];
  if (s.pain.has(r.athlete_id)) out.push(tr('reported pain'));
  if (s.checkin.has(r.id)) out.push(tr('check-in to review'));
  if (s.unread.has(r.id)) out.push(tr('unread message'));
  if (s.idle.has(r.athlete_id)) out.push(tr('no session in 14 days'));
  return out;
}

export default function AthletesPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [inviting, setInviting] = useState<Row | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sig, setSig] = useState<Signals | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const tx = useT();

  const [v, setV] = useState(0);
  const [adding, setAdding] = useState(false);
  const { list: companies, current } = useCompanies();
  // with more than one company, the list shows the clients of the company you work in now
  const only = companies && companies.length > 1 ? current?.company_id : undefined;
  useEffect(() => {
    let live = true;
    (async () => {
    const me = await userId();
    let query = supabase
      .from('coach_athletes')
      .select('id, athlete_id, status, started_on, athletes(first_name, last_name, email, phone, user_id, sport, sports, level, goal)')
      .eq('coach_id', me)
      .neq('status', 'ended');
    if (only) query = query.eq('company_id', only);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (!live) return;
    setError(!!error);
    const list = (data as Row[] | null) ?? [];
    setRows(list);
    const cut = Date.now() - 30 * DAY;
    setFresh(new Set(list.filter((r) => Date.parse(r.started_on) >= cut).map((r) => r.id)));
    // the signals only add to the list; if they fail the list still works, just without the attention filter
    setSig(null);
    if (list.length) loadSignals(list, me).then((x) => { if (live) setSig(x); }).catch(() => {});
    })();
    return () => { live = false; };
  }, [v, only]);

  const isNew = (r: Row) => fresh.has(r.id);
  const pass: Record<Filter, (r: Row) => boolean> = {
    all: () => true,
    active: (r) => r.status === 'active',
    attention: (r) => reasons(r, sig).length > 0,
    noprogram: (r) => !!sig && !sig.program.has(r.athlete_id),
    new: isNew,
  };
  const t = q.trim().toLowerCase();
  const shown = (rows ?? []).filter((r) => {
    const a = r.athletes;
    return pass[filter](r) && (!t || [a?.first_name, a?.last_name, a?.email, a && sportsLabel(a), a?.goal].some((x) => x?.toLowerCase().includes(t)));
  });
  const FILTERS: [Filter, string][] = [['all', tx('All')], ['active', tx('Active')], ['attention', tx('Needs attention')], ['noprogram', tx('No program')], ['new', tx('New')]];

  return (
    <>
      <title>{tx('Athletes · Trainbord')}</title>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Athletes')}</h1>
        <span className="flex gap-x-5 text-sm font-semibold">
          <Link href="/app/team" className="underline underline-offset-4">{tx('All clients of')}{' '}{current?.name || tx('the company')}</Link>
          <Link href="/app/intake-questions" className="underline underline-offset-4">{tx('Intake questions')}</Link>
        </span>
      </div>
      {/* the list comes first; the form opens from the button, or by itself while there is nobody yet */}
      {!!rows?.length && <button onClick={() => setAdding((x) => !x)} aria-expanded={adding} className={`btn mt-5 ${adding ? 'btn-quiet' : 'btn-primary'}`}>{adding ? tx('Close') : tx('Add a client')}</button>}
      {(adding || (rows && !rows.length)) && <div className="mt-5"><NewAthlete onAdded={() => setV((x) => x + 1)} /></div>}
      {error ? (
        <p role="alert" className="mt-8 text-danger">{tx('Your athletes could not be loaded. Reload the page to try again.')}</p>
      ) : !rows ? (
        <p className="mt-8 text-muted">{tx('Loading athletes…')}</p>
      ) : !rows.length ? (
        <p className="mt-8 text-muted">{tx('No athletes yet. Add your first one above.')}</p>
      ) : (
        <>
        <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
          <label className="block w-full max-w-sm">
            <span className="sr-only">{tx('Search athletes')}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search by name, sport or goal')} className="field" />
          </label>
          <div role="group" aria-label={tx('Show')} className="flex flex-wrap gap-2">
            {FILTERS.map(([k, label]) => {
              const n = (rows ?? []).filter(pass[k]).length;
              const waiting = (k === 'attention' || k === 'noprogram') && !sig;
              return (
                <button key={k} type="button" aria-pressed={filter === k} disabled={waiting} onClick={() => setFilter(k)}
                  className={`min-h-9 rounded-full border px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${filter === k ? 'border-ink bg-ink text-ground' : 'border-line bg-surface hover:border-muted'}`}>
                  {tx(label)} <span className="tabular-nums opacity-70">{waiting ? '…' : n}</span>
                </button>
              );
            })}
          </div>
        </div>
        {!shown.length && <p className="mt-6 text-muted">{tx('No athletes match this search or filter.')}</p>}
        {!!shown.length && <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          {/* on a phone every client is a block of its own */}
          <table className="w-full text-left max-md:block md:min-w-[720px]">
            <thead className="border-b max-md:hidden border-line bg-surface text-sm text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">{tx('Name')}</th>
                <th className="px-5 py-3 font-medium">{tx('Sport and goal')}</th>
                <th className="px-5 py-3 font-medium">{tx('Account')}</th>
                <th className="px-5 py-3 font-medium">{tx('Status')}</th>
                <th className="px-5 py-3 font-medium">{tx('Since')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line max-md:block">
              {shown.map((r) => (
                <tr key={r.id} className="max-md:grid max-md:grid-cols-[1fr_auto] max-md:items-start max-md:gap-x-4 max-md:px-4 max-md:py-4">
                  <td className="md:px-5 md:py-4">
                    <Link href={`/app/athletes/view?id=${r.id}`} className="block font-semibold underline-offset-4 hover:underline max-md:text-lg">{r.athletes ? `${r.athletes.first_name} ${r.athletes.last_name}`.trim() : '—'}</Link>
                    {r.athletes?.email && <span className="block text-sm text-muted">{r.athletes.email}</span>}
                    {reasons(r, sig).length > 0 && <span className="mt-1 block text-sm font-semibold text-danger">{reasons(r, sig).map((x) => tx(x)).join(' · ')}</span>}
                  </td>
                  <td className="text-sm max-md:col-start-1 max-md:mt-1 max-md:text-muted md:max-w-[280px] md:px-5 md:py-4">
                    {r.athletes?.sport ? <span className="block">{sportsLabel(r.athletes)}{r.athletes.level ? ` · ${levelLabel(r.athletes.level)}` : ''}</span> : <span className="text-muted">{tx('No sport profile')}</span>}
                    {r.athletes?.goal && <span className="block truncate text-muted">{r.athletes.goal}</span>}
                  </td>
                  <td className="text-sm text-muted max-md:col-start-2 max-md:row-start-1 max-md:row-end-3 md:px-5 md:py-4">
                    {r.athletes?.user_id ? tx('Connected') : (
                      <button onClick={() => setInviting(r)} className="btn btn-quiet min-h-9 px-3 text-sm">{tx('Invite')}</button>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm max-md:hidden">
                    {tx(statusLabel[r.status])}
                    {sig && !sig.program.has(r.athlete_id) && <span className="block text-muted">{tx('No program')}</span>}
                    {isNew(r) && <span className="block text-muted">{tx('New')}</span>}
                  </td>
                  <td className="px-5 py-4 text-sm tabular-nums text-muted max-md:hidden">
                    {new Date(r.started_on).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
        </>
      )}
      {inviting && (
        <InviteDialog link={inviting.id} name={`${inviting.athletes?.first_name ?? ''} ${inviting.athletes?.last_name ?? ''}`.trim()}
          email={inviting.athletes?.email ?? ''} phone={inviting.athletes?.phone ?? ''} onClose={() => setInviting(null)} />
      )}
    </>
  );
}
