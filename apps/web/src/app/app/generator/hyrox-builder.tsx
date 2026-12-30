'use client';
import { cameBack } from '@/lib/back';
import { readCache, writeCache } from '@/lib/cache';
import { exText } from '@/lib/i18n/exercises';
import { t as tr, useT } from '@/lib/i18n';
import { type Level, type Mode, type Session, type Space } from '@trainbord/core/generator';
import { HYROX_TYPES, type HyroxOptions, type HyroxType, addRound, generateHyrox, hyroxStations, removeRound, roundsOf, swapHyrox } from '@trainbord/core/hyrox';
import { MATERIALS } from '@trainbord/core/materials';
import { PlaceMats } from '@/components/place-mats';
import { useMe } from '@/lib/places';
import { useEffect, useState } from 'react';
import type { Who } from '@/components/modes';
import { WhoWhat } from './who-what';
import { INJURIES, LEVEL_LABEL, SPACE_LABEL, loadData, myMaterial } from '@/lib/generator';
import { FinisherField, MaterialDialog, SaveDialog, SessionView } from './builder';
import { Fold, Pick, shortList, spared } from './form-parts';
import { Timer } from './timer';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';

// Hyrox in the generator: pick who trains and what kind of session, the stations adapt to the material and space.

const MAT_NAME = Object.fromEntries(MATERIALS.map((m) => [m.k, m.n]));
const KEY = 'trainbord.gen.hyrox';
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function HyroxBuilder({ who }: { who: Who }) {
  const mode: Mode = who === 'groep' ? 'group' : who;
  const tx = useT();
  const [o, setO] = useState<HyroxOptions | null>(null);
  const [s, setS] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [openMats, setOpenMats] = useState(false), me = useMe();
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'plan' | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let live = true;
    const was = cameBack() ? readCache<{ o: HyroxOptions; s: Session }>(`made:hyrox:${mode}`) : null;   // back from another screen: the same session
    (async () => {
      try {
        const [data, mats] = await Promise.all([loadData(), myMaterial()]);
        if (was) { if (live) { setO(was.o); setS(was.s); } return; }
        let last: Partial<HyroxOptions> = {};
        try { last = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* private mode */ }
        const start: HyroxOptions = { people: 1, warmup: 10, core: 45, cooldown: 8, space: 'turnzaal', level: 'gemengd', mats, injuries: '', type: 'compromised', ...last, mode };
        start.people = mode === 'pt' ? 1 : mode === 'duo' ? 2 : Math.max(3, last.people && last.people > 2 ? last.people : 10);
        if (!live) return;
        setO(start); setS(generateHyrox(start, data, newSeed()));
      } catch (e) { if (live) setError(friendly(e)); }
    })();
    return () => { live = false; };
  }, [mode]);
  useEffect(() => { if (o && s) writeCache(`made:hyrox:${mode}`, { o, s }); }, [mode, o, s]);

  async function run(next = o) {
    if (!next) return;
    setNote('');
    setS(generateHyrox(next, await loadData(), newSeed()));
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
    if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
  }
  const set = (p: Partial<HyroxOptions>) => setO((x) => (x ? { ...x, ...p } : x));

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!o) return <p className="text-muted">{tx('Loading the generator…')}</p>;
  const opts = { ...o, blocks: [] };

  return (
    <>
      <title>{tx('Hyrox · Trainbord')}</title>
      <WhoWhat who={who} what="hyrox" />

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label={tx('Settings')} className="space-y-5 rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          <Pick label="Workout" list={(Object.keys(HYROX_TYPES) as HyroxType[]).map((t) => [t, HYROX_TYPES[t].n] as const)} value={o.type} onChange={(type) => set({ type })} note={HYROX_TYPES[o.type].d} />
          {o.mode === 'group' && (
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('People')}</span>
              <input type="number" min={3} max={60} value={o.people} onChange={(e) => set({ people: Math.max(3, Math.min(60, Number(e.target.value) || 3)) })} className="field w-28" /></label>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{tx('Time per workout')}{' '}<span className="font-normal text-muted">· {o.warmup + o.core + o.cooldown} {tx('min')}</span></legend>
            <div className="grid grid-cols-3 gap-2">
              {([['warmup', tx('Warm-up')], ['core', tx('Main part')], ['cooldown', tx('Cool-down')]] as const).map(([k, l]) => (
                <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span>
                  <input type="number" min={k === 'core' ? 10 : 0} max={k === 'core' ? 150 : 30} value={o[k]} onChange={(e) => set({ [k]: Math.max(0, Math.min(150, Number(e.target.value) || 0)) })} className="field" /></label>
              ))}
            </div>
          </fieldset>
          {o.mode !== 'group' && <PlaceMats athlete={me} mats={o.mats} onPick={({ mats, must }) => set({ mats, must })} />}
          <Fold summary={[tx(LEVEL_LABEL[o.level]), tx(SPACE_LABEL[o.space]), shortList(Object.keys(o.mats).filter((k) => MAT_NAME[k]).map((k) => exText(MAT_NAME[k])), tx('no material')), spared(o.injuries, tx)]}>
          <Seg label={tx('Space')} value={o.space} options={Object.entries(SPACE_LABEL) as [Space, string][]} set={(v) => set({ space: v })} />
          <Seg label={tx('Level')} value={o.level} options={Object.entries(LEVEL_LABEL) as [Level, string][]} set={(v) => set({ level: v })} />
          <div>
            <p className="mb-1.5 text-sm font-semibold">{tx('Material')}</p>
            <p className="text-sm text-muted">{Object.keys(o.mats).length ? Object.keys(o.mats).map((k) => MAT_NAME[k] && `${exText(MAT_NAME[k])}${o.must?.includes(k) ? ' ★' : ''}`).filter(Boolean).join(', ') : tx('No material: bodyweight only')}</p>
            {!!o.must?.length && <p className="mt-0.5 text-xs text-muted">{tx('★ used for sure')}</p>}
            <button type="button" onClick={() => setOpenMats(true)} className="mt-1 text-left text-xs text-muted underline underline-offset-4 hover:text-ink">
              {tx('Material you want to use for sure? Mark it with a ★.')}
            </button>
            <p className="mt-1 text-xs text-muted">{tx('Missing a SkiErg, sled or rower? The station gets a substitute.')}</p>
            <button type="button" onClick={() => setOpenMats(true)} className="btn btn-quiet mt-2 min-h-9 px-3 text-sm">{tx('Change material')}</button>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{o.mode === 'pt' ? tx('Injuries') : tx('Avoid for everyone')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {INJURIES.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={o.injuries.includes(k)} onClick={() => set({ injuries: o.injuries.includes(k) ? o.injuries.replace(k, '') : o.injuries + k })}
                  className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(l)}</button>
              ))}
            </div>
          </fieldset>
          <FinisherField value={o.finisher} set={(f) => set({ finisher: f })} />
          </Fold>
          <SubmitButton className="btn btn-primary w-full">{tx('Generate')}</SubmitButton>
        </form>

        <section id="session" aria-label={tx('Session')} className="min-w-0 scroll-mt-20">
          {!s ? <p className="text-muted">{tx('Making your session…')}</p> : (
            <SessionView s={s} o={opts} onSwap={async (bi, ii) => setS(swapHyrox(s, o, bi, ii, await loadData(), newSeed()))} onAgain={() => run()} onTimer={() => setTimer(true)}
              onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note}
              rounds={{ info: roundsOf, add: (bi) => setS(addRound(s, o, bi)), remove: (bi, r) => setS(removeRound(s, o, bi, r)) }} />
          )}
        </section>
      </div>

      {openMats && <MaterialDialog mats={o.mats} must={o.must} fitOf={(k) => { const at = hyroxStations(k); return at.length ? { ok: true, text: tx('Used at: {s}', { s: at.join(', ') }) } : { ok: false, text: tx('No Hyrox station uses this') }; }} onClose={() => setOpenMats(false)} onSave={(m, must) => { set({ mats: m, must }); setOpenMats(false); }} />}
      {timer && s && <Timer s={s} o={opts} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode={o.mode} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}

function Seg<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{tr(label)}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => set(v)}
            className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tr(l)}</button>
        ))}
      </div>
    </fieldset>
  );
}
