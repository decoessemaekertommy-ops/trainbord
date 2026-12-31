// A generated gym program in the app: what is already known about the person, and saving it as a program.
import { type Gear, type GymGoal, type GymInput, gymPlan } from '@trainbord/core/strength-plan';
import { PHASE_SHORT, phaseBlocks } from '@trainbord/core/phases';
import { type Did, beginFrom } from '@trainbord/core/begin';
import { SESSION_TIMES } from '@trainbord/core/session-time';
import { t } from '@/lib/i18n';
import { generatorGear } from '@trainbord/core/places';
import { loadPlaces } from './places';
import { supabase } from './supabase';

export type KnownGym = { days: number[]; level: 1 | 2 | 3 | null; minutes: number | null; gear: Gear[] | null; limitations: string; sex: string | null };

/** Training days, level, time and material from the profile. */
export async function knownGym(athlete: string): Promise<KnownGym> {
  const [{ data, error }, places] = await Promise.all([supabase.from('athletes').select('level, training_days, session_minutes, equipment, limitations, sex').eq('id', athlete).maybeSingle(), loadPlaces(athlete).catch(() => [])]);
  if (error || !data) throw new Error(t('The profile could not be loaded. Check your connection and try again.'));
  const eq = data.equipment ?? [], gear = (['gym', 'dumbbells', 'kettlebell', 'bands', 'pull_up_bar'] as const).filter((g) => eq.includes(g));
  const min = data.session_minutes;
  return {
    days: data.training_days ?? [], level: ({ beginner: 1, intermediate: 2, advanced: 3 } as const)[data.level as 'beginner'] ?? null,
    minutes: min ? [...SESSION_TIMES].reverse().find((x) => x <= min) ?? SESSION_TIMES[0] : null,
    gear: places[0] ? generatorGear(places[0].gear) : gear.length ? [...gear] : eq.includes('home') ? [] : null, limitations: data.limitations.trim(), sex: data.sex || null,
  };
}

/** How the next program starts best, from the strength workouts of the last half year. */
export async function knownBegin(athlete: string, today: string) {
  const { data, error } = await supabase.from('workouts').select('scheduled_at, ended_at, pain_level').eq('athlete_id', athlete).eq('kind', 'strength').eq('status', 'completed').gte('scheduled_at', new Date(Date.now() - 183 * 864e5).toISOString()).order('scheduled_at', { ascending: false }).limit(200);
  if (error) throw error;
  return beginFrom((data ?? []).map((w): Did => ({ at: (w.ended_at ?? w.scheduled_at ?? '').slice(0, 10), pain: w.pain_level })).filter((w) => w.at), today);
}

const NAME: Record<GymGoal, string> = {
  fit: 'Fitter worden', cardio: 'Betere conditie', restart: 'Terug opstarten', senior: 'Fit en sterk vanaf 55', fat_loss: 'Afvallen', athletic: 'Athletic build', muscle: 'Spieropbouw', glutes: 'Billen en benen', upper: 'Bovenlichaam', core: 'Sterke core',
  posture: 'Betere houding', strength: 'Sterker worden', power: 'Explosiever worden', jump: 'Hoger springen', speed: 'Sneller worden', speed_jump: 'Sneller en hoger springen', runner: 'Kracht voor lopers', cyclist: 'Kracht voor fietsers', team_sport: 'Kracht voor ploegsport', hyrox: 'Kracht voor Hyrox',
};
const DB_GOAL: Record<GymGoal, string> = {
  fit: 'fat_loss', cardio: 'fat_loss', restart: 'fat_loss', senior: 'strength', fat_loss: 'fat_loss', athletic: 'athletic', muscle: 'muscle', glutes: 'muscle', upper: 'muscle', core: 'core_mobility', posture: 'posture',
  strength: 'strength', power: 'speed', jump: 'speed', speed: 'speed', speed_jump: 'speed', runner: 'strength', cyclist: 'strength', team_sport: 'team_sport', hyrox: 'hyrox',
};
/** Whether a new program takes the place of one with this goal: full gym programs do; a short core or posture program can stay next to it. */
export const replaces = (goal: GymGoal, old: string) => ['fat_loss', 'muscle', 'athletic', 'strength', 'speed', 'team_sport', 'hyrox'].includes(old) || old === DB_GOAL[goal];
const PHASE_NL: Record<string, string> = { Stabilisation: 'stabilisatie', 'Strength endurance': 'krachtuithouding', Hypertrophy: 'spieropbouw', 'Maximal strength': 'maximale kracht', Power: 'explosieve kracht' };

export const gymTitle = (o: GymInput, who = '') => `${NAME[o.goal]} op maat: ${o.weeks} weken${who ? ` (${who})` : ''}`;

/** Where the next cycle of a program is made: the same kind of generator, with the same goal. A program from the catalogue goes back to the catalogue. */
export function nextCycle(title: string, goal: string): string {
  const own = (Object.keys(NAME) as GymGoal[]).find((g) => title.startsWith(`${NAME[g]} op maat`));
  if (own) return `/app/generator?m=program&goal=${own}`;
  if (!/op maat|^Start to swim/.test(title)) return '/app/programs';
  const m = /^Lopen en kracht/.test(title) ? 'combo' : /^Mobiliteit/.test(title) ? 'mobility' : /^Fietsen/.test(title) ? 'bike' : /^(Zwemmen|Start to swim)/.test(title) ? 'swim' : { hyrox: 'hyroxplan', triathlon: 'tri', running: 'run' }[goal];
  return m ? `/app/generator?m=${m}` : '/app/programs';
}

/** Saves the program (all of it or nothing) and returns its id. The content is Dutch, as in every program; the app translates it.
 *  own: someone's own program is kept in the version of an hour; the app fits it to the time they have, which they can change later. */
export async function saveGymPlan(o: GymInput, title: string, own: boolean, risk = false, race = ''): Promise<string> {
  const p = gymPlan(own ? { ...o, minutes: 60 } : o);
  const blocks = phaseBlocks(p.weeks.map((w) => ({ week: w.week, phase: w.phase })));
  const description = [
    risk ? 'Let op: volgens de berekening is dit doel met dit schema niet haalbaar. Je probeert het op eigen risico. Voel je pijn of blijf je moe? Doe dan een stap terug.' : '',
    'Krachtschema op maat, opgebouwd in fases. Binnen een fase blijven de oefeningen gelijk, zodat je ziet dat je vooruitgaat. De laatste week voor een nieuwe fase is lichter.',
    `Opbouw\n${blocks.map((b) => `Week ${b.from === b.to ? b.from : `${b.from}–${b.to}`}: ${PHASE_NL[PHASE_SHORT[b.phase]]}`).join('\n')}`,
    o.begin === 'on' && p.weeks[0].light ? 'Dit programma volgt op een vorig programma. Daarom is alleen de eerste week rustig, om te herstellen.' : '',
    p.weeks.at(-1)!.test ? 'De laatste week is een testweek: weinig sets, en één zware set van 3 tot 5 herhalingen voor squat, bench press en deadlift. Zo zie je hoeveel sterker je geworden bent.' : '',
    o.goal === 'speed' || o.goal === 'speed_jump' ? 'Je sprint altijd uitgerust, vooraan in de training. Tussen twee dagen met sprints of sprongen zit minstens 48 uur. Je hebt een rechte, vlakke plek nodig, zoals een veld, een piste of een zaal.' : '',
    race ? `Wedstrijd op ${race.split('-').reverse().map(Number).join('-')}.` : '',
    'RPE zegt hoe zwaar een set voelt: bij 8 kan je nog 2 herhalingen meer doen. Haal je overal het hoogste aantal herhalingen? Neem dan iets meer gewicht.',
    'Pijn die blijft of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.',
  ].filter(Boolean).join('\n\n');
  const { data, error } = await supabase.rpc('create_program', { p: {
    title, description, goal: DB_GOAL[o.goal], kind: 'strength', level: [1, 3, 4][o.level - 1], weeks: p.weeks.length, per_week: o.days.length,
    workouts: p.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w.week, day: s.day, title: s.title, minutes: s.minutes, phase: w.phase, notes: w.test ? 'Testweek.' : w.light ? 'Lichtere week.' : '', items: s.items }))),
  } as never });
  if (error || !data) throw new Error(t('The program could not be saved. Check your connection and try again.'));
  return data as string;
}
