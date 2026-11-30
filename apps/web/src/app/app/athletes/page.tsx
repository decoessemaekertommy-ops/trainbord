'use client';
import { useEffect, useState } from 'react';
import { supabase, userId } from '@/lib/supabase';
import { AddAthlete } from './add-form';
import { InviteDialog } from './invite';

const statusLabel = { active: 'Active', invited: 'Invited', paused: 'Paused', ended: 'Ended' } as const;
type Row = { id: string; status: keyof typeof statusLabel; started_on: string; athletes: { first_name: string; last_name: string; email: string; phone: string; user_id: string | null } | null };

export default function AthletesPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [inviting, setInviting] = useState<Row | null>(null);

  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
    const { data, error } = await supabase
      .from('coach_athletes')
      .select('id, status, started_on, athletes(first_name, last_name, email, phone, user_id)')
      .eq('coach_id', await userId())
      .neq('status', 'ended')
      .order('created_at', { ascending: false });
    if (!live) return;
    setError(!!error);
    setRows((data as Row[] | null) ?? []);
    })();
    return () => { live = false; };
  }, [v]);

  return (
    <>
      <title>Athletes · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Athletes</h1>
      <div className="mt-8"><AddAthlete onAdded={() => setV((x) => x + 1)} /></div>
      {error ? (
        <p role="alert" className="mt-8 text-danger">Your athletes could not be loaded. Reload the page to try again.</p>
      ) : !rows ? (
        <p className="mt-8 text-muted">Loading athletes…</p>
      ) : !rows.length ? (
        <p className="mt-8 text-muted">No athletes yet. Add your first one above.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[560px] text-left">
            <thead className="border-b border-line bg-surface text-sm text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Account</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Since</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-4">
                    <span className="block font-semibold">{r.athletes ? `${r.athletes.first_name} ${r.athletes.last_name}`.trim() : '—'}</span>
                    {r.athletes?.email && <span className="block text-sm text-muted">{r.athletes.email}</span>}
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
      )}
      {inviting && (
        <InviteDialog link={inviting.id} name={`${inviting.athletes?.first_name ?? ''} ${inviting.athletes?.last_name ?? ''}`.trim()}
          email={inviting.athletes?.email ?? ''} phone={inviting.athletes?.phone ?? ''} onClose={() => setInviting(null)} />
      )}
    </>
  );
}
