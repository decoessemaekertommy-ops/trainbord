'use client';
import { t as tr, useT } from '@/lib/i18n';
import { ModeIcon } from '@/components/modes';
import { GOAL_PHOTO, Photo } from '@/components/photo';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { GOALS, LEVELS, type Kind, goalLabel, kindBar, levelLabel } from '@/lib/data';
import { exProgram } from '@/lib/i18n/exercises';
import { supabase } from '@/lib/supabase';
import { Chips, PER_WEEK, byLevel, words } from './programs-view';

// The athlete's side of the programs: the public catalogue, to find one and start it themselves.

type Plan = { id: string; title: string; description: string; kind: Kind; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null };

export function ProgramCatalogue() {
  const tx = useT();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [per, setPer] = useState(0);
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState(0);
  const shown = useMemo(() => (plans ?? []).filter((p) => {
    if (per && (per === 5 ? p.sessions_per_week < 5 : p.sessions_per_week !== per)) return false;
    if (goal && p.goal !== goal) return false;
    if (level && p.level !== level) return false;
    const hay = words(`${tr(p.title)} ${p.title} ${p.description} ${exProgram(p.description)} ${goalLabel(p.goal)}`);
    return words(q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
  }).sort(byLevel), [plans, q, per, goal, level]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('plans')
        .select('id, title, description, kind, goal, level, sessions_per_week, duration_weeks')
        .eq('is_public', true).is('archived_at', null);
      if (error) setError(tr('The programs could not be loaded. Reload the page to try again.'));
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, []);

  return (
    <>
      <title>{tx('Programs · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Programs')}</h1>
      <p className="mt-2 max-w-[60ch] text-muted">{tx('Ready-made programs, week by week. Pick your goal and how often you can train, and start today. Week 1 is free.')}</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <h2 className="mt-8 text-[28px]">{tx('Made to measure')}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {([['program', 'Program generator', 'Choose your goal and number of weeks, for the gym or at home.'], ['run', 'Running generator', 'From your first run to a marathon, with your own days, heart rate and paces.'], ['tri', 'Triathlon generator', 'Swimming, cycling and running in one plan, from sprint to full distance.']] as const).map(([k, n, d]) => (
          <li key={k}><Link href={`/app/generator?m=${k}`} className="flex h-full items-center gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
            <ModeIcon k={k} />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{tx(n)}</span><span className="mt-1 block text-sm text-muted">{tx(d)}</span></span>
          </Link></li>
        ))}
      </ul>
      <h2 className="mt-10 text-[28px]">{tx('Ready-made programs')}</h2>

      <div className="mt-4 space-y-3">
        <label className="block max-w-md">
          <span className="sr-only">{tx('Search programs')}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search, e.g. marathon, kracht, thuis')} className="field" />
        </label>
        <Chips label={tx('Goal')} value={goal} set={setGoal} options={[['', tx('Any')], ...GOALS]} />
        <Chips label={tx('Sessions per week')} value={per} set={setPer} options={[[0, tx('Any')], ...PER_WEEK]} />
        <Chips label={tx('Level')} value={level} set={setLevel} options={[[0, tx('Any')], ...LEVELS]} />
      </div>

      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : (
        <>
          {GOAL_PHOTO[goal] && (
            <div className="mt-6 aspect-[2/1] max-h-80 w-full overflow-hidden rounded-lg bg-raised sm:aspect-[3/1]">
              <Photo name={GOAL_PHOTO[goal].name} alt={tx(GOAL_PHOTO[goal].alt)} position={GOAL_PHOTO[goal].position} sizes="(min-width: 1024px) 900px, 100vw" />
            </div>
          )}
          <p className="mt-4 text-sm text-muted" aria-live="polite">{shown.length} {tx('of')}{' '}{plans.length} {tx('programs')}</p>
          {!shown.length && <p className="mt-4">{tx('No program matches.')}{' '}<button className="underline underline-offset-4" onClick={() => { setQ(''); setPer(0); setGoal(''); setLevel(0); }}>{tx('Clear the filters')}</button></p>}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {shown.map((p) => (
              <li key={p.id}>
                <Link href={`/app/programs/view?id=${p.id}`} className="flex h-full gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
                  <span className={`w-1 shrink-0 rounded-full ${kindBar[p.kind]}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-lg font-semibold">{tx(p.title)}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {[goalLabel(p.goal), levelLabel(p.level), p.sessions_per_week > 0 && tr('{n}× per week', { n: p.sessions_per_week }), p.duration_weeks && tr('{n} weeks', { n: p.duration_weeks })].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
