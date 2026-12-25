'use client';
import { dateLocale, t as tr, useT } from '@/lib/i18n';
// Weight and girths inside the intake or a follow-up review: measure, see the change since last time and since the
// start, and the line over time. One body_metrics row per talk (its id is kept in the answers as bm_id), so the
// same numbers also show on their Progress page and earlier measurements stay where they are.
import { GIRTHS, GIRTH_RANGE, type GirthKey, WEIGHT_RANGE, changes, fromRow, parseValue, signed, toTarget } from '@trainbord/core/measurements';
import { DIA_RANGE, RHR_RANGE, SKINFOLDS, SKINFOLD_RANGE, type SkinfoldKey, SYS_RANGE, type Read, ageOn, bloodPressure, bmi, restingAverage, restingRead, skinfoldFat, waistRisk, whr } from '@trainbord/core/body-health';
import { useEffect, useMemo, useState } from 'react';
import { Line } from '@/components/charts';
import { needsParent } from '@/lib/guardian';
import { supabase } from '@/lib/supabase';

type Row = { id: string; measured_on: string; weight_kg: number | null; resting_hr: number | null; extra: Record<string, unknown> | null };
type Field = 'weight_kg' | GirthKey;
type HField = 'resting_hr' | 'bp_sys' | 'bp_dia' | SkinfoldKey;
const H_RANGE: Record<HField, [number, number]> = { resting_hr: RHR_RANGE, bp_sys: SYS_RANGE, bp_dia: DIA_RANGE, ...Object.fromEntries(SKINFOLDS.map((f) => [f.key, SKINFOLD_RANGE])) as Record<SkinfoldKey, [number, number]> };
const H_LABEL: Record<HField, [string, string, string?]> = {
  resting_hr: ['Resting heart rate', 'bpm', 'Lying down, just after waking, 1–2 minutes: the lowest steady value. Measure 7 mornings for an average.'],
  bp_sys: ['Blood pressure, upper', 'mmHg', 'Seated and relaxed, arm on the table, cuff at heart height. No effort, coffee, alcohol or smoking in the 30 minutes before.'],
  bp_dia: ['Blood pressure, lower', 'mmHg'],
  ...Object.fromEntries(SKINFOLDS.map((f) => [f.key, [f.label, 'mm', f.hint]])) as Record<SkinfoldKey, [string, string, string]>,
};
const COLS = 'id, measured_on, weight_kg, resting_hr, extra';
const MAIN: Field[] = ['weight_kg', 'waist_cm', 'hips_cm', 'chest_cm', 'arm_cm', 'thigh_cm'];
const label = (k: Field) => (k === 'weight_kg' ? tr('Weight') : GIRTHS.find((g) => g.key === k)!.label);
const unit = (k: Field) => (k === 'weight_kg' ? 'kg' : 'cm');
const num = (n: number) => String(n).replace('.', ',');
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const dayLong = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

export function BodyMeasure({ athleteId, heldOn, bmId, target, onLink, onTarget }: {
  athleteId: string; heldOn: string; bmId: string | null; target: string;
  onLink: (id: string) => void; onTarget: (v: string) => void;
}) {
  const tx = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [text, setText] = useState<Partial<Record<Field, string>>>({});
  const [more, setMore] = useState(false);
  const [state, setState] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [htext, setHtext] = useState<Partial<Record<HField, string>>>({});
  const [herr, setHerr] = useState<Partial<Record<HField, string>>>({});
  const [health, setHealth] = useState(false);
  const [person, setPerson] = useState<{ sex: string | null; birth: string | null; height: number | null }>({ sex: null, birth: null, height: null });

  useEffect(() => {
    let live = true;
    supabase.from('athletes').select('sex, birth_date, height_cm').eq('id', athleteId).maybeSingle()
      .then(({ data }) => { if (live && data) setPerson({ sex: data.sex ?? null, birth: data.birth_date ?? null, height: data.height_cm != null ? Number(data.height_cm) : null }); });
    supabase.from('body_metrics').select(COLS).eq('athlete_id', athleteId).order('measured_on').limit(400)
      .then(({ data }) => {
        if (!live) return;
        const list = (data ?? []) as Row[];
        setRows(list);
        const mine = bmId ? list.find((r) => r.id === bmId) : null;
        if (mine) {
          const m = fromRow(mine);
          const t: Partial<Record<Field, string>> = {};
          if (m.weight_kg != null) t.weight_kg = num(m.weight_kg);
          for (const [k, v] of Object.entries(m.girths)) t[k as GirthKey] = num(v);
          setText(t);
          if (m.girths.calf_cm) setMore(true);
          const h: Partial<Record<HField, string>> = {};
          if (mine.resting_hr != null) h.resting_hr = num(Number(mine.resting_hr));
          for (const k of ['bp_sys', 'bp_dia', ...SKINFOLDS.map((f) => f.key)] as HField[]) { const v = Number(mine.extra?.[k]); if (Number.isFinite(v) && v > 0) h[k] = num(v); }
          setHtext(h);
          if (Object.keys(h).length) setHealth(true);
        }
      });
    return () => { live = false; };
  }, [athleteId, bmId]);

  const history = useMemo(() => (rows ?? []).map(fromRow), [rows]);
  const list = changes(history);
  const weight = list.find((c) => c.key === 'weight_kg');
  const targetKg = parseValue(target, WEIGHT_RANGE).value;

  async function save() {
    const errs: Partial<Record<Field, string>> = {};
    const vals: Partial<Record<Field, number>> = {};
    for (const k of [...MAIN, 'calf_cm'] as Field[]) {
      const p = parseValue(text[k] ?? '', k === 'weight_kg' ? WEIGHT_RANGE : GIRTH_RANGE);
      if (p.error) errs[k] = p.error; else if (p.value != null) vals[k] = p.value;
    }
    setErrors(errs);
    const hErrs: Partial<Record<HField, string>> = {};
    const hv: Partial<Record<HField, number>> = {};
    for (const k of Object.keys(H_RANGE) as HField[]) {
      const p = parseValue(htext[k] ?? '', H_RANGE[k]);
      if (p.error) hErrs[k] = p.error; else if (p.value != null) hv[k] = p.value;
    }
    if ((hv.bp_sys == null) !== (hv.bp_dia == null)) hErrs[hv.bp_sys == null ? 'bp_sys' : 'bp_dia'] = tx('Fill in both values.');
    setHerr(hErrs);
    if (Object.keys(errs).length || Object.keys(hErrs).length) return setState(tx('Check the marked fields.'));
    if (!Object.keys(vals).length && !Object.keys(hv).length) return setState(tx('Fill in at least one measurement.'));
    setState(tx('Saving…'));
    const mine = bmId ? rows?.find((r) => r.id === bmId) : null;
    const extra: Record<string, unknown> = { ...(mine?.extra ?? {}) };
    for (const g of GIRTHS) { if (vals[g.key] != null) extra[g.key] = vals[g.key]; else delete extra[g.key]; }
    for (const k of ['bp_sys', 'bp_dia', ...SKINFOLDS.map((f) => f.key)] as HField[]) { if (hv[k] != null) extra[k] = hv[k]; else delete extra[k]; }
    const row = { athlete_id: athleteId, measured_on: heldOn, weight_kg: vals.weight_kg ?? null, resting_hr: hv.resting_hr != null ? Math.round(hv.resting_hr) : null, extra: extra as { [k: string]: number | string | boolean | null } };
    const res = mine
      ? await supabase.from('body_metrics').update(row).eq('id', mine.id).select(COLS).single()
      : await supabase.from('body_metrics').insert(row).select(COLS).single();
    if (res.error || !res.data) return setState(needsParent(res.error) ? tx('A parent has to agree before this is kept.') : tx('Not saved. Check your connection and try again.'));
    const saved = res.data as Row;
    setRows((cur) => [...(cur ?? []).filter((r) => r.id !== saved.id), saved].sort((a, b) => a.measured_on.localeCompare(b.measured_on)));
    if (!mine) onLink(saved.id);
    setState(tx('Saved. Also on their Progress page.'));
  }

  const input = (k: Field) => (
    <label key={k} className="block">
      <span className="mb-1 block text-sm font-semibold">{label(k)} <span className="font-normal text-muted">({unit(k)})</span></span>
      <input value={text[k] ?? ''} inputMode="decimal" aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined}
        title={k === 'weight_kg' ? undefined : tx(GIRTHS.find((g) => g.key === k)?.hint ?? '')}
        onChange={(e) => { setText({ ...text, [k]: e.target.value }); setState(''); }} className="field min-h-10 w-full" />
      {errors[k] && <span id={`e-${k}`} className="field-error">{errors[k]}</span>}
    </label>
  );

  const hInput = (k: HField) => (
    <label key={k} className="block">
      <span className="mb-1 block text-sm font-semibold">{tx(H_LABEL[k][0])} <span className="font-normal text-muted">({tx(H_LABEL[k][1])})</span></span>
      <input value={htext[k] ?? ''} inputMode="decimal" aria-invalid={!!herr[k]} aria-describedby={herr[k] ? `e-${k}` : undefined} title={H_LABEL[k][2] ? tx(H_LABEL[k][2]!) : undefined}
        onChange={(e) => { setHtext({ ...htext, [k]: e.target.value }); setState(''); }} className="field min-h-10 w-full" />
      {herr[k] && <span id={`e-${k}`} className="field-error">{herr[k]}</span>}
    </label>
  );
  const nowOf = (k: Field) => list.find((c) => c.key === k)?.now ?? null;
  const age = ageOn(person.birth, heldOn);
  const mineRow = bmId ? rows?.find((r) => r.id === bmId) : null;
  const ex = (k: string) => { const v = Number(mineRow?.extra?.[k]); return Number.isFinite(v) && v > 0 ? v : null; };
  const folds = Object.fromEntries(SKINFOLDS.map((f) => [f.key, ex(f.key)]).filter(([, v]) => v != null)) as Partial<Record<SkinfoldKey, number>>;
  const fat = skinfoldFat(folds, age, person.sex);
  const week = restingAverage((rows ?? []).filter((r) => r.resting_hr != null).map((r) => ({ on: r.measured_on, bpm: Number(r.resting_hr) })), heldOn);
  const reads: { k: string; title: string; r: Read | null; text: string }[] = [
    { k: 'bmi', title: 'BMI', r: bmi(nowOf('weight_kg'), person.height), text: '' },
    { k: 'waist', title: tx('Waist'), r: waistRisk(nowOf('waist_cm'), person.sex), text: '' },
    { k: 'whr', title: tx('Waist-to-hip ratio'), r: whr(nowOf('waist_cm'), nowOf('hips_cm'), person.sex), text: '' },
    { k: 'bp', title: tx('Blood pressure'), r: bloodPressure(ex('bp_sys'), ex('bp_dia')), text: ex('bp_sys') ? `${ex('bp_sys')}/${ex('bp_dia')} mmHg` : '' },
    { k: 'rhr', title: tx('Resting heart rate'), r: restingRead(week?.avg ?? (mineRow?.resting_hr != null ? Number(mineRow.resting_hr) : null)), text: week ? tr('{n} bpm, average of {d} mornings', { n: week.avg, d: week.n }) : mineRow?.resting_hr != null ? tr('{n} bpm, one morning', { n: Number(mineRow.resting_hr) }) : '' },
  ];
  const shown = reads.filter((x) => x.r);
  const series = (k: Field) => history.map((m) => ({ on: m.on, v: k === 'weight_kg' ? m.weight_kg : m.girths[k] ?? null })).filter((p): p is { on: string; v: number } => p.v != null);
  const charts = (['weight_kg', 'waist_cm'] as Field[]).map((k) => ({ k, pts: series(k) })).filter((c) => c.pts.length > 1);

  return (
    <div className="mt-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
      <h3 className="text-[22px]">{tx('Weight and measurements')}</h3>
      <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('Measured on')}{' '}{dayLong(heldOn)}{tx('. Fill in what you measured; leave the rest empty. Hover a field for where to measure.')}</p>
      <form action={save} className="mt-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {MAIN.map(input)}
          {more && input('calf_cm')}
        </div>
        {!more && <button type="button" onClick={() => setMore(true)} className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Add calf')}</button>}
        {health ? (
          <fieldset className="mt-5">
            <legend className="font-semibold">{tx('Health values and skinfolds')}</legend>
            <p className="max-w-[65ch] text-sm text-muted">{tx('Optional. Four skinfolds on the same side, in mm: measure each twice and take the average. Hover a field for how to measure.')}</p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(['resting_hr', 'bp_sys', 'bp_dia'] as HField[]).map(hInput)}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{SKINFOLDS.map((f) => hInput(f.key))}</div>
          </fieldset>
        ) : <button type="button" onClick={() => setHealth(true)} className="mt-2 ml-4 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Add resting heart rate, blood pressure and skinfolds')}</button>}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Target weight')}{' '}<span className="font-normal text-muted">(kg, optional)</span></span>
            <input value={target} onChange={(e) => onTarget(e.target.value)} inputMode="decimal" className="field min-h-10 w-32" /></label>
          <button className="btn btn-primary min-h-10">{bmId ? tx('Update measurements') : tx('Save measurements')}</button>
          <span className="text-sm text-muted" role="status">{state}</span>
        </div>
      </form>

      {(shown.length > 0 || fat) && (
        <div className="mt-6">
          <h4 className="font-semibold">{tx('What the numbers say')}</h4>
          <p className="text-sm text-muted">{tx('Reference values from the screening. Not a diagnosis: a value marked with "see their doctor" is a reason to advise a check-up.')}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {shown.map(({ k, title, r, text }) => (
              <li key={k} className="rounded-md border border-line p-3 text-sm">
                <p><span className="font-semibold">{tx(title)}</span> <span className="tabular-nums">{tx(text) || num(r!.value)}</span></p>
                <p className={r!.flag === 'doctor' ? 'font-semibold text-danger' : r!.flag === 'watch' ? 'font-semibold' : 'text-muted'}>{tx(r!.label)}{r!.flag === 'doctor' ? ` · ${tx('see their doctor')}` : ''}</p>
                {r!.note && <p className="mt-1 text-muted">{tx(r!.note)}</p>}
              </li>
            ))}
            {fat && (
              <li className="rounded-md border border-line p-3 text-sm">
                <p><span className="font-semibold">{tx('Skinfolds')}</span> <span className="tabular-nums">{tr('{n} mm in total', { n: num(fat.sum) })}</span></p>
                <p className="text-muted">{fat.pct != null ? tr('About {p} % body fat (Durnin & Womersley).', { p: num(fat.pct) }) : tx('Add sex and birth date (17 or older) to the profile for a body fat estimate.')}</p>
                <p className="mt-1 text-muted">{tx('Only fat under the skin, and very dependent on who measures: compare with the same person, same calliper.')}</p>
              </li>
            )}
          </ul>
          {!person.height && nowOf('weight_kg') && <p className="mt-2 text-sm text-muted">{tx('Add the height to the profile to see the BMI.')}</p>}
        </div>
      )}

      {rows && list.length > 0 && (
        <div className="mt-6">
          <h4 className="font-semibold">{tx('Compared with before')}</h4>
          <p className="text-sm text-muted">{tx('Whether a change is good depends on the goal. Read it together with strength, fitness and how they feel.')}</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="text-muted"><tr><th className="py-2 pr-3 font-medium">{tx('Measure')}</th><th className="py-2 pr-3 font-medium">{tx('Now')}</th><th className="py-2 pr-3 font-medium">{tx('Last time')}</th><th className="py-2 pr-3 font-medium">{tx('Change')}</th><th className="py-2 font-medium">{tx('Since the start')}</th></tr></thead>
              <tbody className="divide-y divide-line tabular-nums">
                {list.map((c) => (
                  <tr key={c.key}>
                    <td className="py-2 pr-3 font-semibold">{tx(c.label)}</td>
                    <td className="py-2 pr-3">{num(c.now)} {c.unit}</td>
                    <td className="py-2 pr-3 text-muted">{c.before != null ? `${num(c.before)} ${c.unit} · ${day(c.since!)}` : tx('First measurement')}</td>
                    <td className="py-2 pr-3">{c.diff != null ? `${signed(c.diff)} ${c.unit}` : ''}</td>
                    <td className="py-2">{c.fromFirst != null ? `${signed(c.fromFirst)} ${c.unit}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {weight && toTarget(weight.now, targetKg) && <p className="mt-2 text-sm">{toTarget(weight.now, targetKg)}</p>}
          {charts.length > 0 && (
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              {charts.map(({ k, pts }) => (
                <div key={k}>
                  <p className="text-sm font-semibold">{label(k)}</p>
                  <Line title={label(k)} unit={unit(k)} color={k === 'weight_kg' ? 'var(--ember)' : 'var(--lane)'} format={num}
                    points={pts.map((p) => ({ x: day(p.on), long: dayLong(p.on), y: p.v }))} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
