'use client';
// On a client's page: every coach of the company who guides this client, and a way to take them yourself.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Coach = { link_id: string; coach_id: string; name: string };

export function ClientCoaches({ link, athleteId }: { link: string; athleteId: string }) {
  const [d, setD] = useState<{ company: string; name: string; me: string; coaches: Coach[] } | null>(null);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const [{ data: l }, { data: u }] = await Promise.all([
        supabase.from('coach_athletes').select('company_id, companies(name)').eq('id', link).maybeSingle(),
        supabase.auth.getUser(),
      ]);
      if (!l?.company_id) return;
      const { data } = await supabase.rpc('company_client_list', { p_company: l.company_id });
      const row = (data ?? []).find((r) => r.athlete_id === athleteId);
      if (live && row) setD({ company: l.company_id, name: (l.companies as unknown as { name: string } | null)?.name ?? '', me: u.user?.id ?? '', coaches: row.coaches as unknown as Coach[] });
    })();
    return () => { live = false; };
  }, [link, athleteId, v]);
  if (!d) return null;
  const mine = d.coaches.some((c) => c.coach_id === d.me);
  return (
    <p className="mt-2 text-sm text-muted">
      {d.name}. Coach{d.coaches.length === 1 ? '' : 'es'}: {d.coaches.length ? d.coaches.map((c) => (c.coach_id === d.me ? 'you' : c.name)).join(', ') : 'none yet'}.{' '}
      {!mine && <button onClick={async () => { const { error } = await supabase.rpc('assign_client', { p_company: d.company, p_athlete: athleteId }); setMsg(error ? ' Could not link. Try again.' : ''); setV((x) => x + 1); }} className="font-semibold text-ink underline underline-offset-4">Link to me</button>}
      {' '}<Link href="/app/team" className="underline underline-offset-4">Team</Link>{msg}
    </p>
  );
}
