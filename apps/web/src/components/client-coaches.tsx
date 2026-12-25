'use client';
import { useT } from '@/lib/i18n';
// On a client's page: every coach of the company who guides this client, and a way to take them yourself.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Coach = { link_id: string; coach_id: string; name: string };

export function ClientCoaches({ link, athleteId }: { link: string; athleteId: string }) {
  const tx = useT();
  const [d, setD] = useState<{ company: string; name: string; me: string; coaches: Coach[] } | null>(null);
  const [minor, setMinor] = useState<{ minor: boolean; health_ok: boolean; account_ok: boolean } | null>(null);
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
      const [{ data }, g] = await Promise.all([
        supabase.rpc('company_client_list', { p_company: l.company_id }),
        supabase.rpc('client_guardian_status', { p_athlete: athleteId }),
      ]);
      if (live && g.data) setMinor(g.data as unknown as { minor: boolean; health_ok: boolean; account_ok: boolean });
      const row = (data ?? []).find((r) => r.athlete_id === athleteId);
      if (live && row) setD({ company: l.company_id, name: (l.companies as unknown as { name: string } | null)?.name ?? '', me: u.user?.id ?? '', coaches: row.coaches as unknown as Coach[] });
    })();
    return () => { live = false; };
  }, [link, athleteId, v]);
  if (!d) return null;
  const mine = d.coaches.some((c) => c.coach_id === d.me);
  return (
    <p className="mt-2 text-sm text-muted">
      {d.name}{tx('. Coach')}{d.coaches.length === 1 ? '' : 'es'}: {d.coaches.length ? d.coaches.map((c) => (c.coach_id === d.me ? 'you' : c.name)).join(', ') : tx('none yet')}.{' '}
      {!mine && <button onClick={async () => { const { error } = await supabase.rpc('assign_client', { p_company: d.company, p_athlete: athleteId }); setMsg(error ? tx(' Could not link. Try again.') : ''); setV((x) => x + 1); }} className="font-semibold text-ink underline underline-offset-4">{tx('Link to me')}</button>}
      {' '}<Link href="/app/team" className="underline underline-offset-4">{tx('Team')}</Link>{msg}
      {minor?.minor && (
        <span className={`mt-1 block ${minor.health_ok ? '' : 'font-semibold text-danger'}`}>
          {tx('Under 18.')}{' '}{!minor.account_ok ? tx('Under 13: waiting for a parent to agree before the app can be used.') : minor.health_ok ? tx('A parent agreed, health data included.') : tx('No parent agreed to health data yet: sleep, recovery, check-ins and health questions are not kept.')}
        </span>
      )}
    </p>
  );
}
