'use client';
import { workingCompany } from './company';
import type { Database } from '@trainbord/db';
import { t } from './i18n';
import { supabase, userId } from './supabase';

export type Kind = Database['public']['Enums']['workout_kind'];
export const kinds: { v: Kind; l: string }[] = [
  { v: 'strength', l: 'Strength' }, { v: 'run', l: 'Run' }, { v: 'hybrid', l: 'Hybrid' },
  { v: 'conditioning', l: 'Conditioning' }, { v: 'mobility', l: 'Mobility' }, { v: 'other', l: 'Other' },
];
export const kindBar: Record<Kind, string> = {
  strength: 'bg-ember', run: 'bg-lane', hybrid: 'bg-turf', conditioning: 'bg-ember', mobility: 'bg-turf', other: 'bg-muted',
};
export const kindBorder: Record<Kind, string> = {
  strength: 'border-ember', run: 'border-lane', hybrid: 'border-turf', conditioning: 'border-ember', mobility: 'border-turf', other: 'border-muted',
};

export type AthleteOption = { link: string; athlete: string; name: string };

/** The coach's active athletes, for pickers. */
/** The coach's clients; in more than one company, those of the company they work in now. */
export async function myAthletes(): Promise<AthleteOption[]> {
  const [me, co] = await Promise.all([userId(), workingCompany()]);
  let q = supabase
    .from('coach_athletes')
    .select('id, athlete_id, athletes(first_name, last_name)')
    .eq('coach_id', me)
    .in('status', ['active', 'paused']);
  if (co) q = q.eq('company_id', co);
  const { data } = await q.order('created_at');
  return (data ?? []).map((r) => ({
    link: r.id,
    athlete: r.athlete_id,
    name: r.athletes ? `${r.athletes.first_name} ${r.athletes.last_name}`.trim() : t('Athlete'),
  }));
}

export const fullName = (a: { first_name: string; last_name: string } | null) => (a ? `${a.first_name} ${a.last_name}`.trim() : t('Athlete'));

/** Local date as YYYY-MM-DD (not UTC). */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Phone number as wa.me wants it (digits, country code; Belgian 0… → 32…). '' when unusable. */
export function waNumber(t: string) {
  let d = t.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '32' + d.slice(1);
  return d.length >= 9 ? d : '';
}

/** How a session is given. Duo and group sessions have one row per participant with a shared group_id. */
export type Format = 'pt' | 'duo' | 'group' | 'jumpless' | 'spinning' | 'swissjump' | 'boxing';
/** Sessions the coach plans. The athlete's own training (program workouts, home workouts) has format 'self'. */
export const formats: { v: Format; l: string; short: string }[] = [
  { v: 'pt', l: 'Personal training', short: 'PT' },
  { v: 'duo', l: 'Duo training', short: 'Duo' },
  { v: 'group', l: 'Group training', short: 'Group' },
  { v: 'spinning', l: 'Spinning', short: 'Spinning' },
  { v: 'swissjump', l: 'Swiss Jump', short: 'Swiss Jump' },
  { v: 'boxing', l: 'Boxing', short: 'Boxing' },
  { v: 'jumpless', l: 'Jumpless', short: 'Jumpless' },
];
export const formatLabel = (f: string) => (f === 'self' ? t('Own training') : formats.find((x) => x.v === f)?.l ?? t('Personal training'));

/** Group classes a coach publishes and athletes book themselves. */
export type ClassFormat = 'group' | 'spinning' | 'swissjump' | 'boxing';
export const classFormats: { v: ClassFormat; l: string }[] = [
  { v: 'group', l: 'Group training' }, { v: 'spinning', l: 'Spinning' }, { v: 'swissjump', l: 'Swiss Jump' }, { v: 'boxing', l: 'Boxing' },
];
export const classTitle = (c: { format: string; title: string }) => c.title.trim() || (classFormats.find((f) => f.v === c.format)?.l ?? t('Group training'));

/** What a program is for, for search and filters on Programs. */
export const GOALS = [
  ['strength', 'Strength'], ['muscle', 'Muscle'], ['athletic', 'Athletic build'], ['running', 'Running'], ['hyrox', 'Hyrox'],
  ['fat_loss', 'Fat loss & fitness'], ['posture', 'Posture'], ['core_mobility', 'Core & mobility'], ['team_sport', 'Team sport'], ['swimming', 'Swimming'], ['cycling', 'Cycling'],
  ['triathlon', 'Triathlon'],
  ['speed', 'Speed & jumping'], ['stretching', 'Stretching & flexibility'], ['boxing', 'Boxing'],
] as const;
export const goalLabel = (g: string) => t(GOALS.find(([k]) => k === g)?.[1] ?? '');

/** Program level, from beginner to expert; lists are sorted on it. */
export const LEVELS = [[1, 'Beginner'], [2, 'Novice'], [3, 'Intermediate'], [4, 'Advanced'], [5, 'Expert']] as const;
export const levelLabel = (l: number | null | undefined) => t(LEVELS.find(([k]) => k === l)?.[1] ?? '');
