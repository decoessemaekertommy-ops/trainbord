// A generated triathlon program in the app: saving it as a program.
import { type TriGoal, type TriInput, type TriKind, type TriPlan, distText, mss } from '@trainbord/core/triathlon';
import { t } from '@/lib/i18n';
import { supabase } from './supabase';

const NAME: Record<TriGoal, string> = { sprint: 'Sprinttriatlon', quarter: 'Kwarttriatlon', olympic: 'Olympische triatlon', half: 'Halve triatlon', full: 'Hele triatlon' };
const KIND: Record<TriKind, string> = { swim: 'other', bike: 'other', run: 'run', brick: 'hybrid', strength: 'strength', race: 'hybrid' };
const WATT: Record<string, string> = { easy: 'Rustig', steady: 'Stevig', race: 'Wedstrijdtempo', hard: 'Hard', sharp: 'Heel hard' };
export const triTitle = (o: TriInput, who = '') => `${NAME[o.goal]} op maat: ${o.weeks} weken${who ? ` (${who})` : ''}`;

/** Saves the program (all of it or nothing) and returns its id. The content is Dutch, as in every program; the app translates it. */
export async function saveTriPlan(o: TriInput, p: TriPlan, title: string, race: { date: string; start: string } | null, risk: boolean): Promise<string> {
  const nl = (iso: string) => iso.split('-').reverse().map(Number).join('-');
  const zones = [...p.bikeZones.filter((z) => z.watt).map((z) => `${WATT[z.k]} fietsen: ${z.watt![0]}–${z.watt![1]} watt`), p.css && `Zwemtempo dat je lang volhoudt: ${mss(p.css)} per 100 m`].filter(Boolean);
  const description = [
    risk ? 'Let op: volgens de berekening is dit doel met dit schema niet haalbaar. Je probeert het op eigen risico. Voel je pijn of blijf je moe? Doe dan een stap terug.' : '',
    `Triatlonschema op maat: zwemmen, fietsen, lopen en fietsen met meteen lopen. ${distText(o.goal)}`,
    'Het volume stijgt met hoogstens 10 à 15% per week en elke vierde week is lichter. Ongeveer 80% van de tijd train je rustig. Op het einde bouw je af, zodat je uitgerust aan de start staat.',
    race ? `Wedstrijd op ${nl(race.date)}. Start het schema op maandag ${nl(race.start)}.` : '',
    zones.length ? `Zones\n${zones.join('\n')}` : '',
    'Zwem nooit alleen in open water. Draag altijd een helm op de fiets.',
    'Pijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.',
  ].filter(Boolean).join('\n\n');
  const { data, error } = await supabase.rpc('create_program', { p: {
    title, description, goal: 'triathlon', kind: 'hybrid', level: [2, 3, 4][o.level - 1], weeks: p.weeks.length, per_week: Math.max(...p.weeks.map((w) => w.sessions.length)),
    workouts: p.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w.week, day: s.day, title: s.title, kind: KIND[s.kind], minutes: s.minutes, items: s.items,
      notes: s.kind === 'race' ? (race ? `Wedstrijd op ${nl(race.date)}.` : '') : w.light ? 'Lichtere week.' : w.phase === 'taper' || w.phase === 'race' ? 'Afbouwen voor de wedstrijd.' : '' }))),
  } as never });
  if (error || !data) throw new Error(t('The program could not be saved. Check your connection and try again.'));
  return data as string;
}
