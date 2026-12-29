'use client';
// Homework between trainings. The coach gives it on the client's page (mobility, a stretch, a walk); the client sees it
// on their home screen, taps an exercise to see how, and ticks the days they did it. The coach sees how it goes.
import { TextMorph } from '@/components/motion';
import { useEffect, useState } from 'react';
import { PRESETS, type Preset, type TaskItem, taskOpen, taskWeek } from '@trainbord/core/homework';
import { DateField } from '@/components/date-field';
import { ExerciseInfo } from '@/components/exercise-info';
import { XIcon } from '@/components/icons';
import { Modal } from '@/components/modal';
import { isoDay } from '@/lib/data';
import { loadData } from '@/lib/generator';
import { dateLocale, getLang, useT } from '@/lib/i18n';
import { exFind, exName, exSearch, exText } from '@/lib/i18n/exercises';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

type Task = { id: string; title: string; note: string; items: TaskItem[]; per_week: number; until: string | null; ended_at: string | null; days: string[] };

async function loadTasks(athleteId: string): Promise<Task[]> {
  const today = isoDay(new Date());
  const { data, error } = await supabase.from('client_tasks').select('id, title, note, items, per_week, until, ended_at, client_task_days(day)').eq('athlete_id', athleteId).is('ended_at', null).order('created_at', { ascending: false }).limit(20);
  if (error) throw error;
  return (data ?? []).map((t) => ({ ...t, items: (Array.isArray(t.items) ? t.items : []) as unknown as TaskItem[], days: (t.client_task_days as unknown as { day: string }[]).map((x) => x.day) })).filter((t) => taskOpen(t, today));
}

const until = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });

function Items({ list }: { list: TaskItem[] }) {
  const [info, setInfo] = useState('');
  if (!list.length) return null;
  return (
    <>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {list.map((x, i) => (
          <li key={`${x.name}${i}`}><button type="button" onClick={() => setInfo(x.name)} aria-haspopup="dialog" className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left">
            <span className="font-semibold underline decoration-line underline-offset-4">{exName(x.name)}</span><span className="shrink-0 text-sm tabular-nums text-muted">{exText(x.amount)}</span>
          </button></li>
        ))}
      </ul>
      {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </>
  );
}

function WeekDots({ done, goal }: { done: number; goal: number }) {
  return <span className="flex gap-1.5" aria-hidden="true">{Array.from({ length: Math.max(goal, done) }, (_, i) => <span key={i} className={`size-3 rounded-full border ${i < done ? 'border-turf bg-turf' : 'border-ink/40'}`} />)}</span>;
}

/** The client's home screen: what to do between trainings. Nothing given: nothing shown. */
export function MyHomework({ athleteId, coach }: { athleteId: string; coach: string }) {
  const tx = useT();
  const [list, setList] = useState<Task[]>([]);
  const [error, setError] = useState('');
  const today = isoDay(new Date());
  useEffect(() => { let live = true; loadTasks(athleteId).then((l) => { if (live) setList(l); }).catch(() => {}); return () => { live = false; }; }, [athleteId]);
  if (!list.length) return null;

  async function tick(t: Task, on: boolean) {
    const set = (days: string[]) => setList((l) => l.map((x) => (x.id === t.id ? { ...x, days } : x)));
    set(on ? [...t.days, today] : t.days.filter((d) => d !== today)); setError('');
    const { error } = on ? await supabase.from('client_task_days').insert({ task_id: t.id, athlete_id: athleteId, day: today })
      : await supabase.from('client_task_days').delete().eq('task_id', t.id).eq('day', today);
    if (error && error.code !== '23505') { set(t.days); setError(tx('This could not be saved. Check your connection and try again.')); }
  }
  return (
    <section aria-labelledby="h-homework" className="mt-8">
      <h2 id="h-homework" className="text-[28px]">{tx('Homework from {n}', { n: coach })}</h2>
      <ul className="mt-4 space-y-3">
        {list.map((t) => {
          const w = taskWeek(t.per_week, t.days, today);
          return (
            <li key={t.id} className="rounded-lg border border-line bg-surface p-5">
              <p className="text-lg font-semibold">{tx(t.title)}</p>
              {t.note && <p className="mt-1 whitespace-pre-wrap">{t.note}</p>}
              <Items list={t.items} />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <WeekDots done={w.done} goal={w.goal} />
                  <p className="mt-1.5 text-sm text-muted">{tx('{a} of {b} times this week', { a: w.done, b: w.goal })}{t.until ? ` · ${tx('until {d}', { d: until(t.until) })}` : ''}</p>
                </div>
                <button type="button" aria-pressed={w.today} onClick={() => tick(t, !w.today)} className={`btn min-h-12 px-6 ${w.today ? 'btn-quiet' : 'btn-primary'}`}>{w.today ? tx('✓ Done today') : tx('Done today')}</button>
              </div>
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}

/** The client's page for the coach: what is running, how it goes, and a new one. */
export function CoachHomework({ athleteId, name }: { athleteId: string; name: string }) {
  const tx = useT();
  const [list, setList] = useState<Task[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [v, setV] = useState(0);
  const today = isoDay(new Date());
  useEffect(() => {
    let live = true;
    loadTasks(athleteId).then((l) => { if (live) setList(l); }).catch(() => { if (live) { setList([]); setError(tx('Homework could not be loaded. Check your connection.')); } });
    return () => { live = false; };
  }, [athleteId, v, tx]);
  async function stop(t: Task) {
    if (!confirm(tx('Stop "{t}"? {n} no longer sees it.', { t: tx(t.title), n: name }))) return;
    const { error } = await supabase.from('client_tasks').update({ ended_at: new Date().toISOString() }).eq('id', t.id);
    if (error) return setError(tx('This could not be saved. Check your connection and try again.'));
    setV((x) => x + 1);
  }
  return (
    <section aria-labelledby="h-chw">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="h-chw" className="text-[28px]">{tx('Homework')}</h2>
        <button type="button" onClick={() => setAdding(true)} className="btn btn-quiet min-h-10">{tx('Give homework')}</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {list && !list.length ? <p className="mt-3 text-sm text-muted">{tx('Something to work on between trainings: mobility, a stretch, a walk. {n} sees it on the home screen and ticks it off.', { n: name })}</p> : (
        <ul className="mt-4 space-y-3">
          {list?.map((t) => {
            const w = taskWeek(t.per_week, t.days, today), last = [...t.days].sort().pop();
            return (
              <li key={t.id} className="rounded-lg border border-line bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3"><p className="font-semibold">{tx(t.title)}</p>
                  <button type="button" onClick={() => stop(t)} className="shrink-0 text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Stop')}</button></div>
                {t.items.length > 0 && <p className="mt-0.5 text-sm text-muted">{t.items.map((x) => exName(x.name)).join(', ')}</p>}
                <div className="mt-3"><WeekDots done={w.done} goal={w.goal} /></div>
                <p className="mt-1.5 text-sm text-muted">{tx('{a} of {b} times this week', { a: w.done, b: w.goal })} · {last ? tx('last on {d}', { d: until(last) }) : tx('not done yet')}{t.until ? ` · ${tx('until {d}', { d: until(t.until) })}` : ''}</p>
              </li>
            );
          })}
        </ul>
      )}
      {adding && <GiveHomework athleteId={athleteId} name={name} onClose={() => setAdding(false)} onDone={() => { setAdding(false); setV((x) => x + 1); toast(tx('Given. {n} sees it on the home screen.', { n: name })); }} />}
    </section>
  );
}

const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function GiveHomework({ athleteId, name, onClose, onDone }: { athleteId: string; name: string; onClose: () => void; onDone: () => void }) {
  const tx = useT();
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<TaskItem[]>([]);
  const [times, setTimes] = useState(5);
  const [note, setNote] = useState('');
  const [weeks, setWeeks] = useState(4);   // 0: until the coach stops it, -1: a day of their choice
  const [day, setDay] = useState('');
  const [q, setQ] = useState('');
  const [names, setNames] = useState<string[]>([]);
  const [stretches, setStretches] = useState<Set<string>>(new Set());   // these come first: that is what homework is mostly about
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const today = isoDay(new Date());
  useEffect(() => { let live = true; loadData().then((d) => { if (!live) return; setNames([...new Set([...d.stretch, ...d.ex].map((x) => x.n))]); setStretches(new Set(d.stretch.map((x) => x.n))); }).catch(() => {}); return () => { live = false; }; }, []);
  const words = flat(q).split(/\s+/).filter(Boolean);
  const found = words.length ? [...new Set([...exFind(q, 12), ...names.filter((n) => { const h = flat(exSearch(n)); return words.every((w) => h.includes(w)); }).sort((a, b) => a.length - b.length)])].sort((a, b) => Number(stretches.has(b)) - Number(stretches.has(a))).filter((n) => !items.some((i) => i.name === n)).slice(0, 6) : [];

  const use = (p: Preset) => { setTitle(tx(p.title)); setItems(p.items); setTimes(p.per_week); };
  async function save() {
    if (!title.trim()) return setError(tx('Give the homework a name, or choose one above.'));
    const end = new Date(); end.setDate(end.getDate() + weeks * 7);
    setBusy(true); setError('');
    const { error } = await supabase.from('client_tasks').insert({ athlete_id: athleteId, title: PRESETS.find((p) => tx(p.title) === title.trim())?.title ?? title.trim().slice(0, 120), note: note.trim(), per_week: times, until: weeks === -1 ? day || null : weeks ? isoDay(end) : null,
      items: items.map((i) => ({ name: i.name.slice(0, 120), amount: i.amount.trim().slice(0, 60) })) });
    setBusy(false);
    if (error) return setError(tx('This could not be saved. Check your connection and try again.'));
    onDone();
  }
  const chip = 'min-h-11 rounded-md border border-line bg-surface px-3 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground';
  return (
    <Modal title={tx('Homework for {n}', { n: name })} onClose={onClose}>
      <p className="mb-1.5 text-sm font-semibold">{tx('Start from')}</p>
      <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <button key={p.id} type="button" aria-pressed={title === tx(p.title)} onClick={() => use(p)} className={chip}>{tx(p.title)}</button>)}</div>
      <label className="mt-5 block"><span className="mb-1.5 block text-sm font-semibold">{tx('What')}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={tx('Loosen your hips')} className="field" /></label>

      <p className="mt-5 mb-1.5 text-sm font-semibold">{tx('Exercises (optional)')}</p>
      {items.length > 0 && (
        <ul className="mb-3 space-y-2">
          {items.map((it, i) => (
            <li key={it.name} className="flex items-center gap-2">
              <span lang={getLang()} className="min-w-0 flex-1 hyphens-auto text-sm font-semibold break-words">{exName(it.name)}</span>
              <input value={exText(it.amount)} onChange={(e) => setItems((l) => l.map((x, k) => (k === i ? { ...x, amount: e.target.value } : x)))} maxLength={60} aria-label={tx('How much of {e}', { e: exName(it.name) })} placeholder={tx('e.g. 10 per side')} className="field w-32 shrink-0" />
              <button type="button" onClick={() => setItems((l) => l.filter((_, k) => k !== i))} aria-label={tx('Remove {e}', { e: exName(it.name) })} className="grid size-11 shrink-0 place-items-center rounded-md text-muted hover:bg-raised"><XIcon size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {items.length < 12 && <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={tx('Search an exercise or stretch')} aria-label={tx('Search an exercise or stretch')} className="field" />}
      {found.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-md border border-line">
          {found.map((n) => <li key={n}><button type="button" onClick={() => { setItems((l) => [...l, { name: n, amount: '' }]); setQ(''); }} className="min-h-11 w-full px-3 text-left text-sm hover:bg-raised">{exName(n)}</button></li>)}
        </ul>
      )}

      <fieldset className="mt-5"><legend className="mb-1.5 text-sm font-semibold">{tx('Times a week')}</legend>
        <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} type="button" aria-pressed={times === n} onClick={() => setTimes(n)} className={`${chip} min-w-11 tabular-nums`}>{n}</button>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="mb-1.5 text-sm font-semibold">{tx('How long')}</legend>
        <div className="flex flex-wrap gap-2">{([[1, '1 week'], [2, '2 weeks'], [4, '4 weeks'], [0, 'Until I stop it'], [-1, 'Until a date']] as const).map(([n, l]) => <button key={n} type="button" aria-pressed={weeks === n} onClick={() => setWeeks(n)} className={chip}>{tx(l)}</button>)}</div></fieldset>
      {weeks === -1 && <div className="mt-3"><DateField label={tx('Until')} value={day} min={today} onChange={setDay} /></div>}
      <label className="mt-5 block"><span className="mb-1.5 block text-sm font-semibold">{tx('Note for {n} (optional)', { n: name })}</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} placeholder={tx('Best after getting up. Stop when it hurts.')} className="w-full rounded-md border border-line bg-ground p-3" /></label>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="btn btn-primary mt-5 w-full"><TextMorph>{busy ? tx('Saving…') : tx('Give homework')}</TextMorph></button>
    </Modal>
  );
}
