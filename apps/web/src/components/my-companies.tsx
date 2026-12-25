'use client';
import { dateLocale, useT } from '@/lib/i18n';
// For a client: the gyms and coaches they train with (one account for all of them), and joining one more with a code.
import { useEffect, useState } from 'react';
import { redeemCode } from '@/lib/invite';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Row = { id: string; status: string; started_on: string; company_id: string; companies: { name: string } | null };

export function MyCompanies() {
  const tx = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await myAthleteId().catch(() => '');
      const { data } = await supabase.from('company_clients').select('id, status, started_on, company_id, companies(name)').eq('athlete_id', me).order('started_on');
      if (live) setRows((data ?? []) as unknown as Row[]);
    })();
    return () => { live = false; };
  }, [v]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true); setMsg(null);
    const r = await redeemCode(code);
    setBusy(false);
    if ('error' in r) return setMsg({ ok: false, t: r.error });
    setMsg({ ok: true, t: r.ok.joined ? tx('You joined {a}. {b} sees you now.', { a: r.ok.company, b: r.ok.coach || 'Your coach' }) : tx('You were already with {a}; you are now also connected to {b}.', { a: r.ok.company, b: r.ok.coach || 'this coach' }) });
    setCode(''); setV((x) => x + 1);
  }

  const current = (rows ?? []).filter((r) => r.status !== 'ended');
  return (
    <div>
      {rows && (current.length ? (
        <ul className="divide-y divide-line rounded-md border border-line">
          {current.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span><b>{r.companies?.name ?? tx('Company')}</b><span className="block text-sm text-muted">{tx('Since')}{' '}{new Date(`${r.started_on}T12:00`).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })}{r.status === 'paused' ? tx(' · paused') : ''}</span></span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">{tx('You train on your own: no gym or coach yet.')}</p>)}
      <form onSubmit={join} className="mt-4 flex flex-wrap items-end gap-2">
        <label className="min-w-[14rem] flex-1 text-sm"><span className="mb-1 block font-semibold">{tx('Join a gym or coach')}</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={tx('Code from your coach')} autoCapitalize="characters" autoComplete="off" spellCheck={false} className="field w-full uppercase" /></label>
        <SubmitButton busy={busy} disabled={!code.trim()} className="btn btn-primary">{busy ? tx('Joining…') : tx('Join')}</SubmitButton>
      </form>
      <p className="mt-2 text-sm text-muted">{tx('Each gym only sees what you do with them. Your own workouts you share per gym, under your coaches.')}</p>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-sm ${msg.ok ? 'text-turf' : 'text-danger'}`}>{tx(msg.t)}</p>}
    </div>
  );
}
