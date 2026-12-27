// A generated running program in the app: what is already known about the runner, and saving it as a program.
import { type RunGoal, type RunInput, type RunPlan, ZONE_NAME, estimateMaxHr, raceTime } from '@trainbord/core/running';
import { t } from '@/lib/i18n';
import { supabase } from './supabase';

export type Known = { days: number[]; level: 1 | 2 | 3 | null; hrRest: number | null; hrMax: number | null; race: { m: number; s: number; on: string } | null; sex: string | null };

const TEST: Record<string, (v: number) => { m: number; s: number }> = { run_5k: (v) => ({ m: 5000, s: v }), run_10k: (v) => ({ m: 10000, s: v }), cooper: (v) => ({ m: v, s: 720 }) };

/** Training days, resting heart rate, an estimated maximum and the latest running test, from the profile. */
export async function knownRunner(athlete: string): Promise<Known> {
  const [a, b, r] = await Promise.all([
    supabase.from('athletes').select('birth_date, sex, level, training_days').eq('id', athlete).maybeSingle(),
    supabase.from('body_metrics').select('resting_hr').eq('athlete_id', athlete).not('resting_hr', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('test_results').select('test, value, measured_on').eq('athlete_id', athlete).in('test', Object.keys(TEST)).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (a.error || !a.data) throw new Error(t('The profile could not be loaded. Check your connection and try again.'));
  const born = a.data.birth_date ? new Date(a.data.birth_date) : null;
  const age = born ? Math.floor((Date.now() - born.getTime()) / (365.25 * 864e5)) : null;
  const level = ({ beginner: 1, intermediate: 2, advanced: 3 } as const)[a.data.level as 'beginner'] ?? null;
  return {
    days: a.data.training_days ?? [], level, sex: a.data.sex || null, hrRest: b.data?.resting_hr ?? null,
    hrMax: age && age > 9 && age < 100 ? estimateMaxHr(age, a.data.sex, level !== 1 && level !== null) : null,
    race: r.data ? { ...TEST[r.data.test](Number(r.data.value)), on: r.data.measured_on } : null,
  };
}

const NAME: Record<RunGoal, string> = { start: 'Start to run', '5k': '5 km', '10k': '10 km', half: 'Halve marathon', marathon: 'Marathon', base: 'Uithouding opbouwen' };
const ZONE_NL: Record<string, string> = { recovery: 'Herstel', lsd: 'Lange trage duur (LSD)', ext: 'Extensieve duur', int: 'Intensieve duur', tempo: 'Tempo-interval', resist: 'Weerstand' };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const clock = mmss;
export { ZONE_NAME };

export const planTitle = (o: RunInput, p: RunPlan, who = '') => `${NAME[o.goal]}${p.target ? ` onder ${raceTime(p.target.s)}` : ''} op maat: ${p.weeks.length} weken${who ? ` (${who})` : ''}`;

/** Saves the program (all of it or nothing) and returns its id. The content is Dutch, as in every program; the app translates it. */
export async function saveRunPlan(o: RunInput, p: RunPlan, title: string, race: { date: string; start: string } | null = null, risk = false): Promise<string> {
  const nl = (iso: string) => iso.split('-').reverse().map(Number).join('-');
  const zones = p.zones.filter((z) => z.hr || z.pace).map((z) => `${ZONE_NL[z.k]}: ${[z.hr && (z.hr[0] == null ? `hartslag onder ${z.hr[1]}` : `hartslag ${z.hr[0]}–${z.hr[1]}`), z.pace && `${mmss(z.pace[0])}–${mmss(z.pace[1])} per km`].filter(Boolean).join(', ')}`);
  const description = [
    risk ? 'Let op: volgens de berekening is dit doel met dit schema niet haalbaar. Je probeert het op eigen risico. Voel je pijn of blijf je moe? Doe dan een stap terug.' : '',
    o.goal === 'start' ? 'Van wandelen naar 5 km lopen, stap voor stap. Laat minstens 1 dag rust tussen twee trainingen en loop zo rustig dat je kan blijven praten.'
      : `Loopschema op maat. Het volume stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. De meeste kilometers zijn rustig.${p.weeks.some((w) => w.phase === 'race') ? ' Op het einde is er een tapering: minder lopen, zodat je uitgerust aan de start staat.' : ''}`,
    race ? `Wedstrijd op ${nl(race.date)}. Start het schema op maandag ${nl(race.start)}.` : '',
    p.target ? `Tijdsdoel: onder ${raceTime(p.target.s)}, dat is ${mmss(p.target.pace)} per km.` : '',
    zones.length ? `Zones\n${zones.join('\n')}` : '',
    'Pijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.',
  ].filter(Boolean).join('\n\n');
  const { data, error } = await supabase.rpc('create_program', { p: {
    title, description, goal: 'running', kind: 'run', level: o.goal === 'start' ? 1 : [2, 3, 4][o.level - 1], weeks: p.weeks.length, per_week: Math.max(...p.weeks.map((w) => w.sessions.length)),
    workouts: p.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w.week, day: s.day, title: s.title, minutes: s.minutes, notes: s.kind === 'race' ? (race ? `Wedstrijd op ${nl(race.date)}.` : '') : w.phase === 'light' ? 'Lichtere week.' : w.phase !== 'build' ? 'Tapering: minder lopen, zodat je uitgerust start.' : '', items: s.items }))),
  } as never });
  if (error || !data) throw new Error(t('The program could not be saved. Check your connection and try again.'));
  return data as string;
}
