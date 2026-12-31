'use client';
// One week at a glance, to look back on Sunday: what was done of what was planned, where it went better, and what comes next.
// For the athlete themselves, or for their coach with ?c=<link>.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ErrorNote } from '@/components/states';
import { isoDay } from '@/lib/data';
import { dateLocale, useT } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
import { myCoached } from '@/lib/coached';
import { myAthleteId } from '@/lib/nutrition';
import { type Rec, type Totals, type WRow, WORKOUT_COLS, at, hours, nice, recValue, recordsIn, totals, weeksInRow } from '@/lib/overview';
import { type PlanWorkout, suggestedDay, withDates } from '@/lib/program';
import { supabase } from '@/lib/supabase';
import { shiftWeek, thisWeek, weekToReview } from '@/lib/week';

type Item = { key: string; day: string; title: string; state: 'done' | 'planned' | 'missed' };
type Data = { key: string; name: string; now: Totals; prev: Totals; streak: number; recs: Rec[]; days: Item[]; next: Item[] };
type Row = { id: string; title: string; status: string; started_at: string | null; scheduled_at: string | null; plan_workout_id: string | null; assignment_id: string | null; hidden_content: boolean | null };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Week /></Suspense>;
}

function Week() {
  const tx = useT(), q = useSearchParams(), link = q.get('c'), asked = q.get('w') ?? '', now = thisWeek();
  const w = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= now ? shiftWeek(asked, 0) : weekToReview() ?? now, key = `${link ?? 'me'}|${w}`;
  const [d, setD] = useState<Data | null>(null), [failed, setFailed] = useState(''), [again, setAgain] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let athlete: string, name = '';
        if (link) {
          const { data } = await supabase.from('coach_athletes').select('athlete_id, athletes(first_name)').eq('id', link).single();
          if (!data) throw new Error('not found');
          athlete = data.athlete_id; name = data.athletes?.first_name ?? '';
        } else athlete = await myAthleteId();
        const day = (k: string) => new Date(`${k}T00:00`), from = day(w), to = day(shiftWeek(w, 1)), after = day(shiftWeek(w, 2)), before = day(shiftWeek(w, -1)), today = isoDay(new Date());
        const wide = (x: Date, days: number) => new Date(x.getTime() + days * 864e5).toISOString();
        const [wo, pr, year, all, as, coached] = await Promise.all([
          supabase.from('workouts').select(WORKOUT_COLS).eq('athlete_id', athlete).eq('status', 'completed').is('purpose', null).gte('scheduled_at', wide(before, -7)).lt('scheduled_at', wide(to, 7)).limit(100),
          supabase.from('personal_records').select('exercise_name, metric, distance_m, value, achieved_at').eq('athlete_id', athlete).neq('metric', 'max_load').lt('achieved_at', to.toISOString()).order('achieved_at', { ascending: false }).limit(1000),
          supabase.from('workouts').select('started_at, scheduled_at').eq('athlete_id', athlete).eq('status', 'completed').is('purpose', null).gte('scheduled_at', wide(to, -400)).lt('scheduled_at', wide(to, 7)).order('scheduled_at', { ascending: false }).limit(1000),
          supabase.from('workouts').select('id, title, status, started_at, scheduled_at, plan_workout_id, assignment_id, hidden_content').eq('athlete_id', athlete).is('purpose', null).gte('scheduled_at', wide(from, -7)).lt('scheduled_at', after.toISOString()).order('scheduled_at').limit(100),
          link ? { data: [], error: null } : supabase.from('plan_assignments').select('id, plan_id, start_date, days, minutes').eq('athlete_id', athlete).eq('status', 'active'),
          link ? null : myCoached(),
        ]);
        const bad = wo.error ?? pr.error ?? all.error ?? as.error; if (bad) throw bad;
        const rows = wo.data as unknown as WRow[], within = (a: Date, b: Date) => rows.filter((x) => at(x) >= a && at(x) < b);
        const items: Item[] = ((all.data ?? []) as unknown as Row[]).filter((x) => x.scheduled_at).map((x) => {
          const on = isoDay(new Date((x.status === 'completed' ? x.started_at : null) ?? x.scheduled_at!));
          return { key: x.id, day: on, title: x.hidden_content ? tx('Training with your coach') : x.title, state: x.status === 'completed' ? 'done' : x.status === 'skipped' || on < today ? 'missed' : 'planned' };
        });
        // the workouts of their own program that are not in the calendar yet; what a coach keeps closed stays closed
        const mine = (as.data ?? []).filter((a) => !coached?.programs.some((x) => x.id === a.id));
        if (mine.length) {
          const [pw, linked] = await Promise.all([
            supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind, est_minutes, notes').in('plan_id', mine.map((a) => a.plan_id)).limit(1000),
            supabase.from('workouts').select('plan_workout_id, assignment_id').in('assignment_id', mine.map((a) => a.id)).limit(1000),
          ]);
          if (pw.error || linked.error) throw pw.error ?? linked.error;
          for (const a of mine) {
            const has = new Set((linked.data ?? []).filter((l) => l.assignment_id === a.id).map((l) => l.plan_workout_id));
            for (const x of withDates(a, ((pw.data ?? []) as (PlanWorkout & { plan_id: string })[]).filter((p) => p.plan_id === a.plan_id))) {
              const on = isoDay(suggestedDay(a.start_date, x));
              if (!has.has(x.id) && on >= w && on < isoDay(after)) items.push({ key: a.id + x.id, day: on, title: x.title, state: on < today ? 'missed' : 'planned' });
            }
          }
        }
        items.sort((a, b) => a.day.localeCompare(b.day));
        if (live) setD({
          key, name, now: totals(within(from, to)), prev: totals(within(before, from)), streak: weeksInRow((year.data ?? []).map(at).filter((x) => x < to).map(isoDay)),
          recs: recordsIn((pr.data ?? []) as Omit<Rec, 'before'>[], from), days: items.filter((x) => x.day >= w && x.day < isoDay(to)), next: items.filter((x) => x.day >= isoDay(to) && x.state === 'planned'),
        });
      } catch { if (live) setFailed(key); }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tx only changes with the language, and then the page is drawn again
  }, [link, w, key, again]);

  const to = (x: string) => `/app/week?w=${x}${link ? `&c=${link}` : ''}`, data = d?.key === key ? d : null;
  const short = (k: string, weekday = false) => new Date(`${k}T12:00`).toLocaleDateString(dateLocale(), weekday ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' });
  const sunday = isoDay(new Date(new Date(`${w}T12:00`).getTime() + 6 * 864e5));
  const done = data?.days.filter((x) => x.state === 'done').length ?? 0, open = data?.days.filter((x) => x.state === 'planned').length ?? 0, missed = data?.days.filter((x) => x.state === 'missed').length ?? 0, planned = done + open + missed;
  const word = !data ? '' : open ? tx(open === 1 ? 'One more training this week.' : '{n} more trainings this week.', { n: open }) : missed ? (done ? tx('Not everything went as planned. That is fine: next week you simply go on.') : tx('This week did not work out. Start next week with one training, the rest follows.')) : done ? tx('Everything done. Strong week!') : '';
  return (
    <article className="max-w-[860px]">
      <title>{`${tx('Your week at a glance')} · Trainbord`}</title>
      <Link href={link ? `/app/athletes/view?id=${link}` : '/app/progress'} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {link ? data?.name || tx('Client') : tx('Progress')}</Link>
      <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-muted">{link ? tx('Week overview') : tx('Your week at a glance')}{data?.name ? ` · ${data.name}` : ''}</p>
          <h1 className="mt-1 text-[clamp(32px,5vw,52px)]">{short(w)} – {short(sunday)}</h1></div>
        <nav aria-label={tx('Week')} className="flex gap-2 print:hidden">
          <Link href={to(shiftWeek(w, -1))} aria-label={tx('Previous week')} className="btn btn-quiet min-w-11 px-3">‹</Link>
          {w < now && <Link href={to(shiftWeek(w, 1))} aria-label={tx('Next week')} className="btn btn-quiet min-w-11 px-3">›</Link>}
        </nav>
      </header>
      {failed === key && !data ? <div className="mt-8"><ErrorNote message={tx('This week could not be loaded. Check your connection.')} retry={() => { setFailed(''); setAgain((x) => x + 1); }} /></div>
        : !data ? <p className="mt-8 text-muted">{tx('Loading…')}</p> : (<>
          <section className="mt-8 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
              <Big v={planned > done ? tx('{a} of {b}', { a: done, b: planned }) : String(done)} l={tx(done === 1 && planned <= 1 ? 'training' : 'trainings')} />
              {data.now.n > 0 && <Big v={hours(data.now.minutes)} l={tx('hours trained')} />}
              {data.now.kg > 0 && <Big v={data.now.kg >= 1000 ? `${nice(data.now.kg / 1000)} t` : `${Math.round(data.now.kg)} kg`} l={tx('weight moved')} />}
              {data.now.km >= 0.5 && <Big v={`${nice(data.now.km)} km`} l={tx('distance')} />}
              {data.streak > 1 && <Big v={String(data.streak)} l={tx('weeks in a row')} />}
              {data.now.rpe != null && <Big v={nice(data.now.rpe)} l={tx('average effort (RPE)')} />}
            </dl>
            {!link && word && <p className="mt-6 text-lg">{word}</p>}
            {data.prev.n > 0 && <p className="mt-4 border-t border-ground/15 pt-4 text-sm text-ground/70">{tx(data.prev.n === 1 ? 'The week before: 1 training, {h} hours{k}.' : 'The week before: {n} trainings, {h} hours{k}.', { n: data.prev.n, h: hours(data.prev.minutes), k: data.prev.kg > 0 && data.now.kg > 0 ? `, ${nice(data.prev.kg / 1000)} t` : '' })}</p>}
          </section>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <section aria-labelledby="h-did" className="rounded-lg border border-line bg-surface p-5">
              <h2 id="h-did" className="text-[24px]">{tx('This is what you planned and did')}</h2>
              {data.days.length ? <ul className="mt-3 divide-y divide-line">{data.days.map((x) => <li key={x.key} className="flex items-baseline justify-between gap-4 py-2.5"><span className="min-w-0"><span className="block font-semibold">{exText(x.title)}</span><span className="text-sm text-muted first-letter:uppercase">{short(x.day, true)}</span></span><span className={`shrink-0 text-sm ${x.state === 'done' ? 'font-semibold text-turf' : 'text-muted'}`}>{x.state === 'done' ? tx('Done') : x.state === 'planned' ? tx('Planned') : tx('Not done')}</span></li>)}</ul>
                : <p className="mt-3 text-sm text-muted">{tx('Nothing planned or done in this week.')}</p>}
            </section>
            <section aria-labelledby="h-better" className="rounded-lg border border-line bg-surface p-5">
              <h2 id="h-better" className="text-[24px]">{tx('Here you got better')}</h2>
              {data.recs.length ? <ul className="mt-3 divide-y divide-line">{data.recs.map((r) => (
                <li key={`${r.exercise_name}${r.metric}${r.distance_m}`} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate font-semibold">{r.metric === 'fastest_time' ? `${nice(Number(r.distance_m) / 1000)} km` : exName(r.exercise_name)}</span><span className="text-xs text-muted">{tx(r.metric === 'e1rm' ? 'estimated 1RM' : r.metric === 'max_reps' ? 'most reps' : 'fastest')}</span></span>
                  <span className="shrink-0 text-right"><span className="figure block text-xl">{recValue(r, r.value)}</span><span className="text-xs text-muted">{tx('was {v}', { v: recValue(r, r.before!) })}</span></span>
                </li>))}</ul> : <p className="mt-3 text-sm text-muted">{tx('No record this week, and that is normal: you do not break one every week. Coming back is what counts.')}</p>}
            </section>
          </div>
          {isoDay(new Date()) <= isoDay(new Date(new Date(`${sunday}T12:00`).getTime() + 7 * 864e5)) && (data.next.length > 0 || !link) && (
            <section aria-labelledby="h-next" className="mt-4 rounded-lg border border-line bg-surface p-5">
              <h2 id="h-next" className="text-[24px]">{w === now ? tx('Next week') : tx('The week after')}</h2>
              {data.next.length ? <ul className="mt-3 divide-y divide-line">{data.next.map((x) => <li key={x.key} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5"><span className="font-semibold">{exText(x.title)}</span><span className="text-sm text-muted first-letter:uppercase">{short(x.day, true)}</span></li>)}</ul>
                : <p className="mt-3 text-sm text-muted">{tx('Nothing is planned yet.')}</p>}
              {!link && <Link href="/app/calendar" className="btn btn-quiet mt-4">{tx('Open my calendar')}</Link>}
            </section>)}
        </>)}
    </article>
  );
}

const Big = ({ v, l }: { v: string; l: string }) => <div><dd className="figure text-4xl">{v}</dd><dt className="mt-1 text-sm text-ground/70">{l}</dt></div>;
