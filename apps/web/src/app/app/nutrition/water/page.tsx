'use client';
import { dateLocale, useT } from '@/lib/i18n';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bars } from '@/components/nutrition-ui';
import { isoDay } from '@/lib/data';
import { fmt, goalsFor, myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { NutritionNav } from '../nav';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { XIcon } from '@/components/icons';

type Entry = { id: string; ml: number; logged_at: string };

export default function WaterPage() {
  const tx = useT();
  const today = isoDay(new Date());
  const [athleteId, setAthleteId] = useState('');
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const [days, setDays] = useState<{ day: string; ml: number }[]>([]);
  const [amount, setAmount] = useState('250');
  const [unit, setUnit] = useState<'ml' | 'l'>('ml');
  const [error, setError] = useState('');
  const [v, setV] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      let me: string;
      try { me = await myAthleteId(); } catch (e) { if (live) { setError(friendly(e)); setEntries([]); } return; }
      const from = new Date(); from.setDate(from.getDate() - 13);
      const [e, g, h] = await Promise.all([
        supabase.from('water_tracking').select('id, ml, logged_at').eq('athlete_id', me).eq('day', today).order('logged_at'),
        goalsFor(me, today),
        supabase.from('nutrition_daily').select('day, water_ml').eq('athlete_id', me).gte('day', isoDay(from)).order('day'),
      ]);
      if (!live) return;
      setAthleteId(me); setEntries(e.data ?? []); setGoal(g?.water_ml ?? null);
      const by = new Map((h.data ?? []).map((r) => [r.day, r.water_ml ?? 0]));
      setDays(Array.from({ length: 14 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); const k = isoDay(d); return { day: k, ml: by.get(k) ?? 0 }; }));
    })();
    return () => { live = false; };
  }, [today, v]);

  async function add(ml: number) {
    if (!Number.isFinite(ml) || ml < 1 || ml > 5000) return setError(tx('Enter between 1 ml and 5 litres at a time.'));
    setError('');
    const { error } = await supabase.from('water_tracking').insert({ athlete_id: athleteId, day: today, ml: Math.round(ml) });
    if (error) return setError(tx('The water could not be saved.'));
    setV((x) => x + 1);
  }
  async function remove(id: string) {
    const { error } = await supabase.from('water_tracking').delete().eq('id', id);
    if (error) return setError(tx('It could not be removed.'));
    setV((x) => x + 1);
  }

  const drunk = (entries ?? []).reduce((a, x) => a + x.ml, 0);
  const pct = goal ? Math.min(100, (drunk / goal) * 100) : 0;

  return (
    <>
      <title>{tx('Water · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1>
      <NutritionNav current="water" />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-2xl">{tx('Water today')}</h2>
          {/* a glass that fills up */}
          <div className="mt-5 flex items-end gap-6">
            <div className="relative h-40 w-24 overflow-hidden rounded-b-2xl rounded-t-md border-2 border-line" role="progressbar" aria-label={tx('Water today')}
              aria-valuenow={drunk} aria-valuemin={0} aria-valuemax={goal ?? undefined}>
              <div className="absolute inset-0 origin-bottom bg-lane/80 transition-transform duration-500 ease-out" style={{ transform: `scaleY(${Math.min(1, (goal ? pct : Math.min(100, drunk / 30)) / 100)})` }} />
            </div>
            <div>
              <p><span className="figure text-[56px] text-lane">{fmt(drunk / 1000, 2)}</span> <span className="text-muted">{tx('litre')}</span></p>
              <p className="text-muted">{goal ? `${fmt(pct)} % of ${fmt(goal / 1000, 1)} l` : <>{tx('No water goal yet.')}{' '}<Link className="underline" href="/app/nutrition/goals">{tx('Set one')}</Link></>}</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-2">
            {[150, 250, 330, 500].map((ml) => <button key={ml} onClick={() => add(ml)} disabled={!athleteId} className="btn btn-quiet px-2">+{ml} {tx('ml')}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); add(Number(amount.replace(',', '.')) * (unit === 'l' ? 1000 : 1)); }} className="mt-3 flex gap-2">
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" aria-label={tx('Amount')} className="field flex-1" />
            <select value={unit} onChange={(e) => setUnit(e.target.value as 'ml' | 'l')} aria-label={tx('Unit')} className="field w-20"><option>{tx('ml')}</option><option>l</option></select>
            <SubmitButton className="btn btn-primary" disabled={!athleteId}>{tx('Add')}</SubmitButton>
          </form>
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          <ul className="mt-5 divide-y divide-line">
            {(entries ?? []).map((e) => (
              <li key={e.id} className="flex items-center justify-between py-2 text-sm">
                <span className="tabular-nums text-muted">{new Date(e.logged_at).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="tabular-nums">{fmt(e.ml)} {tx('ml')}</span>
                <button onClick={() => remove(e.id)} className="grid size-8 place-items-center rounded-md text-muted hover:text-danger" aria-label={tx('Remove {a} ml', { a: e.ml })}><XIcon /></button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-2xl">{tx('Last 14 days')}</h2>
          <div className="mt-6">
            <Bars unit="l" goal={goal ? goal / 1000 : null} series={[{ name: tx('Water'), color: 'var(--lane)' }]}
              data={days.map((d) => ({ label: new Date(`${d.day}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric' }), title: new Date(`${d.day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }), values: [d.ml / 1000] }))} />
          </div>
        </section>
      </div>
    </>
  );
}
