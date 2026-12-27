'use client';
import { t as tr, useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
// The catalogue programs that fit a sport profile best, with the reason. Opens the program to start (athlete) or assign (coach).
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type CatalogPlan, type Profile, suggestPrograms } from '@trainbord/core/intake';
import { supabase } from '@/lib/supabase';

export function ProgramSuggestions({ profile, coach }: { profile: Profile; coach?: boolean }) {
  const tx = useT();
  const [plans, setPlans] = useState<CatalogPlan[] | null>(null);
  useEffect(() => {
    let live = true;
    supabase.from('plans').select('id, title, goal, level, sessions_per_week, duration_weeks').eq('is_public', true).is('archived_at', null)
      .then(({ data }) => { if (live) setPlans((data as CatalogPlan[] | null) ?? []); });
    return () => { live = false; };
  }, []);
  if (!plans) return <p className="text-muted">{tx('Looking for programs…')}</p>;
  const list = suggestPrograms(profile, plans);
  if (!list.length) {
    return <p className="text-muted">{coach ? tx('No catalogue program fits this profile well. Fill in the sport, level and training days, or build a program yourself.') : tx('Fill in your sport, level and training days above to see programs that fit you.')} <Link href="/app/programs" className="underline underline-offset-4">{tx('All programs')}</Link></p>;
  }
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
      {list.map(({ plan, why }) => (
        <li key={plan.id}>
          <Link href={`/app/programs/${coach ? 'edit' : 'view'}?id=${plan.id}`} className="block px-5 py-4 hover:bg-raised">
            <span className="block font-semibold">{exText(plan.title)}</span>
            <span className="block text-sm text-muted">{reasons(why)}{plan.duration_weeks ? ` · ${tr('{n} weeks', { n: plan.duration_weeks })}` : ''}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The reasons come from the core in English, joined with commas. */
function reasons(why: string): string {
  const all = (why[0].toLowerCase() + why.slice(1)).split(/, (?!as you planned)/).map((w) => {
    const d = /^(\d+)× a week, as you planned$/.exec(w);
    return d ? tr('{n}× a week, as you planned', { n: d[1] }) : tr(w);
  }).join(', ');
  return all[0].toUpperCase() + all.slice(1);
}
