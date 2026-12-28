'use client';
import { t as tr, useT } from '@/lib/i18n';
import { ProgramBrowser } from '@/components/program-browser';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { type Kind, kinds } from '@/lib/data';
import { useCompanies } from '@/lib/company';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Plan = { id: string; title: string; description: string; kind: Kind; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null; plan_workouts: { count: number }[]; plan_assignments: { status: string }[]; owner_id?: string; company_id?: string | null };
/** The coach's programs: create one, find one. `embedded`: inside the Library (no page title). */
export function ProgramsView({ embedded = false }: { embedded?: boolean }) {
  const tx = useT();
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [me, setMe] = useState('');
  const { current } = useCompanies();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    (async () => {
      // your own programs, and the ones colleagues shared with the company you work in now
      if (current === undefined) return;   // still loading the companies
      const me = await userId(), co = current?.company_id ?? null;
      const { data, error } = await supabase.from('plans')
        .select('id, title, description, kind, goal, level, sessions_per_week, duration_weeks, owner_id, company_id, plan_workouts(count), plan_assignments(status)')
        .or(co ? `owner_id.eq.${me},company_id.eq.${co}` : `owner_id.eq.${me}`).is('archived_at', null).order('updated_at', { ascending: false });
      setMe(me);
      if (error) setError(tr('Your programs could not be loaded. Reload the page to try again.'));
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, [current]);

  async function create(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title) return setError(tx('Give the program a name.'));
    const weeks = Number(form.get('weeks')) || null;
    setPending(true);
    const { data, error } = await supabase.from('plans')
      .insert({ title, kind: form.get('kind') as Kind, duration_weeks: weeks }).select('id').single();
    setPending(false);
    if (error || !data) return setError(tx('The program could not be created. Try again.'));
    router.push(`/app/programs/edit?id=${data.id}`);
  }

  return (
    <>
      {!embedded && <title>{tx('Programs · Trainbord')}</title>}
      {!embedded && <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Programs')}</h1>}
      <p className={`${embedded ? '' : 'mt-2 '}max-w-[60ch] text-muted`}>{tx('Build a program once, by week and day, and assign it to as many athletes as you like.')}</p>

      <details className="group mt-6 rounded-lg border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 text-lg font-semibold">{tx('Create program')}<span aria-hidden="true" className="text-2xl text-muted transition-transform group-open:rotate-45">+</span></summary>
        <form action={create} className="grid gap-3 border-t border-line p-5 sm:grid-cols-[2fr_1fr_110px_auto] sm:items-end">
        <label><span className="mb-1.5 block text-sm">{tx('Program name')}</span><input name="title" required maxLength={120} placeholder={tx('e.g. Half marathon + strength, 12 weeks')} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Type')}</span>
          <select name="kind" className="field">{kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}</select>
        </label>
        <label><span className="mb-1.5 block text-sm">{tx('Weeks')}</span><input name="weeks" type="number" min={1} max={104} defaultValue={8} className="field" /></label>
        <SubmitButton className="btn btn-primary" busy={pending}>{pending ? tx('Creating…') : tx('Create program')}</SubmitButton>
      </form>
      </details>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : !plans.length ? (
        <p className="mt-8 text-muted">{tx('No programs yet. Create your first one above.')}</p>
      ) : (
        <Suspense><ProgramBrowser every plans={plans} href={(id) => `/app/programs/edit?id=${id}`}
          note={(p) => { const n = p.plan_assignments.filter((a) => a.status === 'active').length; return [me && p.owner_id !== me ? tx('From a colleague') : p.company_id ? tx('Shared with your team') : '', n ? tx(n === 1 ? '{n} athlete' : '{n} athletes', { n }) : ''].filter(Boolean).join(' · '); }} /></Suspense>
      )}
    </>
  );
}
