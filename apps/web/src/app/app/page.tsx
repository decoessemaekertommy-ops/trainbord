'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase, userId } from '@/lib/supabase';

const lane = { strength: 'bg-ember', run: 'bg-lane', hybrid: 'bg-turf', conditioning: 'bg-ember', mobility: 'bg-turf', other: 'bg-muted' } as const;

type Session = { id: string; title: string; kind: keyof typeof lane; status: string; scheduled_at: string | null; athletes: { first_name: string; last_name: string } | null };
type Data = { name: string; athletes: number; week: number; checkIns: number; sessions: Session[]; error: boolean };

export default function TodayPage() {
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    (async () => {
      const me = await userId();
      const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
      const weekStart = new Date(dayStart); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
      const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
      const [profile, athletes, week, today, checkIns] = await Promise.all([
        supabase.from('profiles').select('first_name').eq('id', me).single(),
        supabase.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('coach_id', me).eq('status', 'active'),
        supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('coach_id', me)
          .gte('scheduled_at', weekStart.toISOString()).lt('scheduled_at', weekEnd.toISOString()),
        supabase.from('workouts').select('id, title, kind, status, scheduled_at, athletes(first_name, last_name)')
          .eq('coach_id', me).gte('scheduled_at', dayStart.toISOString()).lt('scheduled_at', dayEnd.toISOString()).order('scheduled_at'),
        supabase.from('check_ins').select('id, coach_athletes!inner(coach_id)', { count: 'exact', head: true })
          .eq('coach_athletes.coach_id', me).not('submitted_at', 'is', null).is('reviewed_at', null),
      ]);
      setD({
        name: profile.data?.first_name ?? '',
        athletes: athletes.count ?? 0,
        week: week.count ?? 0,
        checkIns: checkIns.count ?? 0,
        sessions: (today.data as Session[] | null) ?? [],
        error: [profile, athletes, week, today, checkIns].some((r) => r.error),
      });
    })();
  }, []);

  const now = new Date();
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '');

  return (
    <>
      <title>Today · Trainbord</title>
      <p className="text-muted">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-[clamp(40px,5vw,56px)]">{d?.name ? `Good to see you, ${d.name}` : 'Today'}</h1>
      {d?.error && <p role="alert" className="mt-4 text-danger">Some numbers could not be loaded. Reload the page to try again.</p>}

      <dl className="mt-10 grid gap-px overflow-hidden rounded-lg bg-line sm:grid-cols-3">
        <Stat value={d?.athletes} label="Active athletes" />
        <Stat value={d?.week} label="Sessions planned this week" />
        <Stat value={d?.checkIns} label="Check-ins to review" accent={!!d?.checkIns} />
      </dl>

      <h2 className="mt-14 text-[32px]">Today&apos;s sessions</h2>
      {!d ? null : d.sessions.length ? (
        <ul className="mt-5 divide-y divide-line rounded-lg border border-line bg-surface">
          {d.sessions.map((s) => (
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
          <p className="mt-1 text-muted">{d.athletes ? 'Plan a session for one of your athletes to see it here.' : 'Add your first athlete, then plan their sessions.'}</p>
          {!d.athletes && <Link href="/app/athletes" className="btn btn-primary mt-5">Add an athlete</Link>}
        </div>
      )}
    </>
  );
}

function Stat({ value, label, accent = false }: { value?: number; label: string; accent?: boolean }) {
  return (
    <div className="bg-surface p-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`figure mt-3 text-[64px] ${accent ? 'text-ember' : ''}`}>{value ?? '–'}</dd>
    </div>
  );
}
