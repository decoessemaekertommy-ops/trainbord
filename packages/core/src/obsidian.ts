// Notes for Obsidian (Markdown with YAML front matter), and the obsidian:// link that creates them.
// Pure functions, so the app can show, download or send the same text.
import { type Target, clock, prescription } from '@trainbord/core/workout';

export type MdExercise = { name: string; target: Target; notes?: string; skipped?: boolean;
  sets?: { reps: number | null; load_kg: number | null; duration_s: number | null; distance_m: number | null; completed: boolean }[] };
export type MdWorkout = { title: string; kind: string; date?: string | null; status?: string; athlete?: string; program?: string; minutes?: number | null;
  notes?: string; programNote?: string; exercises: MdExercise[] };
export type MdProgram = { title: string; description?: string; goal?: string; weeks?: number | null; perWeek?: number;
  workouts: { week: number; day: number | null; title: string; kind: string; minutes?: number | null; notes?: string; items: MdExercise[] }[]; athletes?: string[] };
export type MdAthlete = { name: string; email?: string; since?: string; goals?: string[]; sport?: string; level?: string; goal?: string; days?: string; minutes?: number | null;
  equipment?: string; limitations?: string; programs: { title: string; done: number; total: number; start: string }[];
  upcoming: { date: string; title: string }[]; recent: { date: string; title: string; status: string }[];
  records: { exercise: string; value: string; date: string }[]; checkin?: { week: string; scores: string; note?: string } | null };

const DAYS = ['', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
const yamlStr = (v: string) => (/^[\w .,/()-]*$/u.test(v) && !/^[\d-]/.test(v) && v.trim() === v ? v : JSON.stringify(v));

/** YAML front matter; empty values are left out. */
export function frontmatter(o: Record<string, string | number | string[] | null | undefined>): string {
  const lines = Object.entries(o).flatMap(([k, v]) => {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) return [];
    if (Array.isArray(v)) return [`${k}:`, ...v.map((x) => `  - ${yamlStr(x)}`)];
    return [`${k}: ${typeof v === 'number' ? v : yamlStr(v)}`];
  });
  return `---\n${lines.join('\n')}\n---\n`;
}

/** "3 × 8–10 · 60 kg · RPE 7 · rest 1:30" */
export function targetText(t: Target): string {
  return prescription(t).map((f) => (f.label === 'rest' ? `rest ${f.value}` : f.label === 'of 1RM' ? `${f.value} of 1RM` : f.value)).join(' · ');
}

const setText = (s: NonNullable<MdExercise['sets']>[number]) =>
  [s.load_kg != null && `${String(s.load_kg).replace('.', ',')} kg`, s.reps != null && `${s.reps} reps`, s.duration_s != null && clock(s.duration_s),
    s.distance_m != null && (s.distance_m >= 1000 ? `${Math.round(s.distance_m / 100) / 10} km` : `${s.distance_m} m`)].filter(Boolean).join(' × ');

function exerciseLines(e: MdExercise, i: number): string[] {
  const head = `${i + 1}. **${e.name}**${targetText(e.target) ? ` — ${targetText(e.target)}` : ''}${e.skipped ? ' *(skipped)*' : ''}`;
  const out = [head];
  if (e.notes) out.push(`   - ${e.notes.replace(/\n+/g, ' ')}`);
  const done = (e.sets ?? []).filter((s) => s.completed);
  if (done.length) out.push(`   - Logged: ${done.map(setText).join(', ')}`);
  return out;
}

export function workoutMd(w: MdWorkout): string {
  const fm = frontmatter({ type: 'trainbord-workout', title: w.title, date: w.date?.slice(0, 10), kind: w.kind, status: w.status, athlete: w.athlete, program: w.program,
    minutes: w.minutes ?? undefined, tags: ['trainbord', 'workout'] });
  const meta = [w.athlete && `**Athlete:** ${w.athlete}`, w.program && `**Program:** ${w.program}`, w.date && `**Date:** ${w.date.slice(0, 16).replace('T', ' ')}`,
    w.status && `**Status:** ${w.status}`].filter(Boolean).join('  \n');
  return [fm, `# ${w.title}`, meta, w.programNote && `> ${w.programNote.replace(/\n+/g, '\n> ')}`, '## Exercises',
    w.exercises.flatMap(exerciseLines).join('\n') || '_No exercises._', w.notes && `## Notes\n${w.notes}`].filter(Boolean).join('\n\n') + '\n';
}

export function programMd(p: MdProgram): string {
  const fm = frontmatter({ type: 'trainbord-program', title: p.title, goal: p.goal, weeks: p.weeks ?? undefined, 'sessions-per-week': p.perWeek, athletes: p.athletes, tags: ['trainbord', 'program'] });
  const weeks = [...new Set(p.workouts.map((w) => w.week))].sort((a, b) => a - b);
  const body = weeks.map((wk) => {
    const list = p.workouts.filter((w) => w.week === wk);
    return [`## Week ${wk}`, ...list.map((w) => [`### ${w.day ? DAYS[w.day] + ' · ' : ''}${w.title}${w.minutes ? ` (${w.minutes} min)` : ''}`,
      w.notes ? `> ${w.notes.replace(/\n+/g, '\n> ')}` : '', w.items.flatMap(exerciseLines).join('\n')].filter(Boolean).join('\n\n'))].join('\n\n');
  });
  return [fm, `# ${p.title}`, p.description, ...body].filter(Boolean).join('\n\n') + '\n';
}

export function athleteMd(a: MdAthlete): string {
  const fm = frontmatter({ type: 'trainbord-athlete', name: a.name, sport: a.sport, level: a.level, since: a.since, tags: ['trainbord', 'athlete'] });
  const profile = [a.sport && `- **Sport:** ${a.sport}${a.level ? ` (${a.level})` : ''}`, a.goal && `- **Goal:** ${a.goal}`, a.goals?.length && `- **Goals:** ${a.goals.join(', ')}`,
    a.days && `- **Trains on:** ${a.days}${a.minutes ? `, about ${a.minutes} min` : ''}`, a.equipment && `- **Equipment:** ${a.equipment}`,
    a.limitations && `- **Limitations:** ${a.limitations}`, a.email && `- **Email:** ${a.email}`].filter(Boolean).join('\n');
  const sec = (t: string, lines: string[], empty: string) => `## ${t}\n${lines.length ? lines.join('\n') : `_${empty}_`}`;
  return [fm, `# ${a.name}`, profile && `## Profile\n${profile}`,
    sec('Programs', a.programs.map((p) => `- **${p.title}** — ${p.done}/${p.total} workouts done (start ${p.start})`), 'No program assigned.'),
    sec('Coming up', a.upcoming.map((s) => `- ${s.date} · ${s.title}`), 'Nothing planned.'),
    sec('Recent sessions', a.recent.map((s) => `- ${s.date} · ${s.title} · ${s.status}`), 'No sessions yet.'),
    sec('Strength records', a.records.map((r) => `- ${r.exercise}: ${r.value} (${r.date})`), 'No records yet.'),
    a.checkin ? `## Latest check-in (week of ${a.checkin.week})\n${a.checkin.scores}${a.checkin.note ? `\n\n> ${a.checkin.note}` : ''}` : '',
  ].filter(Boolean).join('\n\n') + '\n';
}

/** A file name Obsidian accepts: no \ / : * ? " < > | # ^ [ ] */
export const noteName = (s: string) => s.replace(/[\\/:*?"<>|#^[\]]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 100) || 'Trainbord';

/** obsidian://new link. Long notes go through the clipboard (the app copies them first), short ones in the link. */
export function obsidianUrl(file: string, content: string, opts: { vault?: string; viaClipboard?: boolean } = {}): string {
  const q = new URLSearchParams();
  if (opts.vault) q.set('vault', opts.vault);
  q.set('file', file);
  if (opts.viaClipboard) q.set('clipboard', 'true'); else q.set('content', content);
  q.set('overwrite', 'true');
  return `obsidian://new?${q.toString().replace(/\+/g, '%20')}`;
}
