'use client';
import { useT } from '@/lib/i18n';
// On the home of someone who trains on their own, until they filled in the health check of the intake. With a coach there
// is no intake to do: the coach fills it in together with the client.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { hasCoach } from '@/lib/company';
import { supabase } from '@/lib/supabase';

export function IntakeCard({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [todo, setTodo] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([supabase.from('health_screenings').select('athlete_id').eq('athlete_id', athleteId).maybeSingle(), hasCoach(athleteId)])
      .then(([{ data, error }, coach]) => { if (live && !error && !data && !coach) setTodo(true); });
    return () => { live = false; };
  }, [athleteId]);
  if (!todo) return null;
  return (
    <section aria-labelledby="h-intake" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-5">
      <div>
        <h2 id="h-intake" className="text-xl">{tx('Get started: 3 minutes')}</h2>
        <p className="text-sm text-muted">{tx('Your sport and week, a short health check and the programs that fit you.')}</p>
      </div>
      <Link href="/app/intake" className="btn btn-primary">{tx('Start')}</Link>
    </section>
  );
}
