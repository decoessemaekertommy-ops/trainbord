// Saving a generated program (cycling, swimming, mobility, running with strength). The content is Dutch, as in every program; the app translates it.
import type { MadePlan } from '@trainbord/core/plan-kit';
import { t } from '@/lib/i18n';
import { supabase } from './supabase';

export type MadeInfo = { title: string; description: string[]; goal: string; kind: 'conditioning' | 'mobility' | 'hybrid'; level: number };
const nl = (iso: string) => iso.split('-').reverse().map(Number).join('-');

/** All of it or nothing; gives the id back. */
export async function saveMadePlan(p: MadePlan, info: MadeInfo, who: string, race: { date: string; start: string } | null, risk: boolean): Promise<string> {
  const description = [
    risk ? 'Let op: volgens de berekening is dit doel met dit schema niet haalbaar. Je probeert het op eigen risico. Voel je pijn of blijf je moe? Doe dan een stap terug.' : '',
    ...info.description, race ? `Wedstrijd op ${nl(race.date)}. Start het schema op maandag ${nl(race.start)}.` : '', 'Pijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.',
  ].filter(Boolean).join('\n\n');
  const { data, error } = await supabase.rpc('create_program', { p: {
    title: `${info.title}${who ? ` (${who})` : ''}`, description, goal: info.goal, kind: info.kind, level: info.level, weeks: p.weeks.length, per_week: Math.max(...p.weeks.map((w) => w.sessions.length)),
    workouts: p.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w.week, day: s.day, title: s.title, kind: s.kind, minutes: s.minutes, items: s.items,
      notes: s.race && race ? `Wedstrijd op ${nl(race.date)}.` : w.light ? 'Lichtere week.' : (w.phase === 'taper' || w.phase === 'race') && !s.race ? 'Afbouwen voor de wedstrijd.' : '' }))),
  } as never });
  if (error || !data) throw new Error(t('The program could not be saved. Check your connection and try again.'));
  return data as string;
}
