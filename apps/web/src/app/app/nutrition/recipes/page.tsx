'use client';
import { useT } from '@/lib/i18n';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MEAL_LABEL, type Recipe, TAG_LABEL, loadRecipes } from '@/lib/recipes';
import { NutritionNav } from '../nav';
import { friendly } from '@/lib/errors';

// Healthy meals with their preparation: filter on the moment of the day and on what matters to you.

const MEALS = [['', 'All'], ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']] as const;
const TAGS = ['high_protein', 'vegetarian', 'vegan', 'quick', 'meal_prep', 'recovery'];
const BAND: Record<Recipe['meal'], string> = { breakfast: 'bg-volt text-volt-ink', lunch: 'bg-turf text-white', dinner: 'bg-ink text-ground', snack: 'bg-lane text-white' };

export default function RecipesPage() {
  const tx = useT();
  const [list, setList] = useState<Recipe[] | null>(null);
  const [error, setError] = useState('');
  const [meal, setMeal] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => { loadRecipes().then(setList, (e) => { setError(friendly(e)); setList([]); }); }, []);
  const shown = useMemo(() => (list ?? []).filter((r) => (!meal || r.meal === meal) && tags.every((t) => r.tags.includes(t))), [list, meal, tags]);
  const toggle = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  return (
    <>
      <title>{tx('Recipes · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1>
      <NutritionNav current="recipes" />
      <p className="mt-6 max-w-[62ch] text-muted">{tx('Healthy meals that fit your training, with the preparation step by step. Calories and macros are per portion; one tap puts a meal in your diary.')}</p>

      <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label={tx('Meal')}>
        {MEALS.map(([v, l]) => (
          <button key={v} onClick={() => setMeal(v)} aria-pressed={meal === v}
            className="min-h-10 rounded-md border border-line bg-surface px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">{tx(l)}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={tx('Only show')}>
        {TAGS.map((t) => (
          <button key={t} onClick={() => toggle(t)} aria-pressed={tags.includes(t)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-turf aria-pressed:bg-turf-soft aria-pressed:font-semibold">{tx(TAG_LABEL[t])}</button>
        ))}
      </div>

      {error && <p role="alert" className="mt-6 text-danger">{error}</p>}
      {list === null ? <p className="mt-8 text-muted">{tx('Loading recipes…')}</p>
        : !shown.length ? <p className="mt-8 rounded-lg border border-line bg-surface px-5 py-4 text-muted">{tx('No recipes match these filters. Turn one off.')}</p>
        : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((r) => (
              <li key={r.id}>
                <Link href={`/app/nutrition/recipe?id=${r.id}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-muted">
                  <div className={`flex items-end justify-between gap-3 px-5 py-4 ${tx(BAND[r.meal])}`}>
                    <span><span className="figure text-4xl">{r.kcal}</span> <span className="text-sm opacity-80">{tx('kcal')}</span></span>
                    <span className="text-right text-sm"><span className="figure text-2xl">{Math.round(r.protein_g)} g</span><br /><span className="opacity-80">{tx('protein')}</span></span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-sm text-muted">{tx(MEAL_LABEL[r.meal])} · {r.minutes} {tx('min')}{r.servings > 1 ? ` · ${tx('{n} portions', { n: r.servings })}` : ''}</p>
                    <h2 className="mt-1 text-xl leading-tight [font-stretch:100%] group-hover:underline group-hover:underline-offset-4">{tx(r.title)}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{r.intro}</p>
                    <p className="mt-auto flex flex-wrap gap-1.5 pt-3">
                      {r.tags.map((t) => <span key={t} className="rounded-sm bg-raised px-1.5 py-0.5 text-xs">{tx(TAG_LABEL[t])}</span>)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      <p className="mt-8 text-xs text-muted">{tx('Values per portion, worked out from the NEVO food table (RIVM). Salt, pepper and herbs are not counted.')}</p>
    </>
  );
}
