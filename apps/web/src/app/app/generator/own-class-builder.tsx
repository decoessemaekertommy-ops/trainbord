'use client';
// Build your own class: blocks with timed parts (tracks, combinations or rounds), to run with the timer, plan and keep.
import { CLASS_KINDS, type ClassBlock, type ClassKind, type ClassPart, type OwnClass, PART_SECONDS, blockSeconds, classSeconds, classSession, newClass, newPart, readClass, readyBlock, restPart } from '@trainbord/core/own-class';
import { SPIN_TRACKS, spinTrack } from '@trainbord/core/classes';
import type { Options } from '@trainbord/core/generator';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { XIcon } from '@/components/icons';
import { ModeIcon } from '@/components/modes';
import { minutes, mmss } from '@/lib/generator';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { supabase, userId } from '@/lib/supabase';
import { SaveDialog } from './builder';
import { Timer } from './timer';

type Saved = { id: string; title: string; minutes: number | null; updated_at: string; data: OwnClass };
const DRAFT = 'trainbord.ownclass';
const BLOCK: Record<ClassKind, string> = { spinning: 'Music track', swissjump: 'Combination', boxing: 'Rounds', other: 'Part of the class' };
const POS = [['zittend', 'Seated'], ['staand', 'Standing']] as const;
const pill = 'min-h-10 rounded-full border border-line px-4 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface';

export function OwnClassBuilder() {
  const tx = useT(), openId = useSearchParams().get('own');
  const [c, setC] = useState<OwnClass>(newClass());
  const [id, setId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [timer, setTimer] = useState(false), [plan, setPlan] = useState(false);
  const [sure, setSure] = useState('');

  async function list() {
    const { data } = await supabase.from('own_workouts').select('id, title, minutes, updated_at, data').eq('owner_id', await userId()).eq('kind', 'les').order('updated_at', { ascending: false }).limit(100);
    setSaved((data ?? []).flatMap((x) => { const d = readClass(x.data); return d ? [{ ...x, data: d } as Saved] : []; }));
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft on this device, read once
    try { const d = readClass(JSON.parse(localStorage.getItem(DRAFT) ?? 'null')); if (d) setC(d); } catch { /* private mode */ }
    list();
    if (openId) (async () => {
      const me = await userId(), { data } = await supabase.from('own_workouts').select('id, owner_id, title, data').eq('id', openId).maybeSingle(), d = readClass(data?.data);
      if (!data || !d) return;
      if (data.owner_id === me) { setC({ ...d, title: data.title }); setId(data.id); }
      else { setC({ ...d, title: `${data.title} (copy)`.slice(0, 80) }); setMsg({ ok: true, t: tx('This is a copy of a colleague\'s workout. Save it to keep your own version.') }); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the class in the link
  }, []);
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(c)); } catch { /* private mode */ } }, [c]);

  const edit = (f: (x: OwnClass) => void) => setC((x) => { const y: OwnClass = JSON.parse(JSON.stringify(x)); f(y); return y; });
  const session = useMemo(() => classSession(c, 12), [c]), empty = !session.blocks.length, total = classSeconds(c);
  const ready = (which?: string) => { const b = readyBlock(c.kind, 'gemengd', Math.floor(Math.random() * 2 ** 31), which); if (b) edit((x) => { if (x.blocks.length === 1 && !x.blocks[0].items.length) x.blocks = []; x.blocks.push(b); }); };
  // another kind of class has other parts: what is there keeps its name, time and explanation
  const kind = (k: ClassKind) => edit((x) => { x.kind = k; for (const b of x.blocks) b.items = b.items.map((p) => { const { n, s, q, rest } = p, base = rest ? restPart(k) : newPart(k); return { ...base, n, s, q }; }); });

  async function save() {
    setMsg(null);
    const title = (c.title.trim() || tx('My own class')).slice(0, 80);
    const row = { title, kind: 'les', minutes: Math.min(600, Math.round(total / 60)), data: { ...c, title } as never, updated_at: new Date().toISOString() };
    const res = id ? await supabase.from('own_workouts').update(row).eq('id', id).select('id').single() : await supabase.from('own_workouts').insert(row).select('id').single();
    if (res.error || !res.data) return setMsg({ ok: false, t: tx('The class could not be saved. Try again.') });
    setId(res.data.id); edit((x) => { x.title = title; }); setMsg({ ok: true, t: tx('“{a}” is saved in your account.', { a: title }) }); list();
  }
  async function remove(x: Saved) {
    if (sure !== x.id) return setSure(x.id);
    setSure('');
    if ((await supabase.from('own_workouts').delete().eq('id', x.id)).error) return setMsg({ ok: false, t: tx('The class could not be deleted. Try again.') });
    if (id === x.id) setId(null);
    list();
  }

  return (
    <>
      <title>{tx('Build your own class · Trainbord')}</title>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Generator')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="ownclass" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Build your own class')}</h1></div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Name')}</span><input value={c.title} onChange={(e) => edit((x) => { x.title = e.target.value; })} maxLength={80} placeholder={tx('e.g. Thursday spinning')} className="field" /></label>
            <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Class')}</legend><div className="flex flex-wrap gap-1.5">{CLASS_KINDS.map(([k, n]) => <button key={k} type="button" aria-pressed={c.kind === k} onClick={() => kind(k)} className={pill}>{tx(n)}</button>)}</div></fieldset>
            <div className="grid max-w-sm grid-cols-2 gap-3">{([['wu', 'Warm-up (min)'], ['cd', 'Cool-down (min)']] as const).map(([k, l]) => <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span><input type="number" min={0} max={30} value={c[k]} onChange={(e) => edit((x) => { x[k] = Math.max(0, Math.min(30, Number(e.target.value) || 0)); })} className="field" /></label>)}</div>
          </section>

          {c.blocks.map((b, i) => <Editor key={i} b={b} i={i} kind={c.kind} last={i === c.blocks.length - 1} set={(f) => edit((x) => f(x.blocks[i]))}
            up={() => edit((x) => { [x.blocks[i - 1], x.blocks[i]] = [x.blocks[i], x.blocks[i - 1]]; })} copy={() => edit((x) => { x.blocks.splice(i + 1, 0, JSON.parse(JSON.stringify(x.blocks[i]))); })} remove={() => edit((x) => { x.blocks.splice(i, 1); if (!x.blocks.length) x.blocks = newClass(x.kind).blocks; })} />)}

          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => edit((x) => { x.blocks.push({ t: '', r: 1, items: [] }); })} className="btn btn-quiet w-full">{tx('Add an empty block')}</button>
            {c.kind === 'spinning' ? (
              <select value="" onChange={(e) => ready(e.target.value)} aria-label={tx('Add a ready-made track')} className="field"><option value="">{tx('Add a ready-made track')}</option>{SPIN_TRACKS.map((k) => <option key={k} value={k}>{exText(spinTrack(k, 'gemengd').n)}</option>)}</select>
            ) : c.kind !== 'other' && <button type="button" onClick={() => ready()} className="btn btn-quiet w-full">{tx('Add a ready-made block')}</button>}
          </div>

          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-lg bg-ink p-4 text-ground max-md:pr-20 lg:bottom-4">
            <p className="mr-auto"><span className="font-semibold">{minutes(total)}</span><span className="text-ground/70"> {tx('in total')}</span></p>
            <button type="button" onClick={() => setTimer(true)} disabled={empty} className="btn btn-volt">{tx('Start with timer')}</button>
            <button type="button" onClick={save} disabled={empty} className="btn border border-ground/30 text-ground hover:bg-ground/10">{id ? tx('Save changes') : tx('Save')}</button>
            <button type="button" onClick={() => setPlan(true)} disabled={empty} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Plan for athletes')}</button>
            {msg && <p role={msg.ok ? 'status' : 'alert'} className={`w-full text-sm ${msg.ok ? 'text-volt' : 'text-[#f3b4ab]'}`}>{msg.t}</p>}
          </div>
        </div>

        <aside aria-labelledby="h-saved" className="rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between"><h2 id="h-saved" className="text-[22px]">{tx('Saved')}</h2><button type="button" onClick={() => { setC(newClass(c.kind)); setId(null); setMsg(null); }} className="text-sm font-semibold underline underline-offset-4">{tx('New')}</button></div>
          <p className="mt-1 text-sm text-muted">{tx('In your account, on every device.')}</p>
          {!saved ? <p className="mt-3 text-sm text-muted">{tx('Loading…')}</p> : !saved.length ? <p className="mt-3 text-sm text-muted">{tx('Nothing saved yet.')}</p> : (
            <ul className="mt-3 divide-y divide-line">{saved.map((x) => (
              <li key={x.id} className="flex items-center gap-2 py-2">
                <button type="button" onClick={() => { setC({ ...x.data, title: x.title }); setId(x.id); setMsg(null); window.scrollTo({ top: 0 }); }} aria-current={id === x.id} className="min-w-0 flex-1 text-left aria-[current=true]:font-semibold"><span className="block truncate">{x.title}</span>
                  <span className="block text-xs text-muted">{tx(CLASS_KINDS.find(([k]) => k === x.data.kind)![1])}{x.minutes ? ` · ${x.minutes} min` : ''} · {new Date(x.updated_at).toLocaleDateString(dateLocale())}</span></button>
                <button type="button" onClick={() => remove(x)} aria-label={tx('Delete {a}', { a: x.title })} className={`rounded-md px-2 py-1 text-sm ${sure === x.id ? 'bg-danger text-surface' : 'text-muted hover:bg-raised'}`}>{sure === x.id ? tx('Delete?') : <XIcon />}</button>
              </li>))}</ul>
          )}
        </aside>
      </div>
      {timer && <Timer s={session} o={{ people: 12 } as Options} onClose={() => setTimer(false)} />}
      {plan && <SaveDialog kind="plan" s={session} mode="group" format={c.kind === 'other' ? undefined : c.kind} onClose={() => setPlan(false)} onDone={(t) => { setPlan(false); setMsg({ ok: true, t }); }} />}
    </>
  );
}

function Editor({ b, i, kind, last, set, up, copy, remove }: { b: ClassBlock; i: number; kind: ClassKind; last: boolean; set: (f: (b: ClassBlock) => void) => void; up: () => void; copy: () => void; remove: () => void }) {
  const tx = useT(), [open, setOpen] = useState(-1);
  const name = `${tx(BLOCK[kind])} ${i + 1}`;
  const add = (p: ClassPart) => { set((x) => { x.items.push(p); }); setOpen(p.rest ? -1 : b.items.length); };
  const num = (v: string, a: number, z: number) => Math.max(a, Math.min(z, Number(v) || a));
  const small = 'grid size-9 place-items-center rounded-md text-muted hover:bg-raised disabled:opacity-30';
  return (
    <section aria-label={name} className="rounded-lg border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="text-[22px]">{name}</h2><span className="text-sm tabular-nums text-muted">{b.items.length ? mmss(blockSeconds(b)) : ''}</span></div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_90px] gap-2">
        <label><span className="mb-1 block text-xs text-muted">{tx('Name')}</span><input value={exText(b.t)} onChange={(e) => set((x) => { x.t = e.target.value; })} maxLength={60} placeholder={kind === 'spinning' ? tx('e.g. a song or a climb') : tx('Optional')} className="field" /></label>
        <label><span className="mb-1 block text-xs text-muted">{tx('Repeat')}</span><input type="number" min={1} max={20} value={b.r} onChange={(e) => set((x) => { x.r = num(e.target.value, 1, 20); })} className="field" /></label>
      </div>
      <ol className="mt-4 divide-y divide-line">
        {b.items.map((p, k) => (
          <li key={k} className="py-2">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setOpen(open === k ? -1 : k)} aria-expanded={open === k} className="min-h-11 min-w-0 flex-1 text-left">
                <span className={`block ${p.rest ? 'text-muted' : 'font-medium'}`}>{p.n ? exName(p.n) : tx('No name yet')}</span>
                <span className="block text-sm text-muted">{mmss(p.s)}{kind === 'spinning' && p.rpm ? ` · ${tx(p.pos === 'staand' ? 'Standing' : 'Seated')} · ${p.rpm} rpm · RPE ${p.rpe}` : ''}</span>
              </button>
              <button type="button" onClick={() => set((x) => { [x.items[k - 1], x.items[k]] = [x.items[k], x.items[k - 1]]; })} disabled={!k} aria-label={tx('Move {a} up', { a: p.n })} className={small}>↑</button>
              <button type="button" onClick={() => { set((x) => { x.items.splice(k, 1); }); setOpen(-1); }} aria-label={tx('Remove {a}', { a: p.n })} className={small}><XIcon /></button>
            </div>
            {open === k && (
              <div className="grid grid-cols-2 gap-2 pb-2 pt-1 sm:grid-cols-4">
                <label className="col-span-2"><span className="mb-1 block text-xs text-muted">{tx('What')}</span><input autoFocus={!p.n} value={exName(p.n)} onChange={(e) => set((x) => { x.items[k].n = e.target.value; })} maxLength={100} placeholder={kind === 'boxing' ? tx('e.g. jab-cross-hook') : kind === 'spinning' ? tx('e.g. climb') : tx('e.g. jumping jacks')} className="field" /></label>
                <label><span className="mb-1 block text-xs text-muted">{tx('Time (s)')}</span><input type="number" min={PART_SECONDS[0]} max={PART_SECONDS[1]} step={5} defaultValue={p.s} onBlur={(e) => { const v = num(e.target.value, ...PART_SECONDS); e.target.value = String(v); set((x) => { x.items[k].s = v; }); }} className="field" /></label>
                {kind === 'spinning' && <>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Position')}</span><select value={p.pos} onChange={(e) => set((x) => { x.items[k].pos = e.target.value as ClassPart['pos']; })} className="field">{POS.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Cadence (rpm)')}</span><input value={p.rpm ?? ''} onChange={(e) => set((x) => { x.items[k].rpm = e.target.value.slice(0, 9); })} className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Resistance (1–10)')}</span><input type="number" min={1} max={10} value={p.res ?? 5} onChange={(e) => set((x) => { x.items[k].res = num(e.target.value, 1, 10); })} className="field" /></label>
                  <label><span className="mb-1 block text-xs text-muted">{tx('Effort (RPE 1–10)')}</span><input type="number" min={1} max={10} value={p.rpe ?? 6} onChange={(e) => set((x) => { x.items[k].rpe = num(e.target.value, 1, 10); })} className="field" /></label>
                </>}
                <label className="col-span-2 sm:col-span-4"><span className="mb-1 block text-xs text-muted">{tx('What you say')}</span><input value={exText(p.q)} onChange={(e) => set((x) => { x.items[k].q = e.target.value; })} maxLength={200} placeholder={tx('Optional')} className="field" /></label>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => add(newPart(kind))} className="btn btn-quiet">{tx('Add a part')}</button>
        <button type="button" onClick={() => add(restPart(kind))} className="btn btn-quiet">{tx('Add rest')}</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 text-sm text-muted">
        {i > 0 && <button type="button" onClick={up} className="min-h-10 underline underline-offset-4 hover:text-ink">{tx('Move up')}</button>}
        {b.items.length > 0 && <button type="button" onClick={copy} className="min-h-10 underline underline-offset-4 hover:text-ink">{tx('Copy')}</button>}
        {(i > 0 || !last || b.items.length > 0) && <button type="button" onClick={remove} className="min-h-10 underline underline-offset-4 hover:text-ink">{tx('Remove block')}</button>}
      </div>
    </section>
  );
}
