'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// Session passes ("beurtenkaarten"). The coach gives one to an athlete; credits go by themselves:
// a group class when booked (back when cancelled), a PT or duo session when done. By hand for a no-show.
// Counting only: no payments.
import { useEffect, useState } from 'react';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

export type Pass = { id: string; kind: string; total: number; used: number; valid_until: string | null; note: string; created_at: string };
type Use = { id: string; pass_id: string; note: string; used_at: string; workout_id: string | null; workouts: { title: string } | null };
export const KIND_LABEL: Record<string, string> = { pt: 'PT and duo sessions', group: 'Group classes', any: 'Any session' };
const fmt = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

/** Credits left, and whether the pass still counts. */
export function passState(p: Pass, today = isoDay(new Date())) {
  const left = p.total - p.used;
  const expired = !!p.valid_until && p.valid_until < today;
  return { left, expired, active: left > 0 && !expired };
}

/** On the athlete's home: what is left on their passes. */
export function MyPasses({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [list, setList] = useState<Pass[]>([]);
  useEffect(() => {
    let live = true;
    supabase.from('session_passes').select('id, kind, total, used, valid_until, note, created_at').eq('athlete_id', athleteId).order('created_at', { ascending: false })
      .then(({ data }) => { if (live) setList(((data ?? []) as Pass[]).filter((p) => passState(p).active || passState(p).left === 0 && Date.now() - new Date(p.created_at).getTime() < 60 * 864e5)); });
    return () => { live = false; };
  }, [athleteId]);
  if (!list.length) return null;
  return (
    <section aria-labelledby="h-passes" className="rounded-lg border border-line bg-surface p-5">
      <h2 id="h-passes" className="text-xl">{tx('Your session passes')}</h2>
      <ul className="mt-3 space-y-3">
        {list.map((p) => { const s = passState(p); return (
          <li key={p.id}>
            <p><span className="figure text-2xl">{s.left}</span> <span className="text-muted">{tx('of')}{' '}{p.total} {tx('left ·')}{' '}{tx(KIND_LABEL[p.kind])}</span></p>
            <Bar used={p.used} total={p.total} />
            {p.valid_until && <p className="mt-1 text-xs text-muted">{tx('Valid until')}{' '}{fmt(p.valid_until)}</p>}
            {s.left === 0 && <p className="mt-1 text-sm">{tx('Used up. Ask your coach for a new pass.')}</p>}
          </li>
        ); })}
      </ul>
    </section>
  );
}

const Bar = ({ used, total }: { used: number; total: number }) => (
  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line" role="img" aria-label={tr('{a} of {b} used', { a: used, b: total })}>
    <span className="block h-full rounded-full bg-ember" style={{ width: `${(used / total) * 100}%` }} />
  </span>
);

/** On the coach's athlete page: give a pass, see what was used, use or give back a credit by hand. */
export function CoachPasses({ athleteId, name }: { athleteId: string; name: string }) {
  const tx = useT();
  const [list, setList] = useState<Pass[] | null>(null);
  const [uses, setUses] = useState<Use[]>([]);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('session_passes').select('id, kind, total, used, valid_until, note, created_at').eq('athlete_id', athleteId).order('created_at', { ascending: false });
      const ps = (data ?? []) as Pass[];
      const { data: u } = ps.length ? await supabase.from('pass_uses').select('id, pass_id, note, used_at, workout_id, workouts(title)').in('pass_id', ps.map((p) => p.id)).order('used_at', { ascending: false }) : { data: [] };
      if (live) { setList(ps); setUses((u ?? []) as unknown as Use[]); }
    })();
    return () => { live = false; };
  }, [athleteId, v]);

  async function spendOne(p: Pass) {
    const note = tx('By hand, {a}', { a: fmt(isoDay(new Date())) });
    const { error } = await supabase.rpc('use_pass_credit', { p_pass: p.id, p_note: note });
    setMsg(error ? (error.message.includes('used_up') ? tx('This pass is used up.') : tx('The credit could not be used. Try again.')) : '');
    setV((x) => x + 1);
  }
  async function giveBack(u: Use) {
    const { error } = await supabase.rpc('return_pass_credit', { p_use: u.id });
    setMsg(error ? tx('The credit could not be given back. Try again.') : '');
    setV((x) => x + 1);
  }
  async function remove(p: Pass) {
    const { error } = await supabase.from('session_passes').delete().eq('id', p.id);
    setMsg(error ? tx('The pass could not be deleted. Try again.') : '');
    setV((x) => x + 1);
  }

  if (!list) return <p className="text-muted">{tx('Loading…')}</p>;
  return (
    <div>
      {!list.length && !adding && <p className="text-muted">{tx('No passes yet. Give')}{' '}{name} {tx('a pass, for example 10 PT sessions: each finished session counts itself.')}</p>}
      <ul className="space-y-4">
        {list.map((p) => {
          const s = passState(p), mine = uses.filter((u) => u.pass_id === p.id);
          return (
            <li key={p.id} className="rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">{tx(KIND_LABEL[p.kind])}</p>
                <p className={`text-sm ${s.expired || !s.left ? 'text-danger' : 'text-muted'}`}>{s.expired ? tx('Expired') : !s.left ? tx('Used up') : tx('{a} of {b} left', { a: s.left, b: p.total })}</p>
              </div>
              <Bar used={p.used} total={p.total} />
              <p className="mt-1 text-xs text-muted">{tx('Given')}{' '}{fmt(p.created_at)}{p.valid_until ? ` · ${tr('valid until {d}', { d: fmt(p.valid_until) })}` : ''}{p.note ? ` · ${p.note}` : ''}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {s.active && <button onClick={() => spendOne(p)} className="underline underline-offset-4">{tx('Use one by hand')}</button>}
                <button onClick={() => setOpen(open === p.id ? null : p.id)} className="underline underline-offset-4" aria-expanded={open === p.id}>{open === p.id ? tx('Hide history') : tx('History ({a})', { a: mine.length })}</button>
                {!mine.length && <button onClick={() => remove(p)} className="text-muted underline underline-offset-4 hover:text-ink">{tx('Delete')}</button>}
              </div>
              {open === p.id && (
                <ul className="mt-3 divide-y divide-line text-sm">
                  {!mine.length && <li className="py-2 text-muted">{tx('Nothing used yet.')}</li>}
                  {mine.map((u) => (
                    <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span>{fmt(u.used_at)} · {u.workouts?.title ?? (u.note || tx('By hand'))}</span>
                      <button onClick={() => giveBack(u)} className="text-muted underline underline-offset-4 hover:text-ink">{tx('Give back')}</button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {msg && <p role="alert" className="mt-2 text-sm text-danger">{msg}</p>}
      <div className="mt-4">
        {adding ? <NewPass athleteId={athleteId} onDone={(ok) => { setAdding(false); if (ok) setV((x) => x + 1); }} />
          : <button onClick={() => setAdding(true)} className="btn btn-quiet">{tx('New pass')}</button>}
      </div>
    </div>
  );
}

function NewPass({ athleteId, onDone }: { athleteId: string; onDone: (ok: boolean) => void }) {
  const tx = useT();
  const [kind, setKind] = useState('pt');
  const [total, setTotal] = useState('10');
  const [until, setUntil] = useState('');
  const [note, setNote] = useState('');
  const [state, setState] = useState('');
  async function save() {
    const n = Number(total);
    if (!Number.isInteger(n) || n < 1 || n > 500) return setState(tx('A pass has 1 to 500 sessions.'));
    if (until && until < isoDay(new Date())) return setState(tx('The end date is in the past.'));
    setState(tx('Saving…'));
    const { error } = await supabase.from('session_passes').insert({ athlete_id: athleteId, kind, total: n, valid_until: until || null, note: note.trim().slice(0, 300) });
    if (error) return setState(tx('The pass could not be saved. Try again.'));
    onDone(true);
  }
  return (
    <form action={save} className="grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('For')}</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="field min-h-10">{Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select>
      </label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Sessions')}</span>
        <input value={total} onChange={(e) => setTotal(e.target.value)} inputMode="numeric" className="field min-h-10" />
      </label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Valid until')}{' '}<span className="font-normal text-muted">{tx('Optional')}</span></span>
        <input type="date" value={until} min={isoDay(new Date())} onChange={(e) => setUntil(e.target.value)} className="field min-h-10" />
      </label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Note')}{' '}<span className="font-normal text-muted">{tx('Optional')}</span></span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="field min-h-10" placeholder={tx('For example: paid in cash on 10 Dec')} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <SubmitButton className="btn btn-primary">{tx('Give pass')}</SubmitButton>
        <button type="button" onClick={() => onDone(false)} className="btn btn-quiet">{tx('Cancel')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
      <p className="text-xs text-muted sm:col-span-2">{tx('Credits go by themselves: a group class when it is booked, a PT or duo session when it is done. Trainbord keeps count only; payment happens outside the app.')}</p>
    </form>
  );
}
