'use client';
import { cameBack } from '@/lib/back';
import { readCache, writeCache } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { BOX_TYPES, type BoxType, type ClassOptions, JUMP_TYPES, type JumpType, SPIN_TYPES, type SpinType, boxing, spinning, swissjump } from '@trainbord/core/classes';
import { type Level, type Options, type Session } from '@trainbord/core/generator';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { LEVEL_LABEL } from '@/lib/generator';
import { SaveDialog, SessionView } from './builder';
import { Timer } from './timer';
import { SubmitButton } from '@/components/submit-button';

// Spinning, Swiss Jump and boxing classes: a kind of class, the level and the time; the tracks, combinations or rounds follow.

type Kind = 'spinning' | 'swissjump' | 'boxing';
type State = ClassOptions & { type: string };
const INFO: Record<Kind, { n: string; types: Record<string, { n: string; d: string }>; def: string }> = {
  spinning: { n: 'Spinning', types: SPIN_TYPES, def: 'mix' },
  swissjump: { n: 'Swiss Jump', types: JUMP_TYPES, def: 'cardio' },
  boxing: { n: 'Boxing', types: BOX_TYPES, def: 'bag' },
};
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const make = (k: Kind, o: State, seed: number) => (k === 'spinning' ? spinning({ ...o, type: o.type as SpinType }, seed)
  : k === 'boxing' ? boxing({ ...o, type: o.type as BoxType }, seed) : swissjump({ ...o, type: o.type as JumpType }, seed));

export function ClassBuilder({ kind }: { kind: Kind }) {
  const tx = useT();
  const info = INFO[kind], key = `trainbord.gen.${kind}`;
  const [o, setO] = useState<State | null>(null);
  const [s, setS] = useState<Session | null>(null);
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'plan' | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    const was = cameBack() ? readCache<{ o: State; s: Session }>(`made:${kind}`) : null;   // back from another screen: the same session
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this device's storage
    if (was) { setO(was.o); return setS(was.s); }
    let last: Partial<State> = {};
    try { last = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { /* private mode */ }
    const start: State = kind === 'boxing'
      ? { level: 'gemengd', warmup: 10, core: 42, cooldown: 8, people: 8, type: info.def, ...last }   // an hour, like the gym sessions
      : { level: 'gemengd', warmup: 8, core: 35, cooldown: 7, people: 12, type: info.def, ...last };
    if (!info.types[start.type]) start.type = info.def;
    setO(start); setS(make(kind, start, newSeed()));
  }, [kind, key, info]);
  useEffect(() => { if (o && s) writeCache(`made:${kind}`, { o, s }); }, [kind, o, s]);

  function run() {
    if (!o) return;
    setNote(''); setS(make(kind, o, newSeed()));
    try { localStorage.setItem(key, JSON.stringify(o)); } catch { /* private mode */ }
    if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
  }
  const set = (p: Partial<State>) => setO((x) => (x ? { ...x, ...p } : x));
  if (!o) return <p className="text-muted">{tx('Loading…')}</p>;
  const view = { mode: 'group', people: o.people, level: o.level, space: 'turnzaal', mats: {}, injuries: '', blocks: [], warmup: o.warmup, core: o.core, cooldown: o.cooldown } as Options;

  return (
    <>
      <title>{`${tx(info.n)} · ${tx('Trainbord')}`}</title>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Generator')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k={kind} /><h1 className="text-[clamp(32px,4vw,44px)]">{tx(info.n)}</h1></div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label={tx('Settings')} className="space-y-5 rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Class')}</legend>
            <ul className="space-y-1.5">
              {Object.entries(info.types).map(([t, x]) => (
                <li key={t}>
                  <label className={`flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 ${o.type === t ? 'border-ink bg-raised' : 'border-line hover:border-muted'}`}>
                    <input type="radio" name="type" checked={o.type === t} onChange={() => set({ type: t })} className="mt-1 size-4 accent-[var(--ember)]" />
                    <span><span className="block text-sm font-semibold">{tx(x.n)}</span><span className="block text-xs text-muted">{tx(x.d)}</span></span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Level')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(LEVEL_LABEL) as [Level, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={o.level === v} onClick={() => set({ level: v })}
                  className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Time')}{' '}<span className="font-normal text-muted">· {o.warmup + o.core + o.cooldown} {tx('min')}</span></legend>
            <div className="grid grid-cols-3 gap-2">
              {([['warmup', tx('Warm-up')], ['core', tx('Main part')], ['cooldown', tx('Cool-down')]] as const).map(([k, l]) => (
                <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span>
                  <input type="number" min={k === 'core' ? 5 : 0} max={k === 'core' ? 90 : 20} value={o[k]} onChange={(e) => set({ [k]: Math.max(0, Math.min(90, Number(e.target.value) || 0)) })} className="field" /></label>
              ))}
            </div>
          </fieldset>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{kind === 'spinning' ? tx('Bikes') : kind === 'boxing' ? tx('Athletes') : tx('Trampolines')}</span>
            <input type="number" min={1} max={60} value={o.people} onChange={(e) => set({ people: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })} className="field w-28" /></label>
          <SubmitButton className="btn btn-primary w-full">{tx('Generate')}</SubmitButton>
        </form>

        <section id="session" aria-label={tx('Session')} className="min-w-0 scroll-mt-20">
          {s && <SessionView s={s} o={view} onAgain={run} onTimer={() => setTimer(true)} onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note} />}
        </section>
      </div>

      {timer && s && <Timer s={s} o={view} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode="group" format={kind} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}
