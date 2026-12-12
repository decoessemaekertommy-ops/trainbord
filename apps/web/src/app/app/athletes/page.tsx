'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { levelLabel, sportLabel } from '@/lib/sport';
import { supabase, userId } from '@/lib/supabase';
import { AddAthlete } from './add-form';
import { InviteDialog } from './invite';
import { InviteClients } from '@/components/invite-clients';
import { useCompanies } from '@/lib/company';

const statusLabel = { active: 'Active', invited: 'Invited', paused: 'Paused', ended: 'Ended' } as const;
type Row = { id: string; status: keyof typeof statusLabel; started_on: string; athletes: { first_name: string; last_name: string; email: string; phone: string; user_id: string | null; sport: string; level: string; goal: string } | null };

export default function AthletesPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [inviting, setInviting] = useState<Row | null>(null);
  const [q, setQ] = useState('');

  const [v, setV] = useState(0);
  const { list: companies, current } = useCompanies();
  // with more than one company, the list shows the clients of the company you work in now
  const only = companies && companies.length > 1 ? current?.company_id : undefined;
  useEffect(() => {
    let live = true;
    (async () => {
    let query = supabase
      .from('coach_athletes')
      .select('id, status, started_on, athletes(first_name, last_name, email, phone, user_id, sport, level, goal)')
      .eq('coach_id', await userId())
      .neq('status', 'ended');
    if (only) query = query.eq('company_id', only);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (!live) return;
    setError(!!error);
    setRows((data as Row[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [v, only]);

  return (
    <>
      <title>Athletes · Trainbord</title>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-[clamp(40px,5vw,56px)]">Athletes</h1>
        <span className="flex gap-x-5 text-sm font-semibold">
          <Link href="/app/team" className="underline underline-offset-4">All clients of {current?.name || 'the company'}</Link>
          <Link href="/app/intake-questions" className="underline underline-offset-4">Intake questions</Link>
        </span>
      </div>
      <div className="mt-8"><InviteClients /></div>
      <div className="mt-8"><AddAthlete onAdded={() => setV((x) => x + 1)} /></div>
      {error ? (
        <p role="alert" className="mt-8 text-danger">Your athletes could not be loaded. Reload the page to try again.</p>
      ) : !rows ? (
        <p className="mt-8 text-muted">Loading athletes…</p>
      ) : !rows.length ? (
        <p className="mt-8 text-muted">No athletes yet. Add your first one above.</p>
      ) : (
        <>
        <label className="mt-8 block max-w-sm">
          <span className="sr-only">Search athletes</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, sport or goal" className="field" />
        </label>
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line bg-surface text-sm text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Sport and goal</th>
                <th className="px-5 py-3 font-medium">Account</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Since</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.filter((r) => {
                const t = q.trim().toLowerCase();
                const a = r.athletes;
                return !t || [a?.first_name, a?.last_name, a?.email, a && sportLabel(a.sport), a?.goal].some((x) => x?.toLowerCase().includes(t));
              }).map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-4">
                    <Link href={`/app/athletes/view?id=${r.id}`} className="block font-semibold underline-offset-4 hover:underline">{r.athletes ? `${r.athletes.first_name} ${r.athletes.last_name}`.trim() : '—'}</Link>
                    {r.athletes?.email && <span className="block text-sm text-muted">{r.athletes.email}</span>}
                  </td>
                  <td className="max-w-[280px] px-5 py-4 text-sm">
                    {r.athletes?.sport ? <span className="block">{sportLabel(r.athletes.sport)}{r.athletes.level ? ` · ${levelLabel(r.athletes.level)}` : ''}</span> : <span className="text-muted">No sport profile</span>}
                    {r.athletes?.goal && <span className="block truncate text-muted">{r.athletes.goal}</span>}
                  </td>
                  <td className="px-5 py-4 text-sm text-muted">
                    {r.athletes?.user_id ? 'Connected' : (
                      <button onClick={() => setInviting(r)} className="btn btn-quiet min-h-9 px-3 text-sm">Invite</button>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm">{statusLabel[r.status]}</td>
                  <td className="px-5 py-4 text-sm tabular-nums text-muted">
                    {new Date(r.started_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
      {inviting && (
        <InviteDialog link={inviting.id} name={`${inviting.athletes?.first_name ?? ''} ${inviting.athletes?.last_name ?? ''}`.trim()}
          email={inviting.athletes?.email ?? ''} phone={inviting.athletes?.phone ?? ''} onClose={() => setInviting(null)} />
      )}
    </>
  );
}
