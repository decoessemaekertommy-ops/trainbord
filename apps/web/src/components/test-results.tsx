'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// Test results: filled in on the test exercise of a session, or by hand; shown over time with first against latest.
import { DateField } from '@/components/date-field';
import { useEffect, useMemo, useState } from 'react';
import { TESTS, type TestDef, compare, formatResult, parseResult, testByKey } from '@trainbord/core/tests';
import { Line } from '@/components/charts';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type R = { id: string; test: string; value: number; measured_on: string };
const short = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const long = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' });

/** Under a test exercise in a session: the result for this session. */
export function TestResultField({ t, workoutId, athleteId, day }: { t: TestDef; workoutId: string; athleteId: string; day: string }) {
  const tx = useT();
  const [row, setRow] = useState<R | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [state, setState] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('test_results').select('id, test, value, measured_on').eq('workout_id', workoutId).eq('test', t.k).maybeSingle()
      .then(({ data }) => { if (!live) return; const r = (data as R | null) ?? null; setRow(r); if (r) setText(formatResult(t, Number(r.value)).replace(/ (s|cm|m|reps)$/, '')); });
    return () => { live = false; };
  }, [workoutId, t]);
  async function save() {
    const v = parseResult(t, text);
    if (v == null) return setState(tr('Not a valid result. {h}.', { h: tx(t.hint) }));
    setState('Saving…');
    const q = row
      ? supabase.from('test_results').update({ value: v }).eq('id', row.id).select('id, test, value, measured_on').single()
      : supabase.from('test_results').insert({ athlete_id: athleteId, test: t.k, value: v, workout_id: workoutId, measured_on: day }).select('id, test, value, measured_on').single();
    const { data, error } = await q;
    if (error || !data) return setState(tx('Not saved. Try again.'));
    setRow(data as R); setState(tx('Saved. See it on the progress page.'));
  }
  if (row === undefined) return null;
  return (
    <form action={save} className="mt-3 flex flex-wrap items-end gap-2 print:hidden">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">{tx('Your result:')}{' '}{tx(t.label)}</span>
        <input value={text} onChange={(e) => { setText(e.target.value); setState(''); }} inputMode={t.unit === 'time' ? 'text' : 'decimal'}
          placeholder={tx(t.hint)} className="field min-h-10 w-56" />
      </label>
      <SubmitButton className="btn btn-quiet min-h-10">{row ? tx('Update') : tx('Save')}</SubmitButton>
      <span className="w-full text-sm text-muted" aria-live="polite">{state}</span>
    </form>
  );
}

/** The progress page card: each test over time, first against latest, and a form to add one. */
export function TestsCard({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [rows, setRows] = useState<R[] | null>(null);
  const [pick, setPick] = useState('');
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    supabase.from('test_results').select('id, test, value, measured_on').eq('athlete_id', athleteId).order('measured_on').limit(1000)
      .then(({ data }) => { if (live) setRows(((data ?? []) as R[]).map((r) => ({ ...r, value: Number(r.value) }))); });
    return () => { live = false; };
  }, [athleteId, v]);
  const done = useMemo(() => TESTS.filter((t) => rows?.some((r) => r.test === t.k)), [rows]);
  const t = testByKey(pick) ?? done[0] ?? null;
  const mine = t ? (rows ?? []).filter((r) => r.test === t.k) : [];
  const c = t ? compare(t, mine) : null;

  return (
    <section className="min-w-0 rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[26px]">{tx('Tests')}</h2><p className="text-sm text-muted">{tx('Sprint, jumps, agility, Hyrox and run times. Your first result against your latest.')}</p></div>
        {done.length > 1 && (
          <label className="text-sm"><span className="sr-only">{tx('Test')}</span>
            <select value={t?.k} onChange={(e) => setPick(e.target.value)} className="field min-h-9 py-1">{done.map((x) => <option key={x.k} value={x.k}>{tx(x.label)}</option>)}</select>
          </label>
        )}
      </div>
      {!rows ? <p className="mt-4 text-muted">{tx('Loading…')}</p> : !t ? (
        <p className="mt-6 rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{tx('No test results yet. Fill them in on a test in your program, or add one here.')}</p>
      ) : (
        <>
          {c && (
            <p className="mt-4 text-lg">
              {formatResult(t, c.first)} → <span className="font-semibold">{formatResult(t, c.last)}</span>{' '}
              <span className={c.same ? 'text-muted' : c.better ? 'text-turf' : 'text-danger'}>
                {c.same ? tx('(the same)') : `(${c.pct > 0 ? '+' : ''}${String(c.pct).replace('.', ',')} %, ${c.better ? 'better' : tx('not better yet')})`}
              </span>
            </p>
          )}
          {mine.length > 1 ? (
            <Line title={tx(t.label)} unit={t.unit === 'time' ? 'min:s' : t.unit} color="var(--ember)" lowerIsBetter={t.lower}
              format={(y) => formatResult(t, y).replace(/ (s|cm|m|reps)$/, '')} points={mine.map((r) => ({ x: short(r.measured_on), long: long(r.measured_on), y: r.value }))} />
          ) : <p className="mt-2 text-sm text-muted">{tx('One result so far:')}{' '}{formatResult(t, mine[0].value)} {tx('on')}{' '}{long(mine[0].measured_on)}{tx('. Test again to see your progress.')}</p>}
        </>
      )}
      <div className="mt-5">
        {adding ? <AddResult athleteId={athleteId} onDone={(saved) => { setAdding(false); if (saved) { setPick(saved); setV((x) => x + 1); } }} />
          : <button onClick={() => setAdding(true)} className="text-sm font-semibold underline underline-offset-4">{tx('Add a result')}</button>}
      </div>
    </section>
  );
}

function AddResult({ athleteId, onDone }: { athleteId: string; onDone: (test: string | null) => void }) {
  const tx = useT();
  const [k, setK] = useState(TESTS[0].k);
  const [text, setText] = useState('');
  const [day, setDay] = useState(isoDay(new Date()));
  const [state, setState] = useState('');
  const t = testByKey(k)!;
  async function save() {
    const v = parseResult(t, text);
    if (v == null) return setState(tr('Not a valid result. {h}.', { h: tx(t.hint) }));
    if (day > isoDay(new Date())) return setState(tx('The date cannot be in the future.'));
    setState('Saving…');
    const { error } = await supabase.from('test_results').insert({ athlete_id: athleteId, test: k, value: v, measured_on: day });
    if (error) return setState(tx('Not saved. Try again.'));
    onDone(k);
  }
  return (
    <form action={save} className="grid gap-3 sm:grid-cols-[1.3fr_1fr_1fr] sm:items-end">
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Test')}</span>
        <select value={k} onChange={(e) => { setK(e.target.value); setState(''); }} className="field min-h-10">{TESTS.map((x) => <option key={x.k} value={x.k}>{tx(x.label)}</option>)}</select>
      </label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Result')}</span>
        <input value={text} onChange={(e) => { setText(e.target.value); setState(''); }} placeholder={tx(t.hint)} className="field min-h-10" />
      </label>
      <DateField value={day} max={isoDay(new Date())} onChange={setDay} past days={4} />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <SubmitButton className="btn btn-primary">{tx('Save')}</SubmitButton>
        <button type="button" onClick={() => onDone(null)} className="btn btn-quiet">{tx('Cancel')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
    </form>
  );
}
