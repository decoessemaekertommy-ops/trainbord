'use client';
import { allFree } from '@/lib/free';
import { t as tr, useT } from '@/lib/i18n';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { MyPrograms } from '@/components/my-programs';
import { ProgramBrowser } from '@/components/program-browser';
import { useAlone } from '@/lib/my-coaches';
import { supabase } from '@/lib/supabase';

// The athlete's side of the programs: the public catalogue, to find one and start it themselves.

type Plan = { id: string; title: string; description: string; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null };

const MADE = ['program', 'run', 'combo', 'hyroxplan', 'bike', 'swim', 'tri', 'mobility'] as const;
/** For somebody without a coach: a program made for them. With a coach, the coach makes and checks it; the links stay at the bottom. */
function MadeForYou() {
  const tx = useT();
  return (
    <section aria-labelledby="h-made" className="mt-8">
      <h2 id="h-made" className="text-[28px]">{tx('A program made for you')}</h2>
      <p className="mt-1 max-w-[60ch] text-muted">{tx('Answer a few questions. The program fits your goal, your level, your days and your injuries, with enough rest in between. It also says honestly whether your goal is within reach.')}</p>
      <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {MADE.map((k) => <li key={k}><Link href={`/app/generator?m=${k}`} className="flex h-full min-h-28 flex-col justify-between gap-3 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-ink"><ModeIcon k={k} size={32} /><span className="font-semibold leading-tight [hyphens:auto]">{tx(NAME[k])}</span></Link></li>)}
      </ul>
      <p className="mt-3 text-sm"><Link href="/app/generator?m=pt" className="inline-flex min-h-10 items-center font-semibold underline underline-offset-4">{tx('Only one workout for today')}</Link></p>
      <p className="text-sm text-muted">{tx('Heart trouble, an injury or pregnant?')} <Link href="/app/intake" className="underline underline-offset-4">{tx('Do the health check first')}</Link></p>
    </section>
  );
}
const NAME: Record<(typeof MADE)[number], string> = { program: 'Strength and fitness', run: 'Running', combo: 'Running and strength', hyroxplan: 'Hyrox', bike: 'Cycling', swim: 'Swimming', tri: 'Triathlon', mobility: 'Mobility' };

export function ProgramCatalogue() {
  const tx = useT(), alone = useAlone();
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
      <p className="mt-2 max-w-[60ch] text-muted">{tx(allFree() ? 'What do you want to do? Choose, and start today. All weeks are free until 28 February 2027.' : 'What do you want to do? Choose, and start today. Week 1 is free.')}</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : <Suspense><ProgramBrowser top={<><MyPrograms />{alone && <MadeForYou />}{alone && <h2 className="mt-10 -mb-3 text-[28px]">{tx('Ready-made')}</h2>}</>} plans={plans} href={(id) => `/app/programs/view?id=${id}`} /></Suspense>}
      <Link href="/app/generator?m=ownplan" className="mt-8 flex items-center gap-4 rounded-lg border border-dashed border-muted bg-surface p-5 transition-colors hover:border-ink">
        <ModeIcon k="ownplan" />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{tx('Build your own program')}</span><span className="mt-1 block text-sm text-muted">{tx('Choose the weeks and the days, put your own workouts on them and copy a week in one tap.')}</span></span>
      </Link>
      {!alone && <p className="mt-8 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-5 text-sm"><span className="text-muted">{tx('Made to measure')}:</span>
        {([['program', 'Program generator'], ['run', 'Running generator'], ['tri', 'Triathlon generator'], ['hyroxplan', 'Hyrox generator'], ['combo', 'Running + strength'], ['bike', 'Cycling generator'], ['swim', 'Swimming generator'], ['mobility', 'Mobility generator']] as const).map(([k, n]) => <Link key={k} href={`/app/generator?m=${k}`} className="font-semibold underline underline-offset-4">{tx(n)}</Link>)}
      </p>}
    </>
  );
}
