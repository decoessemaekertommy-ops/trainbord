'use client';
// On a client's page: their intake and follow-up reviews, when the next review is, and the buttons to start or plan one.
import { KIND_LABEL, type Kind, REVIEW_WEEKS, answered, track } from '@trainbord/core/assessment';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PlanReview } from '@/components/plan-review';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';

type Row = { id: string; kind: Kind; held_on: string; next_review: string | null; answers: Record<string, unknown> };
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function Assessments({ link, athleteId, name }: { link: string; athleteId: string; name: string }) {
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

  return (
    <section aria-labelledby="h-assess">
      <h2 id="h-assess" className="text-[28px]">Intake, reviews and nutrition</h2>
      <p className="mt-1 text-sm text-muted">Only you see these. First review {REVIEW_WEEKS.intake} weeks after the intake, then every {REVIEW_WEEKS.review} weeks.</p>
      {!intake ? (
        <div className="mt-3 rounded-lg border border-line bg-surface p-4">
          <p className="font-semibold">No intake yet</p>
          <p className="mt-1 text-sm text-muted">Goal, background, health, life around training and what you agree. About 30 minutes, together with {name}.</p>
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <Link href={`/app/athletes/assess?id=${link}&kind=intake`} className="btn btn-primary">Fill in the intake</Link>
            <PlanReview athleteId={athleteId} name={name} date={today} kind="intake" />
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-lg border border-line bg-surface p-4">
          {next && <p className={late ? 'font-semibold text-danger' : 'font-semibold'}>Next review {late ? 'was due' : ''} {day(next)}</p>}
          <div className="mt-3 flex flex-wrap items-end gap-4">
            <Link href={`/app/athletes/assess?id=${link}&kind=review`} className="btn btn-primary">New review</Link>
            {next && <PlanReview athleteId={athleteId} name={name} date={next < today ? today : next} />}
          </div>
        </div>
      )}
      <div className="mt-3 rounded-lg border border-line bg-surface p-4">
        <p className="font-semibold">Nutrition</p>
        <p className="mt-1 text-sm text-muted">{food
          ? <>Last talk {day(food.held_on)}{foodNext ? <>. Check {foodNext < today ? <b className="text-danger">was due {day(foodNext)}</b> : `on ${day(foodNext)}`}.</> : '.'}</>
          : 'Eating habits, a normal day, needs, and one to three small changes. About 30 minutes.'}</p>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <Link href={`/app/athletes/assess?id=${link}&kind=nutrition`} className="btn btn-quiet">{food ? 'New nutrition talk' : 'Nutrition talk'}</Link>
          <PlanReview athleteId={athleteId} name={name} date={foodNext && foodNext > today ? foodNext : today} kind="nutrition" />
        </div>
      </div>
      {rows.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
          {rows.map((r) => {
            const a = answered(r.kind, r.answers);
            const line = String(r.kind === 'intake' ? r.answers.goal ?? '' : r.kind === 'nutrition' ? r.answers.habits ?? r.answers.change ?? '' : r.answers.plan ?? r.answers.went_well ?? '');
            return (
              <li key={r.id}>
                <Link href={`/app/athletes/assess?id=${link}&a=${r.id}`} className="block px-4 py-3 hover:bg-raised">
                  <span className="font-semibold">{KIND_LABEL[r.kind]}</span> <span className="text-sm text-muted">· {day(r.held_on)} · {a.done}/{a.total} answered</span>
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
