'use client';
import { type Level, type Mode, type Session, type Space } from '@trainbord/core/generator';
import { HYROX_TYPES, type HyroxOptions, type HyroxType, MAX_HYROX_BLOCKS, addRound, generateHyrox, hyroxTypes, removeRound, roundsOf, swapHyrox } from '@trainbord/core/hyrox';
import { MATERIALS } from '@trainbord/core/materials';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { INJURIES, LEVEL_LABEL, SPACE_LABEL, loadData, myMaterial } from '@/lib/generator';
import { FinisherField, MaterialDialog, SaveDialog, SessionView } from './builder';
import { Timer } from './timer';

// Hyrox in the generator: pick who trains and what kind of session, the stations adapt to the material and space.

const MAT_NAME = Object.fromEntries(MATERIALS.map((m) => [m.k, m.n]));
const KEY = 'trainbord.gen.hyrox';
const WHO: [Mode, string][] = [['pt', 'Personal'], ['duo', 'Duo'], ['group', 'Group']];
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function HyroxBuilder() {
  const [o, setO] = useState<HyroxOptions | null>(null);
  const [s, setS] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [openMats, setOpenMats] = useState(false);
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'plan' | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [data, mats] = await Promise.all([loadData(), myMaterial()]);
        let last: Partial<HyroxOptions> = {};
        try { last = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* private mode */ }
        const start: HyroxOptions = { mode: 'pt', people: 1, warmup: 10, core: 45, cooldown: 8, space: 'turnzaal', level: 'gemengd', mats, injuries: '', type: 'compromised', ...last };
        if (!live) return;
        setO(start); setS(generateHyrox(start, data, newSeed()));
      } catch (e) { if (live) setError((e as Error).message); }
    })();
    return () => { live = false; };
  }, []);

  async function run(next = o) {
    if (!next) return;
    setNote('');
    setS(generateHyrox(next, await loadData(), newSeed()));
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
    if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
  }
  const set = (p: Partial<HyroxOptions>) => setO((x) => (x ? { ...x, ...p } : x));

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!o) return <p className="text-muted">Loading the generator…</p>;
  const opts = { ...o, blocks: [] };

  return (
    <>
      <title>Hyrox · Trainbord</title>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Generator</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="hyrox" /><h1 className="text-[clamp(32px,4vw,44px)]">Hyrox</h1></div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label="Settings" className="space-y-5 rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          <BlocksField types={hyroxTypes(o)} set={(types) => set({ type: types[0], types })} />
          <Seg label="Who" value={o.mode} options={WHO} set={(m) => set({ mode: m, people: m === 'pt' ? 1 : m === 'duo' ? 2 : Math.max(3, o.people) })} />
          {o.mode === 'group' && (
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">People</span>
              <input type="number" min={3} max={60} value={o.people} onChange={(e) => set({ people: Math.max(3, Math.min(60, Number(e.target.value) || 3)) })} className="field w-28" /></label>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Time <span className="font-normal text-muted">· {o.warmup + o.core + o.cooldown} min</span></legend>
            <div className="grid grid-cols-3 gap-2">
              {([['warmup', 'Warm-up'], ['core', 'Main part'], ['cooldown', 'Cool-down']] as const).map(([k, l]) => (
                <label key={k}><span className="mb-1 block text-xs text-muted">{l}</span>
                  <input type="number" min={k === 'core' ? 10 : 0} max={k === 'core' ? 150 : 30} value={o[k]} onChange={(e) => set({ [k]: Math.max(0, Math.min(150, Number(e.target.value) || 0)) })} className="field" /></label>
              ))}
            </div>
          </fieldset>
          <Seg label="Space" value={o.space} options={Object.entries(SPACE_LABEL) as [Space, string][]} set={(v) => set({ space: v })} />
          <Seg label="Level" value={o.level} options={Object.entries(LEVEL_LABEL) as [Level, string][]} set={(v) => set({ level: v })} />
          <div>
            <p className="mb-1.5 text-sm font-semibold">Material</p>
            <p className="text-sm text-muted">{Object.keys(o.mats).length ? Object.keys(o.mats).map((k) => MAT_NAME[k]).filter(Boolean).join(', ') : 'No material: bodyweight only'}</p>
            <p className="mt-1 text-xs text-muted">Missing a SkiErg, sled or rower? The station gets a substitute.</p>
            <button type="button" onClick={() => setOpenMats(true)} className="btn btn-quiet mt-2 min-h-9 px-3 text-sm">Change material</button>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{o.mode === 'pt' ? 'Injuries' : 'Avoid for everyone'}</legend>
            <div className="flex flex-wrap gap-1.5">
              {INJURIES.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={o.injuries.includes(k)} onClick={() => set({ injuries: o.injuries.includes(k) ? o.injuries.replace(k, '') : o.injuries + k })}
                  className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{l}</button>
              ))}
            </div>
          </fieldset>
          <FinisherField value={o.finisher} set={(f) => set({ finisher: f })} />
          <button className="btn btn-primary w-full">Generate</button>
        </form>

        <section id="session" aria-label="Session" className="min-w-0 scroll-mt-20">
          {!s ? <p className="text-muted">Making your session…</p> : (
            <SessionView s={s} o={opts} onSwap={async (bi, ii) => setS(swapHyrox(s, o, bi, ii, await loadData(), newSeed()))} onAgain={() => run()} onTimer={() => setTimer(true)}
              onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note}
              rounds={{ info: roundsOf, add: (bi) => setS(addRound(s, o, bi)), remove: (bi, r) => setS(removeRound(s, o, bi, r)) }} />
          )}
        </section>
      </div>

      {openMats && <MaterialDialog mats={o.mats} onClose={() => setOpenMats(false)} onSave={(m) => { set({ mats: m }); setOpenMats(false); }} />}
      {timer && s && <Timer s={s} o={opts} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode={o.mode} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}

/** The blocks of the session: one or more kinds of Hyrox work, in order. */
function BlocksField({ types, set }: { types: HyroxType[]; set: (t: HyroxType[]) => void }) {
  const all = Object.keys(HYROX_TYPES) as HyroxType[];
  const change = (i: number, t: HyroxType) => set(types.map((x, j) => (j === i ? t : x)));
  const move = (i: number, d: number) => { const n = [...types]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
  const next = () => all.find((t) => !types.includes(t)) ?? all[0];
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Blocks <span className="font-normal text-muted">· {types.length}</span></legend>
      <ol className="space-y-2">
        {types.map((t, i) => (
          <li key={i} className="rounded-md border border-line px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-sm font-semibold tabular-nums">{i + 1}</span>
              <label className="min-w-0 flex-1"><span className="sr-only">Block {i + 1}</span>
                <select value={t} onChange={(e) => change(i, e.target.value as HyroxType)} className="field w-full">
                  {all.map((k) => <option key={k} value={k}>{HYROX_TYPES[k].n}</option>)}
                </select></label>
              {types.length > 1 && (
                <>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move block ${i + 1} up`} className="btn btn-quiet min-h-9 px-2 text-sm disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === types.length - 1} aria-label={`Move block ${i + 1} down`} className="btn btn-quiet min-h-9 px-2 text-sm disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => set(types.filter((_, j) => j !== i))} aria-label={`Remove block ${i + 1}`} className="btn btn-quiet min-h-9 px-2 text-sm">×</button>
                </>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted">{HYROX_TYPES[t].d}</p>
          </li>
        ))}
      </ol>
      {types.length < MAX_HYROX_BLOCKS && (
        <button type="button" onClick={() => set([...types, next()])} className="btn btn-quiet mt-2 min-h-9 px-3 text-sm">+ Add block</button>
      )}
      {types.length > 1 && <p className="mt-1.5 text-xs text-muted">The main part is split over the blocks, with a 2 min break in between.</p>}
    </fieldset>
  );
}

function Seg<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => set(v)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{l}</button>
        ))}
      </div>
    </fieldset>
  );
}
