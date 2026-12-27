// The words for an athlete's sport profile, shared by the profile form, the coach's athlete page and the AI assistant.

import { t } from '@/lib/i18n';

export const SPORTS = [
  ['strength', 'Strength training'], ['running', 'Running'], ['hyrox', 'Hyrox'], ['cycling', 'Cycling'], ['swimming', 'Swimming'],
  ['triathlon', 'Triathlon'], ['team_sport', 'Team sport'], ['boxing', 'Boxing'], ['fitness', 'General fitness'], ['other', 'Other'],
] as const;
export const LEVELS = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']] as const;
export const EQUIPMENT = [
  ['gym', 'Full gym'], ['home', 'Training at home'], ['dumbbells', 'Dumbbells'], ['kettlebell', 'Kettlebell'], ['bands', 'Resistance bands'],
  ['pull_up_bar', 'Pull-up bar'], ['bike', 'Bike or home trainer'], ['pool', 'Swimming pool'], ['track', 'Running track or route'],
] as const;
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const find = (list: readonly (readonly [string, string])[], v: string) => list.find(([k]) => k === v)?.[1] ?? '';
export const sportLabel = (v: string) => t(find(SPORTS, v));
/** All sports of a person, main sport first; older profiles have only `sport`. */
export const sportsLabel = (p: { sport?: string | null; sports?: string[] | null }) => (p.sports?.length ? p.sports : p.sport ? [p.sport] : []).map(sportLabel).filter(Boolean).join(', ');
export const levelLabel = (v: string) => t(find(LEVELS, v));
export const equipmentLabel = (v: string) => t(find(EQUIPMENT, v)) || v;
export const daysLabel = (d: number[]) => [...d].sort().map((x) => t(DAYS[x - 1])).join(', ');

export type SportProfile = {
  sport: string; sports: string[]; level: string; goal: string; training_days: number[]; session_minutes: number | null; equipment: string[]; limitations: string; sex?: string;
};
export const SPORT_COLUMNS = 'sport, sports, level, goal, training_days, session_minutes, equipment, limitations, sex';
