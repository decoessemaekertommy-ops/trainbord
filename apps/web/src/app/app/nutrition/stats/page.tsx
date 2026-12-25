'use client';
import { dateLocale, useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { Bars } from '@/components/nutrition-ui';
import { isoDay } from '@/lib/data';
import { ATTRIBUTION, MEALS, type Meal, fmt, goalsFor, myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { NutritionNav } from '../nav';
import { friendly } from '@/lib/errors';

type Day = { day: string; kcal: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null; water_ml: number; items: number };
const RANGES = [7, 30, 90] as const;
const short = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const long = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export default function StatsPage() {
  const tx = useT();
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const [rows, setRows] = useState<Day[] | null>(null);           // last 365 days, logged days only
  const [meals, setMeals] = useState<{ day: string; meal: Meal; kcal: number | null }[]>([]);
  const [goal, setGoal] = useState<{ kcal: number | null; water: number | null }>({ kcal: null, water: null });
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      let me: string;
      try { me = await myAthleteId(); } catch (e) { setError(friendly(e)); setRows([]); return; }
      const from = new Date(); from.setDate(from.getDate() - 364);
      const [d, m, g] = await Promise.all([
        supabase.from('nutrition_daily').select('day, kcal, protein_g, carbs_g, fat_g, water_ml, items').eq('athlete_id', me).gte('day', isoDay(from)).order('day'),
        supabase.from('food_diary').select('day, food_diary_items(meal, kcal)').eq('athlete_id', me).gte('day', isoDay(new Date(Date.now() - 90 * 864e5))),
        goalsFor(me, isoDay(new Date())),
      ]);
      setRows((d.data as Day[] | null) ?? []);
      setMeals((m.data ?? []).flatMap((x) => x.food_diary_items.map((i) => ({ day: x.day, meal: i.meal, kcal: i.kcal }))));
      setGoal({ kcal: g?.kcal ?? null, water: g?.water_ml ?? null });
    })();
  }, []);

  if (!rows) return <><h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1><NutritionNav current="stats" /><p className="mt-8 text-muted">{tx('Loading statistics…')}</p></>;

  // every day in the range, also days without a log (shown as empty)
  const by = new Map(rows.map((r) => [r.day, r]));
  const days = Array.from({ length: range }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (range - 1 - i)); return isoDay(d); });
  const inRange = days.map((d) => by.get(d)).filter((r): r is Day => !!r && r.items > 0);

  // weekly totals (Monday start) over the range
  const weeks = new Map<string, number>();
  for (const d of days) {
    const dt = new Date(`${d}T12:00`); dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    const k = isoDay(dt); weeks.set(k, (weeks.get(k) ?? 0) + Number(by.get(d)?.kcal ?? 0));
  }

  // monthly averages per logged day (last 12 months)
  const months = new Map<string, Day[]>();
  for (const r of rows) if (r.items > 0) { const k = r.day.slice(0, 7); months.set(k, [...(months.get(k) ?? []), r]); }

  // per meal: average calories on days that meal was logged, in the range
  const cutoff = days[0];
  const perMeal = MEALS.map((m) => {
    const byDay = new Map<string, number>();
    for (const x of meals) if (x.meal === m.k && x.day >= cutoff) byDay.set(x.day, (byDay.get(x.day) ?? 0) + Number(x.kcal ?? 0));
    return { ...m, days: byDay.size, avg: avg([...byDay.values()]) };
  });
  const mealMax = Math.max(1, ...perMeal.map((m) => m.avg ?? 0));

  const card = 'rounded-lg border border-line bg-surface p-5';
  return (
    <>
      <title>{tx('Nutrition statistics · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <NutritionNav current="stats" />
        <div role="tablist" aria-label={tx('Period')} className="inline-flex rounded-md border border-line p-1">
          {RANGES.map((r) => (
            <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)}
              className={`min-h-9 rounded px-4 text-sm ${range === r ? 'bg-raised font-semibold' : 'text-muted'}`}>{r} {tx('days')}</button>
          ))}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-line sm:grid-cols-4">
        {[
          [tx('Average calories'), fmt(avg(inRange.map((r) => Number(r.kcal ?? 0)))), tx('kcal / day')],
          [tx('Average protein'), fmt(avg(inRange.map((r) => Number(r.protein_g ?? 0)))), tx('g / day')],
          [tx('Average water'), fmt((avg(days.map((d) => by.get(d)?.water_ml ?? 0)) ?? 0) / 1000, 2), tx('l / day')],
          [tx('Days logged'), `${inRange.length}`, tx('of {n}', { n: range })],
        ].map(([l, v, u]) => (
          <div key={l} className="bg-surface p-5"><dt className="text-sm text-muted">{tx(l)}</dt><dd className="mt-2"><span className="figure text-[40px]">{v}</span> <span className="text-sm text-muted">{u}</span></dd></div>
        ))}
      </dl>

      {error && <p role="alert" className="mt-6 text-danger">{error}</p>}
      {!error && !inRange.length && <p className="mt-6 text-muted">{tx('No food logged in this period yet. Log a few days to see trends here.')}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className={card}>
          <h2 className="text-2xl">{tx('Calories per day')}</h2>
          <div className="mt-5"><Bars unit="kcal" goal={goal.kcal} series={[{ name: tx('Calories'), color: 'var(--ember)' }]}
            data={days.map((d) => ({ label: short(d).split(' ')[0], title: long(d), values: [by.get(d)?.kcal ?? null] }))} /></div>
        </section>
        <section className={card}>
          <h2 className="text-2xl">{tx('Protein, carbohydrates and fat')}</h2>
          <div className="mt-5"><Bars unit="g" series={[{ name: tx('Protein'), color: 'var(--ember)' }, { name: tx('Carbohydrates'), color: 'var(--lane)' }, { name: tx('Fat'), color: 'var(--turf)' }]}
            data={days.map((d) => { const r = by.get(d); return { label: short(d).split(' ')[0], title: long(d), values: [r?.protein_g ?? null, r?.carbs_g ?? null, r?.fat_g ?? null] }; })} /></div>
        </section>
        <section className={card}>
          <h2 className="text-2xl">{tx('Calories per week')}</h2>
          <div className="mt-5"><Bars unit="kcal" goal={goal.kcal ? goal.kcal * 7 : null} series={[{ name: tx('Calories'), color: 'var(--ember)' }]}
            data={[...weeks].map(([w, k]) => ({ label: short(w), title: tx('Week of {a}', { a: short(w) }), values: [k] }))} /></div>
        </section>
        <section className={card}>
          <h2 className="text-2xl">{tx('Water per day')}</h2>
          <div className="mt-5"><Bars unit="l" goal={goal.water ? goal.water / 1000 : null} series={[{ name: tx('Water'), color: 'var(--lane)' }]}
            data={days.map((d) => ({ label: short(d).split(' ')[0], title: long(d), values: [(by.get(d)?.water_ml ?? 0) / 1000] }))} /></div>
        </section>
        <section className={card}>
          <h2 className="text-2xl">{tx('Calories per meal')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('Average on the days the meal was logged, last')}{' '}{range} {tx('days.')}</p>
          <ul className="mt-5 space-y-3">
            {perMeal.map((m) => (
              <li key={m.k}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{tx(m.n)}</span><span className="tabular-nums text-muted"><span className="text-ink">{fmt(m.avg)}</span> {tx('kcal ·')}{' '}{m.days} {tx(m.days === 1 ? 'day' : 'days')}</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ember" style={{ width: `${((m.avg ?? 0) / mealMax) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className={card}>
          <h2 className="text-2xl">{tx('Monthly averages')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('Per logged day.')}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm tabular-nums">
              <thead className="text-muted"><tr><th className="pb-2 text-left font-medium">{tx('Month')}</th><th className="pb-2 text-right font-medium">{tx('kcal')}</th><th className="pb-2 text-right font-medium">{tx('Protein')}</th><th className="pb-2 text-right font-medium">{tx('Carbs')}</th><th className="pb-2 text-right font-medium">{tx('Fat')}</th><th className="pb-2 text-right font-medium">{tx('Water')}</th><th className="pb-2 text-right font-medium">{tx('Days')}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {[...months].reverse().map(([k, list]) => (
                  <tr key={k}>
                    <td className="py-2">{new Date(`${k}-15T12:00`).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })}</td>
                    <td className="py-2 text-right">{fmt(avg(list.map((r) => Number(r.kcal ?? 0))))}</td>
                    <td className="py-2 text-right">{fmt(avg(list.map((r) => Number(r.protein_g ?? 0))))} g</td>
                    <td className="py-2 text-right">{fmt(avg(list.map((r) => Number(r.carbs_g ?? 0))))} g</td>
                    <td className="py-2 text-right">{fmt(avg(list.map((r) => Number(r.fat_g ?? 0))))} g</td>
                    <td className="py-2 text-right">{fmt((avg(list.map((r) => r.water_ml)) ?? 0) / 1000, 1)} l</td>
                    <td className="py-2 text-right">{list.length}</td>
                  </tr>
                ))}
                {!months.size && <tr><td colSpan={7} className="py-4 text-muted">{tx('No months with logs yet.')}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <p className="mt-4 text-xs text-muted">{tx(ATTRIBUTION)}</p>
    </>
  );
}
