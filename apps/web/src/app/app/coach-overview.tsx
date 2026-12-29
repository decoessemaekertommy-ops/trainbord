'use client';
import { WeekReport } from '@/components/week-report';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { exName, exText } from '@/lib/i18n/exercises';
// The coach's home: who needs attention this week (at most 5: low readiness today, behind on their program,
// no training for a week, pain reported, very hard sessions in a row, program almost done), with a short summary of all athletes above it. With many athletes the list stays short.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { weekStart } from '@trainbord/core';
import { type FeedbackFlags, daysLeft, feedbackFlags } from '@trainbord/core/feedback';
import { type WatchDay, watchReadiness } from '@trainbord/core/recovery';
import { type DropOff, dropOff } from '@trainbord/core/dropoff';
import { reviewDue } from '@trainbord/core/assessment';
import { isoDay, myAthletes } from '@/lib/data';
import { hm } from '@/lib/health';
import { type Linked, programStatus, withDates } from '@/lib/program';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import { leaveDraft } from '@/components/thread';
import { LightenNext, ShiftProgram } from '@/components/coach-actions';

type Row = {
  link: string; name: string; athlete: string;
  assign: { id: string; start_date: string } | null;
  week: { done: number; skipped: number; rpe: number | null; pain: number; prs: string[] };   // the last 7 days
  days: { day: string; score: number | null }[];            // oldest first, 7 days ending today
  program: { title: string; done: number; behind: number; total: number; left: number | null } | null;
  fb: FeedbackFlags;
  screenYes: boolean;
  videos: number;   // technique videos waiting for feedback
  review: 'none' | 'due' | null;   // no intake yet, or a follow-up review due and not planned
  food: boolean;   // the nutrition check agreed at the last nutrition talk is due and not planned
  pass: string | null;   // a pass almost used up or ending   // health check with a yes and no doctor's OK yet
  checkIn: boolean;
  drop?: DropOff | null;   // trains clearly less than this person used to
  away?: string | null;   // on a break until this day
  last: string | null;                                       // iso time of the last completed session
  watch: { sleep_minutes: number | null; resting_hr: number | null; hrv_ms: number | null } | null;   // newest day from the watch
};

const LOW = 45;

function lastDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(isoDay(d)); }
  return out;
}

function ago(iso: string | null): string {
  if (!iso) return tr('No sessions yet');
  const days = Math.floor((new Date(isoDay(new Date())).getTime() - new Date(isoDay(new Date(iso))).getTime()) / 864e5);
  return days <= 0 ? tr('Trained today') : days === 1 ? tr('Trained yesterday') : tr('Trained {n} days ago', { n: days });
}

const tone = (s: number | null) => (s == null ? 'bg-line' : s >= 70 ? 'bg-turf' : s >= LOW ? 'bg-lane' : 'bg-danger');

export function CoachOverview() {
  const tx = useT();
  const [rows, setRows] = useState<Row[] | null>(() => readCache<Row[]>('coach-overview'));

  const [v, setV] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      const athletes = await myAthletes();
      if (!athletes.length) { if (live) setRows([]); return; }
      const ids = athletes.map((a) => a.athlete);
      const days = lastDays(7);
      const [ready, assigns, checks, sessions, watch, screens, vids, passes] = await Promise.all([
        // readiness comes from the watch: 5 weeks of days, so each athlete is compared with their own normal
        supabase.from('health_daily').select('athlete_id, day, sleep_minutes, resting_hr, hrv_ms').in('athlete_id', ids).gte('day', isoDay(new Date(Date.now() - 35 * 864e5))).order('day', { ascending: false }).limit(5000),
        supabase.from('plan_assignments').select('id, athlete_id, plan_id, start_date, days, plans(title, duration_weeks)').in('athlete_id', ids).eq('status', 'active').order('start_date', { ascending: false }),
        supabase.from('check_ins').select('coach_athlete_id').in('coach_athlete_id', athletes.map((a) => a.link)).eq('week_start', weekStart(new Date())).not('submitted_at', 'is', null),
        supabase.from('workouts').select('athlete_id, scheduled_at, ended_at, rpe, feeling, pain_area, pain_level').in('athlete_id', ids).eq('status', 'completed').gte('scheduled_at', new Date(Date.now() - 400 * 864e5).toISOString()).order('scheduled_at', { ascending: false }).limit(1000),
        supabase.from('health_daily').select('athlete_id, day, sleep_minutes, resting_hr, hrv_ms').in('athlete_id', ids).gte('day', days[5]).order('day', { ascending: false }),
        supabase.from('health_screenings').select('athlete_id').in('athlete_id', ids).eq('any_yes', true).eq('doctor_ok', false),
        supabase.from('workout_videos').select('athlete_id').in('athlete_id', ids).eq('coach_comment', ''),
        supabase.from('session_passes').select('athlete_id, kind, total, used, valid_until, created_at').in('athlete_id', ids).order('created_at', { ascending: false }),
      ]);
      const since = new Date(Date.now() - 7 * 864e5).toISOString();
      const [skips, prs, assess, talks, breaks] = await Promise.all([
        supabase.from('workouts').select('athlete_id').in('athlete_id', ids).eq('status', 'skipped').gte('scheduled_at', since),
        supabase.from('personal_records').select('athlete_id, exercise_name').in('athlete_id', ids).gte('achieved_at', since),
        supabase.from('coach_assessments').select('athlete_id, kind, next_review, held_on').in('athlete_id', ids).order('held_on', { ascending: false }),
        supabase.from('workouts').select('athlete_id, purpose').in('athlete_id', ids).not('purpose', 'is', null).eq('status', 'planned').gte('scheduled_at', new Date(Date.now() - 864e5).toISOString()),
        supabase.from('athlete_pauses').select('athlete_id, back_on').in('athlete_id', ids).is('ended_at', null).gt('back_on', isoDay(new Date())),
      ]);
      const todayKey = isoDay(new Date());
      const as = assigns.data ?? [];
      const [pws, linked] = as.length ? await Promise.all([
        supabase.from('plan_workouts').select('id, plan_id, week, day, position, title, kind').in('plan_id', as.map((a) => a.plan_id)).then((r) => r.data ?? []),
        supabase.from('workouts').select('id, plan_workout_id, status, scheduled_at, assignment_id').in('assignment_id', as.map((a) => a.id)).then((r) => r.data ?? []),
      ]) : [[], []];

      const checked = new Set((checks.data ?? []).map((c) => c.coach_athlete_id));
      const out: Row[] = athletes.map((a) => {
        const mine = (ready.data ?? []).filter((r) => r.athlete_id === a.athlete) as (WatchDay & { athlete_id: string })[];
        const current = as.find((x) => x.athlete_id === a.athlete);   // newest active program
        let program: Row['program'] = null;
        if (current) {
          const st = programStatus(current.start_date, withDates(current, pws.filter((p) => p.plan_id === current.plan_id).map((p) => ({ id: p.id, week: p.week ?? 1, day: p.day, position: p.position, title: p.title, kind: p.kind }))),
            linked.filter((l) => l.assignment_id === current.id) as Linked[], new Date());
          const weeks = current.plans?.duration_weeks;
          program = { title: exText(current.plans?.title ?? 'Program'), ...st, left: weeks ? daysLeft(current.start_date, weeks) : null };
        }
        const done = (sessions.data ?? []).filter((s) => s.athlete_id === a.athlete);
        const last = done[0];
        const fb = feedbackFlags(done.slice(0, 20).map((s) => ({ rpe: s.rpe == null ? null : Number(s.rpe), feeling: s.feeling, pain_area: s.pain_area, pain_level: s.pain_level, at: s.ended_at ?? s.scheduled_at ?? '' })));
        const wk = done.filter((s) => (s.ended_at ?? s.scheduled_at ?? '') >= since);
        const rpes = wk.map((s) => s.rpe).filter((x) => x != null).map(Number);
        const away = (breaks.data ?? []).find((x) => x.athlete_id === a.athlete)?.back_on ?? null;
        return {
          away, link: a.link, name: a.name, athlete: a.athlete, assign: current ? { id: current.id, start_date: current.start_date } : null,
          week: {
            done: wk.length, skipped: (skips.data ?? []).filter((x) => x.athlete_id === a.athlete).length,
            rpe: rpes.length ? Math.round((rpes.reduce((x, y) => x + y, 0) / rpes.length) * 10) / 10 : null,
            pain: wk.filter((s) => (s.pain_level ?? 0) > 0).length,
            prs: [...new Set((prs.data ?? []).filter((x) => x.athlete_id === a.athlete).map((x) => x.exercise_name))],
          },
          days: days.map((d) => ({ day: d, score: watchReadiness(mine.find((m) => m.day === d) ?? null, mine)?.score ?? null })),
          review: (() => {
            const latest = (assess.data ?? []).find((x) => x.athlete_id === a.athlete && (x.kind === 'intake' || x.kind === 'review'));
            const planned = (talks.data ?? []).some((x) => x.athlete_id === a.athlete && x.purpose !== 'nutrition');
            if (!latest) return planned ? null : 'none';
            return reviewDue(latest.next_review, todayKey, planned) ? 'due' : null;
          })(),
          food: (() => {
            const last = (assess.data ?? []).find((x) => x.athlete_id === a.athlete && x.kind === 'nutrition');
            return !!last && reviewDue(last.next_review, todayKey, (talks.data ?? []).some((x) => x.athlete_id === a.athlete && x.purpose === 'nutrition'));
          })(),
          program, fb, screenYes: (screens.data ?? []).some((x) => x.athlete_id === a.athlete), videos: (vids.data ?? []).filter((x) => x.athlete_id === a.athlete).length, pass: passFlag((passes.data ?? []).filter((x) => x.athlete_id === a.athlete)), checkIn: checked.has(a.link), drop: dropOff(done.map((x) => x.ended_at ?? x.scheduled_at).filter(Boolean).map((x) => isoDay(new Date(x!))), todayKey), last: last ? (last.ended_at ?? last.scheduled_at) : null,
          watch: (watch.data ?? []).find((h) => h.athlete_id === a.athlete) ?? null,
        };
      });
      out.sort((x, y) => attention(y) - attention(x) || x.name.localeCompare(y.name));
      writeCache('coach-overview', out);
      if (live) setRows(out);
    })();
    return () => { live = false; };
  }, [v]);

  if (rows && !rows.length) return null;

  const need = (rows ?? []).filter((r) => flagsOf(r).length > 0);
  const shown = need.slice(0, 5);
  const lowToday = (rows ?? []).filter((r) => { const t = r.days[r.days.length - 1].score; return t != null && t < LOW; }).length;
  return (
    <section className="mt-12" aria-labelledby="h-attention">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="h-attention" className="text-[28px]">{tx('Needs attention')}</h2>
        <Link href="/app/athletes" className="text-sm font-semibold underline underline-offset-4">{tx('All athletes')}</Link>
      </div>
      {rows && (
        <dl className="mt-3 grid grid-cols-3 gap-3">
          {[[rows.length, tr(rows.length === 1 ? 'athlete' : 'athletes')], [`${rows.filter((r) => r.checkIn).length}/${rows.length}`, tr('check-ins in this week')], [lowToday, tr('low readiness today')]].map(([n, l]) => (
            <div key={l as string} className="rounded-lg border border-line bg-surface p-3"><dt className="sr-only">{l}</dt><dd><span className="figure block text-2xl">{n}</span><span className="text-xs text-muted">{l}</span></dd></div>
          ))}
        </dl>
      )}
      {msg && <p role="status" className="mt-3 text-sm text-turf">{msg}</p>}
      {!rows ? <p className="mt-4 text-muted">{tx('Loading athletes…')}</p> : !shown.length ? (
        <p className="mt-4 rounded-lg border border-line bg-surface p-4">{tx('Everyone is on track: no pain reported, nobody with low readiness, behind on their program or without training this week.')}</p>
      ) : (
        <>
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
          {shown.map((r) => {
            const flags = flagsOf(r);
            const today = r.days[r.days.length - 1].score;
            return (
              <li key={r.link} className="grid gap-3 p-4 sm:grid-cols-[minmax(140px,1.2fr)_auto_1.4fr_auto_auto] sm:items-center sm:gap-6">
                <div>
                  <Link href={`/app/athletes/view?id=${r.link}`} className="font-semibold underline-offset-4 hover:underline">{r.name}</Link>
                  {flags.length > 0 && <p className="text-sm font-semibold text-danger">{flags.join(', ')}</p>}
                  {r.food && !r.review && (
                    <Link href={`/app/athletes/assess?id=${r.link}&kind=nutrition`} className="mt-1 inline-block text-sm underline underline-offset-4">{tx('Start the nutrition talk')}</Link>
                  )}
                  {r.review && (
                    <Link href={`/app/athletes/assess?id=${r.link}&kind=${r.review === 'none' ? 'intake' : 'review'}`} className="mt-1 inline-block text-sm underline underline-offset-4">
                      {r.review === 'none' ? tx('Fill in the intake') : tx('Start the review')}
                    </Link>
                  )}
                  {r.drop && (
                    <Link href={`/app/messages?c=${r.link}`} onClick={() => leaveDraft(dropWord(r))} className="mt-1 inline-block text-sm underline underline-offset-4">{tx('Write to {n}', { n: r.name.split(' ')[0] })}</Link>
                  )}
                  {(r.fb.pain || r.fb.lighterWeek || r.fb.lowFeeling >= 2 || (r.program?.behind ?? 0) > 0) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      {(r.fb.pain || r.fb.lighterWeek || r.fb.lowFeeling >= 2) && (
                        <LightenNext athleteId={r.athlete} name={r.name.split(' ')[0]} className="text-sm underline underline-offset-4" onDone={(m) => { setMsg(m); setV((x) => x + 1); }} />
                      )}
                      {(r.program?.behind ?? 0) > 0 && r.assign && <ShiftProgram assignmentId={r.assign.id} startDate={r.assign.start_date} onDone={() => setV((x) => x + 1)} />}
                    </div>
                  )}
                  {r.watch && (
                    <p className="text-xs text-muted" title={tx('From the athlete\'s watch')}>
                      {[r.watch.sleep_minutes && tx('Sleep {a}', { a: hm(r.watch.sleep_minutes) }), r.watch.resting_hr && `RHR ${r.watch.resting_hr}`, r.watch.hrv_ms && `HRV ${r.watch.hrv_ms} ms`].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1" aria-label={tr('Readiness last 7 days: {a}', { a: r.days.map((d) => d.score ?? '–').join(', ') })}>
                  {r.days.map((d, i) => (
                    <span key={d.day} title={`${new Date(`${d.day}T12:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric' })}: ${d.score ?? tx('no check')}`}
                      className={`block rounded-full ${tone(d.score)} ${i === r.days.length - 1 ? 'size-4' : 'size-3'}`} />
                  ))}
                  <span className="figure ml-2 w-8 text-sm">{today ?? '–'}</span>
                </div>
                <div className="min-w-0 text-sm">
                  {r.program ? (
                    <>
                      <p className="truncate">{tx(r.program.title)}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                          <span className="block h-full rounded-full bg-ember" style={{ width: `${r.program.total ? (r.program.done / r.program.total) * 100 : 0}%` }} />
                        </span>
                        <span className="text-muted">{r.program.done}/{r.program.total}</span>
                      </div>
                    </>
                  ) : <p className="text-muted">{tx('No program')}</p>}
                </div>
                <p className="text-sm">{r.checkIn ? <span className="text-turf">{tx('Check-in in')}</span> : <span className="text-muted">{tx('No check-in yet')}</span>}</p>
                <p className="text-sm text-muted">{ago(r.last)}</p>
              </li>
            );
          })}
        </ul>
        {need.length > shown.length && <p className="mt-2 text-sm text-muted">{tx('And')}{' '}{need.length - shown.length} {tx('more: see')}{' '}<Link href="/app/athletes" className="underline underline-offset-4">{tx('all athletes')}</Link>.</p>}
        </>
      )}
      {rows && <WeekReport rows={rows.map((r) => ({ link: r.link, name: r.name, done: r.week.done, prs: r.week.prs.map(exName), pain: r.week.pain && r.fb.pain ? { area: r.fb.pain.area, level: r.fb.pain.level } : null, quiet: r.week.done === 0 && !!r.last, away: r.away ? new Date(`${r.away}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }) : null }))} />}
      {rows && <WeekTable rows={rows} />}
    </section>
  );
}

/** A first version of the message; the coach reads it, changes it and sends it. */
const dropWord = (r: Row) => (r.drop?.kind === 'stopped'
  ? tr('Hi {n}, I have not seen you train for a while. Is everything all right? If it is about time or motivation, tell me, then we make your plan a bit lighter so it fits your week again.', { n: r.name.split(' ')[0] })
  : tr('Hi {n}, I see you train a bit less lately. That happens! Shall we look together at what fits your week right now?', { n: r.name.split(' ')[0] }));

/** Days since the last completed session, or null when there is none. */
const idleDays = (r: Row) => (r.last ? Math.floor((Date.now() - new Date(r.last).getTime()) / 864e5) : null);

const endsSoon = (left: number | null) => (left == null || left < 0 || left > 7 ? null : left === 0 ? tr('Program ends today: plan what comes next')
  : left === 1 ? tr('Program ends tomorrow: plan what comes next') : tr('Program ends in {n} days: plan what comes next', { n: left }));

/** Why this athlete needs a look this week; empty when all is well. */
function flagsOf(r: Row): string[] {
  const today = r.days[r.days.length - 1].score, idle = idleDays(r);
  return [
    today != null && today < LOW && tr('Low readiness today'),
    !r.away && r.program && r.program.behind > 0 && (r.program.behind === 1 ? tr('1 workout behind') : tr('{n} workouts behind', { n: r.program.behind })),
    !r.away && r.drop && (r.drop.kind === 'stopped' ? tr('Dropping out? Usually {a}× in two weeks, now none', { a: r.drop.usual }) : tr('Dropping out? Usually {a}× in two weeks, now {b}×', { a: r.drop.usual, b: r.drop.recent })),
    !r.away && !r.drop && idle != null && idle >= 7 && tr('No training for {a} days', { a: idle }),
    r.screenYes && tr('Health check: a yes, no doctor’s OK yet'),
    r.review === 'due' && tr('Follow-up review due: plan it'),
    r.review === 'none' && tr('No intake yet'),
    r.food && tr('Nutrition check due'),
    r.videos > 0 && tr(r.videos === 1 ? '{n} technique video to watch' : '{n} technique videos to watch', { n: r.videos }),
    r.pass,
    r.fb.pain && tr('Pain: {a} {b}/10', { a: r.fb.pain.area.toLowerCase(), b: r.fb.pain.level }),
    r.fb.lighterWeek && tr('Very hard {n}× in a row: plan a lighter week?', { n: r.fb.hardStreak }),
    r.fb.lowFeeling >= 2 && tr('Felt bad {n}× this week', { n: r.fb.lowFeeling }),
    r.program && endsSoon(r.program.left),
  ].filter(Boolean) as string[];
}

/** Higher means look at this athlete first. */
function attention(r: Row): number {
  if (r.away) return r.fb.pain ? 3 : 0;   // on a break: nothing to chase
  const today = r.days[r.days.length - 1].score, idle = idleDays(r) ?? 0;
  const pain = r.fb.pain ? (r.fb.pain.level >= 5 ? 5 : 3) : 0;
  const ending = r.program?.left != null && r.program.left >= 0 && r.program.left <= 7 ? 1 : 0;
  return pain + (r.screenYes ? 3 : 0) + (r.videos ? 1.5 : 0) + (r.pass ? 1 : 0) + (today != null && today < LOW ? 4 : 0) + Math.min(3, r.program?.behind ?? 0) + (r.drop ? (r.drop.kind === 'stopped' ? 4.5 : 3) : idle >= 7 ? 2 : 0) + (r.fb.lighterWeek ? 2 : 0)
    + (r.fb.lowFeeling >= 2 ? 1 : 0) + ending + (r.checkIn ? 0 : 0.5) + (r.review === 'due' ? 1 : r.review === 'none' ? 0.5 : 0);
}

/** The newest pass per kind: almost used up (1 left), used up, or ending within 14 days. */
function passFlag(list: { kind: string; total: number; used: number; valid_until: string | null }[]): string | null {
  const today = isoDay(new Date()), soon = isoDay(new Date(Date.now() + 14 * 864e5));
  const seen = new Set<string>();
  for (const p of list) {
    if (seen.has(p.kind)) continue;
    seen.add(p.kind);
    const left = p.total - p.used, label = p.kind === 'group' ? tr('class pass') : p.kind === 'pt' ? tr('PT pass') : tr('pass');
    if (p.valid_until && p.valid_until < today) continue;
    if (left === 0) return tr('{p} used up', { p: label[0].toUpperCase() + label.slice(1) });
    if (left === 1) return tr('1 session left on the {p}', { p: label });
    if (p.valid_until && p.valid_until <= soon) return tr('{p} ends {d} with {n} left', { p: label[0].toUpperCase() + label.slice(1), d: new Date(`${p.valid_until}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }), n: left });
  }
  return null;
}

/** Every athlete's last 7 days in one table: sessions done and skipped, how hard, pain, new records, behind. */
function WeekTable({ rows }: { rows: Row[] }) {
  const tx = useT();
  const list = [...rows].sort((x, y) => x.name.localeCompare(y.name));
  return (
    <div className="mt-10">
      <h3 className="text-xl">{tx('Last 7 days')}</h3>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-normal">{tx('Athlete')}</th>
              <th className="px-3 py-2 text-right font-normal">{tx('Done')}</th>
              <th className="px-3 py-2 text-right font-normal">{tx('Skipped')}</th>
              <th className="px-3 py-2 text-right font-normal">{tx('Avg RPE')}</th>
              <th className="px-3 py-2 text-right font-normal">{tx('Pain')}</th>
              <th className="px-3 py-2 font-normal">{tx('New records')}</th>
              <th className="px-3 py-2 text-right font-normal">{tx('Behind')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((r) => (
              <tr key={r.link}>
                <td className="px-4 py-2.5"><Link href={`/app/athletes/view?id=${r.link}`} className="font-semibold underline-offset-4 hover:underline">{r.name}</Link></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{r.week.done}</td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${r.week.skipped ? '' : 'text-muted'}`}>{r.week.skipped}</td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${(r.week.rpe ?? 0) >= 9 ? 'font-semibold text-danger' : ''}`}>{r.week.rpe ?? '–'}</td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${r.week.pain ? 'font-semibold text-danger' : 'text-muted'}`}>{r.week.pain ? `${r.week.pain}×` : '–'}</td>
                <td className="max-w-[220px] truncate px-3 py-2.5" title={r.week.prs.join(', ')}>{r.week.prs.length ? r.week.prs.join(', ') : <span className="text-muted">–</span>}</td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${r.program?.behind ? 'font-semibold' : 'text-muted'}`}>{r.program ? r.program.behind : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
