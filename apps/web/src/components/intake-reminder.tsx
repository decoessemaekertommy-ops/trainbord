'use client';
import { useT } from '@/lib/i18n';
// On the client's home screen: a gym whose intake still has needed questions open.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Open = { company_id: string; name: string; left: number };

export function IntakeReminder({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [open, setOpen] = useState<Open[]>([]);
  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('company_clients').select('company_id, companies(name)').eq('athlete_id', athleteId).eq('status', 'active');
      const out: Open[] = [];
      for (const c of data ?? []) {
        const { data: st } = await supabase.rpc('intake_status', { p_company: c.company_id });
        const left = Number((st as { required_left?: number } | null)?.required_left ?? 0);
        if (left > 0) out.push({ company_id: c.company_id, name: (c.companies as unknown as { name: string } | null)?.name ?? tx('your gym'), left });
      }
      if (live) setOpen(out);
    })();
    return () => { live = false; };
  }, [athleteId]);
  if (!open.length) return null;
  return (
    <>
      {open.map((o) => (
        <section key={o.company_id} className="rounded-lg border border-ember bg-surface p-5">
          <h2 className="text-[24px]">{tx('Finish your intake for')}{' '}{o.name}</h2>
          <p className="mt-1 text-muted">{o.left} {tx('question')}{o.left === 1 ? '' : 's'} {tx('left, a few minutes. Your coach uses it to plan training that fits you.')}</p>
          <Link href={`/app/intake?company=${o.company_id}`} className="btn btn-primary mt-4">{tx('Continue the intake')}</Link>
        </section>
      ))}
    </>
  );
}
