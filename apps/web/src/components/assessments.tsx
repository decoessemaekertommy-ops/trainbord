'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// On a client's page: their intake and follow-up reviews, when the next review is, and the buttons to start or plan one.
import { KIND_LABEL, type Kind, REVIEW_WEEKS, answered, track } from '@trainbord/core/assessment';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PlanReview } from '@/components/plan-review';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';

type Row = { id: string; kind: Kind; held_on: string; next_review: string | null; answers: Record<string, unknown> };
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

export function Assessments({ link, athleteId, name }: { link: string; athleteId: string; name: string }) {
  const tx = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [today] = useState(() => isoDay(new Date()));
  useEffect(() => {
    let live = true;
    supabase.from('coach_assessments').select('id, kind, held_on, next_review, answers').eq('athlete_id', athleteId).order('held_on', { ascending: false })
      .then(({ data }) => { if (live) setRows((data ?? []) as Row[]); });
    return () => { live = false; };
  }, [athleteId]);
  if (!rows) return null;
  const intake = rows.find((r) => r.kind === 'intake');
  const next = rows.find((r) => track(r.kind) === 'training')?.next_review ?? null;
  const late = next && next < today;
  const food = rows.find((r) => r.kind === 'nutrition');
  const foodNext = food?.next_review ?? null;
  const screen = rows.find((r) => r.kind === 'screening');

  return (
    <section aria-labelledby="h-assess">
      <h2 id="h-assess" className="text-[28px]">{tx('Intake, reviews and nutrition')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('Only you see these. First review')}{' '}{REVIEW_WEEKS.intake} {tx('weeks after the intake, then every')}{' '}{REVIEW_WEEKS.review} {tx('weeks.')}</p>
      {!intake ? (
        <div className="mt-3 rounded-lg border border-line bg-surface p-4">
          <p className="font-semibold">{tx('No intake yet')}</p>
          <p className="mt-1 text-sm text-muted">{tx('Goal, background, health, life around training and what you agree. About 30 minutes, together with')}{' '}{name}.</p>
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <Link href={`/app/athletes/assess?id=${link}&kind=intake`} className="btn btn-primary">{tx('Fill in the intake')}</Link>
            <PlanReview athleteId={athleteId} name={name} date={today} kind="intake" />
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-lg border border-line bg-surface p-4">
          {next && <p className={late ? 'font-semibold text-danger' : 'font-semibold'}>{tx('Next review')}{' '}{late ? tx('was due') : ''} {day(next)}</p>}
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <Link href={`/app/athletes/assess?id=${link}&kind=review`} className="btn btn-primary">{tx('New review')}</Link>
            {next && <PlanReview athleteId={athleteId} name={name} date={next < today ? today : next} />}
          </div>
        </div>
      )}
      <div className="mt-3 rounded-lg border border-line bg-surface p-4">
        <p className="font-semibold">{tx('Nutrition')}</p>
        <p className="mt-1 text-sm text-muted">{food
          ? <>{tx('Last talk')}{' '}{day(food.held_on)}{foodNext ? <>{tx('. Check')}{' '}{foodNext < today ? <b className="text-danger">{tx('was due')}{' '}{day(foodNext)}</b> : `on ${day(foodNext)}`}.</> : '.'}</>
          : tx('Eating habits, a normal day, needs, and one to three small changes. About 30 minutes.')}</p>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <Link href={`/app/athletes/assess?id=${link}&kind=nutrition`} className="btn btn-quiet">{food ? tx('New nutrition talk') : tx('Nutrition talk')}</Link>
          <PlanReview athleteId={athleteId} name={name} date={foodNext && foodNext > today ? foodNext : today} kind="nutrition" />
        </div>
      </div>
      <div className="mt-3 rounded-lg border border-line bg-surface p-4">
        <p className="font-semibold">{tx('Posture and movement screening')}</p>
        <p className="mt-1 text-sm text-muted">{screen
          ? <>{tx('Last screening')}{' '}{day(screen.held_on)}{screen.next_review ? <>{tx('. Retest')}{' '}{screen.next_review < today ? <b className="text-danger">{tx('was due')}{' '}{day(screen.next_review)}</b> : tr('on {d}', { d: day(screen.next_review) })}.</> : '.'}</>
          : tx('Posture from three sides, overhead and single-leg squat, and mobility tests, with the compensations to tick. About 20 minutes.')}</p>
        <div className="mt-3"><Link href={`/app/athletes/assess?id=${link}&kind=screening`} className="btn btn-quiet">{screen ? tx('New screening') : tx('Start the screening')}</Link></div>
      </div>
      {rows.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
          {rows.map((r) => {
            const a = answered(r.kind, r.answers);
            const line = String(r.kind === 'intake' ? r.answers.goal ?? '' : r.kind === 'nutrition' ? r.answers.habits ?? r.answers.change ?? '' : r.kind === 'screening' ? r.answers.stands_out ?? r.answers.focus ?? '' : r.answers.plan ?? r.answers.went_well ?? '');
            return (
              <li key={r.id}>
                <Link href={`/app/athletes/assess?id=${link}&a=${r.id}`} className="block px-4 py-3 hover:bg-raised">
                  <span className="font-semibold">{tx(KIND_LABEL[r.kind])}</span> <span className="text-sm text-muted">· {day(r.held_on)} · {a.done}/{a.total} {tx('answered')}</span>
                  {line && <span className="block truncate text-sm">{line}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
