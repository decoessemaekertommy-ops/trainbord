'use client';
import { useT } from '@/lib/i18n';
// Weight and girths inside the intake or a follow-up review: measure, see the change since last time and since the
// start, and the line over time. One body_metrics row per talk (its id is kept in the answers as bm_id), so the
// same numbers also show on their Progress page and earlier measurements stay where they are.
import { GIRTHS, GIRTH_RANGE, type GirthKey, WEIGHT_RANGE, changes, fromRow, parseValue, signed, toTarget } from '@trainbord/core/measurements';
import { useEffect, useMemo, useState } from 'react';
import { Line } from '@/components/charts';
import { needsParent } from '@/lib/guardian';
import { supabase } from '@/lib/supabase';

type Row = { id: string; measured_on: string; weight_kg: number | null; extra: Record<string, unknown> | null };
type Field = 'weight_kg' | GirthKey;
const MAIN: Field[] = ['weight_kg', 'waist_cm', 'hips_cm', 'chest_cm', 'arm_cm', 'thigh_cm'];
const label = (k: Field) => (k === 'weight_kg' ? 'Weight' : GIRTHS.find((g) => g.key === k)!.label);
const unit = (k: Field) => (k === 'weight_kg' ? 'kg' : 'cm');
const num = (n: number) => String(n).replace('.', ',');
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const dayLong = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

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

  useEffect(() => {
    let live = true;
    supabase.from('body_metrics').select('id, measured_on, weight_kg, extra').eq('athlete_id', athleteId).order('measured_on').limit(400)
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
    if (Object.keys(errs).length) return setState(tx('Check the marked fields.'));
    if (!Object.keys(vals).length) return setState(tx('Fill in at least one measurement.'));
    setState('Saving…');
    const mine = bmId ? rows?.find((r) => r.id === bmId) : null;
    const extra: Record<string, unknown> = { ...(mine?.extra ?? {}) };
    for (const g of GIRTHS) { if (vals[g.key] != null) extra[g.key] = vals[g.key]; else delete extra[g.key]; }
    const row = { athlete_id: athleteId, measured_on: heldOn, weight_kg: vals.weight_kg ?? null, extra: extra as { [k: string]: number | string | boolean | null } };
    const res = mine
      ? await supabase.from('body_metrics').update(row).eq('id', mine.id).select('id, measured_on, weight_kg, extra').single()
      : await supabase.from('body_metrics').insert(row).select('id, measured_on, weight_kg, extra').single();
    if (res.error || !res.data) return setState(needsParent(res.error) ? 'A parent has to agree before this is kept.' : 'Not saved. Check your connection and try again.');
    const saved = res.data as Row;
    setRows((cur) => [...(cur ?? []).filter((r) => r.id !== saved.id), saved].sort((a, b) => a.measured_on.localeCompare(b.measured_on)));
    if (!mine) onLink(saved.id);
    setState(tx('Saved. Also on their Progress page.'));
  }

  const input = (k: Field) => (
    <label key={k} className="block">
      <span className="mb-1 block text-sm font-semibold">{label(k)} <span className="font-normal text-muted">({unit(k)})</span></span>
      <input value={text[k] ?? ''} inputMode="decimal" aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined}
        title={k === 'weight_kg' ? undefined : GIRTHS.find((g) => g.key === k)?.hint}
        onChange={(e) => { setText({ ...text, [k]: e.target.value }); setState(''); }} className="field min-h-10 w-full" />
      {errors[k] && <span id={`e-${k}`} className="field-error">{errors[k]}</span>}
    </label>
  );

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
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Target weight')}{' '}<span className="font-normal text-muted">(kg, optional)</span></span>
            <input value={target} onChange={(e) => onTarget(e.target.value)} inputMode="decimal" className="field min-h-10 w-32" /></label>
          <button className="btn btn-primary min-h-10">{bmId ? tx('Update measurements') : tx('Save measurements')}</button>
          <span className="text-sm text-muted" role="status">{state}</span>
        </div>
      </form>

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
