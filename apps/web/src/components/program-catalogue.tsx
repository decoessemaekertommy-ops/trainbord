'use client';
import { t as tr, useT } from '@/lib/i18n';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { MyPrograms } from '@/components/my-programs';
import { ProgramBrowser } from '@/components/program-browser';
import { supabase } from '@/lib/supabase';

// The athlete's side of the programs: the public catalogue, to find one and start it themselves.

type Plan = { id: string; title: string; description: string; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null };

export function ProgramCatalogue() {
  const tx = useT();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('plans')
        .select('id, title, description, goal, level, sessions_per_week, duration_weeks')
        .eq('is_public', true).is('archived_at', null);
      if (error) setError(tr('The programs could not be loaded. Reload the page to try again.'));
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, []);

  return (
    <>
      <title>{tx('Programs · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Programs')}</h1>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('What do you want to do? Choose, and start today. Week 1 is free.')}</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <MyPrograms />
      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : <Suspense><ProgramBrowser plans={plans} href={(id) => `/app/programs/view?id=${id}`} /></Suspense>}
      <Link href="/app/generator?m=ownplan" className="mt-8 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition-colors hover:border-ink">
        <ModeIcon k="ownplan" />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{tx('Build your own program')}</span><span className="mt-1 block text-sm text-muted">{tx('Choose the weeks and the days, put your own workouts on them and copy a week in one tap.')}</span></span>
      </Link>
      <p className="mt-8 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-5 text-sm"><span className="text-muted">{tx('Made to measure')}:</span>
        {([['program', 'Program generator'], ['run', 'Running generator'], ['tri', 'Triathlon generator'], ['hyroxplan', 'Hyrox generator'], ['combo', 'Running + strength'], ['bike', 'Cycling generator'], ['swim', 'Swimming generator'], ['mobility', 'Mobility generator']] as const).map(([k, n]) => <Link key={k} href={`/app/generator?m=${k}`} className="font-semibold underline underline-offset-4">{tx(n)}</Link>)}
      </p>
    </>
  );
}
