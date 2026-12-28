'use client';
import { exName, exSearch } from '@/lib/i18n/exercises';
import { useT, dateLocale } from '@/lib/i18n';
import { OWN_FORMS, OWN_TYPES, type Own, type OwnBlock, type OwnForm, type OwnType, newBlock, newOwn, ownSeconds, ownSession, ownTotal } from '@trainbord/core/own';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ModeIcon } from '@/components/modes';
import { loadData, minutes, mmss } from '@/lib/generator';
import { supabase, userId } from '@/lib/supabase';
import { useSearchParams } from 'next/navigation';
import { SaveDialog } from './builder';
import { Timer } from './timer';
import { XIcon } from '@/components/icons';

// Build your own workout: blocks with a form, your own exercises (search the library or type anything),
// saved in your account. Same data as the first Trainbord app, so earlier workouts open here.

type Saved = { id: string; title: string; kind: string; minutes: number | null; updated_at: string; data: Own };
const DRAFT = 'trainbord.own';
const LETTER = (i: number) => String.fromCharCode(65 + i);

export function OwnBuilder() {
  const tx = useT();
  const openId = useSearchParams().get('own');
  const [o, setO] = useState<Own>(newOwn());
  const [id, setId] = useState<string | null>(null);       // the saved workout being edited
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [timer, setTimer] = useState(false);
  const [dialog, setDialog] = useState<'plan' | null>(null);
  const [sure, setSure] = useState<string | null>(null);

  async function list() {
    const me = await userId();
    const { data } = await supabase.from('own_workouts').select('id, title, kind, minutes, updated_at, data').eq('owner_id', me).order('updated_at', { ascending: false }).limit(100);
    setSaved(((data ?? []) as unknown as Saved[]).filter((x) => x.kind in OWN_TYPES && x.data && Array.isArray((x.data as Own).blocks)));
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft on this device, read once
    try { const d = JSON.parse(localStorage.getItem(DRAFT) ?? 'null'); if (d?.blocks) setO({ ...newOwn(), ...d }); } catch { /* private mode */ }
    list();
    // opened from Saved workouts: your own one to edit, or a colleague's as a copy of your own
    if (openId) (async () => {
      const me = await userId();
      const { data } = await supabase.from('own_workouts').select('id, owner_id, title, data').eq('id', openId).maybeSingle();
      const d = data?.data as Own | undefined;
      if (!data || !d?.blocks) return;
      if (data.owner_id === me) { setO({ ...newOwn(), ...d, title: data.title }); setId(data.id); }
      else { setO({ ...newOwn(), ...d, title: `${tx(data.title)} (copy)`.slice(0, 80) }); setId(null); setMsg({ ok: true, t: tx('This is a copy of a colleague\'s workout. Save it to keep your own version.') }); }
    })();
    loadData().then((d) => setNames([...new Set(d.ex.concat(d.stretch).map((e) => e.n))])).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the workout in the link
  }, []);
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(o)); } catch { /* private mode */ } }, [o]);

  const edit = (f: (x: Own) => void) => setO((x) => { const y: Own = JSON.parse(JSON.stringify(x)); f(y); return y; });
  const session = useMemo(() => ownSession(o, o.type === 'pt' ? 1 : o.type === 'duo' ? 2 : 12), [o]);
  const empty = !o.blocks.some((b) => b.items.length);
  const total = ownTotal(o);

  async function save() {
    setMsg(null);
    const title = o.title.trim() || 'Eigen training';
    const row = { title: title.slice(0, 80), kind: o.type, minutes: Math.min(600, Math.round(total / 60)), data: { ...o, title } as never, updated_at: new Date().toISOString() };
    const res = id ? await supabase.from('own_workouts').update(row).eq('id', id).select('id').single() : await supabase.from('own_workouts').insert(row).select('id').single();
    if (res.error || !res.data) return setMsg({ ok: false, t: tx('The workout could not be saved. Try again.') });
    setId(res.data.id); edit((x) => { x.title = title; });
    setMsg({ ok: true, t: tx('“{a}” is saved in your account.', { a: title }) });
    list();
  }
  async function remove(x: Saved) {
    if (sure !== x.id) return setSure(x.id);
    setSure(null);
    const { error } = await supabase.from('own_workouts').delete().eq('id', x.id);
    if (error) return setMsg({ ok: false, t: tx('The workout could not be deleted. Try again.') });
    if (id === x.id) setId(null);
    list();
  }

  return (
    <>
      <title>{tx('Build your own · Trainbord')}</title>
      <Link href="/app/generator" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">{tx('← Generator')}</Link>
      <div className="mt-3 flex items-center gap-3"><ModeIcon k="own" /><h1 className="text-[clamp(32px,4vw,44px)]">{tx('Build your own workout')}</h1></div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{tx('Name')}</span>
              <input value={tx(o.title)} onChange={(e) => edit((x) => { x.title = e.target.value; })} maxLength={80} placeholder={tx('e.g. Tuesday group bootcamp')} className="field" /></label>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">{tx('For')}</legend>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(OWN_TYPES) as OwnType[]).map((t) => (
                  <button key={t} type="button" aria-pressed={o.type === t} className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface"
                    onClick={() => edit((x) => { x.type = t; x.blocks = x.blocks.map((b) => (OWN_TYPES[t].forms.includes(b.v) ? b : { ...newBlock(OWN_TYPES[t].forms[0]), items: b.items })); })}>{tx(OWN_TYPES[t].n)}</button>
                ))}
              </div>
            </fieldset>
            <div className="grid max-w-sm grid-cols-2 gap-3">
              <label><span className="mb-1 block text-xs text-muted">{tx('Warm-up (min)')}</span><input type="number" min={0} max={30} value={o.wu} onChange={(e) => edit((x) => { x.wu = Math.max(0, Math.min(30, Number(e.target.value) || 0)); })} className="field" /></label>
              <label><span className="mb-1 block text-xs text-muted">{tx('Cool-down (min)')}</span><input type="number" min={0} max={30} value={o.cd} onChange={(e) => edit((x) => { x.cd = Math.max(0, Math.min(30, Number(e.target.value) || 0)); })} className="field" /></label>
            </div>
          </section>

          {o.blocks.map((b, bi) => (
            <BlockEditor key={bi} b={b} bi={bi} type={o.type} names={names} count={o.blocks.length}
              set={(f) => edit((x) => f(x.blocks[bi]))} remove={() => edit((x) => { x.blocks.splice(bi, 1); })} />
          ))}
          <button onClick={() => edit((x) => { x.blocks.push(newBlock(x.blocks.at(-1)?.v ?? OWN_TYPES[x.type].forms[0])); })} className="btn btn-quiet w-full">{tx('Add a block')}</button>

          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-lg bg-ink p-4 text-ground max-md:pr-20 lg:bottom-4">
            <p className="mr-auto"><span className="font-semibold">{minutes(total)}</span><span className="text-ground/70"> {tx('in total')}</span></p>
            <button onClick={() => setTimer(true)} disabled={empty} className="btn btn-volt">{tx('Start with timer')}</button>
            <button onClick={save} className="btn border border-ground/30 text-ground hover:bg-ground/10">{id ? tx('Save changes') : tx('Save')}</button>
            <button onClick={() => setDialog('plan')} disabled={empty} className="btn border border-ground/30 text-ground hover:bg-ground/10">{tx('Plan for athletes')}</button>
            {msg && <p role={msg.ok ? 'status' : 'alert'} className={`w-full text-sm ${msg.ok ? 'text-volt' : 'text-[#f3b4ab]'}`}>{tx(msg.t)}</p>}
          </div>
        </div>

        <aside aria-labelledby="h-saved" className="rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between"><h2 id="h-saved" className="text-[22px]">{tx('Saved')}</h2>
            <button onClick={() => { setO(newOwn(o.type)); setId(null); setMsg(null); }} className="text-sm font-semibold underline underline-offset-4">{tx('New')}</button></div>
          <p className="mt-1 text-sm text-muted">{tx('In your account, on every device.')}</p>
          {!saved ? <p className="mt-3 text-sm text-muted">{tx('Loading…')}</p> : !saved.length ? <p className="mt-3 text-sm text-muted">{tx('Nothing saved yet.')}</p> : (
            <ul className="mt-3 divide-y divide-line">
              {saved.map((x) => (
                <li key={x.id} className="flex items-center gap-2 py-2">
                  <button onClick={() => { setO({ ...newOwn(), ...x.data, title: x.title }); setId(x.id); setMsg(null); window.scrollTo({ top: 0 }); }} aria-current={id === x.id}
                    className="min-w-0 flex-1 text-left aria-[current=true]:font-semibold">
                    <span className="block truncate">{tx(x.title)}</span>
                    <span className="block text-xs text-muted">{tx(OWN_TYPES[(x.kind as OwnType)]?.n) ?? ''}{x.minutes ? ` · ${x.minutes} min` : ''} · {new Date(x.updated_at).toLocaleDateString(dateLocale())}</span>
                  </button>
                  <button onClick={() => remove(x)} aria-label={tx('Delete {a}', { a: tx(x.title) })} className={`rounded-md px-2 py-1 text-sm ${sure === x.id ? 'bg-danger text-surface' : 'text-muted hover:bg-raised'}`}>{sure === x.id ? tx('Delete?') : <XIcon />}</button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {timer && <Timer s={session} o={{ people: o.type === 'pt' ? 1 : 12 } as never} onClose={() => setTimer(false)} />}
      {dialog && <SaveDialog kind="plan" s={session} mode={o.type === 'groep' ? 'group' : o.type} onClose={() => setDialog(null)} onDone={(t) => { setDialog(null); setMsg({ ok: true, t }); }} />}
    </>
  );
}

function BlockEditor({ b, bi, type, names, count, set, remove }: {
  b: OwnBlock; bi: number; type: OwnType; names: string[]; count: number; set: (f: (b: OwnBlock) => void) => void; remove: () => void;
}) {
  const tx = useT();
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const words = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return names.filter((n) => { const h = exSearch(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return words.every((w) => h.includes(w)); })
      .sort((x, y) => x.length - y.length).slice(0, 8);
  }, [q, names]);
  const add = (n: string) => { if (n.trim()) set((x) => { x.items.push({ n: n.trim(), reps: '', note: '' }); }); setQ(''); };
  const f = OWN_FORMS[b.v];

  return (
    <section aria-label={tx('Block {a}', { a: LETTER(bi) })} className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[22px]">{tx('Block')}{' '}{LETTER(bi)}</h2>
        <select value={b.v} onChange={(e) => set((x) => { Object.assign(x, { ...newBlock(e.target.value as OwnForm), items: x.items }); })} aria-label={tx('Form')} className="field w-auto min-h-9 py-1">
          {OWN_TYPES[type].forms.map((v) => <option key={v} value={v}>{tx(OWN_FORMS[v].n)}</option>)}
        </select>
        <span className="ml-auto text-sm text-muted">{b.items.length ? mmss(ownSeconds(b)) : ''}</span>
        {count > 1 && <button onClick={remove} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Remove block')}</button>}
      </div>
      <p className="mt-1 text-sm text-muted">{tx(f.d)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {f.fields.map(([k, l, min, max, step]) => (
          <label key={k}><span className="mb-1 block text-xs text-muted">{tx(l)}</span>
            <input type="number" min={min} max={max} step={step} value={b[k] as number} onChange={(e) => set((x) => { (x[k] as number) = Math.max(min, Math.min(max, Number(e.target.value) || 0)); })} className="field" /></label>
        ))}
      </div>

      <ol className="mt-4 space-y-2">
        {b.items.map((it, ii) => (
          <li key={ii} className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-raised p-2">
            <span className="w-6 text-center text-sm tabular-nums text-muted">{ii + 1}</span>
            <span className="min-w-0 flex-1 font-medium">{exName(it.n)}</span>
            <input value={it.reps ?? ''} onChange={(e) => set((x) => { x.items[ii].reps = e.target.value; })} placeholder={b.v === 'sets' ? tx('e.g. {n}', { n: 10 }) : tx('e.g. max')} aria-label={tx('Reps for {a}', { a: it.n })} className="field min-h-9 w-24 py-1 text-sm" />
            <input value={it.note ?? ''} onChange={(e) => set((x) => { x.items[ii].note = e.target.value; })} placeholder={tx('Note')} aria-label={tx('Note for {a}', { a: it.n })} className="field min-h-9 w-full py-1 text-sm sm:w-48" />
            <span className="flex gap-1">
              <button onClick={() => set((x) => { [x.items[ii - 1], x.items[ii]] = [x.items[ii], x.items[ii - 1]]; })} disabled={ii === 0} aria-label={tx('Move {a} up', { a: it.n })} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface disabled:opacity-30">↑</button>
              <button onClick={() => set((x) => { [x.items[ii + 1], x.items[ii]] = [x.items[ii], x.items[ii + 1]]; })} disabled={ii === b.items.length - 1} aria-label={tx('Move {a} down', { a: it.n })} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface disabled:opacity-30">↓</button>
              <button onClick={() => set((x) => { x.items.splice(ii, 1); })} aria-label={tx('Remove {a}', { a: it.n })} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface"><XIcon /></button>
            </span>
          </li>
        ))}
      </ol>
      <div className="relative mt-3">
        <label className="block"><span className="sr-only">{tx('Add an exercise to block')}{' '}{LETTER(bi)}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(hits[0] ?? q); } if (e.key === 'Escape') setQ(''); }}
            placeholder={tx('Add an exercise: search, or type your own and press Enter')} className="field" /></label>
        {q.trim() && (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-md border border-line bg-surface shadow-lg" role="listbox">
            {hits.map((n) => <li key={n}><button onClick={() => add(n)} className="block w-full px-3 py-2 text-left hover:bg-raised">{exName(n)}</button></li>)}
            <li><button onClick={() => add(q)} className="block w-full px-3 py-2 text-left text-muted hover:bg-raised">{tx('Add “')}{q.trim()}{tx('” as your own exercise')}</button></li>
          </ul>
        )}
      </div>
    </section>
  );
}
