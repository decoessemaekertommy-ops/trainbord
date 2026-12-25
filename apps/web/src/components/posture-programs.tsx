'use client';
// Under the overall posture of a screening: the ready-made programs that first work on that posture. The coach opens one,
// checks it and assigns it; nothing is assigned by itself.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { postureProgram } from '@trainbord/core/corrective';
import { t as tr, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

type Plan = { id: string; title: string; sessions_per_week: number; duration_weeks: number | null };

export function PosturePrograms({ type, refer }: { type: unknown; refer: unknown }) {
  const tx = useT();
  const start = postureProgram(type);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  useEffect(() => {
    if (!start) return;
    let live = true;
    supabase.from('plans').select('id, title, sessions_per_week, duration_weeks').eq('goal', 'posture').eq('is_public', true).is('archived_at', null).order('sessions_per_week')
      .then(({ data }) => { if (live) setPlans(data ?? []); });
    return () => { live = false; };
  }, [start]);
  const fit = start ? (plans ?? []).filter((p) => p.title.startsWith(start)) : [];
  if (!fit.length) return null;
  return (
    <aside className="mt-6 rounded-lg border border-line bg-surface p-4">
      <p className="font-semibold">{tx('Programs that start with this posture')}</p>
      <p className="mt-1 max-w-[65ch] text-sm text-muted">{refer === 'Advised to go' ? tx('You advised a physio or doctor: wait for their advice first.') : tx('Work on the posture first, then go on with regular training. Look at the program before you assign it.')} {tx('In the last week, do this screening again with photos and compare. Better: go on with regular training. Not yet: repeat block 2.')}</p>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {fit.map((p) => (
          <li key={p.id}><Link href={`/app/programs/edit?id=${p.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 underline-offset-4 hover:underline">
            <span className="font-medium">{tr('{n}× per week', { n: p.sessions_per_week })}</span><span className="text-sm text-muted">{p.duration_weeks ? tr('{n} weeks', { n: p.duration_weeks }) : ''}</span>
          </Link></li>
        ))}
      </ul>
    </aside>
  );
}
