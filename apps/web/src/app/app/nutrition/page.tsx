'use client';
import { t as tr, dateLocale, useT } from '@/lib/i18n';
import { FuelCard } from '@/components/fuel-card';
import { useRecoveryPlan } from '@/lib/fuel';
import { total } from '@trainbord/core/nutrition';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CalorieRing, Progress } from '@/components/nutrition-ui';
import { isoDay } from '@/lib/data';
import { ATTRIBUTION, FOOD_COLS, type Food, type Goals, type Item, MEALS, type Meal, fmt, goalsFor, myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { AddFood, Amount, Modal } from './add-food';
import { NutritionNav } from './nav';
import { GoalSetup } from './setup';
import { friendly } from '@/lib/errors';

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Dashboard /></Suspense>;
}

const addDays = (day: string, n: number) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return isoDay(d); };

function Dashboard() {
  const tx = useT();
  const router = useRouter();
  const day = useSearchParams().get('d') ?? isoDay(new Date());
  const [athleteId, setAthleteId] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [firstTime, setFirstTime] = useState(false);   // no goals ever set: offer the setup
  const [setup, setSetup] = useState(false);
  const [water, setWater] = useState(0);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<{ item: Item; food: Food } | null>(null);
  const [v, setV] = useState(0);
  const reload = () => setV((x) => x + 1);

  useEffect(() => {
    let live = true;
    (async () => {
      let me: string;
      try { me = await myAthleteId(); } catch (e) { if (live) { setError(friendly(e)); setItems([]); } return; }
      const [diary, g, w, any] = await Promise.all([
        supabase.from('food_diary').select('id, food_diary_items(*, foods(name, brand, basis))').eq('athlete_id', me).eq('day', day).maybeSingle(),
        goalsFor(me, day),
        supabase.from('water_tracking').select('ml').eq('athlete_id', me).eq('day', day),
        supabase.from('daily_nutrition_goals').select('athlete_id', { count: 'exact', head: true }).eq('athlete_id', me),
      ]);
      if (!live) return;
      setAthleteId(me);
      if (diary.error || w.error) setError(tr('Your diary could not be loaded. Reload the page to try again.'));
      setItems(((diary.data?.food_diary_items ?? []) as Item[]).sort((a, b) => a.created_at.localeCompare(b.created_at)));
      setGoals(g);
      setFirstTime(!any.error && any.count === 0);
      setWater((w.data ?? []).reduce((a, x) => a + x.ml, 0));
    })();
    return () => { live = false; };
  }, [day, v]);

  async function addWater(ml: number) {
    setWater((x) => x + ml);
    const { error } = await supabase.from('water_tracking').insert({ athlete_id: athleteId, day, ml });
    if (error) { setWater((x) => x - ml); setError(tx('The water could not be saved.')); }
  }

  async function openItem(item: Item) {
    const { data } = await supabase.from('foods').select(FOOD_COLS).eq('id', item.food_id).single();
    if (data) setEditing({ item, food: data });
  }

  const all = items ?? [];
  const t = (k: Parameters<typeof total>[1]) => total(all, k);
  const kcal = t('kcal');
  const today = isoDay(new Date());
  const label = day === today ? tr('Today') : day === addDays(today, -1) ? tr('Yesterday') : new Date(`${day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <title>{tx('Nutrition · Trainbord')}</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-full">
          <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1>
          <NutritionNav current="diary" />
        </div>
        <div className={`flex items-center gap-2 ${setup ? 'hidden' : ''}`}>
          <button className="btn btn-quiet px-3" onClick={() => router.push(`/app/nutrition?d=${addDays(day, -1)}`)} aria-label={tx('Previous day')}>←</button>
          <label><span className="sr-only">{tx('Day')}</span>
            <input type="date" value={day} max={today} onChange={(e) => e.target.value && router.push(`/app/nutrition?d=${e.target.value}`)} className="field w-auto" />
          </label>
          <button className="btn btn-quiet px-3" disabled={day >= today} onClick={() => router.push(`/app/nutrition?d=${addDays(day, 1)}`)} aria-label={tx('Next day')}>→</button>
        </div>
      </div>
      {setup ? <><button type="button" onClick={() => setSetup(false)} className="mt-4 min-h-11 text-sm underline underline-offset-4">{tx('Back to my diary')}</button><GoalSetup athleteId={athleteId} onDone={() => { setSetup(false); setFirstTime(false); reload(); }} /></> : <>
      <p className="mt-4 text-lg font-semibold">{tx(label)}</p>
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}

      <div className="flex flex-col">
      <div className="contents lg:mt-4 lg:grid lg:grid-cols-[280px_1fr_1fr] lg:gap-4">
        <section className="rounded-lg border border-line bg-surface p-5 max-lg:order-1 max-lg:mt-4" aria-label={tx('Calories')}>
          <CalorieRing eaten={kcal.value} goal={goals?.kcal ?? null} incomplete={kcal.missing} />
          <dl className="mt-4 grid grid-cols-3 text-center text-sm">
            <div><dt className="text-muted">{tx('Goal')}</dt><dd className="figure text-2xl">{fmt(goals?.kcal)}</dd></div>
            <div><dt className="text-muted">{tx('Eaten')}</dt><dd className="figure text-2xl">{fmt(kcal.value)}</dd></div>
            <div><dt className="text-muted">{tx('Remaining')}</dt><dd className="figure text-2xl">{goals?.kcal ? fmt(Math.max(0, goals.kcal - kcal.value)) : '–'}</dd></div>
          </dl>
          {!goals && (firstTime ? <button type="button" onClick={() => { setSetup(true); window.scrollTo(0, 0); }} disabled={!athleteId} className="btn btn-quiet mt-4 w-full">{tx('Set your goals')}</button> : <Link href="/app/nutrition/goals" className="btn btn-quiet mt-4 w-full">{tx('Set your goals')}</Link>)}
        </section>

        <section className="space-y-4 rounded-lg border border-line bg-surface p-5 max-lg:order-4 max-lg:mt-4" aria-label={tx('Macronutrients')}>
          <h2 className="text-2xl">{tx('Macros')}</h2>
          <Progress label={tx('Protein')} value={t('protein_g').value} missing={t('protein_g').missing} goal={goals?.protein_g} unit="g" color="bg-ember" />
          <Progress label={tx('Carbohydrates')} value={t('carbs_g').value} missing={t('carbs_g').missing} goal={goals?.carbs_g} unit="g" color="bg-lane" />
          <Progress label={tx('Fat')} value={t('fat_g').value} missing={t('fat_g').missing} goal={goals?.fat_g} unit="g" color="bg-turf" />
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4">
            <Progress label={tx('Fibre')} value={t('fiber_g').value} missing={t('fiber_g').missing} unit="g" decimals={1} />
            <Progress label={tx('Sugars')} value={t('sugars_g').value} missing={t('sugars_g').missing} unit="g" decimals={1} />
            <Progress label={tx('Saturated fat')} value={t('sat_fat_g').value} missing={t('sat_fat_g').missing} unit="g" decimals={1} />
            <Progress label={tx('Salt')} value={t('salt_g').value} missing={t('salt_g').missing} unit="g" decimals={2} />
          </div>
          {all.some((i) => i.kcal == null || i.protein_g == null) && <p className="text-xs text-muted">{tx('* Some foods have no value for this nutrient; the total counts only known values.')}</p>}
        </section>

        <section className="rounded-lg border border-line bg-surface p-5 max-lg:order-3 max-lg:mt-4" aria-label={tx('Water')}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl">{tx('Water')}</h2>
            <Link href="/app/nutrition/water" className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Details')}</Link>
          </div>
          <p className="mt-3"><span className="figure text-[48px] text-lane">{fmt(water / 1000, 2)}</span> <span className="text-muted">{goals?.water_ml ? `/ ${fmt(goals.water_ml / 1000, 1)} ` : ''}{tx('litre')}</span></p>
          {goals?.water_ml ? (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full origin-left rounded-full bg-lane transition-transform duration-300 ease-out" style={{ transform: `scaleX(${Math.min(1, water / goals.water_ml)})` }} /></div>
          ) : null}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[150, 250, 500].map((ml) => <button key={ml} onClick={() => addWater(ml)} disabled={!athleteId} className="btn btn-quiet px-2">+{ml} {tx('ml')}</button>)}
          </div>
        </section>
      </div>

      {/* meals */}
      <div className="mt-4 grid gap-2 max-lg:order-2 md:grid-cols-2 md:gap-4 lg:mt-6">
        {MEALS.map((meal) => {
          const list = all.filter((i) => i.meal === meal.k);
          const mt = (k: Parameters<typeof total>[1]) => total(list, k).value;
          return (
            <section key={meal.k} className="rounded-lg border border-line bg-surface" aria-label={tx(meal.n)}>
              <header className="flex items-center justify-between gap-3 px-4 py-3 md:px-5 md:pt-4">
                <div>
                  <h2 className="text-2xl">{tx(meal.n)}</h2>
                  <p className="text-sm tabular-nums text-muted">{tx('{k} kcal · P {p} g · C {c} g · F {f} g', { k: fmt(mt('kcal')), p: fmt(mt('protein_g')), c: fmt(mt('carbs_g')), f: fmt(mt('fat_g')) })}</p>
                </div>
                <button onClick={() => setAdding(meal.k)} disabled={!athleteId} aria-label={`${tx('Add food')}: ${tx(meal.n)}`} className="btn btn-quiet min-h-11 shrink-0 px-3 text-sm">+ {tx('Add')}</button>
              </header>
              {list.length ? (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {list.map((i) => (
                    <li key={i.id}>
                      <button onClick={() => openItem(i)} className="flex w-full items-center justify-between gap-3 px-5 py-2.5 text-left hover:bg-raised/60">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{i.foods?.name ?? tx('Food')}</span>
                          <span className="block text-xs tabular-nums text-muted">{fmt(i.amount)} {i.unit} · {tx('P {p} · C {c} · F {f}', { p: fmt(i.protein_g, 1), c: fmt(i.carbs_g, 1), f: fmt(i.fat_g, 1) })}</span>
                        </span>
                        <span className="shrink-0 tabular-nums"><b>{fmt(i.kcal)}</b> <span className="text-sm text-muted">{tx('kcal')}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 pb-4 text-sm text-muted max-md:hidden">{items ? tx('Nothing logged yet.') : tx('Loading…')}</p>}
              {list.length > 0 && <div className="h-2" />}
            </section>
          );
        })}
      </div>

      <section className="max-lg:order-5 mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-raised px-5 py-4" aria-label={tx('Day total')}>
        <p className="font-semibold">{tx('Day total')}</p>
        <p className="tabular-nums"><b className="figure text-2xl">{fmt(kcal.value)}</b> {tx('kcal · Protein')}{' '}{fmt(t('protein_g').value)} {tx('g · Carbs')}{' '}{fmt(t('carbs_g').value)} {tx('g · Fat')}{' '}{fmt(t('fat_g').value)} g</p>
      </section>
      <div className="order-6">{day === today && <TodayFuel athleteId={athleteId || null} />}</div>
      </div>
      <p className="mt-4 text-xs text-muted">{tx(ATTRIBUTION)}</p>

      {adding && <AddFood day={day} meal={adding} athleteId={athleteId} onClose={() => setAdding(null)} onAdded={() => { setAdding(null); reload(); }} />}
      {editing && (
        <Modal title={editing.food.name} onClose={() => setEditing(null)}>
          <Amount food={editing.food} item={editing.item} day={day} meal={editing.item.meal} athleteId={athleteId} onDone={() => { setEditing(null); reload(); }} />
        </Modal>
      )}
      </>}
    </>
  );
}

/** Today's food for recovery, from the training of the last days (the same plan as on the Recovery section). */
function TodayFuel({ athleteId }: { athleteId: string | null }) {
  const plan = useRecoveryPlan(athleteId);
  return plan ? <div className="mt-4"><FuelCard plan={plan} variant="nutrition" /></div> : null;
}
