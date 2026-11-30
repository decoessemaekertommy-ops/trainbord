'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { type Kind, kindBar, kinds } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

type Plan = { id: string; title: string; kind: Kind; duration_weeks: number | null; plan_workouts: { count: number }[]; plan_assignments: { status: string }[] };

export default function ProgramsPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('plans')
        .select('id, title, kind, duration_weeks, plan_workouts(count), plan_assignments(status)')
        .eq('owner_id', await userId()).is('archived_at', null).order('updated_at', { ascending: false });
      if (error) setError('Your programs could not be loaded. Reload the page to try again.');
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, []);

  async function create(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title) return setError('Give the program a name.');
    const weeks = Number(form.get('weeks')) || null;
    setPending(true);
    const { data, error } = await supabase.from('plans')
      .insert({ title, kind: form.get('kind') as Kind, duration_weeks: weeks }).select('id').single();
    setPending(false);
    if (error || !data) return setError('The program could not be created. Try again.');
    router.push(`/app/programs/edit?id=${data.id}`);
  }

  return (
    <>
      <title>Programs · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">Programs</h1>
      <p className="mt-2 max-w-[60ch] text-muted">Build a program once, by week and day, and assign it to as many athletes as you like.</p>

      <form action={create} className="mt-8 grid gap-3 rounded-lg border border-line bg-surface p-5 sm:grid-cols-[2fr_1fr_110px_auto] sm:items-end">
        <label><span className="mb-1.5 block text-sm">Program name</span><input name="title" required maxLength={120} placeholder="e.g. Half marathon + strength, 12 weeks" className="field" /></label>
        <label><span className="mb-1.5 block text-sm">Type</span>
          <select name="kind" className="field">{kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</select>
        </label>
        <label><span className="mb-1.5 block text-sm">Weeks</span><input name="weeks" type="number" min={1} max={104} defaultValue={8} className="field" /></label>
        <button className="btn btn-primary" disabled={pending}>{pending ? 'Creating…' : 'Create program'}</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {!plans ? <p className="mt-8 text-muted">Loading programs…</p> : !plans.length ? (
        <p className="mt-8 text-muted">No programs yet. Create your first one above.</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {plans.map((p) => {
            const active = p.plan_assignments.filter((a) => a.status === 'active').length;
            const n = p.plan_workouts[0]?.count ?? 0;
            return (
              <li key={p.id}>
                <Link href={`/app/programs/edit?id=${p.id}`} className="flex gap-4 rounded-lg border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-muted">
                  <span className={`w-1 shrink-0 rounded-full ${kindBar[p.kind]}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{p.title}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {[p.duration_weeks && `${p.duration_weeks} weeks`, `${n} ${n === 1 ? 'workout' : 'workouts'}`, `${active} ${active === 1 ? 'athlete' : 'athletes'}`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
