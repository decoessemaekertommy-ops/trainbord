'use client';
import { t as tr, useT } from '@/lib/i18n';
import { DeleteProgram } from '@/components/delete-program';
import { ProgramBrowser } from '@/components/program-browser';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import type { Kind } from '@/lib/data';
import { useCompanies } from '@/lib/company';
import { exText } from '@/lib/i18n/exercises';
import { supabase, userId } from '@/lib/supabase';

type Plan = { id: string; title: string; description: string; kind: Kind; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null; plan_workouts: { count: number }[]; plan_assignments: { status: string }[]; owner_id?: string; is_public?: boolean; company_id?: string | null };
/** The coach's programs: create one, find one. `embedded`: inside the Library (no page title). */
export function ProgramsView({ embedded = false }: { embedded?: boolean }) {
  const tx = useT();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [me, setMe] = useState('');
  const [v, setV] = useState(0);
  const { current } = useCompanies();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      // your own programs, and the ones colleagues shared with the company you work in now
      if (current === undefined) return;   // still loading the companies
      const me = await userId(), co = current?.company_id ?? null;
      const { data, error } = await supabase.from('plans')
        .select('id, title, description, kind, goal, level, sessions_per_week, duration_weeks, owner_id, is_public, company_id, plan_workouts(count), plan_assignments(status)')
        .or(co ? `owner_id.eq.${me},company_id.eq.${co}` : `owner_id.eq.${me}`).is('archived_at', null).order('updated_at', { ascending: false });
      setMe(me);
      if (error) setError(tr('Your programs could not be loaded. Reload the page to try again.'));
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, [current, v]);

  // what a coach (or a colleague) made stands apart from the ready-made catalogue
  const note = (p: Plan) => { const n = p.plan_assignments.filter((a) => a.status === 'active').length; return [me && p.owner_id !== me ? tx('From a colleague') : p.company_id ? tx('Shared with your team') : '', n ? tx(n === 1 ? '{n} athlete' : '{n} athletes', { n }) : ''].filter(Boolean).join(' · '); };
  const own = (plans ?? []).filter((p) => !p.is_public).sort((a, b) => Number(b.owner_id === me) - Number(a.owner_id === me));
  return (
    <>
      {!embedded && <title>{tx('Programs · Trainbord')}</title>}
      {!embedded && <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Programs')}</h1>}
      <p className={`${embedded ? '' : 'mt-2 '}max-w-[60ch] text-muted`}>{tx('Build a program once, by week and day, and assign it to as many athletes as you like.')}</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {([['ownplan', 'Build your own program', 'Choose the weeks and the days, put your own workouts on them and copy a week in one tap.'], ['', 'Have a program made', 'With a generator: strength, running, Hyrox, cycling, swimming, mobility and more. You can change everything afterwards.']] as const).map(([k, n, d]) => (
          <Link key={n} href={`/app/generator${k ? `?m=${k}` : ''}`} className="rounded-lg border border-line bg-surface p-5 transition-colors hover:border-ink"><span className="block text-lg font-semibold">{tx(n)}</span><span className="mt-1 block text-sm text-muted">{tx(d)}</span></Link>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : !plans.length ? (
        <p className="mt-8 text-muted">{tx('No programs yet. Create your first one above.')}</p>
      ) : (
        <Suspense><ProgramBrowser every plans={plans} apart={(p) => !p.is_public} href={(id) => `/app/programs/edit?id=${id}`} note={note} top={<>
          {own.length > 0 && (
            <section aria-labelledby="h-own" className="mt-10">
              <h2 id="h-own" className="text-[28px]">{tx('Made yourself')} <span className="text-lg text-muted tabular-nums">{own.length}</span></h2>
              <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
                {own.map((p) => (
                  <li key={p.id} className="flex items-center">
                    <Link href={`/app/programs/edit?id=${p.id}`} className="min-w-0 flex-1 px-4 py-3 hover:bg-raised"><span className="block font-semibold">{exText(p.title)}</span>
                      <span className="block text-sm text-muted">{[note(p), p.duration_weeks && tx('{n} weeks', { n: p.duration_weeks }), p.sessions_per_week > 0 && tx('{n}× per week', { n: p.sessions_per_week })].filter(Boolean).join(' · ')}</span></Link>
                    {p.owner_id === me && <span className="pr-2"><DeleteProgram icon planId={p.id} title={exText(p.title)} onDone={() => setV((x) => x + 1)} /></span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plans.some((p) => p.is_public) && own.length > 0 && <h2 className="mt-10 -mb-3 text-[28px]">{tx('Ready-made')}</h2>}
        </>} /></Suspense>
      )}
    </>
  );
}
