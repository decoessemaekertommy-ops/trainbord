'use client';
import { TextMorph } from '@/components/motion';
import { useT } from '@/lib/i18n';
import { type Activity, type Aim, type Sex, recommend } from '@trainbord/core/nutrition';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isoDay } from '@/lib/data';
import { fmt } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

// First visit to Nutrition: a few questions, the calories and macros are worked out while the athlete answers,
// and one button makes them their daily goals. Shown until the athlete has goals.

const AIMS: [Aim, string, string][] = [['lose', 'Lose weight', '−500 kcal a day'], ['maintain', 'Stay the same', 'what you burn'], ['gain', 'Gain weight / muscle', '+300 kcal a day']];
const ACTIVITIES: [Activity, string][] = [
  ['sedentary', 'Little or no exercise'], ['light', '1–3 sessions a week'], ['moderate', '3–5 sessions a week'],
  ['active', '6–7 sessions a week'], ['very_active', 'Twice a day or a physical job'],
];

export function GoalSetup({ athleteId, onDone }: { athleteId: string; onDone: () => void }) {
  const tx = useT();
  const [c, setC] = useState({ sex: '' as Sex | '', age: '', cm: '', kg: '', activity: 'moderate' as Activity, aim: 'maintain' as Aim });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // fill in what we already know from the profile and the last weigh-in
  useEffect(() => {
    let live = true;
    (async () => {
      const [a, w] = await Promise.all([
        supabase.from('athletes').select('birth_date, height_cm, sex').eq('id', athleteId).single(),
        supabase.from('body_metrics').select('weight_kg').eq('athlete_id', athleteId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (!live) return;
      const b = a.data;
      const age = b?.birth_date ? Math.floor((Date.now() - new Date(b.birth_date).getTime()) / 3.15576e10) : null;
      setC((x) => ({ ...x, sex: b?.sex === 'male' || b?.sex === 'female' ? b.sex : x.sex, age: age ? String(age) : x.age,
        cm: b?.height_cm ? String(b.height_cm) : x.cm, kg: w.data?.weight_kg ? String(w.data.weight_kg) : x.kg }));
    })();
    return () => { live = false; };
  }, [athleteId]);

  const num = (s: string) => Number(s.replace(',', '.'));
  const ok = { age: num(c.age) >= 14 && num(c.age) <= 100, cm: num(c.cm) >= 120 && num(c.cm) <= 230, kg: num(c.kg) >= 30 && num(c.kg) <= 300 };
  const r = c.sex && ok.age && ok.cm && ok.kg ? recommend({ sex: c.sex, age: num(c.age), cm: num(c.cm), kg: num(c.kg), activity: c.activity, aim: c.aim }) : null;
  const set = (k: keyof typeof c) => (v: string) => setC((x) => ({ ...x, [k]: v }));

  async function save() {
    if (!r) return;
    setBusy(true); setError('');
    const { error } = await supabase.from('daily_nutrition_goals').upsert({
      athlete_id: athleteId, valid_from: isoDay(new Date()),
      kcal: r.kcal, protein_g: r.protein_g, carbs_g: r.carbs_g, fat_g: r.fat_g, water_ml: r.water_ml,
    }, { onConflict: 'athlete_id,valid_from' });
    if (error) { setBusy(false); return setError(tx('Your goals could not be saved. Check your connection and try again.')); }
    // keep height and sex on the profile, so the goals page and the coach have them too (not needed for the goals themselves)
    await supabase.from('athletes').update({ height_cm: Math.round(num(c.cm)), sex: c.sex }).eq('id', athleteId);
    onDone();
  }

  const chip = 'flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-surface px-3 text-center text-sm font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-ground has-focus-visible:ring-2 has-focus-visible:ring-ember';

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="h-setup" className="rounded-lg border border-line bg-surface p-5 sm:p-7">
        <h2 id="h-setup" className="text-[28px]">{tx('Set your daily goals')}</h2>
        <p className="mt-1 text-muted">{tx('Answer a few questions; we work out your calories and macros straight away. You can change them later.')}</p>

        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">{tx('Sex')}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:max-w-xs">
            {([['male', tx('Male')], ['female', tx('Female')]] as const).map(([v, l]) => (
              <label key={v} className={chip}><input type="radio" name="sex" value={v} checked={c.sex === v} onChange={() => set('sex')(v)} className="sr-only" />{tx(l)}</label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-md">
          {([['age', tx('Age'), tx('years'), ok.age, '14–100'], ['cm', tx('Height'), 'cm', ok.cm, '120–230'], ['kg', tx('Weight'), 'kg', ok.kg, '30–300']] as const).map(([k, l, unit, good, range]) => (
            <label key={k}>
              <span className="mb-1.5 block text-sm font-semibold">{tx(l)} <span className="font-normal text-muted">({unit})</span></span>
              <input inputMode={k === 'kg' ? 'decimal' : 'numeric'} value={c[k]} onChange={(e) => set(k)(e.target.value)} aria-invalid={!!c[k] && !good} className="field" />
              {c[k] && !good && <span className="mt-1 block text-xs text-danger">{tx('Between')}{' '}{range}</span>}
            </label>
          ))}
        </div>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{tx('How active are you?')}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {ACTIVITIES.map(([v, l]) => (
              <label key={v} className={`${chip} justify-start text-left`}><input type="radio" name="activity" value={v} checked={c.activity === v} onChange={() => set('activity')(v)} className="sr-only" />{tx(l)}</label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{tx('What is your goal?')}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {AIMS.map(([v, l, sub]) => (
              <label key={v} className={`${chip} flex-col py-2`}><input type="radio" name="aim" value={v} checked={c.aim === v} onChange={() => set('aim')(v)} className="sr-only" />
                {tx(l)}<span className="text-xs font-normal opacity-75">{tx(sub)}</span></label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* the result, updated while answering */}
      <aside aria-live="polite" className="h-fit rounded-lg bg-ink p-6 text-ground lg:sticky lg:top-6">
        <p className="text-sm text-ground/70">{tx('Your daily goal')}</p>
        {r ? (
          <>
            <p className="mt-1"><span className="figure text-[64px] leading-none">{fmt(r.kcal)}</span> <span className="text-ground/70">{tx('kcal')}</span></p>
            <p className="mt-1 text-sm text-ground/70">{tx('You burn about')}{' '}{fmt(r.maintain)} {tx('kcal a day')}{c.aim === 'lose' ? tx('; 500 less to lose weight') : c.aim === 'gain' ? tx('; 300 more to gain') : ''}.</p>
            <dl className="mt-5 grid grid-cols-2 gap-3">
              {([[tx('Protein'), `${r.protein_g} g`], [tx('Carbohydrates'), `${r.carbs_g} g`], [tx('Fat'), `${r.fat_g} g`], [tx('Water'), `${fmt(r.water_ml / 1000, 1)} l`]] as const).map(([k, v]) => (
                <div key={k} className="rounded-md bg-ground/10 p-3"><dt className="text-xs text-ground/70">{tx(k)}</dt><dd className="figure text-2xl">{v}</dd></div>
              ))}
            </dl>
            {error && <p role="alert" className="mt-3 text-sm text-volt">{error}</p>}
            <button onClick={save} disabled={busy} className="btn btn-volt mt-5 w-full"><TextMorph>{busy ? tx('Saving…') : tx('Use these as my goals')}</TextMorph></button>
          </>
        ) : (
          <p className="mt-2 text-lg">{tx('Fill in sex, age, height and weight: your calories appear here right away.')}</p>
        )}
        <p className="mt-4 text-xs text-ground/60">{tx('An estimate with the Mifflin-St Jeor formula, not medical advice. With a medical condition, ask a doctor or dietitian.')}</p>
        <Link href="/app/nutrition/goals" className="mt-3 inline-block text-sm text-ground/80 underline underline-offset-4">{tx('I know my numbers: enter them myself')}</Link>
      </aside>
    </div>
  );
}
