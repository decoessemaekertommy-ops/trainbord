'use client';
import { useT } from '@/lib/i18n';
import { type Activity, type Aim, type Sex, recommend } from '@trainbord/core/nutrition';
import { useEffect, useState } from 'react';
import { isoDay } from '@/lib/data';
import { fmt, goalsFor, myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import { NutritionNav } from '../nav';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';

type Form = { kcal: string; protein_g: string; carbs_g: string; fat_g: string; water_ml: string };
const FIELDS: [keyof Form, string, number, number][] = [
  ['kcal', 'Calories (kcal)', 800, 8000], ['protein_g', 'Protein (g)', 0, 600], ['carbs_g', 'Carbohydrates (g)', 0, 1500],
  ['fat_g', 'Fat (g)', 0, 600], ['water_ml', 'Water (ml)', 0, 10000],
];

export default function GoalsPage() {
  const tx = useT();
  const [athleteId, setAthleteId] = useState('');
  const [form, setForm] = useState<Form>({ kcal: '', protein_g: '', carbs_g: '', fat_g: '', water_ml: '' });
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>({});
  const [calc, setCalc] = useState({ sex: 'male' as Sex, age: '', cm: '', kg: '', activity: 'moderate' as Activity, aim: 'maintain' as Aim });

  useEffect(() => {
    (async () => {
      let me: string;
      try { me = await myAthleteId(); } catch (e) { setMsg({ error: friendly(e) }); return; }
      const [g, a, w] = await Promise.all([
        goalsFor(me, isoDay(new Date())),
        supabase.from('athletes').select('birth_date, height_cm, sex').eq('id', me).single(),
        supabase.from('body_metrics').select('weight_kg').eq('athlete_id', me).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
      ]);
      setAthleteId(me);
      if (g) setForm({ kcal: String(g.kcal ?? ''), protein_g: String(g.protein_g ?? ''), carbs_g: String(g.carbs_g ?? ''), fat_g: String(g.fat_g ?? ''), water_ml: String(g.water_ml ?? '') });
      const b = a.data;
      const age = b?.birth_date ? Math.floor((Date.now() - new Date(b.birth_date).getTime()) / 3.15576e10) : null;
      setCalc((c) => ({ ...c, sex: b?.sex === 'female' ? 'female' : c.sex, age: age ? String(age) : '', cm: b?.height_cm ? String(b.height_cm) : '', kg: w.data?.weight_kg ? String(w.data.weight_kg) : '' }));
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row: Record<string, number | null> = {};
    for (const [k, l, lo, hi] of FIELDS) {
      const raw = form[k].trim();
      if (!raw) { row[k] = null; continue; }
      const n = Math.round(Number(raw));
      if (!Number.isFinite(n) || n < lo || n > hi) return setMsg({ error: tx('{a}: enter a number between {b} and {c}.', { a: l, b: lo, c: hi }) });
      row[k] = n;
    }
    const { error } = await supabase.from('daily_nutrition_goals')
      .upsert({ athlete_id: athleteId, valid_from: isoDay(new Date()), ...row }, { onConflict: 'athlete_id,valid_from' });
    setMsg(error ? { error: tx('Your goals could not be saved. Try again.') } : { ok: tx('Goals saved. They apply from today; earlier days keep their old goals.') });
  }

  const ready = Number(calc.age) >= 14 && Number(calc.age) <= 100 && Number(calc.cm) >= 120 && Number(calc.cm) <= 230 && Number(calc.kg) >= 30 && Number(calc.kg) <= 300;
  const r = ready ? recommend({ sex: calc.sex, age: Number(calc.age), cm: Number(calc.cm), kg: Number(calc.kg), activity: calc.activity, aim: calc.aim }) : null;
  const setC = (k: keyof typeof calc) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setCalc((c) => ({ ...c, [k]: e.target.value }));

  return (
    <>
      <title>{tx('Nutrition goals · Trainbord')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Nutrition')}</h1>
      <NutritionNav current="goals" />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-2xl">{tx('Your daily goals')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('Leave a field empty if you don\'t want a goal for it.')}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {FIELDS.map(([k, l, lo, hi]) => (
              <label key={k} className={k === 'kcal' ? 'col-span-2' : ''}><span className="mb-1.5 block text-sm">{tx(l)}</span>
                <input inputMode="numeric" value={form[k]} min={lo} max={hi} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className="field" />
              </label>
            ))}
          </div>
          {msg.error && <p role="alert" className="mt-3 text-sm text-danger">{msg.error}</p>}
          {msg.ok && <p role="status" className="mt-3 text-sm text-turf">{msg.ok}</p>}
          <SubmitButton className="btn btn-primary mt-5" disabled={!athleteId}>{tx('Save goals')}</SubmitButton>
        </form>

        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-2xl">{tx('Estimate what you need')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('An estimate with the Mifflin-St Jeor formula. It is not medical advice; with a medical condition, ask a doctor or dietitian.')}</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label><span className="mb-1.5 block text-sm">{tx('Sex')}</span><select value={calc.sex} onChange={setC('sex')} className="field"><option value="male">{tx('Male')}</option><option value="female">{tx('Female')}</option></select></label>
            <label><span className="mb-1.5 block text-sm">{tx('Age')}</span><input inputMode="numeric" value={calc.age} onChange={setC('age')} className="field" /></label>
            <label><span className="mb-1.5 block text-sm">{tx('Height (cm)')}</span><input inputMode="numeric" value={calc.cm} onChange={setC('cm')} className="field" /></label>
            <label><span className="mb-1.5 block text-sm">{tx('Weight (kg)')}</span><input inputMode="decimal" value={calc.kg} onChange={setC('kg')} className="field" /></label>
            <label className="col-span-2"><span className="mb-1.5 block text-sm">{tx('Activity')}</span>
              <select value={calc.activity} onChange={setC('activity')} className="field">
                <option value="sedentary">{tx('Little or no exercise')}</option><option value="light">{tx('Light: 1–3 sessions a week')}</option>
                <option value="moderate">{tx('Moderate: 3–5 sessions a week')}</option><option value="active">{tx('Active: 6–7 sessions a week')}</option>
                <option value="very_active">{tx('Very active: twice a day or physical job')}</option>
              </select>
            </label>
            <label className="col-span-2"><span className="mb-1.5 block text-sm">{tx('Aim')}</span>
              <select value={calc.aim} onChange={setC('aim')} className="field"><option value="lose">{tx('Lose weight')}</option><option value="maintain">{tx('Maintain')}</option><option value="gain">{tx('Gain weight')}</option></select>
            </label>
          </div>
          {r ? (
            <div className="mt-5 rounded-md bg-raised p-4">
              <p className="text-sm text-muted">{tx('Maintenance about')}{' '}{fmt(r.maintain)} {tx('kcal a day. Suggested:')}</p>
              <p className="mt-2"><span className="figure text-[44px]">{fmt(r.kcal)}</span> <span className="text-muted">{tx('kcal')}</span></p>
              <p className="mt-1 text-sm tabular-nums">{tx('Protein')}{' '}{r.protein_g} {tx('g · Carbs')}{' '}{r.carbs_g} {tx('g · Fat')}{' '}{r.fat_g} {tx('g · Water')}{' '}{fmt(r.water_ml / 1000, 1)} l</p>
              <button type="button" className="btn btn-quiet mt-4" onClick={() => setForm({ kcal: String(r.kcal), protein_g: String(r.protein_g), carbs_g: String(r.carbs_g), fat_g: String(r.fat_g), water_ml: String(r.water_ml) })}>
                {tx('Use these as my goals')}
              </button>
            </div>
          ) : <p className="mt-5 text-sm text-muted">{tx('Fill in age (14–100), height and weight to see an estimate.')}</p>}
        </section>
      </div>
    </>
  );
}
