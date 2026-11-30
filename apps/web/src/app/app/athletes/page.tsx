import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireUser } from '@/lib/supabase/server';
import { AddAthlete } from './add-form';

export const metadata: Metadata = { title: 'Athletes' };

const statusLabel = { active: 'Active', invited: 'Invited', paused: 'Paused', ended: 'Ended' } as const;

export default function AthletesPage() {
  return (
    <>
      <h1 className="text-[clamp(40px,5vw,56px)]">Athletes</h1>
      <div className="mt-8"><AddAthlete /></div>
      <Suspense fallback={<p className="mt-8 text-muted">Loading athletes…</p>}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const { db, user } = await requireUser();
  const { data, error } = await db
    .from('coach_athletes')
    .select('id, status, goals, started_on, athletes(first_name, last_name, email, user_id)')
    .eq('coach_id', user.id)
    .neq('status', 'ended')
    .order('created_at', { ascending: false });

  if (error) return <p role="alert" className="mt-8 text-danger">Your athletes could not be loaded. Reload the page to try again.</p>;
  if (!data.length) return <p className="mt-8 text-muted">No athletes yet. Add your first one above.</p>;

  return (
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
          {data.map((r) => (
            <tr key={r.id}>
              <td className="px-5 py-4">
                <span className="block font-semibold">{r.athletes ? `${r.athletes.first_name} ${r.athletes.last_name}`.trim() : '—'}</span>
                {r.athletes?.email && <span className="block text-sm text-muted">{r.athletes.email}</span>}
              </td>
              <td className="px-5 py-4 text-sm text-muted">{r.athletes?.user_id ? 'Connected' : 'Not invited yet'}</td>
              <td className="px-5 py-4 text-sm">{statusLabel[r.status]}</td>
              <td className="px-5 py-4 text-sm tabular-nums text-muted">
                {new Date(r.started_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
