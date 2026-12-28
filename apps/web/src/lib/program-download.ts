// A program as a PDF file. What goes in is what the database lets this person read: weeks that are not open to them do not come along.
import { phaseBlocks, PHASE_SHORT, type Phase } from '@trainbord/core/phases';
import { byProgramOrder } from '@trainbord/core/progress';
import { fitTime } from '@trainbord/core/session-time';
import { hasOwnStretch, programStretch } from '@trainbord/core/stretching';
import { prescription, type Target } from '@trainbord/core/workout';
import { goalLabel, levelLabel } from '@/lib/data';
import { dateLocale, t as tr } from '@/lib/i18n';
import { exName, exProgram, exText } from '@/lib/i18n/exercises';
import { type PlanWorkout, suggestedDay, withDates } from '@/lib/program';
import { type PdfProgram, type PdfWorkout, programPdf } from '@/lib/program-pdf';
import { supabase } from '@/lib/supabase';

type Row = Target & { position: number; exercise_name: string; notes: string | null; group_label: string | null; rest_s: number | null; duration_s: number | null; sets: number | null; reps_min: number | null; reps_max: number | null };
type W = PlanWorkout & { plan_items: Row[] };
const comma = (v: string) => (dateLocale().startsWith('en') ? v : v.replace(/(\d)\.(\d)/g, '$1,$2'));
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** `assignment`: the program as this person follows it, with their own dates and time per training. */
export async function programFile(plan: string, assignment?: { start_date: string; days?: number[] | null; minutes?: number | null }, minutes?: number | null): Promise<File> {
  const [p, w, lk, ph] = await Promise.all([
    supabase.from('plans').select('title, description, goal, level, sessions_per_week, duration_weeks').eq('id', plan).maybeSingle(),
    supabase.from('plan_workouts').select('id, week, day, position, title, kind, est_minutes, notes, plan_items(position, exercise_name, notes, group_label, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, tempo)').eq('plan_id', plan),
    supabase.rpc('locked_preview', { p_plan: plan }),
    supabase.rpc('plan_phases', { p_plan: plan }),
  ]);
  if (p.error || w.error || !p.data) throw new Error(tr('The program could not be loaded. Check your connection and try again.'));
  const raw = ((w.data ?? []) as unknown as W[]).map((x) => ({ ...x, week: x.week ?? 0 })).sort(byProgramOrder);
  if (!raw.length) throw new Error(tr('There is nothing to download yet: this program has no workouts.'));
  const list = assignment ? withDates(assignment, raw) : raw, time = assignment?.minutes ?? minutes;
  const phases = (ph.data ?? []) as { week: number; phase: number }[], phase = new Map(phases.map((x) => [x.week, x.phase as Phase]));
  const locked = [...new Set(((lk.data ?? []) as { week: number }[]).map((x) => x.week))].filter((n) => !list.some((x) => x.week === n)).sort((a, b) => a - b);

  const workout = (x: (typeof list)[number]): PdfWorkout => {
    const items = fitTime([...x.plan_items].sort((a, b) => a.position - b.position), x, time), names = items.map((i) => i.exercise_name);
    const s = !names.length || /wedstrijd of test|^Wedstrijd/.test(x.title) || hasOwnStretch(names, x.title) ? null : programStretch(names, x.title);
    const day = assignment ? suggestedDay(assignment.start_date, x).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) : x.day ? tr(DAY[x.day - 1]) : '';
    return {
      title: exText(tr(x.title)), meta: [day, x.est_minutes ? `${x.est_minutes} min` : ''].filter(Boolean).join(' · '), note: x.notes ? exText(x.notes) : '',
      write: x.kind === 'strength' || items.some((i) => !!i.reps_min),
      rows: items.map((i) => {
        const f = prescription(i), main = f[0] && !['effort', 'tempo', 'pace', 'rest', 'load', 'of 1RM'].includes(f[0].label) ? f[0] : null, rest = f.find((q) => q.label === 'rest');
        return { mark: i.group_label ?? '', name: exName(i.exercise_name), amount: comma(main?.value ?? ''), rest: rest?.value ?? '', note: i.notes ? exText(i.notes) : '', write: !!i.reps_min,
          extra: f.filter((q) => q !== main && q !== rest).map((q) => (q.label === 'tempo' ? `${tr('tempo')} ${q.value}` : q.label === 'of 1RM' ? `${q.value} 1RM` : comma(q.value))).join(' · ') };
      }),
      lines: s ? [s.before.length ? `${tr('Before')}: ${s.before.map((q) => exName(q.name)).join(', ')}` : '', s.after.length ? `${tr('Stretch after')}: ${s.after.map((q) => exName(q.name)).join(', ')}` : ''].filter(Boolean) : [],
    };
  };
  const title = exText(p.data.title), weeks = [...new Set(list.map((x) => x.week))];
  const doc: PdfProgram = {
    title, who: '',
    meta: [goalLabel(p.data.goal), levelLabel(p.data.level), p.data.sessions_per_week ? tr('{n}× per week', { n: p.data.sessions_per_week }) : '', p.data.duration_weeks ? tr('{n} weeks', { n: p.data.duration_weeks }) : ''].filter(Boolean).join(' · '),
    about: p.data.description ? exProgram(p.data.description).split(/\n\s*\n/) : [],
    phases: phaseBlocks(phases).map((b) => `${tr('Phase {n}', { n: b.phase })} · ${tr(PHASE_SHORT[b.phase])}: ${b.from === b.to ? tr('week {n}', { n: b.from }) : tr('weeks {a} to {b}', { a: b.from, b: b.to })}`),
    notice: locked.length ? tr('This file holds the weeks that are open to you. Weeks {a} to {b} are not open yet.', { a: locked[0], b: locked[locked.length - 1] }) : '',
    weeks: weeks.map((n) => ({ title: n ? tr('Week {a}', { a: n }) : tr('Any week'), sub: phase.has(n) ? tr(PHASE_SHORT[phase.get(n)!]) : '', workouts: list.filter((x) => x.week === n).map(workout) })),
    words: { exercise: tr('Exercise'), amount: tr('Sets × reps'), rest: tr('Rest'), extra: tr('Details'), kg: tr('Load (kg)'), page: tr('Page {a} of {b}', { a: '{a}', b: '{b}' }) },
  };
  const name = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Trainbord';
  return new File([(await programPdf(doc)) as BlobPart], `${name}.pdf`, { type: 'application/pdf' });
}

/** On a phone the share sheet (save, print, send); elsewhere a normal download. False: the browser wants a fresh tap first. */
export async function giveFile(file: File): Promise<boolean> {
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: file.name }); return true; }
    catch (e) { if ((e as Error).name === 'AbortError') return true; if ((e as Error).name === 'NotAllowedError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}
