// Homework a coach gives a client between trainings: ready-made starting points, and what a week of it looks like.
export type TaskItem = { name: string; amount: string };
export type Preset = { id: string; title: string; per_week: number; items: TaskItem[] };

/** Names and amounts in the app's own (Dutch) exercise language: they are translated when shown. */
export const PRESETS: Preset[] = [
  { id: 'hips', title: 'Loosen your hips', per_week: 5, items: [
    { name: 'Heupcirkels', amount: '10 per kant' }, { name: 'Heupbuigerstretch in halfknielend', amount: '30 s per kant' }, { name: "World's greatest stretch", amount: '5 per kant' }] },
  { id: 'shoulders', title: 'Loosen your shoulders and upper back', per_week: 5, items: [
    { name: 'Armcirkels', amount: '10 per kant' }, { name: 'Thoracale rotatie op handen en knieën', amount: '8 per kant' }, { name: 'Borst openen tegen de muur', amount: '30 s per kant' }] },
  { id: 'back', title: 'Move your lower back', per_week: 5, items: [
    { name: 'Cat-cow', amount: '10 herhalingen' }, { name: 'Dead bug', amount: '8 per kant' }, { name: "Child's pose", amount: '60 s' }] },
  { id: 'legs', title: 'Stretch your legs', per_week: 4, items: [
    { name: 'Hamstringstretch met voet op verhoging', amount: '30 s per kant' }, { name: 'Quadricepsstretch staand', amount: '30 s per kant' }, { name: 'Kuitstretch tegen de muur', amount: '30 s per kant' }] },
  { id: 'walk', title: 'Walk for 30 minutes', per_week: 3, items: [] },
];

/** Monday of the week a day falls in, as 2026-12-21. */
const monday = (day: string) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

export type TaskWeek = { done: number; goal: number; today: boolean; full: boolean };
/** This week: how often it is done, how often it is asked, and whether today is ticked. */
export function taskWeek(perWeek: number, days: string[], today: string): TaskWeek {
  const from = monday(today), done = new Set(days.filter((d) => d >= from && d <= today)).size;
  return { done, goal: perWeek, today: days.includes(today), full: done >= perWeek };
}
/** Still running today? A task ends when the coach stops it or after its last day. */
export const taskOpen = (t: { until: string | null; ended_at: string | null }, today: string) => !t.ended_at && (!t.until || t.until >= today);
/** Whole days from one date to another, by the calendar: tomorrow is 1. */
export const daysUntil = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5);
