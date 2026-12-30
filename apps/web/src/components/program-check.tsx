'use client';
// The evaluation of a program somebody follows on their own: after every phase, and at the end with the next cycle.
// Nothing changes by itself: they answer one question, read the proposal and decide.
import { type Due, type Feel, dueNow, partsOf, verdict } from '@trainbord/core/evaluate';
import { programWeek } from '@trainbord/core/progress';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { ProgramGain } from '@/components/program-gain';
import { readAdjust, setAdjust } from '@/lib/adapt';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { nextCycle } from '@/lib/gym';
import { t as tr, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

export type CheckOf = { id: string; start: string; title: string; goal: string; weeks: number | null; phases: { week: number; phase: number | null }[]; work: { week: number; state: string }[] };

/** The evaluation that is waiting for this program, or null. */
function useDue(p: CheckOf | null): Due | null {
  const [had, setHad] = useState<{ id: string; weeks: number[] } | null>(null);
  const id = p?.id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    supabase.from('program_evaluations').select('week').eq('assignment_id', id).then(({ data, error }) => { if (live && !error) setHad({ id, weeks: (data ?? []).map((x) => x.week) }); });
    return () => { live = false; };
  }, [id]);
  if (!p || had?.id !== p.id) return null;
  const n = p.weeks ?? Math.max(0, ...p.work.map((w) => w.week));
  return dueNow(partsOf(n, p.phases), p.work, programWeek(p.start, isoDay(new Date()), null), had.weeks);
}

/** On the home screen: a short line that leads to the evaluation. */
export function CheckWaiting({ of }: { of: CheckOf | null }) {
  const tx = useT(), due = useDue(of);
  if (!due || !of) return null;
  return (
    <Link href={`/app/program?a=${of.id}`} className="mt-4 flex min-h-14 items-center justify-between gap-4 rounded-lg border border-gold bg-surface px-5 py-3 hover:border-ink">
      <span><span className="block font-semibold">{due.end ? tx('Your program is finished: look back and plan the next cycle') : tx('Time for a short evaluation')}</span>
        <span className="block text-sm text-muted">{due.end ? tx('One question, then a proposal for what comes next.') : tx('Week {a} to {b} are done. One question, then on.', { a: due.from, b: due.to })}</span></span>
      <span aria-hidden="true" className="text-xl text-muted">›</span>
    </Link>
  );
}

const ENDURANCE = ['running', 'cycling', 'swimming', 'triathlon'];
const FEELS: [Feel, string][] = [['easy', 'Too easy'], ['good', 'Just right'], ['hard', 'Too hard']];
const MID = {
  pain: 'You reported pain of {p}/10. The next week becomes lighter. Does the pain stay or get worse? Stop and see a doctor or physiotherapist.',
  missed: 'You did {a} of the {b} workouts. The next week becomes lighter, so you find your rhythm again. Too many days? Choose fewer days in your next program.',
  hard: 'It was too hard. The next week becomes lighter, then the program goes on as written.',
  longer: 'It was too easy and you did the work. The next two weeks become about 10% longer.',
  easy: 'It was too easy and you did the work. Until the next evaluation the weights go up a little, or you do one rep more.',
  good: 'This fits you. The program goes on as written.',
};
const END = {
  pain: 'You reported pain of {p}/10. Have it looked at first. After that you start the next cycle with the calm base.',
  missed: 'You did {a} of the {b} workouts. Take the same goal again, with fewer days or shorter workouts that you can keep up.',
  hard: 'It was too hard. Stay at the same level for the next cycle. It begins with a calm week.',
  longer: '',
  easy: 'It was too easy. The next cycle can be one level higher. It begins with a calm week, so you recover first.',
  good: 'This fits you. Go on with a next cycle: first a calm week, then the program builds on what you can do now.',
};

export function ProgramCheck({ of, athlete, onDone, after }: { of: CheckOf; athlete: string; onDone: () => void; after?: ReactNode }) {
  const tx = useT(), router = useRouter(), due = useDue(of);
  const [feel, setFeel] = useState<Feel | null>(null);
  const [pain, setPain] = useState<number | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [closed, setClosed] = useState(false);
  useEffect(() => {
    let live = true;
    supabase.from('workouts').select('pain_level').eq('athlete_id', athlete).eq('status', 'completed').gte('scheduled_at', new Date(Date.now() - 14 * 864e5).toISOString()).not('pain_level', 'is', null).order('pain_level', { ascending: false }).limit(1)
      .then(({ data }) => { if (live) setPain(data?.[0]?.pain_level ?? null); });
    return () => { live = false; };
  }, [athlete]);
  if (!due || closed) return after || null;   // answered: what stays on the page
  const v = feel && verdict(feel, due, pain, ENDURANCE.includes(of.goal)), says = v && (due.end ? END : MID)[v.kind], href = nextCycle(of.title, of.goal), made = href.startsWith('/app/generator');

  /** Saves the answer; for a change of the coming weeks that goes first, so an answer never says something that did not happen. */
  async function save(change: boolean, to = '') {
    setBusy(true); setError('');
    try {
      if (change && v?.weeks) {
        const from = isoDay(new Date()), { data, error: e0 } = await supabase.from('plan_assignments').select('block_adjust').eq('id', of.id).single();
        if (e0) throw e0;
        const now = readAdjust(data.block_adjust);
        if (now?.source === 'coach' && now.until > from) throw new Error(tr('Only your coach can change this adjustment.'));
        // what was swapped around pain stays swapped
        await setAdjust(of.id, { source: 'auto', from, until: isoDay(new Date(Date.now() + v.days * 864e5)), weeks: v.weeks, conditioning: v.kind === 'longer' ? 'more' : 'same', swaps: now && now.until > from ? now.swaps : [], note: 'you chose this in your evaluation' });
      }
      const { error: e1 } = await supabase.from('program_evaluations').insert({ assignment_id: of.id, athlete_id: athlete, week: due!.to, feel: feel! });
      if (e1 && e1.code !== '23505') throw e1;
      if (to) { try { sessionStorage.removeItem('tb-gen:program'); } catch { /* private mode */ } return router.push(to); }
      toast(change ? tr('Saved. Your next weeks are adapted.') : tr('Saved.')); setClosed(true); onDone();
    } catch (e) { setError(friendly(e)); setBusy(false); }
  }
  return (
    <section aria-labelledby="check" className="mt-6 rounded-lg border border-gold bg-surface px-5 py-5">
      <h2 id="check" className="text-[28px]">{due.end ? tx('Evaluation of your program') : tx('Evaluation: week {a} to {b}', { a: due.from, b: due.to })}</h2>
      <p className="mt-1 text-muted">{tx('{a} of {b} workouts done', { a: due.done, b: due.planned })}{(pain ?? 0) > 0 ? ` · ${tx('pain {p}/10 in the last two weeks', { p: pain! })}` : ''}</p>
      <ProgramGain assignment={of.id} bare />
      <fieldset className="mt-5">
        <legend className="mb-2 font-semibold">{tx('How was it?')}</legend>
        <div className="flex flex-wrap gap-1.5">{FEELS.map(([k, l]) => <button key={k} type="button" aria-pressed={feel === k} onClick={() => setFeel(k)} className="min-h-11 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>)}</div>
      </fieldset>
      <div aria-live="polite">
        {v && says && <>
          <p className="mt-4 rounded-md bg-raised px-4 py-3">{tx(says, { p: pain ?? 0, a: due.done, b: due.planned })}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {due.end ? <>
              <button type="button" disabled={busy} onClick={() => save(false, made && v.kind === 'easy' && href.includes('m=program') ? `${href}&up=1` : href)} className="btn btn-primary">{made ? tx('Make the next cycle') : tx('Choose the next program')}</button>
              {made && <button type="button" disabled={busy} onClick={() => save(false, '/app/programs')} className="btn btn-quiet">{tx('Another goal')}</button>}
              <button type="button" disabled={busy} onClick={() => save(false)} className="btn btn-quiet">{tx('Later')}</button>
            </> : v.weeks ? <>
              <button type="button" disabled={busy} onClick={() => save(true)} className="btn btn-primary">{tx('Adapt my program')}</button>
              <button type="button" disabled={busy} onClick={() => save(false)} className="btn btn-quiet">{tx('Keep it as written')}</button>
            </> : <button type="button" disabled={busy} onClick={() => save(false)} className="btn btn-primary">{tx('Go on')}</button>}
          </div>
        </>}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </div>
    </section>
  );
}
