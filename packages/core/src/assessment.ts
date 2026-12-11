// The intake and the follow-up reviews a coach fills in about a client: the questions, and when the next review is.
// Answers are stored as { key: value }; the questions can grow without a database change.

export type Kind = 'intake' | 'review';
export type Field =
  | { key: string; label: string; type: 'text'; hint?: string; rows?: number }
  | { key: string; label: string; type: 'choice'; options: string[]; hint?: string }
  | { key: string; label: string; type: 'scale'; low: string; high: string; hint?: string };
export type Section = { title: string; intro?: string; fields: Field[] };

export const INTAKE: Section[] = [
  { title: 'Goal', fields: [
    { key: 'goal', label: 'What do they want to reach?', type: 'text', hint: 'In their words: "run 10 km without stopping", "stronger back", "lose 5 kg".' },
    { key: 'why', label: 'Why now? What makes it important?', type: 'text' },
    { key: 'deadline', label: 'Date or event', type: 'text', rows: 1, hint: 'A race, a holiday, a wedding… or none.' },
    { key: 'measure', label: 'How will we know it worked?', type: 'text', rows: 2, hint: 'Something you can measure or test again.' },
  ] },
  { title: 'Background', fields: [
    { key: 'history', label: 'Sport history', type: 'text', hint: 'Sports, years, earlier coaches or programs.' },
    { key: 'current', label: 'What do they do now in a normal week?', type: 'text', rows: 2 },
    { key: 'level', label: 'Level', type: 'choice', options: ['Beginner', 'Some experience', 'Experienced', 'Competitive'] },
  ] },
  { title: 'Health', intro: 'Write down what they tell you. No diagnoses: pain that does not go away, or a yes on the health check, goes to a doctor or physio.', fields: [
    { key: 'complaints', label: 'Pain or complaints now', type: 'text', hint: 'Where, since when, during which movements.' },
    { key: 'past', label: 'Earlier injuries or operations', type: 'text', rows: 2 },
    { key: 'doctor', label: 'Doctor', type: 'choice', options: ['Nothing to check', 'Check with a doctor first', 'Cleared by a doctor'] },
  ] },
  { title: 'Life around training', fields: [
    { key: 'work', label: 'Work and schedule', type: 'text', rows: 2, hint: 'Shifts, travel, kids, busy periods.' },
    { key: 'sleep', label: 'Sleep', type: 'scale', low: 'Bad', high: 'Good' },
    { key: 'stress', label: 'Stress', type: 'scale', low: 'Low', high: 'High' },
    { key: 'food', label: 'Eating and drinking', type: 'text', rows: 2 },
  ] },
  { title: 'Practical', fields: [
    { key: 'days', label: 'Days and times that work', type: 'text', rows: 1 },
    { key: 'per_week', label: 'Sessions a week', type: 'choice', options: ['1', '2', '3', '4', '5+'] },
    { key: 'length', label: 'Time per session', type: 'choice', options: ['30 min', '45 min', '60 min', '90 min'] },
    { key: 'place', label: 'Where and with what', type: 'text', rows: 1, hint: 'Gym, at home with dumbbells, outside…' },
    { key: 'package', label: 'Package or agreement', type: 'text', rows: 1 },
  ] },
  { title: 'Start values', intro: 'Measurements and tests to compare with at the review. Log the tests in their progress, and note anything else here.', fields: [
    { key: 'start', label: 'Start values and first impressions', type: 'text', hint: 'Weight, waist, push-ups, plank, squat, 5 km… and how they move.' },
  ] },
  { title: 'What we agreed', fields: [
    { key: 'plan', label: 'Plan', type: 'text', hint: 'Program, sessions with you, on their own.' },
    { key: 'focus', label: 'Focus for the first weeks', type: 'text', rows: 2 },
    { key: 'watch', label: 'Watch out for', type: 'text', rows: 2 },
  ] },
];

export const REVIEW: Section[] = [
  { title: 'Looking back', fields: [
    { key: 'progress', label: 'Progress towards the goal', type: 'scale', low: 'None', high: 'A lot' },
    { key: 'motivation', label: 'Motivation', type: 'scale', low: 'Low', high: 'High' },
    { key: 'went_well', label: 'What went well?', type: 'text', rows: 2 },
    { key: 'hard', label: 'What was hard?', type: 'text', rows: 2, hint: 'Time, energy, motivation, technique…' },
  ] },
  { title: 'Body', fields: [
    { key: 'pain', label: 'Pain or complaints now', type: 'text', rows: 2, hint: 'New, better, worse? No diagnoses: refer when it does not go away.' },
    { key: 'retest', label: 'Retest and measurements', type: 'text', hint: 'Compare with the start values. Log the tests in their progress.' },
  ] },
  { title: 'Next block', fields: [
    { key: 'goal_status', label: 'Goal', type: 'choice', options: ['Same goal', 'Goal adjusted', 'Goal reached: new goal'] },
    { key: 'new_goal', label: 'New or adjusted goal', type: 'text', rows: 2 },
    { key: 'plan', label: 'Plan for the next weeks', type: 'text', hint: 'What changes in the program, sessions, focus.' },
  ] },
];

export const FORM: Record<Kind, Section[]> = { intake: INTAKE, review: REVIEW };
export const KIND_LABEL: Record<Kind, string> = { intake: 'Intake', review: 'Follow-up review' };

/** Weeks to the next review: 4 after the intake (adjust early, while habits form), then every 6 (one training block). */
export const REVIEW_WEEKS: Record<Kind, number> = { intake: 4, review: 6 };

export function nextReview(kind: Kind, heldOn: string): string {
  const d = new Date(`${heldOn}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + REVIEW_WEEKS[kind] * 7);
  return d.toISOString().slice(0, 10);
}

/** Review due: the date has come, or is within `soonDays`, and no review session is planned yet. */
export function reviewDue(next: string | null, today: string, plannedReview: boolean, soonDays = 3): boolean {
  if (!next || plannedReview) return false;
  const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + soonDays);
  return next <= d.toISOString().slice(0, 10);
}

/** How many questions have an answer, for "7 of 22 answered". */
export function answered(kind: Kind, a: Record<string, unknown>): { done: number; total: number } {
  const keys = FORM[kind].flatMap((s) => s.fields.map((f) => f.key));
  return { done: keys.filter((k) => a[k] != null && String(a[k]).trim() !== '').length, total: keys.length };
}
