'use client';
// One workout for a sport: running, cycling, swimming, running with strength, a brick or mobility.
import { cameBack } from '@/lib/back';
import { readCache, writeCache } from '@/lib/cache';
import type { Level, Mode, Options, Session, Space } from '@trainbord/core/generator';
import { MATERIALS } from '@trainbord/core/materials';
import { parseRaceTime, tenKFrom } from '@trainbord/core/running';
import { type SoloKind, type SoloOptions, SOLO_MINUTES, SOLO_TYPES, solo, soloFits } from '@trainbord/core/single';
import { swimSpeed } from '@trainbord/core/triathlon';
import { useEffect, useState } from 'react';
import { type Who, modes } from '@/components/modes';
import { SubmitButton } from '@/components/submit-button';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { friendly } from '@/lib/errors';
import { INJURIES, LEVEL_LABEL, SPACE_LABEL, loadData, myMaterial } from '@/lib/generator';
import { useT } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { clock, knownRunner } from '@/lib/running';
import { MaterialDialog, SaveDialog, SessionView } from './builder';
import { Num, Pills, num, pill } from './made-shell';
import { Fold, Pick, shortList, spared } from './form-parts';
import { Timer } from './timer';
import { PlaceMats } from '@/components/place-mats';
import { useMe } from '@/lib/places';
import { WhoWhat } from './who-what';

type Form = { type: string; minutes: number; level: Level; mode: Mode; people: number; ten: string; ftp: string; inside: 'out' | 'in'; far: string; stroke: 'crawl' | 'breast'; pool: 25 | 50; board: 'yes' | 'no'; t4: string; t2: string; mats: Record<string, number>; must: string[]; space: Space; injuries: string; focus: 'full' | 'lower' | 'upper' };
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const mmss = (v: string) => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(v.trim()); return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; };
const MAT = Object.fromEntries(MATERIALS.map((m) => [m.k, m.n]));
const first = (k: SoloKind, minutes: number, mode: Mode) => Object.keys(SOLO_TYPES[k]).find((t) => soloFits(k, t, minutes, mode))!;
/** What does not go together, as a text for the form; otherwise the options for the generator. */
function options(kind: SoloKind, f: Form): SoloOptions | string {
  const far = num(f.far), a = mmss(f.t4), b = mmss(f.t2), ftp = num(f.ftp), ten = f.ten.trim() ? parseRaceTime(f.ten, 10000) : null, runs = ['run1', 'combo1', 'brick'].includes(kind), swims = kind === 'swim1' || (kind === 'brick' && f.type === 'swimbike'), rides = kind === 'bike1' || kind === 'brick';
  if (runs && f.ten.trim() && !ten) return 'Fill in the time as minutes:seconds, for example 27:30.';
  if (rides && f.ftp.trim() && (ftp == null || ftp < 60 || ftp > 500)) return 'An FTP is between 60 and 500 watts.';
  if (swims && (far == null || far > 10000)) return 'Fill in how many metres you can swim without stopping.';
  if (swims && far! < 25) return 'This workout is for people who can swim 25 m. Can you not do that yet? Take lessons with a swimming teacher first.';
  if (kind === 'swim1' && (f.t4.trim() || f.t2.trim()) && !(a && b && swimSpeed({ t400: a, t200: b }))) return 'Check the two times: 400 m is a bit more than twice the time on 200 m, for example 8:40 and 4:05.';
  return { kind, type: f.type, minutes: f.minutes, level: f.level, mode: f.mode, people: f.mode === 'pt' ? 1 : f.mode === 'duo' ? 2 : f.people, tenK: runs ? ten : null, ftp: rides ? ftp : null, inside: f.inside === 'in', longest: far ?? 200, stroke: f.stroke, pool: f.pool, board: f.board === 'yes', test: a && b ? { t400: a, t200: b } : null, mats: f.mats, must: f.must, space: f.space, injuries: f.injuries, focus: f.focus };
}

export function SoloBuilder({ kind, who: forWho }: { kind: SoloKind; who: Who }) {
  const mode: Mode = forWho === 'groep' ? 'group' : forWho;
  const tx = useT(), info = modes.find((m) => m.k === kind)!, types = SOLO_TYPES[kind], key = `trainbord.gen.${kind}`;
  const [f, setF] = useState<Form | null>(null), [s, setS] = useState<Session | null>(null), [o, setO] = useState<SoloOptions | null>(null), [error, setError] = useState(''), [broken, setBroken] = useState('');
  const [timer, setTimer] = useState(false), [dialog, setDialog] = useState<'save' | 'plan' | null>(null), [note, setNote] = useState(''), [mats, setMats] = useState(false);
  const me = useMe(), [clients, setClients] = useState<AthleteOption[]>([]), [who, setWho] = useState('');
  const runs = kind === 'run1' || kind === 'combo1' || kind === 'brick';

  useEffect(() => {
    let live = true;
    const was = cameBack() ? readCache<{ f: Form; o: SoloOptions; s: Session }>(`made:${kind}:${mode}`) : null;   // back from another screen: the same session
    (async () => {
      try {
        const [data, mine] = await Promise.all([loadData(), myMaterial()]);
        if (was) { if (live) { setF(was.f); setO(was.o); setS(was.s); } return; }
        let last: Partial<Form> = {};
        try { last = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { /* private mode */ }
        const start: Form = { type: Object.keys(types)[0], minutes: kind === 'mob1' ? 20 : 60, level: 'gemengd', people: 8, inside: 'out', far: '200', stroke: 'crawl', pool: 25, board: 'yes', space: 'fitness', injuries: '', focus: 'full', must: [], ...last, mode, ten: '', ftp: '', t4: '', t2: '', mats: last.mats ?? mine };
        if (!types[start.type] || !soloFits(kind, start.type, start.minutes, mode)) start.type = first(kind, start.minutes, mode);
        if (!live) return;
        const x = options(kind, start); setF(start);
        if (typeof x !== 'string') { setO(x); setS(solo(x, data, newSeed())); }
      } catch (e) { if (live) setBroken(friendly(e)); }
    })();
    if (runs) myAthletes().then((l) => { if (live) setClients(l); }).catch(() => {});   // without the list the form works too
    return () => { live = false; };
  }, [kind, key, types, runs, mode]);
  useEffect(() => { if (f && o && s) writeCache(`made:${kind}:${mode}`, { f, o, s }); }, [kind, mode, f, o, s]);

  const set = (p: Partial<Form>) => setF((x) => (x ? { ...x, ...p } : x));
  async function run() {
    if (!f) return;
    const x = options(kind, f); setNote('');
    if (typeof x === 'string') return setError(tx(x));
    setError('');
    try {
      setS(solo(x, await loadData(), newSeed())); setO(x);
      try { localStorage.setItem(key, JSON.stringify({ ...f, ten: '', ftp: '', t4: '', t2: '' })); } catch { /* private mode */ }   // times belong to a person, so they are not kept
      if (window.innerWidth < 1024) document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) { setError(friendly(e)); }
  }
  /** Another client: their latest running test, or an empty field. */
  async function pick(id: string) {
    setWho(id); set({ ten: '' });
    if (!id) return;
    try { const k = await knownRunner(id); if (k.race) set({ ten: clock(Math.round(tenKFrom(k.race))) }); if (k.level) set({ level: (['beginner', 'gemengd', 'gevorderd'] as const)[k.level - 1] }); } catch (e) { setError(friendly(e)); }
  }

  if (broken) return <p role="alert" className="text-danger">{broken}</p>;
  if (!f) return <p className="text-muted">{tx('Loading the generator…')}</p>;
  const swims = kind === 'swim1' || (kind === 'brick' && f.type === 'swimbike'), rides = kind === 'bike1' || kind === 'brick';
  const view = { mode: o?.mode ?? 'pt', people: o?.people ?? 1, level: kind === 'swim1' ? undefined : o?.level, space: 'fitness', mats: o?.mats ?? {}, injuries: '', blocks: [], warmup: 0, core: o?.minutes ?? 60, cooldown: 0 } as unknown as Options;

  return (
    <>
      <title>{`${tx(info.n)} · ${tx('Trainbord')}`}</title>
      <WhoWhat who={forWho} what={kind} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} aria-label={tx('Settings')} className="min-w-0 space-y-6 rounded-lg border border-line bg-surface p-5">
          {runs && clients.length > 0 && (
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('For whom')} <span className="font-normal text-muted">{tx('(optional)')}</span></span>
              <select value={who} onChange={(e) => pick(e.target.value)} className="field"><option value="">{tx('Nobody in particular')}</option>{clients.map((c) => <option key={c.athlete} value={c.athlete}>{c.name}</option>)}</select>
              <span className="mt-1.5 block text-xs text-muted">{tx('What is in the profile is filled in for you.')}</span></label>
          )}
          <Pills label="Time per workout" list={SOLO_MINUTES[kind].map((m) => [m, `${m} min`] as const)} value={f.minutes} onChange={(m) => set({ minutes: m, ...(soloFits(kind, f.type, m, mode) ? {} : { type: first(kind, m, mode) }) })} />
          <Pick label={kind === 'mob1' ? 'Goal' : 'Workout'} list={Object.entries(types).filter(([k]) => soloFits(kind, k, f.minutes, mode)).map(([k, x]) => [k, x.n] as const)} value={f.type} onChange={(t) => set({ type: t })} note={types[f.type].d} />
          {f.mode === 'group' && <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('People')}</span><input type="number" min={3} max={60} value={f.people} onChange={(e) => set({ people: Math.max(3, Math.min(60, Number(e.target.value) || 3)) })} className="field w-28" /></label>}
          {kind === 'combo1' && f.mode !== 'group' && <PlaceMats key={who} athlete={who || me} mats={f.mats} onPick={({ mats, must }) => set({ mats, must })} />}
          <Fold force={!!error} summary={[kind !== 'swim1' && tx(LEVEL_LABEL[f.level]), runs && f.ten.trim() && tx('{t} on 10 km', { t: f.ten }), rides && tx(f.inside === 'in' ? 'On an indoor trainer' : 'Outside'), rides && f.ftp.trim() && `FTP ${f.ftp}`,
            swims && tx('{n} m without stopping', { n: f.far }), swims && tx(f.stroke === 'crawl' ? 'Front crawl' : 'Breaststroke'), swims && tx('pool of {n} m', { n: f.pool }), kind === 'combo1' && shortList(Object.keys(f.mats).filter((k) => MAT[k]).map((k) => exText(MAT[k])), tx('no material')), kind === 'combo1' && spared(f.injuries, tx)]}>
          {kind !== 'swim1' && <Pills label="Level" list={Object.entries(LEVEL_LABEL) as [Level, string][]} value={f.level} onChange={(v) => set({ level: v })} />}
          {runs && !(kind === 'brick' && f.type === 'swimbike') && <div><Num label="Time on 10 km" value={f.ten} onChange={(v) => set({ ten: v })} optional wide placeholder="55:00" /><p className="mt-1.5 text-xs text-muted">{tx('With it you get your own paces. Without it you go by feel.')}</p></div>}
          {rides && <><Pills label="Where" list={[['out', 'Outside'], ['in', 'On an indoor trainer']]} value={f.inside} onChange={(v) => set({ inside: v })} />
            <div><Num label="FTP" value={f.ftp} onChange={(v) => set({ ftp: v })} unit="watts" optional placeholder="200" /><p className="mt-1.5 text-xs text-muted">{tx('The power you can hold for an hour. Without it you go by feel.')}</p></div></>}
          {swims && <><Num label="Without stopping now" value={f.far} onChange={(v) => set({ far: v })} unit="m" />
            <Pills label="Stroke" list={[['crawl', 'Front crawl'], ['breast', 'Breaststroke']]} value={f.stroke} onChange={(v) => set({ stroke: v })} />
            <Pills label="Length of the pool" list={[[25, '25 m'], [50, '50 m']]} value={f.pool} onChange={(v) => set({ pool: v })} />
            <Pills label="Kickboard" list={[['yes', 'Yes'], ['no', 'No']]} value={f.board} onChange={(v) => set({ board: v })} /></>}
          {kind === 'swim1' && <div><div className="flex flex-wrap gap-x-4 gap-y-5"><Num label="Time on 400 m" value={f.t4} onChange={(v) => set({ t4: v })} optional wide placeholder="8:40" /><Num label="Time on 200 m" value={f.t2} onChange={(v) => set({ t2: v })} optional wide placeholder="4:05" /></div>
            <p className="mt-1.5 text-xs text-muted">{tx('With both times you get your own paces per 100 m.')}</p></div>}
          {kind === 'combo1' && <>
            <Pills label="Focus of the strength" list={[['full', 'Full body'], ['lower', 'Lower body'], ['upper', 'Upper body']]} value={f.focus} onChange={(v) => set({ focus: v })} />
            <Pills label="Space" list={Object.entries(SPACE_LABEL) as [Space, string][]} value={f.space} onChange={(v) => set({ space: v })} />
            <div><p className="mb-1.5 text-sm font-semibold">{tx('Material')}</p><p className="text-sm text-muted">{Object.keys(f.mats).map((k) => MAT[k] && `${exText(MAT[k])}${f.must.includes(k) ? ' ★' : ''}`).filter(Boolean).join(', ') || tx('No material: bodyweight only')}</p><button type="button" onClick={() => setMats(true)} className="btn btn-quiet mt-2 min-h-9 px-3 text-sm">{tx('Change material')}</button></div>
            <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Spare')} <span className="font-normal text-muted">{tx('(optional)')}</span></legend><div className="flex flex-wrap gap-1.5">{INJURIES.map(([k, l]) => <button key={k} type="button" aria-pressed={f.injuries.includes(k)} onClick={() => set({ injuries: f.injuries.includes(k) ? f.injuries.replace(k, '') : f.injuries + k })} className={pill}>{tx(l)}</button>)}</div></fieldset></>}
          </Fold>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <SubmitButton className="btn btn-primary w-full">{tx('Generate')}</SubmitButton>
        </form>
        <section id="session" aria-label={tx('Session')} className="min-w-0 scroll-mt-20">
          {s && <SessionView s={s} o={view} onAgain={run} onTimer={() => setTimer(true)} onSave={() => setDialog('save')} onPlan={() => setDialog('plan')} note={note} />}
        </section>
      </div>
      {mats && <MaterialDialog mats={f.mats} must={f.must} fitOf={() => ({ ok: true, text: '' })} onClose={() => setMats(false)} onSave={(m, must) => { set({ mats: m, must }); setMats(false); }} />}
      {timer && s && <Timer s={s} o={view} onClose={() => setTimer(false)} />}
      {dialog && s && <SaveDialog kind={dialog} s={s} mode={o?.mode ?? 'pt'} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setNote(t); }} />}
    </>
  );
}
