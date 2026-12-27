'use client';
import { t as tr, useT } from '@/lib/i18n';
import { GOAL_PHOTO, Photo } from '@/components/photo';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { GOALS, LEVELS, type Kind, goalLabel, kindBar, kinds, levelLabel } from '@/lib/data';
import { useCompanies } from '@/lib/company';
import { exProgram } from '@/lib/i18n/exercises';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type Plan = { id: string; title: string; description: string; kind: Kind; goal: string; level: number | null; sessions_per_week: number; duration_weeks: number | null; plan_workouts: { count: number }[]; plan_assignments: { status: string }[]; owner_id?: string; company_id?: string | null };
type SortablePlan = { title: string; goal: string; level: number | null; sessions_per_week: number };
// goal in the order of the goal filter, then level from beginner to expert, then distance or name, then how often a week;
// programs without a goal or level last
export const GOAL_ORDER = Object.fromEntries(GOALS.map(([g], i) => [g, i]));
const base = (t: string) => t.replace(/\s*\(.*\)\s*$/, '');
export function byLevel(a: SortablePlan, b: SortablePlan) {
  return (GOAL_ORDER[a.goal] ?? 99) - (GOAL_ORDER[b.goal] ?? 99) || (a.level ?? 9) - (b.level ?? 9)
    || base(a.title).localeCompare(base(b.title), 'nl', { numeric: true }) || a.sessions_per_week - b.sessions_per_week;
}
export const PER_WEEK = [[1, '1×'], [2, '2×'], [3, '3×'], [4, '4×'], [5, '5× or more']] as const;
export const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** The coach's programs: create one, find one. `embedded`: inside the Library (no page title). */
export function ProgramsView({ embedded = false }: { embedded?: boolean }) {
  const tx = useT();
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [me, setMe] = useState('');
  const { current } = useCompanies();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [q, setQ] = useState('');
  const [per, setPer] = useState(0);
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState(0);
  const shown = useMemo(() => (plans ?? []).filter((p) => {
    if (per && (per === 5 ? p.sessions_per_week < 5 : p.sessions_per_week !== per)) return false;
    if (goal && p.goal !== goal) return false;
    if (level && p.level !== level) return false;
    const hay = words(`${tr(p.title)} ${p.title} ${p.description} ${exProgram(p.description)} ${goalLabel(p.goal)}`);
    return words(q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
  }).sort(byLevel), [plans, q, per, goal, level]);

  useEffect(() => {
    (async () => {
      // your own programs, and the ones colleagues shared with the company you work in now
      if (current === undefined) return;   // still loading the companies
      const me = await userId(), co = current?.company_id ?? null;
      const { data, error } = await supabase.from('plans')
        .select('id, title, description, kind, goal, level, sessions_per_week, duration_weeks, owner_id, company_id, plan_workouts(count), plan_assignments(status)')
        .or(co ? `owner_id.eq.${me},company_id.eq.${co}` : `owner_id.eq.${me}`).is('archived_at', null).order('updated_at', { ascending: false });
      setMe(me);
      if (error) setError(tr('Your programs could not be loaded. Reload the page to try again.'));
      setPlans((data as Plan[] | null) ?? []);
    })();
  }, [current]);

  async function create(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title) return setError(tx('Give the program a name.'));
    const weeks = Number(form.get('weeks')) || null;
    setPending(true);
    const { data, error } = await supabase.from('plans')
      .insert({ title, kind: form.get('kind') as Kind, duration_weeks: weeks }).select('id').single();
    setPending(false);
    if (error || !data) return setError(tx('The program could not be created. Try again.'));
    router.push(`/app/programs/edit?id=${data.id}`);
  }

  return (
    <>
      {!embedded && <title>{tx('Programs · Trainbord')}</title>}
      {!embedded && <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Programs')}</h1>}
      <p className={`${embedded ? '' : 'mt-2 '}max-w-[60ch] text-muted`}>{tx('Build a program once, by week and day, and assign it to as many athletes as you like.')}</p>

      <form action={create} className="mt-8 grid gap-3 rounded-lg border border-line bg-surface p-5 sm:grid-cols-[2fr_1fr_110px_auto] sm:items-end">
        <label><span className="mb-1.5 block text-sm">{tx('Program name')}</span><input name="title" required maxLength={120} placeholder={tx('e.g. Half marathon + strength, 12 weeks')} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Type')}</span>
          <select name="kind" className="field">{kinds.map((k) => <option key={k.v} value={k.v}>{tx(k.l)}</option>)}</select>
        </label>
        <label><span className="mb-1.5 block text-sm">{tx('Weeks')}</span><input name="weeks" type="number" min={1} max={104} defaultValue={8} className="field" /></label>
        <SubmitButton className="btn btn-primary" busy={pending}>{pending ? tx('Creating…') : tx('Create program')}</SubmitButton>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {!plans ? <p className="mt-8 text-muted">{tx('Loading programs…')}</p> : !plans.length ? (
        <p className="mt-8 text-muted">{tx('No programs yet. Create your first one above.')}</p>
      ) : (
        <>
        <div className="mt-10 space-y-3">
          <label className="block max-w-md">
            <span className="sr-only">{tx('Search programs')}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search programs, e.g. marathon, thuis, kracht')} className="field" />
          </label>
          <Chips label={tx('Sessions per week')} value={per} set={setPer} options={[[0, tx('Any')], ...PER_WEEK]} />
          <Chips label={tx('Goal')} value={goal} set={setGoal} options={[['', tx('Any')], ...GOALS]} />
          <Chips label={tx('Level')} value={level} set={setLevel} options={[[0, tx('Any')], ...LEVELS]} />
        </div>
        {GOAL_PHOTO[goal] && (
          <div className="mt-6 aspect-[2/1] max-h-80 w-full overflow-hidden rounded-lg bg-raised sm:aspect-[3/1]">
            <Photo name={GOAL_PHOTO[goal].name} alt={tx(GOAL_PHOTO[goal].alt)} position={GOAL_PHOTO[goal].position} sizes="(min-width: 1024px) 900px, 100vw" />
          </div>
        )}
        <p className="mt-4 text-sm text-muted" aria-live="polite">{shown.length} {tx('of')}{' '}{plans.length} {tx('programs')}</p>
        {!shown.length && <p className="mt-4">{tx('No program matches.')}{' '}<button className="underline underline-offset-4" onClick={() => { setQ(''); setPer(0); setGoal(''); }}>{tx('Clear the filters')}</button></p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {shown.map((p) => {
            const active = p.plan_assignments.filter((a) => a.status === 'active').length;
            const n = p.plan_workouts[0]?.count ?? 0;
            return (
              <li key={p.id}>
                <Link href={`/app/programs/edit?id=${p.id}`} className="flex gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-muted">
                  <span className={`w-1 shrink-0 rounded-full ${kindBar[p.kind]}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{tx(p.title)}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {[me && p.owner_id !== me ? tx('From a colleague') : p.company_id ? tx('Shared with your team') : '', goalLabel(p.goal), levelLabel(p.level), p.sessions_per_week > 0 && tr('{n}× per week', { n: p.sessions_per_week }), p.duration_weeks && tr('{n} weeks', { n: p.duration_weeks }), !p.sessions_per_week && tr(n === 1 ? tx('{n} workout') : tx('{n} workouts'), { n }), tr(active === 1 ? tx('{n} athlete') : tx('{n} athletes'), { n: active })].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        </>
      )}
    </>
  );
}

export function Chips<T extends string | number>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <div role="group" aria-label={tr(label)} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-36 text-sm text-muted max-sm:w-full">{tr(label)}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => set(v)}
          className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tr(l)}</button>
      ))}
    </div>
  );
}
