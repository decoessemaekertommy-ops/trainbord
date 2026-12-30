'use client';
import { cameBack } from '@/lib/back';
import { readCache, writeCache } from '@/lib/cache';
import { TextMorph } from '@/components/motion';
import { exName, exText } from '@/lib/i18n/exercises';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { useCompanies } from '@/lib/company';
import { DateField } from '@/components/date-field';
import { type Block, type BlockOptions, type FinFocus, type Finisher, type Form, type Goal, type Focus, type Level, type Mode, type Options, type Session, type GenData, type Space, canSetTiming, focusesOf, generate, goalsOf, lessonSplit, materialFit, retime, swap, warmShare } from '@trainbord/core/generator';
import { MATERIAL_GROUPS, MATERIALS, defaultCount, storedCount } from '@trainbord/core/materials';
import Link from 'next/link';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/modal';
import { ModeIcon } from '@/components/modes';
import { type AthleteOption, isoDay, myAthletes } from '@/lib/data';
import {
  FINISHER_LABEL, FINISHER_MINUTES, FOCUS_LABEL, FORMS, GOAL_LABEL, INJURIES, LEVEL_LABEL, MODES, MODE_FORMS, SPACE_LABEL, defaults, lastOptions, loadData, minutes, mmss,
  myMaterial, planSession, recent, rememberOptions, rememberSession, saveWorkout, seen,
} from '@/lib/generator';
import { Fold, Pick, shortList, spared } from './form-parts';
import { Timer } from './timer';
import { WhoWhat } from './who-what';
import { SHAPES, type Shape, WANTS, type Want, wantsFor, withGoal } from '@trainbord/core/training-goals';
import { ForClient } from './for-client';
import { ExerciseInfo } from '@/components/exercise-info';
import { AIM_LABEL } from '@trainbord/core/corrective';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { PlaceMats, fromPlace } from '@/components/place-mats';
import { useMe } from '@/lib/places';

const MAT_NAME = Object.fromEntries(MATERIALS.map((m) => [m.k, m]));
/** A group needs a longer warm-up and cool-down than one client: about 17% and 13% of the time. */
const groupSplit = (t: number) => { const warmup = Math.round(t * 0.17), cooldown = Math.round(t * 0.13); return { warmup, core: t - warmup - cooldown, cooldown }; };
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function Builder({ mode }: { mode: Mode }) {
  const tx = useT();
  const [o, setO] = useState<Options | null>(null);
  const [s, setS] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [more, setMore] = useState(false);   // the finer settings
  const [openMats, setOpenMats] = useState(false);
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'plan' | null>(null);
  const [note, setNote] = useState('');
  const [who, setWho] = useState(''), me = useMe();   // whose places: the client's, or your own
  const info = MODES.find((m) => m.k === mode)!;

  // start from the last settings for this kind of training, or from the coach's material in Settings
  useEffect(() => {
    let live = true;
    const was = cameBack() ? readCache<{ o: Options; s: Session }>(`made:${mode}`) : null;   // back from another screen: the same session
    (async () => {
      try {
        const [data, mats] = await Promise.all([loadData(), myMaterial()]);
        if (!live) return;
        if (was) { setO(was.o); return setS(was.s); }
        const last = lastOptions(mode), start = withGoal({ ...defaults(mode, mats), ...(last ?? {}), ...(last && !last.want && last.blocks && !last.free ? { want: defaults(mode, mats).want } : {}), mode });
        setO(start);
        const first = generate({ ...start, recent: recent(), seen: seen() }, data, newSeed());
        setS(first); rememberSession(first);
      } catch (e) { if (live) setError(friendly(e)); }
    })();
    return () => { live = false; };
  }, [mode]);
  useEffect(() => { if (o && s) writeCache(`made:${mode}`, { o, s }); }, [mode, o, s]);

  async function run(next = o) {
    if (!next) return;
    setNote('');
    try {
      const data = await loadData();
      const out = generate({ ...next, recent: recent(), seen: seen() }, data, newSeed());
      setS(out); rememberSession(out); rememberOptions(next);
      if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) { setError(friendly(e)); }
  }
  async function swapOne(bi: number, ii: number) {
    if (!o || !s) return;
    setS(swap(s, { ...o, recent: recent(), seen: seen() }, await loadData(), bi, ii, newSeed()));
  }
  // the blocks follow the goal, the time, the level and the group, until the coach changes a block
  const set = (patch: Partial<Options>) => setO((x) => { if (!x) return x; const n = { ...x, ...patch, ...(patch.blocks ? { want: undefined, free: true } : patch.want ? { free: undefined } : {}) }; return n.want ? withGoal(n) : n; });
  // a new form or a goal that turns strength on or off: the coach's own timing no longer fits
  const strong = (b: Pick<BlockOptions, 'form' | 'goal'>) => b.form === 'klassikaal' && b.goal === 'kracht';
  const setBlock = (i: number, patch: Partial<BlockOptions>) => setO((x) => (x ? { ...x, want: undefined, free: true, blocks: x.blocks.map((b, j) => {
    if (j !== i) return b;
    const n = { ...b, ...patch };
    return n.form !== b.form || strong(n) !== strong(b) ? { ...n, work: undefined, rest: undefined } : n;
  }) } : x));
  /** The coach moves the work/rest bar: the open session follows at once, with the same exercises. */
  const setTiming = (i: number, patch: Pick<BlockOptions, 'work' | 'rest'>) => {
    if (!o) return;
    const next = { ...o, want: undefined, free: true, blocks: o.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)) };
    setO(next);
    const g = s?.blocks[i];
    if (s && g && g.form === next.blocks[i].form && strong(g) === strong(next.blocks[i])) setS(retime(s, next));
  };

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!o) return <p className="text-muted">{tx('Loading the generator…')}</p>;
  const total = o.warmup + o.core + o.cooldown;

  return (
    <>
      <title>{`${tx(info.n)} · ${tx('Trainbord')}`}</title>
      <WhoWhat who={mode === 'group' ? 'groep' : mode} what="gym" />

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* settings */}
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label={tx('Settings')} className="space-y-5 rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          {mode === 'group' && (
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('People')}</span>
              <input type="number" min={3} max={60} value={o.people} onChange={(e) => set({ people: Math.max(3, Math.min(60, Number(e.target.value) || 3)) })} className="field w-28" />
            </label>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Time per workout')}</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {[...new Set([30, 45, 60, 75, ...([30, 45, 60, 75].includes(total) ? [] : [total])])].sort((a, b) => a - b).map((m) => (
                <button key={m} type="button" aria-pressed={m === total} onClick={() => m !== total && set(mode === 'group' ? groupSplit(m) : lessonSplit(m))}
                  className="min-h-11 rounded-md border border-line text-sm font-semibold hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m} min</button>
              ))}
            </div>
          </fieldset>
          <Pick label="Goal" list={wantsFor(mode).map((w) => [w, WANTS[w].n] as const)} value={(o.want?.goal ?? '') as Want | ''} empty="Your own choice" onChange={(goal) => set({ want: { goal, shape: o.want?.shape ?? 'mix' } })} note={o.want ? WANTS[o.want.goal as Want].d : 'You changed the blocks yourself. Tap a goal to start from that again.'} />
          {mode === 'group' && o.want && <Pick label="How" list={(Object.keys(SHAPES) as Shape[]).map((k) => [k, SHAPES[k].n] as const)} value={o.want.shape as Shape} onChange={(shape) => set({ want: { goal: o.want!.goal, shape } })} note={SHAPES[o.want.shape as Shape].d} />}
          {mode !== 'group' && <ForClient aims={o.aims ?? []} onWho={setWho} onAims={(aims, place) => { const next = { ...o, aims, ...(place ? fromPlace(place) : {}) }; setO(next); run(next); }} />}
          {mode !== 'group' && <PlaceMats key={who} athlete={who || me} mats={o.mats} onPick={set} />}
          <Fold summary={[tx(LEVEL_LABEL[o.level]), shortList(Object.keys(o.mats).filter((k) => MAT_NAME[k]).map((k) => exText(MAT_NAME[k].n)), tx('no material')), spared(o.injuries, tx)]}>
                    <Seg label={tx('Level')} value={o.level} set={(v) => set({ level: v })} options={Object.entries(LEVEL_LABEL) as [Level, string][]} />
          <div>
            <p className="mb-1.5 text-sm font-semibold">{tx('Material')}</p>
            <p className="text-sm text-muted">{Object.keys(o.mats).length ? Object.keys(o.mats).map((k) => MAT_NAME[k]?.n && `${tx(MAT_NAME[k].n)}${o.must?.includes(k) ? ' ★' : ''}`).filter(Boolean).join(', ') : tx('No material: bodyweight only')}</p>
            {!!o.must?.length && <p className="mt-0.5 text-xs text-muted">{tx('★ used for sure')}</p>}
            <button type="button" onClick={() => setOpenMats(true)} className="mt-1 text-left text-xs text-muted underline underline-offset-4 hover:text-ink">
              {tx('Material you want to use for sure? Mark it with a ★.')}
            </button>
            <button type="button" onClick={() => setOpenMats(true)} className="btn btn-quiet mt-2 min-h-9 px-3 text-sm">{tx('Change material')}</button>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{mode === 'pt' ? tx('Injuries') : tx('Avoid for everyone')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {INJURIES.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={o.injuries.includes(k)} onClick={() => set({ injuries: o.injuries.includes(k) ? o.injuries.replace(k, '') : o.injuries + k })}
                  className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
              ))}
            </div>
          </fieldset>
          </Fold>

          <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="flex min-h-11 w-full items-center justify-between gap-3 border-t border-line pt-3 text-left text-sm font-semibold">
            <span>{tx('More options')}<span className="block font-normal text-muted">{tx('Blocks, form, sets, space, finisher')}</span></span><span aria-hidden="true" className={`text-2xl text-muted transition-transform ${more ? 'rotate-45' : ''}`}>+</span>
          </button>
          {more && <div className="space-y-5">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Split of the time')}{' '}<span className="font-normal text-muted">· {total} {tx('min')}</span></legend>
            <div className="grid grid-cols-3 gap-2">
              {([['warmup', tx('Warm-up')], ['core', tx('Main part')], ['cooldown', tx('Cool-down')]] as const).map(([k, l]) => (
                <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span>
                  <input type="number" min={k === 'core' ? 5 : 0} max={k === 'core' ? 120 : 30} value={o[k]} onChange={(e) => set({ [k]: Math.max(0, Math.min(120, Number(e.target.value) || 0)) })} className="field" />
                </label>
              ))}
            </div>
            {mode !== 'group' && (() => {
              const w = warmShare(o), fit = lessonSplit(total);
              const same = fit.warmup === o.warmup && fit.core === o.core && fit.cooldown === o.cooldown;
              return (
                <p className="mt-2 text-xs text-muted">
                  {tx('Warm-up {p} % of the session', { p: w.pct })}{w.ok ? '' : ` · ${tx('the lesson structure advises 10–20 %')}`}
                  {!same && <>{' · '}<button type="button" onClick={() => set(fit)} className="underline underline-offset-4 hover:text-ink">{tx('Split as {w} / {c} / {d} min', { w: fit.warmup, c: fit.core, d: fit.cooldown })}</button></>}
                </p>
              );
            })()}
          </fieldset>
          <Seg label={tx('Space')} value={o.space} set={(v) => set({ space: v })} options={Object.entries(SPACE_LABEL) as [Space, string][]} />
          <div className="space-y-3">
            <p className="text-sm font-semibold">{tx('Main part')}</p>
            {o.blocks.map((b, i) => (
              <fieldset key={i} className="space-y-2 rounded-md border border-line bg-raised p-3">
                <legend className="sr-only">{tx('Block')}{' '}{i + 1}</legend>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{tx('Block')}{' '}{i + 1}</span>
                  {o.blocks.length > 1 && <button type="button" onClick={() => set({ blocks: o.blocks.filter((_, j) => j !== i) })} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Remove')}</button>}
                </div>
                <Select label={tx('Training form')} value={b.form} set={(v: Form) => setBlock(i, { form: v, count: v === 'circuit' ? 0 : v === 'tabata' ? 2 : b.count || 4, rounds: v === 'amrap' || v === 'piramide' ? 10 : Math.min(b.rounds, 6) })}
                  options={MODE_FORMS[mode].map((f) => [f, FORMS[f].n])} />
                <GoalPicker b={b} set={(p) => setBlock(i, p)} />
                <FocusPicker b={b} set={(p) => setBlock(i, p)} />
                <TimingField b={b} people={o.people} gen={s?.blocks[i]?.form === b.form ? s.blocks[i] : undefined} set={(p) => setTiming(i, p)} />
                <div className="grid grid-cols-2 gap-2">
                  <label><span className="mb-1 block text-xs text-muted">{b.form === 'klassikaal' && b.goal === 'kracht' ? tx('Sets') : tx(FORMS[b.form].rounds)}</span>
                    <input type="number" min={1} max={b.form === 'amrap' || b.form === 'piramide' ? 40 : 10} value={b.rounds} onChange={(e) => setBlock(i, { rounds: Math.max(1, Number(e.target.value) || 1) })} className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx(FORMS[b.form].count)}</span>
                    {b.form === 'circuit'
                      ? <select value={b.count} onChange={(e) => setBlock(i, { count: Number(e.target.value) })} className="field"><option value={0}>{tx('Auto')}</option>{[3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}</select>
                      : <input type="number" min={1} max={b.form === 'tabata' ? 4 : 10} value={b.count} onChange={(e) => setBlock(i, { count: Math.max(1, Number(e.target.value) || 1) })} className="field" />}
                  </label>
                </div>
                <p className="text-xs text-muted">{tx(FORMS[b.form].d)}</p>
              </fieldset>
            ))}
            {o.blocks.length < 4 && (
              <button type="button" onClick={() => set({ blocks: [...o.blocks, { form: MODE_FORMS[mode][0], goal: 'uithouding', focus: 'full', rounds: 2, count: MODE_FORMS[mode][0] === 'circuit' ? 0 : 4 }] })}
                className="btn btn-quiet min-h-9 w-full text-sm">{tx('Add a block')}</button>
            )}
          </div>
          <FinisherField value={o.finisher} set={(f) => set({ finisher: f })} />
          <BoxingField mode={mode} value={o.boxing?.minutes ?? 0} set={(m) => set({ boxing: m ? { minutes: m } : undefined })} />
          </div>}
          <SubmitButton className="btn btn-primary w-full">{tx('Generate')}</SubmitButton>
        </form>

        {/* the result */}
        <section id="session" aria-label={tx('Session')} className="min-w-0 scroll-mt-20">
          {!s ? <p className="text-muted">{tx('Making your session…')}</p> : (
            <SessionView s={s} o={o} onSwap={swapOne} onAgain={() => run()} onTimer={() => setTimer(true)} onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note} />
          )}
        </section>
      </div>

      {openMats && <MaterialDialog mats={o.mats} must={o.must} fitOf={(k, m, data) => fitText(materialFit(k, { ...o, mats: m }, data))} onClose={() => setOpenMats(false)} onSave={(m, must) => { set({ mats: m, must }); setOpenMats(false); }} />}
      {timer && s && <Timer s={s} o={o} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode={mode} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}

/** For Hyrox: which blocks have rounds to add or remove, and the handlers. */
export type RoundTools = { info: (b: Block) => { label: string; perRound: boolean; min: number; max: number } | null; add: (bi: number) => void; remove: (bi: number, round?: number) => void };
const ROUND_LABEL: Record<string, string> = { Rondes: 'Rounds', Stations: 'Stations', Herhalingen: 'Repeats', Sets: 'Sets' };

export function SessionView({ s, o, onSwap, onAgain, onTimer, onSave, onPlan, note, rounds }: {
  s: Session; o: Options; onSwap?: (b: number, i: number) => void; onAgain: () => void; onTimer: () => void; onSave: () => void; onPlan: () => void; note: string; rounds?: RoundTools;
}) {
  const tx = useT();
  const [info, setInfo] = useState<string | null>(null);   // the exercise whose full explanation is open
  // intensity profile of timed parts (spinning): one bar per part, as wide as it lasts, as high as its RPE
  const parts = s.blocks.flatMap((b) => b.items.filter((i) => i.rpe && i.est).flatMap((i) => (i.times
    ? Array.from({ length: i.times.n }, (_, k) => [{ rpe: i.rpe!, sec: i.times!.work, n: exText(i.name) }, ...(k < i.times!.n - 1 ? [{ rpe: 3, sec: i.times!.rest, n: exText(i.times!.easy ?? 'Rust') }] : [])]).flat()
    : [{ rpe: i.rpe!, sec: i.est!, n: exText(i.name) }])));
  const total = parts.reduce((a, p) => a + p.sec, 0);
  return (
    <>
      <div className="edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-6">
        <h2 className="text-[clamp(26px,3vw,34px)]">{exText(s.title)}</h2>
        <p className="mt-1 text-ground/70">{minutes(s.seconds)}{o.mode === 'group' ? ` · ${o.people} ${tx('people')}` : ''}{o.level ? ` · ${tx(LEVEL_LABEL[o.level]).toLowerCase()}` : ''}{s.prep || !o.space ? '' : ` · ${tx(SPACE_LABEL[o.space]).toLowerCase()}`}</p>
        {s.materials.length > 0 && <p className="mt-2 text-sm text-ground/80"><span className="font-semibold">{tx('Put out:')}</span> {s.materials.map((m) => (MAT_NAME[m.key]?.loc ? exText(MAT_NAME[m.key].n) : `${m.count} × ${exText(MAT_NAME[m.key]?.n ?? m.key).toLowerCase()}`)).join(', ')}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={onTimer} className="btn btn-volt">{tx('Start with timer')}</button>
          <button onClick={onAgain} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('New version')}</button>
          <button onClick={onSave} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Save')}</button>
          <button onClick={onPlan} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Plan for athletes')}</button>
        </div>
        {note && <p role="status" className="mt-3 text-sm text-volt">{note}</p>}
      </div>
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo(null)} />}
      {s.warnings.map((w) => <p key={w} role="alert" className="mt-3 rounded-md border border-gold/50 bg-gold-soft px-4 py-3 text-sm">{exText(w)}</p>)}
      {s.prep && (
        <section className="mt-6 rounded-lg border border-line bg-surface px-5 py-4">
          <h3 className="text-sm font-semibold">{tx('Before you start')}</h3>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-muted">{s.prep.map((p) => <li key={p}>{exText(p)}</li>)}</ul>
        </section>
      )}
      {parts.length > 0 && (
        <figure className="mt-6">
          <figcaption className="mb-2 flex justify-between text-sm"><span className="font-semibold">{tx('Intensity')}</span><span className="text-muted">{tx('RPE per part · gold is 8 or more')}</span></figcaption>
          <div className="flex h-24 items-end gap-px rounded-md border border-line bg-surface p-2" role="img"
            aria-label={tx('Intensity profile: {a} parts, hardest RPE {b}', { a: parts.length, b: Math.max(...parts.map((p) => p.rpe)) })}>
            {parts.map((p, k) => (
              <span key={k} title={`${p.n} · RPE ${p.rpe} · ${mmss(p.sec)}`} style={{ width: `${(p.sec / total) * 100}%`, height: `${(p.rpe / 10) * 100}%` }}
                className={`min-w-px rounded-t-sm ${p.rpe >= 8 ? 'bg-gold' : p.rpe >= 6 ? 'bg-ink/70' : 'bg-ink/25'}`} />
            ))}
          </div>
        </figure>
      )}

      <Part title={tx('Warm-up')} steps={s.warmup} />
      {s.blocks.map((b, bi) => { const ri = rounds?.info(b); return (
        <section key={bi} aria-labelledby={`b${bi}`} className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 id={`b${bi}`} className="text-[24px]">{b.title ? exText(b.title) : `${tx('Block')} ${bi + 1} · ${tx(b.teams ? 'In teams' : FORMS[b.form].n)}`}</h3>
            <span className="text-sm text-muted">{b.title ? '' : `${goalsOf(b).map((g) => tx(GOAL_LABEL[g])).join(' + ')} · ${focusesOf(b).map((f) => tx(FOCUS_LABEL[f])).join(' + ')} · `}{minutes(b.seconds)}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{exText(b.how)}</p>
          {ri && rounds && (
            <div className="mt-3 flex items-center gap-3" role="group" aria-label={tx(ROUND_LABEL[ri.label])}>
              <span className="text-sm font-semibold">{tx(ROUND_LABEL[ri.label])}</span>
              <button onClick={() => rounds.remove(bi)} disabled={b.rounds <= ri.min} aria-label={tx('One {a} less', { a: tx(ROUND_LABEL[ri.label]).toLowerCase() })}
                className="grid size-9 place-items-center rounded-md border border-line text-lg hover:border-muted disabled:opacity-40">−</button>
              <span className="min-w-6 text-center text-lg tabular-nums" aria-live="polite">{b.rounds}</span>
              <button onClick={() => rounds.add(bi)} disabled={b.rounds >= ri.max} aria-label={tx('One {a} more', { a: tx(ROUND_LABEL[ri.label]).toLowerCase() })}
                className="grid size-9 place-items-center rounded-md border border-line text-lg hover:border-muted disabled:opacity-40">+</button>
            </div>
          )}
          <ol className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {b.items.map((it, ii) => (<Fragment key={`${ii}-${it.name}`}>
              {ri?.perRound && it.round && it.round !== b.items[ii - 1]?.round && (
                <li className="flex items-center justify-between bg-raised px-4 py-2 sm:px-5">
                  <span className="text-sm font-semibold">{ri.label === 'Stations' ? tx('Station') : ri.label === 'Herhalingen' ? tx('Repeat') : tx('Round')} {it.round}</span>
                  {b.rounds > ri.min && <button onClick={() => rounds!.remove(bi, it.round)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Remove')}</button>}
                </li>
              )}
              <li className="flex gap-3 px-4 py-3 sm:px-5">
                <span className={`${b.form === 'segments' ? 'w-12' : 'w-6'} shrink-0 pt-0.5 text-sm tabular-nums text-muted`}>{b.form === 'segments' ? mmss(it.est ?? 0) : ri?.perRound ? '' : b.form === 'circuit' ? ii + 1 : String.fromCharCode(65 + ii)}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    {it.slot === 'hx:run' || it.slot === 'swim' || (b.form === 'segments' && !it.link) ? <span className="font-semibold">{exText(it.name)}</span> : (
                      <button type="button" onClick={() => setInfo(it.name)} title={tx('How to')} className="text-left font-semibold underline decoration-line underline-offset-4 hover:decoration-ink">{exName(it.name)}</button>
                    )}
                    <span className="text-sm tabular-nums">{exText(it.dose)}{it.est && b.form !== 'segments' ? <span className="text-muted"> · ± {mmss(it.est)}</span> : null}{it.restAfter ? <span className="text-muted"> · {it.restAfter} {tx('s rest')}</span> : null}</span>
                  </div>
                  {it.cue && <p className="mt-0.5 text-sm text-muted">{exText(it.cue)}</p>}
                  {(it.easier || it.harder) && (
                    <p className="mt-0.5 text-xs text-muted">{[it.easier && `${tx('Easier')}: ${exText(it.easier)}`, it.harder && `${tx('Harder')}: ${exText(it.harder)}`].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                {(!onSwap || it.slot === 'hx:run' || it.slot === 'hx:lift' || it.slot === 'fin:team') ? (onSwap ? <span className="size-9 shrink-0" /> : null) : <button onClick={() => onSwap(bi, ii)} aria-label={tx('Swap {x}', { x: exName(it.name) })} title={tx('A similar exercise')}
                  className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-muted hover:border-muted hover:text-ink">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 7h13l-3-3M20 17H7l3 3" /></svg>
                </button>}
              </li>
            </Fragment>))}
          </ol>
          {ri?.perRound && rounds && b.rounds < ri.max && (
            <button onClick={() => rounds.add(bi)} className="btn btn-quiet mt-3 min-h-10 w-full text-sm">
              {ri.label === 'Stations' ? tx('Add a station') : ri.label === 'Herhalingen' ? tx('Add a repeat') : tx('Add a round')}
            </button>
          )}
        </section>
      ); })}
      <Part title={tx('Cool-down and stretching')} steps={s.cooldown} />
    </>
  );
}

function Part({ title, steps }: { title: string; steps: Session['warmup'] }) {
  const tx = useT();
  if (!steps.length) return null;
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between"><h3 className="text-[24px]">{tx(title)}</h3><span className="text-sm text-muted">{minutes(steps.reduce((a, x) => a + x.seconds, 0))}</span></div>
      <ol className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
        {steps.map((w, i) => (
          <li key={i} className="flex gap-3 px-4 py-3 sm:px-5">
            <span className="w-12 shrink-0 pt-0.5 text-sm tabular-nums text-muted">{mmss(w.seconds)}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{exText(w.name)}{w.game && <span className="ml-2 rounded-sm bg-gold-soft px-1.5 py-0.5 text-xs font-semibold text-gold-ink">{tx('Game')}</span>}{w.phase && !w.game && <span className="ml-2 inline-block rounded-sm border border-line px-1.5 py-0.5 align-middle text-xs font-normal text-muted">{exText(w.phase)}</span>}</p>
              {(w.muscle || w.dose) && <p className="text-sm">{exText([w.muscle, w.dose].filter(Boolean).join(' · '))}</p>}
              {w.cue && <p className="text-sm text-muted">{exText(w.cue)}</p>}
              {w.aim && <p className="mt-0.5 text-xs font-semibold text-turf">{tx('From the screening: {a}', { a: tx(AIM_LABEL[w.aim]) })}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A short closer after the main part: what for, and how long. Its minutes come out of the main part. */
export function FinisherField({ value, set }: { value?: Finisher; set: (f: Finisher | undefined) => void }) {
  const tx = useT();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-semibold">{tx('Finisher')}</legend>
      <div className="flex flex-wrap gap-1.5">
        {([['', tx('None')], ...Object.entries(FINISHER_LABEL)] as [FinFocus | '', string][]).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={(value?.focus ?? '') === k} onClick={() => set(k ? { focus: k, minutes: value?.minutes ?? 6 } : undefined)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
        ))}
      </div>
      {value && (
        <div role="group" aria-label={tx('Finisher length')} className="flex flex-wrap items-center gap-1.5">
          {FINISHER_MINUTES.map((m) => (
            <button key={m} type="button" aria-pressed={value.minutes === m} onClick={() => set({ ...value, minutes: m })}
              className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m} {tx('min')}</button>
          ))}
        </div>
      )}
      <p className="text-xs text-muted">{value ? tx('A short, hard closer with new exercises. Its minutes come out of the main part.') : tx('Add a short, hard closer for one thing at the end.')}</p>
    </fieldset>
  );
}

/** A block of boxing rounds after the main work: on the coach's pads (personal), partner pads (duo) or bags (group). */
function BoxingField({ mode, value, set }: { mode: Mode; value: number; set: (m: number) => void }) {
  const tx = useT();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-semibold">{tx('Boxing block')}</legend>
      <div className="flex flex-wrap gap-1.5">
        {[0, 8, 10, 12, 15].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => set(m)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{m ? `${m} min` : tx('None')}</button>
        ))}
      </div>
      <p className="text-xs text-muted">{value
        ? tr('Rounds {w}, after the main blocks. No sparring. Its minutes come out of the main part.', { w: mode === 'pt' ? tx('on your pads') : mode === 'duo' ? tx('on partner pads, swapping every round') : tx('on the bags') })
        : tx('Add boxing rounds on the pads, with gloves. No sparring.')}</p>
    </fieldset>
  );
}

function Seg<T extends string>({ label, value, set, options, on }: { label: string; value: T; set: (v: T) => void; options: [T, string][]; on?: (v: T) => boolean }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{tr(label)}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={on ? on(v) : v === value} onClick={() => set(v)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tr(l)}</button>
        ))}
      </div>
    </fieldset>
  );
}
function Select<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  const tx = useT();
  return (
    <label className="block"><span className="mb-1 block text-xs text-muted">{tx(label)}</span>
      <select value={value} onChange={(e) => set(e.target.value as T)} className="field">{options.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select>
    </label>
  );
}

/**
 * Work and rest per exercise, typed in seconds; the time per exercise is their sum. For strength it is the rest
 * between sets. "Automatic" gives the timing back to the generator.
 */
function TimingField({ b, gen, people, set }: { b: BlockOptions; gen?: { work: number; rest: number }; people: number; set: (p: Pick<BlockOptions, 'work' | 'rest'>) => void }) {
  const tx = useT();
  if (!canSetTiming(b)) return null;
  const own = b.work != null && b.rest != null;
  const strength = b.form === 'klassikaal' && b.goal === 'kracht';
  const work = own ? b.work! : gen?.work ?? 40, rest = own ? b.rest! : gen?.rest ?? (strength ? 90 : 20);
  const auto = own && <button type="button" onClick={() => set({ work: undefined, rest: undefined })} className="text-xs underline underline-offset-4">{tx('Automatic')}</button>;
  if (strength) return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted">{tx('Rest between sets')}{own ? '' : ` · ${tx('automatic')}`}</span>{auto}
      </div>
      <Seconds label={tx('Rest between sets')} value={rest} min={15} max={600} set={(r) => set({ work: 0, rest: r })} />
    </div>
  );
  const total = work + rest;
  const restLabel = b.form === 'partner' || (b.form === 'circuit' && people <= 2) ? 'switch' : b.form === 'circuit' ? tx('to the next station') : 'rest';
  const minRest = b.form === 'circuit' || b.form === 'partner' ? 5 : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted">{tx('Work and rest per exercise')}{own ? '' : ` · ${tx('automatic')}`}</span>{auto}
      </div>
      {/* typing one number keeps the other, so the time per exercise becomes their sum */}
      <div className="grid grid-cols-2 gap-2">
        <TimeField label={tx('Work')} value={work} min={5} set={(w) => set({ work: w, rest })} />
        <TimeField label={tx(restLabel.charAt(0).toUpperCase() + restLabel.slice(1))} value={rest} min={minRest} set={(r) => set({ work, rest: r })} />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-muted"><span>{tx('Time per exercise')}</span><span className="font-semibold tabular-nums text-ink">{total} s</span></p>
    </div>
  );
}

function TimeField({ label, value, min, set }: { label: string; value: number; min: number; set: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-line px-2.5 py-1.5">
      <span className="text-xs text-muted">{tr(label)}</span>
      <Seconds label={tr(label)} value={value} min={min} max={600} set={set} />
    </div>
  );
}

/** A number of seconds to type; it counts when you leave the field or press Enter. */
function Seconds({ label, value, min, max, set }: { label: string; value: number; min: number; max: number; set: (v: number) => void }) {
  const tx = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft == null) return;
    const n = Math.round(Number(draft.replace(',', '.')));
    setDraft(null);
    if (Number.isFinite(n) && draft.trim() !== '') set(Math.max(min, Math.min(max, n)));
  };
  return (
    <span className="flex shrink-0 items-center gap-1">
      <input inputMode="numeric" aria-label={tx('{x} in seconds', { x: label })} value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ''))} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        className="h-8 w-14 rounded-md border border-line bg-ground px-2 text-right font-semibold tabular-nums" />
      <span className="text-xs text-muted">s</span>
    </span>
  );
}

/** One or more body areas for a block: the exercises take turns between them. */
function FocusPicker({ b, set }: { b: BlockOptions; set: (p: Partial<BlockOptions>) => void }) {
  const tx = useT();
  const all = focusesOf(b);
  const toggle = (f: Focus) => {
    if (all.includes(f)) { if (all.length === 1) return; const rest = all.filter((x) => x !== f); set({ focus: rest[0], focuses: rest.slice(1) }); }
    else if (all.length < 3) set({ focuses: [...all.slice(1), f] });
  };
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-muted">{tx('Focus')}{' '}<span>{tx('(up to 3; the exercises take turns)')}</span></legend>
      <div className="flex flex-wrap gap-1.5">
        {(Object.entries(FOCUS_LABEL) as [Focus, string][]).map(([f, l]) => {
          const on = all.includes(f);
          return (
            <button key={f} type="button" aria-pressed={on} onClick={() => toggle(f)} disabled={!on && all.length >= 3}
              className="min-h-8 rounded-full border border-line bg-surface px-2.5 text-xs font-semibold disabled:opacity-40 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">{tx(l)}</button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** One or more goals for a block: the first is the main goal (form and dose), the others share the exercises. */
function GoalPicker({ b, set }: { b: BlockOptions; set: (p: Partial<BlockOptions>) => void }) {
  const tx = useT();
  const all = goalsOf(b);
  const toggle = (g: Goal) => {
    if (all.includes(g)) { if (all.length === 1) return; const rest = all.filter((x) => x !== g); set({ goal: rest[0], goals: rest.slice(1) }); }
    else if (all.length < 3) set({ goals: [...all.slice(1), g] });
  };
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-muted">{tx('Goal')}{' '}<span>{tx('(up to 3; the first sets the form and dose)')}</span></legend>
      <div className="flex flex-wrap gap-1.5">
        {(Object.entries(GOAL_LABEL) as [Goal, string][]).map(([g, l]) => {
          const at = all.indexOf(g);
          return (
            <button key={g} type="button" aria-pressed={at >= 0} onClick={() => toggle(g)} disabled={at < 0 && all.length >= 3}
              className="min-h-8 rounded-full border border-line bg-surface px-2.5 text-xs font-semibold disabled:opacity-40 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground">
              {at === 0 && all.length > 1 ? '1 · ' : ''}{tx(l)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** What a star will do, in one line: it fits, or where it does fit. */
export type FitText = { ok: boolean; text: string };
function fitText(f: ReturnType<typeof materialFit>): FitText {
  const list = [f.focuses.length ? `${tr('Focus').toLowerCase()} ${f.focuses.map((x) => tr(FOCUS_LABEL[x])).join(', ')}` : '', f.goals.length ? `${tr('Goal').toLowerCase()} ${f.goals.map((x) => tr(GOAL_LABEL[x])).join(', ')}` : ''].filter(Boolean).join(' · ');
  switch (f.status) {
    case 'ok': return { ok: true, text: tr('Fits this training') };
    case 'few': return { ok: false, text: tr('You need at least {n} for this group and form', { n: f.needed ?? 1 }) };
    case 'none': return { ok: false, text: tr('No exercise in the main part uses this') };
    case 'space': return { ok: false, text: tr('Does not fit this space, level or these injuries') };
    case 'goal': return { ok: false, text: f.needed ? tr('Is used, but fits your goal only from {n} pieces', { n: f.needed })
      : `${tr('Fits the goal less well. Better with')} ${tr('Goal').toLowerCase()} ${f.goals.map((x) => tr(GOAL_LABEL[x])).join(', ')}` };
    default: return { ok: false, text: list ? `${tr('Does not fit your blocks. It does with')} ${list}` : tr('Does not fit your blocks. Choose another focus or goal.') };
  }
}

/** The material for this training; the star marks material that must be used (at least one exercise with it). */
export function MaterialDialog({ mats, must = [], fitOf, onClose, onSave }: { mats: Record<string, number>; must?: string[]; fitOf: (k: string, mats: Record<string, number>, data: GenData) => FitText; onClose: () => void; onSave: (m: Record<string, number>, must: string[]) => void }) {
  const tx = useT();
  const [m, setM] = useState(mats);
  const [want, setWant] = useState<string[]>(must.filter((k) => mats[k]));
  const [data, setData] = useState<GenData | null>(null);
  useEffect(() => { let live = true; loadData().then((d) => { if (live) setData(d); }).catch(() => { /* the hints are extra */ }); return () => { live = false; }; }, []);
  return (
    <Modal title={tx('Material for this training')} onClose={onClose}>
      <p className="text-sm text-muted">{tx('Only for this training. Your usual material is in')}{' '}<Link href="/app/settings#material" className="underline underline-offset-4">{tx('Settings')}</Link>.</p>
      <p className="mt-1 text-sm text-muted">{tx('Tap the star for material you want to use for sure: the training then gets at least one exercise with it.')}</p>
      <div className="mt-4 space-y-5">
        {MATERIAL_GROUPS.map((g) => (
          <fieldset key={g.k}>
            <legend className="text-sm font-semibold text-muted">{exText(g.n)}</legend>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {MATERIALS.filter((x) => x.g === g.k).map((x) => {
                const on = !!m[x.k], fit = on && data && want.includes(x.k) ? fitOf(x.k, m, data) : null;
                return (
                  <li key={x.k} className={`flex min-h-10 flex-wrap items-center gap-x-2 rounded-md border px-3 ${on ? 'border-ink bg-raised' : 'border-line'}`}>
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm">
                      <input type="checkbox" checked={on} className="size-4 accent-[var(--ember)]"
                        onChange={() => { setM((y) => { const n = { ...y }; if (n[x.k]) delete n[x.k]; else n[x.k] = storedCount(x, defaultCount(x)); return n; }); if (on) setWant((w) => w.filter((k) => k !== x.k)); }} />{exText(x.n)}
                    </label>
                    {on && !x.loc && (
                      <button type="button" aria-pressed={want.includes(x.k)} onClick={() => setWant((w) => (w.includes(x.k) ? w.filter((k) => k !== x.k) : [...w, x.k]))}
                        aria-label={tx('Use {m} for sure', { m: exText(x.n) })} title={tx('Use for sure')}
                        className={`grid size-8 place-items-center rounded-md text-lg leading-none ${want.includes(x.k) ? 'text-ember' : 'text-muted hover:text-ink'}`}>
                        <span aria-hidden>{want.includes(x.k) ? '★' : '☆'}</span>
                      </button>
                    )}
                    {on && !x.loc && <input type="number" min={1} max={99} value={m[x.k]} aria-label={tx('How many {m}', { m: exText(x.n) })}
                      onChange={(e) => setM((y) => ({ ...y, [x.k]: storedCount(x, Number(e.target.value)) }))} className="field min-h-8 w-14 px-1 text-center text-sm" />}
                    {fit && <p className={`w-full pb-2 text-xs ${fit.ok ? 'text-turf' : 'text-ink'}`}>{tx(fit.text)}</p>}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
      <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex flex-wrap gap-2 border-t border-line bg-surface px-5 py-3">
        <button onClick={() => onSave(m, want.filter((k) => m[k]))} className="btn btn-primary">{tx('Use this material')}</button>
        <button onClick={() => { setM({}); setWant([]); }} className="btn btn-quiet">{tx('None')}</button>
        {want.length > 0 && <span className="self-center whitespace-nowrap text-sm text-muted">{tx('{n} for sure', { n: want.length })}</span>}
      </div>
    </Modal>
  );
}

export function SaveDialog({ kind, s, mode, format, onClose, onDone }: { kind: 'save' | 'plan'; s: Session; mode: Mode; format?: string; onClose: () => void; onDone: (note: string) => void }) {
  const tx = useT();
  const [title, setTitle] = useState(() => exText(s.title));
  const [athletes, setAthletes] = useState<AthleteOption[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [day, setDay] = useState(isoDay(new Date()));
  const [time, setTime] = useState('18:00');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { current } = useCompanies();
  const team = current?.is_coach ? current : null;
  const [share, setShare] = useState(true);   // the team sees it under Saved workouts; untick to keep it to yourself
  useEffect(() => { if (kind === 'plan') myAthletes().then(setAthletes).catch(() => setAthletes([])); }, [kind]);
  const max = mode === 'pt' ? 1 : mode === 'duo' ? 2 : 60;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : max === 1 ? [id] : p.length < max ? [...p, id] : p));
  const valid = useMemo(() => kind === 'save' || (picked.length > 0 && (mode !== 'duo' || picked.length === 2)), [kind, picked, mode]);

  async function go() {
    setBusy(true); setError('');
    try {
      if (kind === 'save') {
        await saveWorkout(s, title, { company: team && share ? team.company_id : null });
        onDone(team && share ? tx('Saved under Saved workouts, below on this page and in the Library. Your team can use it too.') : tx('Saved under Saved workouts, below on this page and in the Library. Plan it from there whenever you like.'));
      }
      else {
        const when = new Date(`${day}T${time}`);
        await planSession(s, format ?? mode, title, picked, when);
        onDone(tr('Planned for {w} on {d} at {t}.', { w: picked.length === 1 ? athletes?.find((a) => a.athlete === picked[0])?.name ?? '' : tr('{n} athletes', { n: picked.length }), d: when.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }), t: time }));
      }
    } catch (e) { setBusy(false); setError(friendly(e)); }
  }

  return (
    <Modal title={kind === 'save' ? tx('Save this training') : tx('Plan for athletes')} onClose={onClose}>
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Name')}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="field" /></label>
      {kind === 'plan' && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="col-span-2"><DateField label={tx('Day')} value={day} onChange={setDay} /></div>
            <label><span className="mb-1.5 block text-sm font-semibold">{tx('Time')}</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field" /></label>
          </div>
          <p className="mt-4 text-sm font-semibold">{mode === 'pt' ? tx('Athlete') : mode === 'duo' ? tx('Two athletes') : tx('Athletes')}</p>
          {!athletes ? <p className="mt-2 text-sm text-muted">{tx('Loading…')}</p> : !athletes.length ? (
            <p className="mt-2 text-sm text-muted">{tx('No athletes yet.')}{' '}<Link href="/app/athletes" className="underline underline-offset-4">{tx('Add one')}</Link> {tx('first.')}</p>
          ) : (
            <ul className="mt-2 max-h-64 space-y-1 overflow-auto">
              {athletes.map((a) => (
                <li key={a.athlete}><label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 hover:bg-raised">
                  <input type={max === 1 ? 'radio' : 'checkbox'} name="ath" checked={picked.includes(a.athlete)} onChange={() => toggle(a.athlete)} className="size-4 accent-[var(--ember)]" />{a.name}
                </label></li>
              ))}
            </ul>
          )}
        </>
      )}
      {kind === 'save' && team && (
        <label className="mt-4 flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="size-4 accent-[var(--ember)]" />
          {tx('Share with')}{' '}{team.name || tx('your team')}{tx(', so colleagues can plan it too')}
        </label>
      )}
      <p className="mt-4 text-sm text-muted">{kind === 'save' ? tx('It goes to Saved workouts, at the bottom of the generator and in the Library under Workouts. Plan it from there.') : tx('Each athlete gets the session in their calendar, with the exercises to log.')}</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button onClick={go} disabled={busy || !valid || !title.trim()} className="btn btn-primary mt-4"><TextMorph>{busy ? tx('Saving…') : kind === 'save' ? tx('Save') : tx('Plan')}</TextMorph></button>
    </Modal>
  );
}
