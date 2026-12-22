'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// Test results: filled in on the test exercise of a session, or by hand; shown over time with first against latest.
import { DateField } from '@/components/date-field';
import { useEffect, useMemo, useState } from 'react';
import { TESTS, TEST_GROUPS, type TestDef, type Who, compare, formatResult, insights, parseResult, testByKey } from '@trainbord/core/tests';
import { ageOn } from '@trainbord/core/body-health';
import { isSporter } from '@trainbord/core/assessment';
import { Line } from '@/components/charts';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { FirstVsLatest, TestPhotos } from '@/components/test-photos';

type R = { id: string; test: string; value: number; measured_on: string; photos: string[] };
const COLS = 'id, test, value, measured_on, photos';
/** The result without its unit, for an input field or a chart axis. */
const bare = (t: TestDef, v: number) => formatResult(t, v).replace(/ (s|cm|m|reps|kg|bpm|errors)$/, '');

/** The protocol of a test, folded, so it is the same every time. */
export function HowToTest({ t }: { t: TestDef }) {
  const tx = useT();
  if (!t.how) return null;
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer font-semibold underline-offset-4 hover:underline">{tx('How to test')}</summary>
      <p className="mt-1 max-w-[65ch] text-muted">{tx(t.how)}</p>
    </details>
  );
}

/** Select with the tests in their groups. */
function TestSelect({ value, onChange, only }: { value: string; onChange: (k: string) => void; only?: TestDef[] }) {
  const tx = useT();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="field min-h-10">
      {TEST_GROUPS.map((g) => {
        const list = g.tests.filter((t) => !only || only.includes(t));
        return list.length ? <optgroup key={g.g} label={tx(g.label)}>{list.map((x) => <option key={x.k} value={x.k}>{tx(x.label)}</option>)}</optgroup> : null;
      })}
    </select>
  );
}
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
    supabase.from('test_results').select(COLS).eq('workout_id', workoutId).eq('test', t.k).maybeSingle()
      .then(({ data }) => { if (!live) return; const r = (data as R | null) ?? null; setRow(r); if (r) setText(bare(t, Number(r.value))); });
    return () => { live = false; };
  }, [workoutId, t]);
  async function save() {
    const v = parseResult(t, text);
    if (v == null) return setState(tr('Not a valid result. {h}.', { h: tx(t.hint) }));
    setState('Saving…');
    const q = row
      ? supabase.from('test_results').update({ value: v }).eq('id', row.id).select(COLS).single()
      : supabase.from('test_results').insert({ athlete_id: athleteId, test: t.k, value: v, workout_id: workoutId, measured_on: day }).select(COLS).single();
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
      <div className="w-full"><HowToTest t={t} /></div>
      {row && (
        <div className="w-full">
          <p className="text-sm font-semibold">{tx('Photos')}{' '}<span className="font-normal text-muted">{tx('(optional: how far, how you stand)')}</span></p>
          <TestPhotos athleteId={athleteId} resultId={row.id} photos={row.photos ?? []} onChange={(photos) => setRow({ ...row, photos })} />
        </div>
      )}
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
  const [who, setWho] = useState<Who>({});
  useEffect(() => {
    let live = true;
    supabase.from('test_results').select(COLS).eq('athlete_id', athleteId).order('measured_on').limit(1000)
      .then(({ data }) => { if (live) setRows(((data ?? []) as R[]).map((r) => ({ ...r, value: Number(r.value) }))); });
    // sex, age and the latest weight, for the results that are read per kg or per age group
    Promise.all([
      supabase.from('athletes').select('sex, birth_date').eq('id', athleteId).maybeSingle(),
      supabase.from('body_metrics').select('weight_kg').eq('athlete_id', athleteId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
      // athlete or not, from the coach's intake (only the coach reads it; for the client it stays unknown)
      supabase.from('coach_assessments').select('answers').eq('athlete_id', athleteId).eq('kind', 'intake').order('held_on', { ascending: false }).limit(1).maybeSingle(),
    ]).then(([a, w, i]) => {
      if (!live) return;
      const day = new Date().toISOString().slice(0, 10);
      setWho({ sex: a.data?.sex ?? null, age: ageOn(a.data?.birth_date ?? null, day), weightKg: w.data?.weight_kg != null ? Number(w.data.weight_kg) : null, sporter: isSporter((i.data?.answers as Record<string, unknown> | null)?.sporter) });
    });
    return () => { live = false; };
  }, [athleteId, v]);
  const notes = useMemo(() => {
    const by: Record<string, { value: number; measured_on: string }[]> = {};
    for (const r of rows ?? []) (by[r.test] ??= []).push(r);
    return insights(by, who);
  }, [rows, who]);
  const done = useMemo(() => TESTS.filter((t) => rows?.some((r) => r.test === t.k)), [rows]);
  const t = testByKey(pick) ?? done[0] ?? null;
  const mine = t ? (rows ?? []).filter((r) => r.test === t.k) : [];
  const c = t ? compare(t, mine) : null;

  return (
    <section className="min-w-0 rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[26px]">{tx('Tests')}</h2><p className="text-sm text-muted">{tx('Cardio, core stability, strength, balance, agility, jumps and run times. Your first result against your latest.')}</p></div>
        {done.length > 1 && (
          <label className="text-sm"><span className="sr-only">{tx('Test')}</span>
            <TestSelect value={t?.k ?? ''} onChange={setPick} only={done} />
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
                {c.same ? tx('(the same)') : `(${c.pct > 0 ? '+' : ''}${String(c.pct).replace('.', ',')} %, ${c.better ? tx('better') : tx('not better yet')})`}
              </span>
            </p>
          )}
          {mine.length > 1 ? (
            <Line title={tx(t.label)} unit={t.unit === 'time' ? 'min:s' : t.unit} color="var(--ember)" lowerIsBetter={t.lower}
              format={(y) => bare(t, y)} points={mine.map((r) => ({ x: short(r.measured_on), long: long(r.measured_on), y: r.value }))} />
          ) : <p className="mt-2 text-sm text-muted">{tx('One result so far:')}{' '}{formatResult(t, mine[0].value)} {tx('on')}{' '}{long(mine[0].measured_on)}{tx('. Test again to see your progress.')}</p>}
          {(() => {
            const shot = mine.filter((r) => r.photos?.length);
            const f = shot[0], l = shot[shot.length - 1];
            return f && l && f.id !== l.id ? (
              <FirstVsLatest first={f.photos[0]} last={l.photos[l.photos.length - 1]}
                firstLabel={`${long(f.measured_on)} · ${formatResult(t, f.value)}`} lastLabel={`${long(l.measured_on)} · ${formatResult(t, l.value)}`} />
            ) : null;
          })()}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold">{tx('All results and photos ({n})', { n: mine.length })}</summary>
            <ul className="mt-2 divide-y divide-line">
              {[...mine].reverse().map((r) => (
                <li key={r.id} className="py-3">
                  <p className="text-sm"><span className="font-semibold">{formatResult(t, r.value)}</span>{' '}<span className="text-muted">{long(r.measured_on)}</span></p>
                  <TestPhotos athleteId={athleteId} resultId={r.id} photos={r.photos ?? []}
                    onChange={(photos) => setRows((all) => (all ?? []).map((x) => (x.id === r.id ? { ...x, photos } : x)))} />
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      {notes.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {notes.map((n) => <li key={n.k} className={n.flag === 'watch' ? 'font-semibold' : ''}>{tx(n.text, n.vars && Object.fromEntries(Object.entries(n.vars).map(([k, x]) => [k, k === 'n' || k === 'g' ? tx(String(x)) : x])))}</li>)}
        </ul>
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
  const [saved, setSaved] = useState<{ id: string; photos: string[] } | null>(null);
  const t = testByKey(k)!;
  async function save() {
    const v = parseResult(t, text);
    if (v == null) return setState(tr('Not a valid result. {h}.', { h: tx(t.hint) }));
    if (day > isoDay(new Date())) return setState(tx('The date cannot be in the future.'));
    setState('Saving…');
    const { data, error } = await supabase.from('test_results').insert({ athlete_id: athleteId, test: k, value: v, measured_on: day }).select('id').single();
    if (error || !data) return setState(tx('Not saved. Try again.'));
    setSaved({ id: data.id, photos: [] }); setState('');
  }
  if (saved) return (
    <div className="rounded-md border border-line p-4">
      <p className="font-semibold">{tx('Saved: {r}.', { r: formatResult(t, parseResult(t, text) ?? 0) })}</p>
      <p className="text-sm text-muted">{tx('Add a photo to see later how far the client reached (optional).')}</p>
      <TestPhotos athleteId={athleteId} resultId={saved.id} photos={saved.photos} onChange={(photos) => setSaved({ ...saved, photos })} />
      <button type="button" onClick={() => onDone(k)} className="btn btn-primary mt-3">{tx('Done')}</button>
    </div>
  );
  return (
    <form action={save} className="grid gap-3 sm:grid-cols-[1.3fr_1fr_1fr] sm:items-end">
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Test')}</span>
        <TestSelect value={k} onChange={(x) => { setK(x); setState(''); }} />
      </label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Result')}</span>
        <input value={text} onChange={(e) => { setText(e.target.value); setState(''); }} placeholder={tx(t.hint)} className="field min-h-10" />
      </label>
      <DateField value={day} max={isoDay(new Date())} onChange={setDay} past days={4} />
      <div className="sm:col-span-3"><HowToTest t={t} /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <SubmitButton className="btn btn-primary">{tx('Save')}</SubmitButton>
        <button type="button" onClick={() => onDone(null)} className="btn btn-quiet">{tx('Cancel')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
    </form>
  );
}
