import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { requireUser } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Today' };

const lane = { strength: 'bg-ember', run: 'bg-lane', hybrid: 'bg-turf', conditioning: 'bg-ember', mobility: 'bg-turf', other: 'bg-muted' } as const;

export default function TodayPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading your day…</p>}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const { db, user } = await requireUser();
  const now = new Date();
  const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
  const weekStart = new Date(dayStart); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);

  const [me, athletes, week, today, checkIns] = await Promise.all([
    db.from('profiles').select('first_name').eq('id', user.id).single(),
    db.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('coach_id', user.id).eq('status', 'active'),
    db.from('workouts').select('id', { count: 'exact', head: true }).eq('coach_id', user.id)
      .gte('scheduled_at', weekStart.toISOString()).lt('scheduled_at', weekEnd.toISOString()),
    db.from('workouts').select('id, title, kind, status, scheduled_at, athletes(first_name, last_name)')
      .eq('coach_id', user.id).gte('scheduled_at', dayStart.toISOString()).lt('scheduled_at', dayEnd.toISOString())
      .order('scheduled_at'),
    db.from('check_ins').select('id, coach_athletes!inner(coach_id)', { count: 'exact', head: true })
      .eq('coach_athletes.coach_id', user.id).not('submitted_at', 'is', null).is('reviewed_at', null),
  ]);

  const name = me.data?.first_name;
  const sessions = today.data ?? [];
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '');

  return (
    <>
      <p className="text-muted">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(40px,5vw,56px)]">{name ? `Good to see you, ${name}` : 'Today'}</h1>

      <dl className="mt-10 grid gap-px overflow-hidden rounded-lg bg-line sm:grid-cols-3">
        <Stat value={athletes.count ?? 0} label="Active athletes" />
        <Stat value={week.count ?? 0} label="Sessions planned this week" />
        <Stat value={checkIns.count ?? 0} label="Check-ins to review" accent={!!checkIns.count} />
      </dl>

      <h2 className="mt-14 text-[32px]">Today&apos;s sessions</h2>
      {sessions.length ? (
        <ul className="mt-5 divide-y divide-line rounded-lg border border-line bg-surface">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-4 px-5 py-4">
              <span className={`h-9 w-1 rounded-full ${lane[s.kind]}`} aria-hidden="true" />
              <span className="figure w-16 text-2xl">{time(s.scheduled_at)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{s.athletes ? `${s.athletes.first_name} ${s.athletes.last_name}`.trim() : 'Athlete'}</span>
                <span className="block truncate text-sm text-muted">{s.title}</span>
              </span>
              <span className="text-sm text-muted">{s.status === 'completed' ? 'Done' : s.status === 'in_progress' ? 'Running' : 'Planned'}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-line px-6 py-10">
          <p className="font-semibold">Nothing planned for today</p>
          <p className="mt-1 text-muted">
            {athletes.count ? 'Plan a session for one of your athletes to see it here.' : 'Add your first athlete, then plan their sessions.'}
          </p>
          {!athletes.count && <Link href="/app/athletes" className="btn btn-primary mt-5">Add an athlete</Link>}
        </div>
      )}
    </>
  );
}

function Stat({ value, label, accent = false }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="bg-surface p-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`figure mt-3 text-[64px] ${accent ? 'text-ember' : ''}`}>{value}</dd>
    </div>
  );
}
