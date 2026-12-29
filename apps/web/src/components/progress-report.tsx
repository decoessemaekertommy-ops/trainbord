'use client';
// "Make a report": choose the weeks, add a personal word, and get a PDF. For the coach to hand over, and for people on their own.
import { useState } from 'react';
import { type Measurement, changes, signed } from '@trainbord/core/measurements';
import { bestPerDay, sessionsPerWeek } from '@trainbord/core/stats';
import { goalState, goalTitle, loadGoals } from '@/components/goals';
import { Modal } from '@/components/modal';
import { useBrand } from '@/lib/brand';
import { isoDay } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { comma, dateLocale, t as tr, useT } from '@/lib/i18n';
import { exName } from '@/lib/i18n/exercises';
import { giveFile } from '@/lib/program-download';
import { type Report, reportPdf } from '@/lib/report-pdf';
import { supabase } from '@/lib/supabase';

type Pt = { at: string; value: number; name: string };
type Rec = { exercise_name: string; metric: string; distance_m: number | null; value: number; achieved_at: string };
type D = { name: string; athlete: string; workouts: { at: string; kind: string; dist: number | null }[]; e1rm: Pt[]; prs: Rec[]; measures?: Measurement[] };
const date = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
const short = (d: string) => new Date(d.length === 10 ? `${d}T12:00` : d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const one = (n: number) => comma(Math.round(n * 10) / 10);
const chip = 'min-h-10 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

async function build(d: D, who: string, weeks: number, word: string, body: boolean, coach: boolean, recText: (r: Rec) => string): Promise<Omit<Report, 'brand'>> {
  const from = new Date(); from.setDate(from.getDate() - weeks * 7); const since = isoDay(from), now = new Date();
  const done = d.workouts.filter((w) => isoDay(new Date(w.at)) >= since), km = done.filter((w) => w.kind === 'run').reduce((n, w) => n + (w.dist ?? 0), 0) / 1000;
  const goals = await loadGoals(d.athlete).then((x) => x.list).catch(() => []);
  const seen = new Set<string>(), recs = d.prs.filter((r) => r.achieved_at.slice(0, 10) >= since && r.metric !== 'max_load').filter((r) => { const k = `${r.exercise_name}|${r.metric}|${r.distance_m}`; return !seen.has(k) && !!seen.add(k); });
  // per lift: the best before (or the first in) this period against the best now
  const names = [...new Set(d.e1rm.map((p) => p.name))].map((n) => {
    const all = d.e1rm.filter((p) => p.name === n).sort((a, b) => a.at.localeCompare(b.at)), inside = all.filter((p) => p.at.slice(0, 10) >= since);
    return { n, inside, best: inside.length ? Math.max(...inside.map((p) => p.value)) : 0, start: inside[0]?.value ?? 0 };
  }).filter((x) => x.inside.length > 1).sort((a, b) => b.inside.length - a.inside.length);
  const main = names[0], pts = main ? bestPerDay(main.inside) : [];
  const bars = sessionsPerWeek(done.map((w) => ({ at: w.at, kind: w.kind as 'strength' })), weeks, now).map((r) => ({ label: short(r.week), n: r.strength + r.run + r.other }));
  const stats: [string, string][] = [[String(done.length), tr('trainings')], [one(done.length / weeks), tr('per week')], [String(recs.length), tr('records')]];
  if (km >= 1) stats.push([one(km), tr('km run')]);
  const inBody = (d.measures ?? []).filter((m) => m.on >= since);
  return {
    title: tr('Progress report'), who, period: `${date(since)} – ${date(isoDay(now))}`, stats, page: tr('Page {a} of {b}', { a: '{a}', b: '{b}' }),
    word: word.trim() ? { head: coach ? tr('From your coach') : tr('Note'), text: word.trim() } : null,
    weeks: { head: tr('Trainings per week'), bars },
    chart: pts.length > 1 ? { head: exName(main!.n), sub: tr('Estimated 1RM: the most you could lift once'), unit: 'kg', points: pts.map((p) => ({ label: short(p.day), y: p.value })) } : null,
    lists: [
      { head: tr('Stronger'), rows: names.filter((x) => x.best > x.start).slice(0, 8).map((x) => [exName(x.n), `${one(x.start)} > ${one(x.best)} kg`]) },
      { head: tr('Records'), rows: recs.slice(0, 10).map((r) => [`${r.exercise_name ? exName(r.exercise_name) : tr('Running')}${r.distance_m ? ` ${one(r.distance_m / 1000)} km` : ''}`, recText(r)]) },
      { head: tr('Goals'), rows: goals.filter((g) => !g.goal.reached_on || g.goal.reached_on >= since).slice(0, 8).map((g) => [`${goalTitle(g.goal)} (${date(g.goal.due)})`, goalState(g.track.state) || tr('Still going')]) },
      { head: tr('Measurements'), rows: body ? changes(inBody).filter((c) => c.diff != null).map((c) => [tr(c.label), `${one(c.now)} ${c.key === 'weight_kg' ? 'kg' : 'cm'} (${signed(c.fromFirst ?? c.diff!)})`]) : [] },
    ],
  };
}

export function ProgressReport({ d, coach, recText }: { d: D; coach: boolean; recText: (r: Rec) => string }) {
  const tx = useT(), brand = useBrand();
  const [open, setOpen] = useState(false), [weeks, setWeeks] = useState(12), [word, setWord] = useState(''), [body, setBody] = useState(false), [state, setState] = useState(''), [file, setFile] = useState<File | null>(null);
  const redo = () => { setFile(null); setState(''); };
  async function make() {
    if (file) { if (!(await giveFile(file))) setState(tx('Tap once more to share.')); return; }
    setState(tx('Making the report…'));
    try {
      let who = d.name;
      if (!who) { const { data } = await supabase.from('athletes').select('first_name, last_name').eq('id', d.athlete).single(); who = `${data?.first_name ?? ''} ${data?.last_name ?? ''}`.trim(); }
      const r = await build(d, who, weeks, word, body, coach, recText);
      const bytes = await reportPdf({ ...r, brand: brand ? { name: brand.name, logo: brand.logo, gold: brand.colours?.light.gold ?? '#B89968' } : null });
      const name = `${r.title} ${who}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, ' ').trim();
      const f = new File([bytes as BlobPart], `${name}.pdf`, { type: 'application/pdf' });
      setFile(f); setState(tx('Your report is ready.'));
      await giveFile(f);
    } catch (e) { setState(friendly(e, 'The report could not be made. Try again.')); }
  }
  return (
    <>
      <button onClick={() => { redo(); setOpen(true); }} className="btn btn-quiet mt-8">{tx('Progress report (PDF)')}</button>
      {open && (
        <Modal title={tx('Progress report')} onClose={() => setOpen(false)}>
          <p className="font-semibold">{tx('Over which period?')}</p>
          <div role="group" className="mt-2 flex flex-wrap gap-2">{[4, 8, 12, 26].map((n) => <button key={n} type="button" aria-pressed={weeks === n} onClick={() => { setWeeks(n); redo(); }} className={chip}>{tx('{n} weeks', { n })}</button>)}</div>
          <label className="mt-5 block"><span className="mb-1 block font-semibold">{coach ? tx('A personal word (optional)') : tx('A note (optional)')}</span>
            <textarea value={word} onChange={(e) => { setWord(e.target.value); redo(); }} rows={4} maxLength={1200} className="field py-3" placeholder={coach ? tx('What went well, and what comes next?') : ''} /></label>
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" checked={body} onChange={(e) => { setBody(e.target.checked); redo(); }} />{tx('Also weight and body measurements')}</label>
          <button onClick={make} className="btn btn-primary mt-5 w-full">{file ? tx('Share or save') : tx('Make the report')}</button>
          <p className="mt-2 text-center text-sm text-muted" aria-live="polite">{state}</p>
        </Modal>
      )}
    </>
  );
}
