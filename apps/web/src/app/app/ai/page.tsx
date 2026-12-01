'use client';
import { DEFAULT_ITEM, itemLine, type Draft, type DraftItem, type DraftSession } from '@trainbord/core/ai-draft';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { mondayFrom, requestDraft, saveDraft } from '@/lib/ai';
import { isoDay, kinds, kindBar, type Kind } from '@/lib/data';
import { myAthleteId } from '@/lib/nutrition';
import { useRole } from '@/lib/role';
import { DAYS, daysLabel, equipmentLabel, levelLabel, sportLabel, SPORT_COLUMNS, type SportProfile } from '@/lib/sport';
import { supabase, userId } from '@/lib/supabase';

// AI assistant: Claude writes a program draft from the athlete's sport profile and a goal.
// The coach (or the athlete, for themselves) reviews and edits every line before saving it as a program.

type Who = { id: string; name: string } & SportProfile;
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Page() {
  return <Suspense fallback={<p className="text-muted">Loading…</p>}><Assistant /></Suspense>;
}

function Assistant() {
  const coach = useRole() === 'coach';
  const pre = useSearchParams().get('athlete') ?? '';
  const [people, setPeople] = useState<Who[] | null>(null);
  const [pick, setPick] = useState(pre);
  const [draft, setDraft] = useState<{ id: string; draft: Draft; athlete: string } | null>(null);

  useEffect(() => {
    (async () => {
      if (coach) {
        const { data } = await supabase.from('coach_athletes').select(`athletes(id, first_name, last_name, ${SPORT_COLUMNS})`)
          .eq('coach_id', await userId()).in('status', ['active', 'paused']).order('created_at');
        setPeople((data ?? []).flatMap((r) => (r.athletes ? [{ ...(r.athletes as unknown as SportProfile & { id: string; first_name: string; last_name: string }),
          name: `${r.athletes.first_name} ${r.athletes.last_name}`.trim() }] : [])));
      } else {
        const id = await myAthleteId().catch(() => '');
        const { data } = id ? await supabase.from('athletes').select(`id, first_name, ${SPORT_COLUMNS}`).eq('id', id).single() : { data: null };
        setPeople(data ? [{ ...(data as unknown as SportProfile & { id: string }), name: data.first_name }] : []);
        if (data) setPick(data.id);
      }
    })();
  }, [coach]);

  const who = people?.find((p) => p.id === pick) ?? null;
  return (
    <div className="max-w-5xl">
      <h1 className="text-[clamp(40px,5vw,56px)]">{coach ? 'AI assistant' : 'AI coach'}</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Claude writes a first draft of a program{coach ? ' for an athlete' : ' for you'}. Nothing is saved until you have checked it:
        change any exercise, set or week, then save it as a program.
      </p>
      {!people ? <p className="mt-8 text-muted">Loading…</p> : draft ? (
        <Review key={draft.id} gen={draft.id} initial={draft.draft} coach={coach} who={people.find((p) => p.id === draft.athlete) ?? null} onBack={() => setDraft(null)} />
      ) : (
        <Ask key={pick} coach={coach} people={people} pick={pick} setPick={setPick} who={who} onDraft={(id, d) => setDraft({ id, draft: d, athlete: pick })} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the request
function Ask({ coach, people, pick, setPick, who, onDraft }: {
  coach: boolean; people: Who[]; pick: string; setPick: (v: string) => void; who: Who | null; onDraft: (id: string, d: Draft) => void;
}) {
  // the profile fills in the defaults (this form remounts when the athlete changes); the person can still change them
  const [goal, setGoal] = useState(who?.goal ?? '');
  const [kind, setKind] = useState(({ strength: 'strength', running: 'run', hyrox: 'hybrid', fitness: 'conditioning' } as Record<string, string>)[who?.sport ?? ''] ?? '');
  const [weeks, setWeeks] = useState(6);
  const [days, setDays] = useState(who?.training_days?.length || 3);
  const [minutes, setMinutes] = useState(who?.session_minutes || 60);
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; code?: string } | null>(null);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (goal.trim().length < 3) return setError({ msg: 'Describe the goal in a few words.' });
    setBusy(true); setError(null);
    const r = await requestDraft({ athlete_id: pick || null, goal: goal.trim(), weeks, days, minutes, kind, extra: extra.trim() });
    setBusy(false);
    if ('error' in r) return setError({ msg: r.error, code: r.code });
    onDraft(r.id, r.draft);
  }

  return (
    <form onSubmit={go} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        {coach && (
          <label className="block">
            <span className="text-sm font-semibold">For</span>
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="field mt-1">
              <option value="">No athlete: a general program</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <label className="block">
          <span className="text-sm font-semibold">Goal</span>
          <textarea value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={300} rows={2} required
            placeholder="e.g. run 10 km under 50 minutes, or get stronger in squat and bench" className="field mt-1" />
        </label>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <label className="block">
            <span className="text-sm font-semibold">Type</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="field mt-1">
              <option value="">Let Claude choose</option>
              {kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}
            </select>
          </label>
          <Num label="Weeks" value={weeks} set={setWeeks} min={1} max={12} />
          <Num label="Sessions a week" value={days} set={setDays} min={1} max={7} />
          <Num label="Minutes a session" value={minutes} set={setMinutes} min={15} max={180} step={5} />
        </div>
        <label className="block">
          <span className="text-sm font-semibold">Anything else</span> <span className="text-sm text-muted">(optional)</span>
          <textarea value={extra} onChange={(e) => setExtra(e.target.value)} maxLength={500} rows={2}
            placeholder="e.g. no running on Mondays, likes kettlebells, race on 15 March" className="field mt-1" />
        </label>
        {error && (
          <div role="alert" className="rounded-md border border-danger px-4 py-3 text-sm">
            <p className="text-danger">{error.msg}</p>
            {error.code === 'not_configured' && (
              <p className="mt-1 text-muted">
                {coach ? 'Add an Anthropic API key as the Supabase secret ANTHROPIC_API_KEY (Edge Functions → Secrets). It stays on the server.'
                  : 'Ask your coach to switch the AI assistant on.'}
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Writing the draft…' : 'Write a draft'}</button>
          {busy && <p className="text-sm text-muted" aria-live="polite">This takes up to a minute.</p>}
        </div>
      </div>
      <aside className="rounded-lg border border-line bg-surface p-5 text-sm" aria-label="What Claude knows">
        <p className="font-semibold">What Claude gets</p>
        {who ? (
          <dl className="mt-3 space-y-2">
            <Fact k="Athlete" v={who.name} />
            <Fact k="Sport" v={[sportLabel(who.sport), levelLabel(who.level)].filter(Boolean).join(', ')} />
            <Fact k="Usual days" v={who.training_days?.length ? daysLabel(who.training_days) : ''} />
            <Fact k="Equipment" v={(who.equipment ?? []).map(equipmentLabel).join(', ')} />
            <Fact k="Limitations" v={who.limitations} />
          </dl>
        ) : <p className="mt-2 text-muted">Only the goal and the numbers on the left. {coach ? 'Pick an athlete to use their sport profile.' : ''}</p>}
        {who && !who.sport && (
          <p className="mt-3 text-muted">
            The sport profile is empty, so the draft will be more general.{' '}
            {!coach && <Link href="/app/settings" className="underline">Fill it in</Link>}
          </p>
        )}
        <p className="mt-4 border-t border-line pt-3 text-muted">Claude gets no name of a medical condition unless it is written under limitations, and never gives a diagnosis.</p>
      </aside>
    </form>
  );
}

const Fact = ({ k, v }: { k: string; v: string }) => (
  <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted">{k}</dt><dd>{v || <span className="text-muted">Not filled in</span>}</dd></div>
);

function Num({ label, value, set, min, max, step = 1 }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step?: number }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <input type="number" inputMode="numeric" min={min} max={max} step={step} value={value} required
        onChange={(e) => set(Math.min(max, Math.max(min, Number(e.target.value) || min)))} className="field mt-1" />
    </label>
  );
}

// ---------------------------------------------------------------- the review
function Review({ gen, initial, coach, who, onBack }: { gen: string; initial: Draft; coach: boolean; who: Who | null; onBack: () => void }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [assign, setAssign] = useState(!!who);
  const [start, setStart] = useState(() => isoDay(mondayFrom(new Date())));
  const [time, setTime] = useState('18:00');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const patchSession = (i: number, s: Partial<DraftSession>) => setD((x) => ({ ...x, sessions: x.sessions.map((y, j) => (j === i ? { ...y, ...s } : y)) }));
  const patchItem = (i: number, k: number, p: Partial<DraftItem>) => patchSession(i, { items: d.sessions[i].items.map((y, j) => (j === k ? { ...y, ...p } : y)) });
  const used = new Set(d.sessions.map((s) => s.day));

  async function save() {
    if (!d.sessions.length) return setError('Keep at least one session.');
    if (d.sessions.some((s) => !s.items.some((i) => i.name.trim()))) return setError('Every session needs at least one exercise with a name.');
    setBusy(true); setError('');
    try {
      const { planId, sessions } = await saveDraft(d, {
        generationId: gen, assignTo: assign && who ? who.id : undefined, start: new Date(`${start}T12:00`),
        schedule: !coach && assign ? { time } : undefined,
      });
      router.push(coach ? `/app/programs/edit?id=${planId}` : sessions ? '/app/calendar' : '/app');
    } catch (e) {
      setBusy(false);
      setError((e as Error).message || 'The program could not be saved.');
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <button onClick={onBack} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← Change the request</button>
      <section aria-label="Program" className="space-y-3">
        <label className="block">
          <span className="sr-only">Program name</span>
          <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} maxLength={120} className="field text-2xl font-semibold" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Description</span>
          <textarea value={d.summary} onChange={(e) => setD({ ...d, summary: e.target.value })} rows={3} maxLength={1500} className="field mt-1" />
        </label>
        {d.safety_notes.length > 0 && (
          <div className="rounded-md border border-line bg-raised px-4 py-3 text-sm">
            <p className="font-semibold">Check before training</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">{d.safety_notes.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
      </section>

      <section aria-labelledby="h-week">
        <h2 id="h-week" className="text-[28px]">Every week</h2>
        <p className="mt-1 text-sm text-muted">These sessions repeat each week. The weeks below make them lighter or heavier.</p>
        <div className="mt-4 space-y-4">
          {d.sessions.map((s, i) => (
            <article key={i} className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className={`h-1 ${kindBar[(s.kind as Kind)] ?? 'bg-muted'}`} aria-hidden="true" />
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block">
                    <span className="block text-xs text-muted">Day</span>
                    <select value={s.day} onChange={(e) => patchSession(i, { day: Number(e.target.value) })} className="field mt-1 w-36">
                      {FULL_DAYS.map((n, k) => <option key={k} value={k + 1} disabled={k + 1 !== s.day && used.has(k + 1)}>{n}</option>)}
                    </select>
                  </label>
                  <label className="block min-w-48 flex-1">
                    <span className="block text-xs text-muted">Session</span>
                    <input value={s.title} onChange={(e) => patchSession(i, { title: e.target.value })} maxLength={120} className="field mt-1 font-semibold" />
                  </label>
                  <label className="block">
                    <span className="block text-xs text-muted">Type</span>
                    <select value={s.kind} onChange={(e) => patchSession(i, { kind: e.target.value })} className="field mt-1 w-36">
                      {kinds.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-xs text-muted">Minutes</span>
                    <input type="number" min={10} max={600} value={s.est_minutes} onChange={(e) => patchSession(i, { est_minutes: Number(e.target.value) || 30 })} className="field mt-1 w-24" />
                  </label>
                  <button type="button" onClick={() => setD({ ...d, sessions: d.sessions.filter((_, j) => j !== i) })} className="btn btn-quiet" aria-label={`Remove ${s.title}`}>Remove</button>
                </div>
                {s.notes && <p className="mt-3 text-sm text-muted">{s.notes}</p>}
                <ol className="mt-4 divide-y divide-line border-t border-line">
                  {s.items.map((it, k) => <ItemRow key={k} it={it} set={(p) => patchItem(i, k, p)}
                    drop={() => patchSession(i, { items: s.items.filter((_, j) => j !== k) })} />)}
                </ol>
                <button type="button" onClick={() => patchSession(i, { items: [...s.items, { ...DEFAULT_ITEM, sets: 3, reps_min: 10, reps_max: 10 }] })}
                  className="mt-3 text-sm font-semibold underline-offset-4 hover:underline">+ Add exercise</button>
              </div>
            </article>
          ))}
        </div>
        {d.sessions.length < 7 && (
          <button type="button" className="btn btn-quiet mt-4"
            onClick={() => setD({ ...d, sessions: [...d.sessions, { day: [1, 2, 3, 4, 5, 6, 7].find((x) => !used.has(x))!, title: 'New session', kind: 'strength', est_minutes: 45, notes: '', items: [{ ...DEFAULT_ITEM, name: '' }] }] })}>
            Add a session
          </button>
        )}
      </section>

      <section aria-labelledby="h-weeks">
        <h2 id="h-weeks" className="text-[28px]">Week by week</h2>
        <p className="mt-1 text-sm text-muted">100% is the week as written above. Lower is a lighter week: fewer sets, shorter runs, a little less effort.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-muted"><th className="py-2 pr-3 font-normal">Week</th><th className="py-2 pr-3 font-normal">Volume</th><th className="py-2 font-normal">Focus</th></tr></thead>
            <tbody className="divide-y divide-line border-t border-line">
              {d.weeks.map((w, i) => (
                <tr key={w.week}>
                  <td className="py-2 pr-3 font-semibold">{w.week}</td>
                  <td className="py-2 pr-3">
                    <select aria-label={`Volume week ${w.week}`} value={Math.round(w.volume * 10) / 10}
                      onChange={(e) => setD({ ...d, weeks: d.weeks.map((x, j) => (j === i ? { ...x, volume: Number(e.target.value) } : x)) })} className="field w-28">
                      {[0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2].map((v) => <option key={v} value={v}>{Math.round(v * 100)}%</option>)}
                    </select>
                  </td>
                  <td className="py-2">
                    <input aria-label={`Focus week ${w.week}`} value={w.focus} maxLength={200}
                      onChange={(e) => setD({ ...d, weeks: d.weeks.map((x, j) => (j === i ? { ...x, focus: e.target.value } : x)) })} className="field" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="h-save" className="rounded-lg border border-line bg-surface p-5">
        <h2 id="h-save" className="text-[28px]">Save</h2>
        <p className="mt-1 text-sm text-muted">
          {d.weeks.length} weeks, {d.sessions.length} sessions a week ({d.sessions.map((s) => DAYS[s.day - 1]).join(', ')}): {d.weeks.length * d.sessions.length} sessions in total.
        </p>
        {who && (
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="flex min-h-10 items-center gap-2">
              <input type="checkbox" checked={assign} onChange={(e) => setAssign(e.target.checked)} />
              {coach ? `Assign to ${who.name}` : 'Start this program and put the sessions in my calendar'}
            </label>
            {assign && (
              <label className="block">
                <span className="block text-xs text-muted">Start (week 1 begins on the Monday)</span>
                <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="field mt-1" />
              </label>
            )}
            {assign && !coach && (
              <label className="block">
                <span className="block text-xs text-muted">Time</span>
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field mt-1 w-32" />
              </label>
            )}
          </div>
        )}
        {assign && who && start && <p className="mt-2 text-sm text-muted">Week 1 starts on {mondayFrom(new Date(`${start}T12:00`)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}.{coach ? ' Plan the sessions from the calendar as usual.' : ''}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <button onClick={save} disabled={busy} className="btn btn-primary mt-4">{busy ? 'Saving…' : coach ? 'Save as program' : assign ? 'Save and start' : 'Save as program'}</button>
      </section>
    </div>
  );
}

function ItemRow({ it, set, drop }: { it: DraftItem; set: (p: Partial<DraftItem>) => void; drop: () => void }) {
  const [open, setOpen] = useState(!it.name);
  const n = (v: string) => (v === '' ? null : Number(v));
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="min-w-0 flex-1 font-semibold">{it.name || <span className="text-muted">New exercise</span>}</span>
        <span className="text-sm tabular-nums text-muted">{itemLine(it)}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="text-sm underline-offset-4 hover:underline">{open ? 'Done' : 'Edit'}</button>
      </div>
      {it.notes && !open && <p className="mt-1 text-sm text-muted">{it.notes}</p>}
      {open && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          <label className="col-span-2 block sm:col-span-4 lg:col-span-3"><span className="block text-xs text-muted">Exercise</span>
            <input value={it.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} className="field mt-1" autoFocus={!it.name} /></label>
          <Small label="Sets" v={it.sets} on={(v) => set({ sets: n(v) })} max={30} />
          <Small label="Reps from" v={it.reps_min} on={(v) => set({ reps_min: n(v) })} max={1000} />
          <Small label="Reps to" v={it.reps_max} on={(v) => set({ reps_max: n(v) })} max={1000} />
          <Small label="RPE" v={it.rpe} on={(v) => set({ rpe: n(v) })} max={10} step={0.5} />
          <Small label="Rest (s)" v={it.rest_s} on={(v) => set({ rest_s: n(v) })} max={3600} step={15} />
          <Small label="Time (min)" v={it.duration_s == null ? null : Math.round(it.duration_s / 6) / 10} on={(v) => set({ duration_s: v === '' ? null : Math.round(Number(v) * 60) })} max={1440} step={0.5} />
          <Small label="Distance (m)" v={it.distance_m} on={(v) => set({ distance_m: n(v) })} max={1000000} step={100} />
          <label className="col-span-2 block sm:col-span-4 lg:col-span-6"><span className="block text-xs text-muted">Note</span>
            <input value={it.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={1000} className="field mt-1" /></label>
          <div className="col-span-2 flex items-end"><button type="button" onClick={drop} className="btn btn-quiet w-full">Remove exercise</button></div>
        </div>
      )}
    </li>
  );
}

function Small({ label, v, on, max, step = 1 }: { label: string; v: number | null; on: (v: string) => void; max: number; step?: number }) {
  return (
    <label className="block"><span className="block text-xs text-muted">{label}</span>
      <input type="number" inputMode="decimal" min={0} max={max} step={step} value={v ?? ''} onChange={(e) => on(e.target.value)} className="field mt-1" /></label>
  );
}
