'use client';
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
  return <Suspense fallback={<p className="text-muted">Loading…</p>}><Dashboard /></Suspense>;
}

const addDays = (day: string, n: number) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return isoDay(d); };

function Dashboard() {
  const router = useRouter();
  const day = useSearchParams().get('d') ?? isoDay(new Date());
  const [athleteId, setAthleteId] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [firstTime, setFirstTime] = useState(false);   // no goals ever set: show the setup first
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
      if (diary.error || w.error) setError('Your diary could not be loaded. Reload the page to try again.');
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
    if (error) { setWater((x) => x - ml); setError('The water could not be saved.'); }
  }

  async function openItem(item: Item) {
    const { data } = await supabase.from('foods').select(FOOD_COLS).eq('id', item.food_id).single();
    if (data) setEditing({ item, food: data });
  }

  const all = items ?? [];
  const t = (k: Parameters<typeof total>[1]) => total(all, k);
  const kcal = t('kcal');
  const today = isoDay(new Date());
  const label = day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <title>Nutrition · Trainbord</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">Nutrition</h1>
          <NutritionNav current="diary" />
        </div>
        <div className={`flex items-center gap-2 ${firstTime ? 'hidden' : ''}`}>
          <button className="btn btn-quiet px-3" onClick={() => router.push(`/app/nutrition?d=${addDays(day, -1)}`)} aria-label="Previous day">←</button>
          <label><span className="sr-only">Day</span>
            <input type="date" value={day} max={today} onChange={(e) => e.target.value && router.push(`/app/nutrition?d=${e.target.value}`)} className="field w-auto" />
          </label>
          <button className="btn btn-quiet px-3" disabled={day >= today} onClick={() => router.push(`/app/nutrition?d=${addDays(day, 1)}`)} aria-label="Next day">→</button>
        </div>
      </div>
      {firstTime ? <GoalSetup athleteId={athleteId} onDone={() => { setFirstTime(false); reload(); }} /> : <>
      <p className="mt-4 text-lg font-semibold">{label}</p>
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
      {day === today && <TodayFuel athleteId={athleteId || null} />}

      <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr_1fr]">
        <section className="rounded-lg border border-line bg-surface p-5" aria-label="Calories">
          <CalorieRing eaten={kcal.value} goal={goals?.kcal ?? null} incomplete={kcal.missing} />
          <dl className="mt-4 grid grid-cols-3 text-center text-sm">
            <div><dt className="text-muted">Goal</dt><dd className="figure text-2xl">{fmt(goals?.kcal)}</dd></div>
            <div><dt className="text-muted">Eaten</dt><dd className="figure text-2xl">{fmt(kcal.value)}</dd></div>
            <div><dt className="text-muted">Left</dt><dd className="figure text-2xl">{goals?.kcal ? fmt(Math.max(0, goals.kcal - kcal.value)) : '–'}</dd></div>
          </dl>
          {!goals && <Link href="/app/nutrition/goals" className="btn btn-quiet mt-4 w-full">Set your goals</Link>}
        </section>

        <section className="space-y-4 rounded-lg border border-line bg-surface p-5" aria-label="Macronutrients">
          <h2 className="text-2xl">Macros</h2>
          <Progress label="Protein" value={t('protein_g').value} missing={t('protein_g').missing} goal={goals?.protein_g} unit="g" color="bg-ember" />
          <Progress label="Carbohydrates" value={t('carbs_g').value} missing={t('carbs_g').missing} goal={goals?.carbs_g} unit="g" color="bg-lane" />
          <Progress label="Fat" value={t('fat_g').value} missing={t('fat_g').missing} goal={goals?.fat_g} unit="g" color="bg-turf" />
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4">
            <Progress label="Fibre" value={t('fiber_g').value} missing={t('fiber_g').missing} unit="g" decimals={1} />
            <Progress label="Sugars" value={t('sugars_g').value} missing={t('sugars_g').missing} unit="g" decimals={1} />
            <Progress label="Saturated fat" value={t('sat_fat_g').value} missing={t('sat_fat_g').missing} unit="g" decimals={1} />
            <Progress label="Salt" value={t('salt_g').value} missing={t('salt_g').missing} unit="g" decimals={2} />
          </div>
          {all.some((i) => i.kcal == null || i.protein_g == null) && <p className="text-xs text-muted">* Some foods have no value for this nutrient; the total counts only known values.</p>}
        </section>

        <section className="rounded-lg border border-line bg-surface p-5" aria-label="Water">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl">Water</h2>
            <Link href="/app/nutrition/water" className="text-sm text-muted underline underline-offset-4 hover:text-ink">Details</Link>
          </div>
          <p className="mt-3"><span className="figure text-[48px] text-lane">{fmt(water / 1000, 2)}</span> <span className="text-muted">{goals?.water_ml ? `/ ${fmt(goals.water_ml / 1000, 1)} ` : ''}litre</span></p>
          {goals?.water_ml ? (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full origin-left rounded-full bg-lane transition-transform duration-300 ease-out" style={{ transform: `scaleX(${Math.min(1, water / goals.water_ml)})` }} /></div>
          ) : null}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[150, 250, 500].map((ml) => <button key={ml} onClick={() => addWater(ml)} disabled={!athleteId} className="btn btn-quiet px-2">+{ml} ml</button>)}
          </div>
        </section>
      </div>

      {/* meals */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {MEALS.map((meal) => {
          const list = all.filter((i) => i.meal === meal.k);
          const mt = (k: Parameters<typeof total>[1]) => total(list, k).value;
          return (
            <section key={meal.k} className="rounded-lg border border-line bg-surface" aria-label={meal.n}>
              <header className="flex items-center justify-between gap-3 px-5 pt-4">
                <div>
                  <h2 className="text-2xl">{meal.n}</h2>
                  <p className="text-sm tabular-nums text-muted">{fmt(mt('kcal'))} kcal · P {fmt(mt('protein_g'))} g · C {fmt(mt('carbs_g'))} g · F {fmt(mt('fat_g'))} g</p>
                </div>
                <button onClick={() => setAdding(meal.k)} disabled={!athleteId} className="btn btn-primary min-h-9 px-3 text-sm">Add food</button>
              </header>
              {list.length ? (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {list.map((i) => (
                    <li key={i.id}>
                      <button onClick={() => openItem(i)} className="flex w-full items-center justify-between gap-3 px-5 py-2.5 text-left hover:bg-raised/60">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{i.foods?.name ?? 'Food'}</span>
                          <span className="block text-xs tabular-nums text-muted">{fmt(i.amount)} {i.unit} · P {fmt(i.protein_g, 1)} · C {fmt(i.carbs_g, 1)} · F {fmt(i.fat_g, 1)}</span>
                        </span>
                        <span className="shrink-0 tabular-nums"><b>{fmt(i.kcal)}</b> <span className="text-sm text-muted">kcal</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 pb-4 pt-2 text-sm text-muted">{items ? 'Nothing logged yet.' : 'Loading…'}</p>}
              {list.length > 0 && <div className="h-2" />}
            </section>
          );
        })}
      </div>

      <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-raised px-5 py-4" aria-label="Day total">
        <p className="font-semibold">Day total</p>
        <p className="tabular-nums"><b className="figure text-2xl">{fmt(kcal.value)}</b> kcal · Protein {fmt(t('protein_g').value)} g · Carbs {fmt(t('carbs_g').value)} g · Fat {fmt(t('fat_g').value)} g</p>
      </section>
      <p className="mt-4 text-xs text-muted">{ATTRIBUTION}</p>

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
