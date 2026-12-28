// A generated Hyrox program in the app: saving it as a program.
import type { HyroxPlan, HyroxPlanInput } from '@trainbord/core/hyrox-plan';
import { t } from '@/lib/i18n';
import { supabase } from './supabase';

export const hyroxTitle = (o: HyroxPlanInput, who = '') => `Hyrox op maat: ${o.weeks} weken${who ? ` (${who})` : ''}`;
const CLASS_NL: Record<HyroxPlanInput['cls'], string> = { women: 'vrouwen Open', men: 'mannen Open', women_pro: 'vrouwen Pro', men_pro: 'mannen Pro', mixed: 'duo gemengd', women_duo: 'duo vrouwen', men_duo: 'duo mannen' };

/** Saves the program (all of it or nothing) and returns its id. The content is Dutch, as in every program; the app translates it. */
export async function saveHyroxPlan(o: HyroxPlanInput, p: HyroxPlan, title: string, race: { date: string; start: string } | null, risk: boolean): Promise<string> {
  const nl = (iso: string) => iso.split('-').reverse().map(Number).join('-');
  const description = [
    risk ? 'Let op: volgens de berekening is dit doel met dit schema niet haalbaar. Je probeert het op eigen risico. Voel je pijn of blijf je moe? Doe dan een stap terug.' : '',
    'Hyrox-schema op maat: lopen, kracht en de acht stations. Eerst een basis, dan steeds meer zoals in de wedstrijd. Elke vierde week is lichter en op het einde bouw je af.',
    `Gewichten: ${CLASS_NL[o.cls]}.`,
    race ? `Wedstrijd op ${nl(race.date)}. Start het schema op maandag ${nl(race.start)}.` : '',
    'Pijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.',
  ].filter(Boolean).join('\n\n');
  const { data, error } = await supabase.rpc('create_program', { p: {
    title, description, goal: 'hyrox', kind: 'hybrid', level: [2, 3, 4][o.level - 1], weeks: p.weeks.length, per_week: o.days.length,
    workouts: p.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w.week, day: s.day, title: s.title, kind: s.kind === 'race' ? 'hybrid' : s.kind, minutes: s.minutes, items: s.items,
      notes: s.kind === 'race' ? (race ? `Wedstrijd op ${nl(race.date)}.` : '') : w.light ? 'Lichtere week.' : w.phase === 'taper' || w.phase === 'race' ? 'Afbouwen voor de wedstrijd.' : '' }))),
  } as never });
  if (error || !data) throw new Error(t('The program could not be saved. Check your connection and try again.'));
  return data as string;
}
