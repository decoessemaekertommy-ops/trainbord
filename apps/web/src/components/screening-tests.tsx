'use client';
// The performance tests in the screening: the coach picks the tests that fit this client (focus, level, health check),
// Trainbord suggests a set and leaves out what does not fit, and the results are filled in right here. They are
// ordinary test results, so they also show on the progress page; at the retest the same tests come back.
import { CHECK_SEP, checked, isSporter } from '@trainbord/core/assessment';
import { ageOn } from '@trainbord/core/body-health';
import { FOCUS_LABEL, type Focus, TEST_GROUPS, type TestDef, formatResult, guessFocus, inTestOrder, insights, parseResult, suggestTests, testByKey, unsuitable } from '@trainbord/core/tests';
import { useEffect, useMemo, useState } from 'react';
import type { Screening } from '@/components/health-screening';
import { HowToTest } from '@/components/test-results';
import { dateLocale, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

type Answers = Record<string, string | number>;
type Result = { id: string; test: string; value: number; measured_on: string };
const FOCI = Object.keys(FOCUS_LABEL) as Focus[];
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

export function ScreeningTests({ athleteId, heldOn, answers, onAnswers, earlier, health, goal, sporter }: {
  athleteId: string; heldOn: string; answers: Answers; onAnswers: (patch: Record<string, string>) => void;
  /** earlier screenings, newest first: their tests come back at the retest */
  earlier: { held_on: string; answers: Answers }[];
  health: Screening; goal: string;
  /** the intake answer to 'Is the client an athlete?' */
  sporter: unknown;
}) {
  const tx = useT();
  const [who, setWho] = useState<{ sport: string; level: string; age: number | null; sex: string | null; weightKg: number | null } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([
      supabase.from('athletes').select('sport, level, birth_date, sex').eq('id', athleteId).maybeSingle(),
      supabase.from('body_metrics').select('weight_kg').eq('athlete_id', athleteId).lte('measured_on', heldOn).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('test_results').select('id, test, value, measured_on').eq('athlete_id', athleteId).order('measured_on').limit(1000),
    ]).then(([a, w, r]) => {
      if (!live) return;
      setWho({ sport: a.data?.sport ?? '', level: a.data?.level ?? '', age: ageOn(a.data?.birth_date ?? null, heldOn), sex: a.data?.sex ?? null, weightKg: w.data?.weight_kg != null ? Number(w.data.weight_kg) : null });
      setResults(((r.data ?? []) as Result[]).map((x) => ({ ...x, value: Number(x.value) })));
    });
    return () => { live = false; };
  }, [athleteId, heldOn]);

  const situation = useMemo(() => ({ level: who?.level, age: who?.age, healthYes: !!health?.any_yes, doctorOk: !!health?.doctor_ok }), [who, health]);
  const focus: Focus = FOCI.includes(answers.test_focus as Focus) ? (answers.test_focus as Focus) : guessFocus(who?.sport ?? '', goal);
  const last = earlier.find((e) => checked(e.answers.tests).length);
  // saved for this screening, else the tests of the last screening (retest), else the suggestion
  const saved = typeof answers.tests === 'string';
  const chosen = saved ? checked(answers.tests) : last ? checked(last.answers.tests) : suggestTests(focus, situation);
  const source = saved ? '' : last ? tx('The tests of the screening of {d}: test again to compare.', { d: day(last.held_on) }) : tx('Suggested for this focus. Change it, then fill in the results.');
  const keep = (list: string[]) => onAnswers({ tests: inTestOrder(list).join(CHECK_SEP) });
  const toggle = (k: string) => keep(chosen.includes(k) ? chosen.filter((x) => x !== k) : [...chosen, k]);

  // what the results of this screening mean: percentile, right/left balance, VO2max…
  const by: Record<string, { value: number; measured_on: string }[]> = {};
  for (const r of results) if (r.measured_on === heldOn && chosen.includes(r.test)) (by[r.test] ??= []).push(r);
  const notes = insights(by, { sex: who?.sex, age: who?.age, weightKg: who?.weightKg, sporter: isSporter(sporter) });

  if (!who) return <p className="mt-3 text-sm text-muted">{tx('Loading…')}</p>;
  return (
    <div className="mt-4 space-y-4">
      <fieldset>
        <legend className="font-semibold">{tx('Focus of this client')}</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {FOCI.map((f) => (
            <button key={f} type="button" aria-pressed={focus === f}
              onClick={() => onAnswers({ test_focus: f, ...(!saved && !last ? { tests: suggestTests(f, situation).join(CHECK_SEP) } : {}) })}
              className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(FOCUS_LABEL[f])}</button>
          ))}
        </div>
        {saved && <button type="button" onClick={() => keep(suggestTests(focus, situation))} className="mt-2 text-sm underline underline-offset-4">{tx('Use the suggestion for this focus')}</button>}
      </fieldset>

      {health?.any_yes && !health.doctor_ok && <p className="rounded-md border border-danger/40 p-3 text-sm"><b className="text-danger">{tx('Yes in the health check, no doctor’s OK yet.')}</b>{' '}{tx('Only submaximal tests are suggested.')}</p>}
      {source && <p className="text-sm text-muted">{source}</p>}

      <ol className="space-y-3">
        {chosen.map((k, i) => {
          const t = testByKey(k);
          return t ? <TestRow key={k} n={i + 1} t={t} athleteId={athleteId} heldOn={heldOn} results={results.filter((r) => r.test === k)}
            warn={unsuitable(t, situation)} onRemove={() => toggle(k)} onSaved={(r) => setResults((all) => [...all.filter((x) => x.id !== r.id), r])} /> : null;
        })}
      </ol>
      {!chosen.length && <p className="text-sm text-muted">{tx('No tests picked yet.')}</p>}
      {notes.length > 0 && (
        <div className="rounded-md border border-line bg-surface p-3 text-sm">
          <p className="font-semibold">{tx('What the results say')}</p>
          <ul className="mt-1 space-y-1">
            {notes.map((n) => <li key={n.k} className={n.flag === 'watch' ? 'font-semibold' : ''}>{tx(n.text, n.vars && Object.fromEntries(Object.entries(n.vars).map(([k, x]) => [k, k === 'n' || k === 'g' ? tx(String(x)) : x])))}</li>)}
          </ul>
          {isSporter(sporter) == null && chosen.includes('plank') && <p className="mt-1 text-xs text-muted">{tx('Fill in at the intake whether the client is an athlete, to compare with the right table.')}</p>}
        </div>
      )}

      <div>
        <button type="button" onClick={() => setPicking(!picking)} aria-expanded={picking} className="btn btn-quiet min-h-10">{picking ? tx('Close the list') : tx('Add or remove tests')}</button>
        {picking && (
          <div className="mt-3 space-y-3 rounded-md border border-line p-3">
            {TEST_GROUPS.map((g) => (
              <fieldset key={g.g}>
                <legend className="text-sm font-semibold">{tx(g.label)}</legend>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {g.tests.map((t) => {
                    const warn = unsuitable(t, situation);
                    return (
                      <button key={t.k} type="button" aria-pressed={chosen.includes(t.k)} onClick={() => toggle(t.k)} title={warn ? tx(warn) : undefined}
                        className="btn btn-quiet min-h-9 px-2.5 text-xs aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">
                        {tx(t.label)}{warn && <span aria-label={tx(warn)} className="ml-1 text-danger">!</span>}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            <p className="text-xs text-muted">{tx('! = not suggested for this client now. You can still pick it.')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** One test: the protocol, the result of this screening and the one before. */
function TestRow({ n, t, athleteId, heldOn, results, warn, onRemove, onSaved }: {
  n: number; t: TestDef; athleteId: string; heldOn: string; results: Result[]; warn: string | null;
  onRemove: () => void; onSaved: (r: Result) => void;
}) {
  const tx = useT();
  const today = results.find((r) => r.measured_on === heldOn);
  const before = [...results].filter((r) => r.measured_on < heldOn).sort((a, b) => b.measured_on.localeCompare(a.measured_on))[0];
  const [text, setText] = useState(today ? formatResult(t, today.value).replace(/ (s|cm|m|reps|kg|bpm|errors)$/, '') : '');
  const [state, setState] = useState('');
  async function save() {
    const v = parseResult(t, text);
    if (v == null) return setState(tx('Not a valid result. {h}.', { h: tx(t.hint) }));
    setState(tx('Saving…'));
    const q = today
      ? supabase.from('test_results').update({ value: v }).eq('id', today.id).select('id, test, value, measured_on').single()
      : supabase.from('test_results').insert({ athlete_id: athleteId, test: t.k, value: v, measured_on: heldOn }).select('id, test, value, measured_on').single();
    const { data, error } = await q;
    if (error || !data) return setState(tx('Not saved. Try again.'));
    onSaved({ ...(data as Result), value: Number(data.value) }); setState(tx('Saved.'));
  }
  const better = today && before ? (t.lower ? today.value < before.value : today.value > before.value) : null;
  return (
    <li className="rounded-md border border-line bg-surface p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold"><span className="figure mr-2 text-muted">{n}</span>{tx(t.label)}</p>
        <button type="button" onClick={onRemove} className="text-xs text-muted underline underline-offset-4 hover:text-ink">{tx('Remove')}</button>
      </div>
      {warn && <p className="mt-1 text-sm text-danger">{tx(warn)}</p>}
      <form action={save} className="mt-2 flex flex-wrap items-end gap-2">
        <label className="block"><span className="mb-1 block text-xs text-muted">{tx('Result')}</span>
          <input value={text} onChange={(e) => { setText(e.target.value); setState(''); }} inputMode={t.unit === 'time' ? 'text' : 'decimal'} placeholder={tx(t.hint)} className="field min-h-10 w-56" />
        </label>
        <button className="btn btn-quiet min-h-10">{today ? tx('Update') : tx('Save')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </form>
      {before && (
        <p className="mt-1 text-sm text-muted">{tx('Last time')} ({day(before.measured_on)}): {formatResult(t, before.value)}
          {better != null && <span className={better ? ' text-turf' : ' text-danger'}> · {better ? tx('better now') : tx('not better yet')}</span>}</p>
      )}
      <HowToTest t={t} />
    </li>
  );
}
