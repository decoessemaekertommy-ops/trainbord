'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// In a follow-up review: the proposal to adapt the client's program for the next block, from the answers above.
// The coach sees why, changes what they want, and applies it. Only this client's planned sessions change; the
// program stays as it is, and the adjustment can be undone.
import { type Adjust, type WeekKind, describe, fromReview } from '@trainbord/core/adapt';
import { useEffect, useMemo, useState } from 'react';
import { programExercises, readAdjust, setAdjust } from '@/lib/adapt';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

type Assign = { id: string; plan_id: string; title: string; adjust: Adjust | null; names: string[] };
const WEEK: [WeekKind, string][] = [['deload', 'Deload'], ['lighter', 'Lighter'], ['same', 'As planned'], ['progress', 'Heavier']];
const COND: [Adjust['conditioning'], string][] = [['less', '10% shorter'], ['same', 'As planned'], ['more', '10% longer']];
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });

export function AdaptProgram({ athleteId, name, answers, heldOn, nextReview }: { athleteId: string; name: string; answers: Record<string, unknown>; heldOn: string; nextReview: string }) {
  const tx = useT();
  const [list, setList] = useState<Assign[] | null>(null);
  const [edit, setEdit] = useState<Record<string, Adjust>>({});
  const [busy, setBusy] = useState('');
  const [v, setV] = useState(0);
  const today = isoDay(new Date());
  const from = heldOn > today ? heldOn : today;
  const until = nextReview && nextReview > from ? nextReview : isoDay(new Date(Date.parse(`${from}T12:00`) + 42 * 864e5));

  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('plan_assignments').select('id, plan_id, block_adjust, plans(title)').eq('athlete_id', athleteId).eq('status', 'active');
      const out: Assign[] = [];
      for (const a of data ?? []) out.push({ id: a.id, plan_id: a.plan_id, title: (a.plans as { title: string } | null)?.title ?? tx('Program'), adjust: readAdjust(a.block_adjust), names: await programExercises(a.plan_id) });
      if (live) setList(out);
    })();
    return () => { live = false; };
  }, [athleteId, v]);

  const proposals = useMemo(() => Object.fromEntries((list ?? []).map((a) => [a.id, fromReview(answers, { from, until }, a.names)])), [list, answers, from, until]);
  if (!list) return null;

  async function apply(a: Assign, adj: Adjust | null) {
    setBusy(a.id);
    try {
      const n = await setAdjust(a.id, adj);
      toast(adj ? tr(n === 1 ? '{p} adapted until {d}: {n} planned session updated, the rest follow when planned.' : '{p} adapted until {d}: {n} planned sessions updated, the rest follow when planned.', { p: tx(a.title), d: day(adj.until), n }) : tr('{p} is back as written.', { p: tx(a.title) }));
      setEdit((e) => { const x = { ...e }; delete x[a.id]; return x; });
      setV((x) => x + 1);
    } catch (e) { toast(e instanceof Error ? e.message : tx('Not saved.'), 'error'); }
    setBusy('');
  }

  return (
    <section className="mt-12" aria-labelledby="h-adapt">
      <h2 id="h-adapt" className="text-[26px]">{tx('Adapt the program')}</h2>
      <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx('A proposal from this review, for')}{' '}{from === today ? 'today' : day(from)} {tx('until the next review (')}{day(until)}). Only {name}{tx('\'s planned sessions change; the program itself stays as it is and you can undo it.')}</p>
      {!list.length && <p className="mt-3 rounded-md border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{name} {tx('follows no program right now: there is nothing to adapt. Give them a program and come back.')}</p>}
      {list.map((a) => {
        const p = proposals[a.id];
        const cur = edit[a.id] ?? (a.adjust?.source === 'coach' && a.adjust.until > today ? a.adjust : p.adjust);
        const active = a.adjust && a.adjust.until > today ? a.adjust : null;
        const set = (patch: Partial<Adjust>) => setEdit({ ...edit, [a.id]: { ...(cur ?? { source: 'coach', from, until, weeks: ['same'], conditioning: 'same', swaps: [], note: '' }), ...patch } });
        const all = p.adjust?.swaps ?? [];
        return (
          <div key={a.id} className="mt-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
            <p className="font-semibold">{tx(a.title)}</p>
            {active && <p className="mt-1 text-sm"><span className="font-semibold">{tx('Active until')}{' '}{day(active.until)}{active.source === 'auto' ? tx(' (automatic)') : ''}:</span> {describe(active) || tx('as planned')}.</p>}
            {p.reasons.length > 0
              ? <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">{p.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              : <p className="mt-2 text-sm text-muted">{tx('The answers give no reason to change the program. Fill in recovery, strength and fitness above for a proposal, or adjust it yourself.')}</p>}
            {p.perWeek && <p className="mt-1 text-sm text-muted">{p.perWeek}</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm"><span className="mb-1 block font-semibold">{tx('First week')}</span>
                <select className="field" value={cur?.weeks[0] ?? 'same'} onChange={(e) => set({ weeks: [e.target.value as WeekKind, ...(cur?.weeks.slice(1) ?? [])] })}>
                  {WEEK.map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select></label>
              <label className="text-sm"><span className="mb-1 block font-semibold">{tx('After that')}</span>
                <select className="field" value={cur?.weeks[1] ?? cur?.weeks[0] ?? 'same'} onChange={(e) => set({ weeks: [cur?.weeks[0] ?? 'same', e.target.value as WeekKind] })}>
                  {WEEK.filter(([k]) => k === 'same' || k === 'progress').map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select></label>
              <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Runs and intervals')}</span>
                <select className="field" value={cur?.conditioning ?? 'same'} onChange={(e) => set({ conditioning: e.target.value as Adjust['conditioning'] })}>
                  {COND.map(([k, l]) => <option key={k} value={k}>{tx(l)}</option>)}</select></label>
            </div>
            {all.length > 0 && (
              <fieldset className="mt-4 text-sm"><legend className="mb-1 font-semibold">{tx('Swap because of pain')}</legend>
                {all.map((s) => {
                  const on = !!cur?.swaps.some((x) => x.from === s.from);
                  return (
                    <label key={s.from} className="flex items-center gap-2 py-0.5">
                      <input type="checkbox" checked={on} className="size-4 accent-[var(--ember)]"
                        onChange={() => set({ swaps: on ? cur!.swaps.filter((x) => x.from !== s.from) : [...(cur?.swaps ?? []), s] })} />
                      {s.from} → {s.to}
                    </label>
                  );
                })}
              </fieldset>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy === a.id || !cur} onClick={() => cur && apply(a, { ...cur, source: 'coach', from, until })} className="btn btn-primary">
                {busy === a.id ? tx('Applying…') : active?.source === 'coach' ? tx('Update the adjustment') : tx('Apply to the program')}</button>
              {active && <button type="button" disabled={busy === a.id} onClick={() => apply(a, null)} className="btn btn-quiet">{tx('Undo: back to the program as written')}</button>}
              {cur && <span className="text-sm text-muted">{describe({ ...cur, from, until }) || tx('No changes')}</span>}
            </div>
          </div>
        );
      })}
    </section>
  );
}
