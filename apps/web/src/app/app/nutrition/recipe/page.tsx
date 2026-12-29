'use client';
import { IconSwap } from '@/components/motion';
import { comma, useT } from '@/lib/i18n';
import { MEAL_PHOTO, Photo } from '@/components/photo';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { isoDay } from '@/lib/data';
import { MEALS, type Meal } from '@/lib/nutrition';
import { type Ingredient, MEAL_LABEL, type Recipe, TAG_LABEL, addRecipeToDiary, diaryMeal, loadRecipes } from '@/lib/recipes';
import { supabase } from '@/lib/supabase';
import { friendly } from '@/lib/errors';
import { CheckIcon } from '@/components/icons';

// One recipe: what it gives per portion, the ingredients (for as many portions as you cook), the preparation
// step by step, and a button that puts it in today's food diary.

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading recipe…')}</p>}><RecipeView /></Suspense>;
}

function RecipeView() {
  const tx = useT();
  const id = useSearchParams().get('id') ?? '';
  const [r, setR] = useState<Recipe | null | undefined>(undefined);
  const [ing, setIng] = useState<Ingredient[]>([]);
  const [cook, setCook] = useState(0);                       // portions to cook (0 = the recipe's own amount)
  const [portions, setPortions] = useState(1);              // portions to put in the diary
  const [meal, setMeal] = useState<Meal>('breakfast');
  const [done, setDone] = useState<boolean[]>([]);          // steps ticked off while cooking
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [all, i] = await Promise.all([
          loadRecipes(),
          supabase.from('recipe_ingredients').select('position, label, food_id, amount, foods(basis)').eq('recipe_id', id).order('position'),
        ]);
        if (!live) return;
        const found = all.find((x) => x.id === id) ?? null;
        setR(found); setIng((i.data ?? []) as Ingredient[]);
        if (found) { setMeal(diaryMeal(found)); setDone(found.steps.map(() => false)); }
      } catch { if (live) setR(null); }
    })();
    return () => { live = false; };
  }, [id]);

  if (r === undefined) return <p className="text-muted">{tx('Loading recipe…')}</p>;
  if (r === null) return <p role="alert" className="text-danger">{tx('This recipe was not found.')}{' '}<Link href="/app/nutrition/recipes" className="underline">{tx('All recipes')}</Link></p>;

  const n = cook || r.servings;
  const scale = n / r.servings;
  // "2 eieren", "1/2 avocado" or "50 g havervlokken": scale the first number of the label when cooking another amount
  const amount = (x: number) => {
    const q = Math.round(x * 4) / 4, whole = Math.floor(q), frac = ({ 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' } as Record<number, string>)[q - whole];
    return x >= 10 ? String(Math.round(x)) : whole ? `${whole}${frac}` : frac || '¼';
  };
  const scaled = (label: string) => scale === 1 ? label : label.replace(/^(\d+\/\d+|\d+(?:[.,]\d+)?)/, (m) =>
    amount((m.includes('/') ? Number(m.split('/')[0]) / Number(m.split('/')[1]) : Number(m.replace(',', '.'))) * scale));

  async function add() {
    setBusy(true); setMsg({});
    try {
      await addRecipeToDiary(r!.id, r!.servings, portions, isoDay(new Date()), meal);
      setMsg({ ok: tx('Added to {a} in today’s diary.', { a: tx(MEALS.find((m) => m.k === meal)?.n ?? '').toLowerCase() }) });
    } catch (e) { setMsg({ error: friendly(e) }); }
    setBusy(false);
  }

  return (
    <article className="max-w-5xl">
      <Link href="/app/nutrition/recipes" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← All recipes')}</Link>
      <p className="mt-4 text-muted">{tx(MEAL_LABEL[r.meal])} · {r.minutes} {tx('min ·')}{' '}{r.servings} {r.servings === 1 ? 'portion' : 'portions'}</p>
      <h1 className="mt-1 text-[clamp(32px,4.5vw,52px)]">{tx(r.title)}</h1>
      {MEAL_PHOTO[r.meal] && (
        <div className="mt-5 aspect-[21/9] max-w-3xl overflow-hidden rounded-lg bg-raised">
          <Photo name={MEAL_PHOTO[r.meal].name} alt={tx(MEAL_PHOTO[r.meal].alt)} position={MEAL_PHOTO[r.meal].position} eager sizes="(min-width: 800px) 768px, 100vw" />
        </div>
      )}
      <p className="mt-3 max-w-[65ch] text-lg text-muted">{r.intro}</p>
      <p className="mt-3 flex flex-wrap gap-1.5">{r.tags.map((t) => <span key={t} className="rounded-sm bg-raised px-2 py-1 text-sm">{tx(TAG_LABEL[t])}</span>)}</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {([['kcal', String(r.kcal), tx('per portion')], [tx('Protein'), `${Math.round(r.protein_g)} g`, ''], [tx('Carbohydrates'), `${Math.round(r.carbs_g)} g`, ''], [tx('Fat'), `${Math.round(r.fat_g)} g`, ''], [tx('Fibre'), `${Math.round(r.fiber_g)} g`, '']] as const).map(([k, v, s], i) => (
          <div key={k} className={`rounded-lg p-4 ${i === 0 ? 'bg-ink text-ground' : 'border border-line bg-surface'}`}>
            <dd className="figure text-3xl">{v}</dd><dt className={`text-sm ${i === 0 ? 'text-ground/70' : 'text-muted'}`}>{tx(k)}{s ? ` ${tx(s)}` : ''}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[340px_1fr]">
        <section aria-labelledby="h-ing">
          <div className="flex items-center justify-between gap-3">
            <h2 id="h-ing" className="text-[26px]">{tx('Ingredients')}</h2>
            <label className="flex items-center gap-2 text-sm">{tx('For')}
              <select value={n} onChange={(e) => setCook(Number(e.target.value))} className="field w-auto py-1">
                {[1, 2, 3, 4, 5, 6, 8].map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              {tx(n === 1 ? 'portion' : 'portions')}
            </label>
          </div>
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {ing.map((i) => <li key={i.position} className="px-4 py-2.5">{scaled(i.label)}</li>)}
          </ul>
        </section>

        <section aria-labelledby="h-steps">
          <h2 id="h-steps" className="text-[26px]">{tx('Preparation')}</h2>
          <ol className="mt-3 space-y-3">
            {r.steps.map((s, i) => (
              <li key={i}>
                <label className={`flex cursor-pointer gap-4 rounded-lg border border-line bg-surface p-4 ${done[i] ? 'opacity-55' : ''}`}>
                  <input type="checkbox" checked={!!done[i]} onChange={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))} className="sr-only" />
                  <span aria-hidden="true" className={`figure grid size-9 shrink-0 place-items-center rounded-full text-lg ${done[i] ? 'bg-turf text-white' : 'bg-raised'}`}><IconSwap on={!!done[i]} a={i + 1} b={<CheckIcon size={18} />} /></span>
                  <span className={`pt-1 ${done[i] ? 'line-through' : ''}`}><span className="sr-only">{tx('Step')}{' '}{i + 1}: </span>{s}</span>
                </label>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted">{tx('Tap a step when it is done.')}</p>
          {r.tip && <p className="mt-4 rounded-lg border-l-4 border-volt bg-surface p-4"><span className="font-semibold">{tx('Tip:')}{' '}</span>{r.tip}</p>}

          <div className="mt-6 edge-light glow rounded-lg bg-ink p-5 text-ground">
            <p className="font-semibold">{tx('Ate this? Put it in your food diary')}</p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className="flex flex-col text-sm">{tx('Portions')}
                <select value={portions} onChange={(e) => setPortions(Number(e.target.value))} className="field mt-1 w-auto text-ink">
                  {[0.5, 1, 1.5, 2].map((x) => <option key={x} value={x}>{comma(x)}</option>)}
                </select>
              </label>
              <label className="flex flex-col text-sm">{tx('Meal')}
                <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)} className="field mt-1 w-auto text-ink">
                  {MEALS.map((m) => <option key={m.k} value={m.k}>{tx(m.n)}</option>)}
                </select>
              </label>
              <button onClick={add} disabled={busy} className="btn btn-volt">{busy ? tx('Adding…') : tx('Add to today')}</button>
            </div>
            {msg.ok && <p role="status" className="mt-3 text-sm">{msg.ok} <Link href="/app/nutrition" className="underline">{tx('Open my diary')}</Link></p>}
            {msg.error && <p role="alert" className="mt-3 text-sm text-volt">{msg.error}</p>}
          </div>
        </section>
      </div>
    </article>
  );
}
