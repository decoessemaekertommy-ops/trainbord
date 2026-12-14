'use client';
// The generator: one screen for every training aim. First the aim (what is it for), then who trains, then space,
// material and time. The result looks the same for every aim. HYROX keeps its own session types, stations and
// rounds, but in this same screen. The blocks of the main part start from the aim and can be changed.
import { AIMS, type Aim, aimBlocks, aimTimes } from '@trainbord/core/aims';
import { type BlockOptions, type Level, type Mode, type Options, type Session, type Space, generate, swap } from '@trainbord/core/generator';
import { HYROX_TYPES, type HyroxType, addRound, generateHyrox, removeRound, roundsOf, swapHyrox } from '@trainbord/core/hyrox';
import { MATERIALS } from '@trainbord/core/materials';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';
import { INJURIES, LEVEL_LABEL, SPACE_LABEL, defaults, loadData, myMaterial, recent, rememberSession } from '@/lib/generator';
import { BlocksField, FinisherField, MaterialDialog, SaveDialog, Seg, SessionView } from './builder';
import { Timer } from './timer';

const MAT_NAME = Object.fromEntries(MATERIALS.map((m) => [m.k, m.n]));
const WHO: [Mode, string][] = [['pt', 'Personal'], ['duo', 'Duo'], ['group', 'Group']];
const KEY = 'trainbord.gen.aim';
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
type Saved = { aim: Aim; type: HyroxType; o: Options };

/** The settings for an aim and kind of training, from the coach's material; the last used space, level and injuries stay. */
function start(aim: Aim, mode: Mode, mats: Record<string, number>, keep?: Partial<Options>): Options {
  const base = defaults(mode, mats);
  return {
    ...base, ...(keep ? { space: keep.space ?? base.space, level: keep.level ?? base.level, injuries: keep.injuries ?? '', mats: keep.mats ?? mats } : {}),
    ...aimTimes(aim, mode), mode, people: mode === 'group' ? Math.max(3, keep?.mode === 'group' ? keep.people ?? 12 : 12) : mode === 'duo' ? 2 : 1,
    aim, blocks: aim === 'hyrox' ? [] : aimBlocks(aim, mode),
  };
}

export function AimBuilder({ aim: askedAim, mode: askedMode }: { aim?: Aim; mode?: Mode }) {
  const [aim, setAim] = useState<Aim | null>(null);
  const [type, setType] = useState<HyroxType>('compromised');
  const [o, setO] = useState<Options | null>(null);
  const [s, setS] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [openMats, setOpenMats] = useState(false);
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'plan' | null>(null);
  const [note, setNote] = useState('');

  async function make(a: Aim, t: HyroxType, next: Options) {
    const data = await loadData();
    const out = a === 'hyrox' ? generateHyrox({ ...next, type: t }, data, newSeed()) : generate({ ...next, recent: recent() }, data, newSeed());
    setS(out); rememberSession(out);
    try { localStorage.setItem(KEY, JSON.stringify({ aim: a, type: t, o: { ...next, recent: undefined } } satisfies Saved)); } catch { /* private mode */ }
  }

  // the last aim and settings, unless the link asks for a kind of training (old links: ?m=pt, ?m=hyrox…)
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const mats = await myMaterial();
        let last: Saved | null = null;
        try { last = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* private mode */ }
        const a = askedAim ?? last?.aim ?? 'fitness';
        const m = askedMode ?? (last?.aim === a ? last.o.mode : undefined) ?? 'pt';
        const t = last?.type ?? 'compromised';
        const first = last && last.aim === a && last.o.mode === m ? { ...last.o, aim: a } : start(a, m, mats, last?.o);
        if (!live) return;
        setAim(a); setType(t); setO(first);
        await make(a, t, first);
      } catch (e) { if (live) setError(friendly(e)); }
    })();
    return () => { live = false; };
  }, [askedAim, askedMode]);

  async function run(a = aim, t = type, next = o) {
    if (!a || !next) return;
    setNote('');
    try {
      await make(a, t, next);
      if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) { setError(friendly(e)); }
  }
  const set = (p: Partial<Options>) => setO((x) => (x ? { ...x, ...p } : x));
  const setBlock = (i: number, p: Partial<BlockOptions>) => setO((x) => (x ? { ...x, blocks: x.blocks.map((b, j) => (j === i ? { ...b, ...p } : b)) } : x));
  // a new aim or a new kind of training starts from that aim's blocks and times; space, level, material and injuries stay
  const chooseAim = (a: Aim) => { if (!o) return; setAim(a); setO(start(a, o.mode, o.mats, o)); };
  const chooseWho = (m: Mode) => { if (!o || !aim) return; setO(start(aim, m, o.mats, o)); };

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!o || !aim) return <p className="text-muted">Loading the generator…</p>;
  const hyrox = aim === 'hyrox';
  const opts = hyrox ? { ...o, blocks: [] } : o;
  const total = o.warmup + o.core + o.cooldown;
  const info = AIMS.find((x) => x.k === aim)!;

  return (
    <>
      <title>{`${info.n} · Generator · Trainbord`}</title>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Generator</Link>
      <h1 className="mt-3 text-[clamp(32px,4vw,44px)]">Generate a training</h1>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label="Settings" className="space-y-5 rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">1 · Aim</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {AIMS.map((x) => (
                <button key={x.k} type="button" aria-pressed={aim === x.k} onClick={() => chooseAim(x.k)}
                  className="min-h-10 rounded-md border border-line px-3 text-left text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{x.n}</button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{info.d}</p>
          </fieldset>

          <div className="space-y-3">
            <Seg label="2 · Who trains" value={o.mode} options={WHO} set={chooseWho} />
            {o.mode === 'group' && (
              <label className="block"><span className="mb-1.5 block text-sm font-semibold">People</span>
                <input type="number" min={3} max={60} value={o.people} onChange={(e) => set({ people: Math.max(3, Math.min(60, Number(e.target.value) || 3)) })} className="field w-28" /></label>
            )}
          </div>

          <div className="space-y-5 border-t border-line pt-5">
            <p className="text-sm font-semibold">3 · Place, time and material</p>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Time <span className="font-normal text-muted">· {total} min</span></legend>
              <div className="grid grid-cols-3 gap-2">
                {([['warmup', 'Warm-up'], ['core', 'Main part'], ['cooldown', 'Cool-down']] as const).map(([k, l]) => (
                  <label key={k}><span className="mb-1 block text-xs text-muted">{l}</span>
                    <input type="number" min={k === 'core' ? 5 : 0} max={k === 'core' ? 150 : 30} value={o[k]} onChange={(e) => set({ [k]: Math.max(0, Math.min(150, Number(e.target.value) || 0)) })} className="field" /></label>
                ))}
              </div>
            </fieldset>
            <Seg label="Space" value={o.space} options={Object.entries(SPACE_LABEL) as [Space, string][]} set={(v) => set({ space: v })} />
            <Seg label="Level" value={o.level} options={Object.entries(LEVEL_LABEL) as [Level, string][]} set={(v) => set({ level: v })} />
            <div>
              <p className="mb-1.5 text-sm font-semibold">Material</p>
              <p className="text-sm text-muted">{Object.keys(o.mats).length ? Object.keys(o.mats).map((k) => MAT_NAME[k]).filter(Boolean).join(', ') : 'No material: bodyweight only'}</p>
              {hyrox && <p className="mt-1 text-xs text-muted">Missing a SkiErg, sled or rower? The station gets a substitute.</p>}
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
          </div>

          <div className="border-t border-line pt-5">
            {hyrox ? (
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">HYROX session</legend>
                <ul className="space-y-1.5">
                  {(Object.keys(HYROX_TYPES) as HyroxType[]).map((t) => (
                    <li key={t}>
                      <label className={`flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 ${type === t ? 'border-ink bg-raised' : 'border-line hover:border-muted'}`}>
                        <input type="radio" name="type" checked={type === t} onChange={() => setType(t)} className="mt-1 size-4 accent-[var(--ember)]" />
                        <span><span className="block text-sm font-semibold">{HYROX_TYPES[t].n}</span><span className="block text-xs text-muted">{HYROX_TYPES[t].d}</span></span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ) : (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Adjust the main part <span className="font-normal text-muted">· {o.blocks.length} block{o.blocks.length === 1 ? '' : 's'} from the aim</span></summary>
                <div className="mt-3"><BlocksField o={o} mode={o.mode} set={set} setBlock={setBlock} /></div>
              </details>
            )}
          </div>
          <FinisherField value={o.finisher} set={(f) => set({ finisher: f })} />
          <SubmitButton className="btn btn-primary w-full">Generate</SubmitButton>
        </form>

        <section id="session" aria-label="Session" className="min-w-0 scroll-mt-20">
          {!s ? <p className="text-muted">Making your session…</p> : (
            <SessionView s={s} o={opts} onAgain={() => run()} onTimer={() => setTimer(true)} onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note}
              onSwap={async (bi, ii) => { const data = await loadData(); setS(hyrox ? swapHyrox(s, { ...o, type }, bi, ii, data, newSeed()) : swap(s, o, data, bi, ii, newSeed())); }}
              rounds={hyrox ? { info: roundsOf, add: (bi) => setS(addRound(s, { ...o, type }, bi)), remove: (bi, r) => setS(removeRound(s, { ...o, type }, bi, r)) } : undefined} />
          )}
        </section>
      </div>

      {openMats && <MaterialDialog mats={o.mats} onClose={() => setOpenMats(false)} onSave={(m) => { set({ mats: m }); setOpenMats(false); }} />}
      {timer && s && <Timer s={s} o={opts} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode={o.mode} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}
