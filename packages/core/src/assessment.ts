// The intake and the follow-up reviews a coach fills in about a client: the questions, and when the next review is.
// Answers are stored as { key: value }; the questions can grow without a database change.

export type Kind = 'intake' | 'review' | 'nutrition';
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
    { key: 'pregnant', label: 'Pregnant, or given birth in the last 6 months', type: 'choice', options: ['No', 'Pregnant', 'Gave birth recently', 'Does not apply'], hint: 'Pregnant or recently given birth: check with their doctor or midwife what is allowed.' },
  ] },
  { title: 'Life around training', fields: [
    { key: 'work', label: 'Work and schedule', type: 'text', rows: 2, hint: 'Shifts, travel, kids, busy periods.' },
    { key: 'sleep', label: 'Sleep', type: 'scale', low: 'Bad', high: 'Good' },
    { key: 'stress', label: 'Stress', type: 'scale', low: 'Low', high: 'High' },
    { key: 'food', label: 'Eating and drinking', type: 'text', rows: 2 },
    { key: 'smoking', label: 'Smoking or vaping', type: 'choice', options: ['No', 'Sometimes', 'Every day', 'Stopped'] },
    { key: 'alcohol', label: 'Alcoholic drinks a week', type: 'choice', options: ['None', '1–7', '8–14', '15 or more'] },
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

// The follow-up runs as a conversation: how they are, how training went, recovery, then the body, then the plan.
// Keys of earlier versions (progress, motivation, went_well, hard, pain, retest, goal_status, new_goal, plan) are kept,
// so reviews already filled in still open with all their answers.
export const REVIEW: Section[] = [
  { title: 'How it is going', intro: 'Start with how they are, not with the scale. Let them talk; fill in afterwards.', fields: [
    { key: 'feel', label: 'How do they feel overall?', type: 'scale', low: 'Bad', high: 'Great' },
    { key: 'progress', label: 'Progress towards the goal, in their eyes', type: 'scale', low: 'None', high: 'A lot' },
    { key: 'went_well', label: 'What went well?', type: 'text', rows: 2 },
    { key: 'hard', label: 'What was hard?', type: 'text', rows: 2, hint: 'Time, energy, motivation, technique…' },
  ] },
  { title: 'Training', fields: [
    { key: 'training', label: 'How did the training go?', type: 'text', rows: 2, hint: 'Sessions done, too heavy or too light, favourite and least favourite parts.' },
    { key: 'strength', label: 'Strength', type: 'choice', options: ['Stronger', 'About the same', 'Less strong', 'Not tested'] },
    { key: 'fitness', label: 'Fitness and endurance', type: 'choice', options: ['Better', 'About the same', 'Less', 'Not tested'] },
  ] },
  { title: 'Recovery and energy', intro: 'Low scores here make the recovery advice and the next weeks lighter.', fields: [
    { key: 'recovery', label: 'Recovery between sessions', type: 'scale', low: 'Slow', high: 'Quick' },
    { key: 'energy', label: 'Energy during the day', type: 'scale', low: 'Low', high: 'High' },
    { key: 'sleep', label: 'Sleep', type: 'scale', low: 'Bad', high: 'Good' },
    { key: 'motivation', label: 'Motivation', type: 'scale', low: 'Low', high: 'High' },
  ] },
  { title: 'Body', intro: 'Weight and measurements are one sign among others. Same time of day, same tape, same side.', fields: [
    { key: 'pain', label: 'Pain or complaints now', type: 'text', rows: 2, hint: 'New, better, worse? No diagnoses: refer when it does not go away.' },
    { key: 'retest', label: 'Tests and notes', type: 'text', rows: 2, hint: 'Retests compared with the start values. Log the tests in their progress.' },
  ] },
  { title: 'Next block', fields: [
    { key: 'goal_status', label: 'Goal', type: 'choice', options: ['Same goal', 'Goal adjusted', 'Goal reached: new goal'] },
    { key: 'new_goal', label: 'New or adjusted goal', type: 'text', rows: 2 },
    { key: 'per_week', label: 'Sessions a week in the next block', type: 'choice', options: ['1', '2', '3', '4', '5+'] },
    { key: 'plan', label: 'Plan for the next weeks', type: 'text', hint: 'What changes in the program, sessions, focus. The proposal below adapts their program.' },
  ] },
];

/** Sections that get the weight and measurements next to them. */
export const MEASURE_SECTION: Partial<Record<Kind, string>> = { intake: 'Start values', review: 'Body' };

/**
 * What a review says about recovery, for the recovery advice and the nutrition hints until the next review.
 * Tired: recovery, energy or sleep at 2 or lower. Old reviews without these answers say nothing.
 */
export function reviewSignals(a: Record<string, unknown>): { tired: boolean; reasons: string[] } {
  const low = (k: string) => typeof a[k] === 'number' && (a[k] as number) <= 2;
  const reasons = [low('recovery') && 'slow recovery', low('energy') && 'low energy', low('sleep') && 'bad sleep'].filter((x): x is string => !!x);
  return { tired: reasons.length > 0, reasons };
}

export const NUTRITION: Section[] = [
  { title: 'Goal', intro: 'Advice stays at the level of habits. Medical conditions, allergies with risk, signs of disordered eating or big weight changes: refer to a dietitian or doctor.', fields: [
    { key: 'goal', label: 'What do they want from their eating?', type: 'choice', options: ['More energy', 'Better performance', 'Lose weight', 'Gain muscle', 'Eat healthier', 'Other'] },
    { key: 'change', label: 'In their words: what should change?', type: 'text', rows: 2 },
  ] },
  { title: 'A normal day now', fields: [
    { key: 'day', label: 'What do they eat on a normal day?', type: 'text', rows: 5, hint: 'Breakfast, lunch, dinner, snacks, and when.' },
    { key: 'meals', label: 'Meals a day', type: 'choice', options: ['1–2', '3', '4–5', '6+'] },
    { key: 'drinks', label: 'Drinks', type: 'text', rows: 2, hint: 'Water, coffee, soft drinks, alcohol.' },
    { key: 'training', label: 'Eating around training', type: 'text', rows: 2, hint: 'Before, during, after. Train on an empty stomach?' },
  ] },
  { title: 'Habits', fields: [
    { key: 'cooking', label: 'Time and skill to cook', type: 'scale', low: 'Little', high: 'A lot' },
    { key: 'hunger', label: 'Hunger and energy during the day', type: 'scale', low: 'Low', high: 'Good' },
    { key: 'hard', label: 'Hard moments', type: 'text', rows: 2, hint: 'Evenings, weekends, work, eating out, stress.' },
  ] },
  { title: 'Needs', fields: [
    { key: 'diet', label: 'Diet choices', type: 'text', rows: 1, hint: 'Vegetarian, vegan, halal, no pork…' },
    { key: 'allergies', label: 'Allergies or intolerances', type: 'text', rows: 1 },
    { key: 'refer', label: 'Dietitian or doctor', type: 'choice', options: ['Not needed', 'Advised to go', 'Already followed by one'] },
  ] },
  { title: 'Advice', intro: 'One to three small changes they can keep up beat a full plan they drop after a week.', fields: [
    { key: 'habits', label: 'The changes we agreed', type: 'text', hint: 'For example: protein at breakfast, a bottle of water at work, a snack 1–2 h before training.' },
    { key: 'tips', label: 'Tips, recipes, shopping list', type: 'text', rows: 2 },
    { key: 'followup', label: 'What we check next time', type: 'text', rows: 2 },
  ] },
];

export const FORM: Record<Kind, Section[]> = { intake: INTAKE, review: REVIEW, nutrition: NUTRITION };
export const KIND_LABEL: Record<Kind, string> = { intake: 'Intake', review: 'Follow-up review', nutrition: 'Nutrition talk' };

/**
 * Weeks to the next talk: 4 after the intake (adjust early, while habits form), then every 6 (one training block).
 * A nutrition talk is followed up after 4 weeks: long enough to try the new habits.
 */
export const REVIEW_WEEKS: Record<Kind, number> = { intake: 4, review: 6, nutrition: 4 };
/** The training follow-up (intake, reviews) and the nutrition follow-up run on their own schedules. */
export const track = (k: Kind): 'training' | 'nutrition' => (k === 'nutrition' ? 'nutrition' : 'training');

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
