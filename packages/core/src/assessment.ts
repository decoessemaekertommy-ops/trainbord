// The intake and the follow-up reviews a coach fills in about a client: the questions, and when the next review is.
// Answers are stored as { key: value }; the questions can grow without a database change.

export type Kind = 'intake' | 'review' | 'nutrition' | 'screening';
export type Field =
  | { key: string; label: string; type: 'text'; hint?: string; rows?: number }
  | { key: string; label: string; type: 'choice'; options: string[]; hint?: string }
  | { key: string; label: string; type: 'scale'; low: string; high: string; hint?: string }
  // several can apply: stored as one string, the picked options joined by CHECK_SEP
  | { key: string; label: string; type: 'checks'; options: string[]; hint?: string };
export const CHECK_SEP = '|';
/** Is the client an athlete, from the intake answer; null when not answered. */
/** The client's answer on photos for the screening, from the intake: true, false, or null when not asked. */
export const photosAgreed = (v: unknown): boolean | null => (v === 'Agreed' ? true : v === 'Not agreed' ? false : null);
export const isSporter = (v: unknown): boolean | null => (typeof v === 'string' && v ? v.startsWith('Yes') : null);
export const checked = (v: unknown): string[] => (typeof v === 'string' && v ? v.split(CHECK_SEP) : []);
export type Section = { title: string; intro?: string; fields: Field[] };

export const INTAKE: Section[] = [
  { title: 'Goal', fields: [
    { key: 'goal', label: 'What do they want to reach?', type: 'text', hint: 'In their words: "run 10 km without stopping", "stronger back", "lose 5 kg".' },
    { key: 'why', label: 'Why now? What makes it important?', type: 'text' },
    { key: 'deadline', label: 'Date or event', type: 'text', rows: 1, hint: 'A race, a holiday, a wedding… or none.' },
    { key: 'measure', label: 'How will we know it worked?', type: 'text', rows: 2, hint: 'Something you can measure or test again.' },
    { key: 'motivation', label: 'How big is their motivation?', type: 'scale', low: 'Low', high: 'High' },
    { key: 'effort', label: 'What are they willing to do for it?', type: 'text', rows: 2, hint: 'Sessions a week, on their own, eating, sleep.' },
  ] },
  { title: 'Background', fields: [
    { key: 'history', label: 'Sport history', type: 'text', hint: 'Sports, years, earlier coaches or programs.' },
    { key: 'current', label: 'What do they do now in a normal week?', type: 'text', rows: 2 },
    { key: 'level', label: 'Level', type: 'choice', options: ['Beginner', 'Some experience', 'Experienced', 'Competitive'] },
    // which reference table the tests are compared with (prone bridge: athletes or not, syllabus 3.9.2.1)
    { key: 'sporter', label: 'Is the client an athlete?', type: 'choice', options: ['No: no sport or recreational', 'Yes: trains and competes in a sport'], hint: 'Used to compare test results with the right reference table: athletes or non-athletes.' },
    { key: 'job', label: 'Job and daily movement', type: 'text', rows: 2, hint: 'Sitting, standing or physical work; walking or cycling to work; steps a day.' },
    { key: 'earlier_pt', label: 'Earlier personal trainer or gym', type: 'text', rows: 2, hint: 'And why they stopped: that shows the barriers to look out for.' },
  ] },
  { title: 'Health', intro: 'Write down what they tell you. No diagnoses: pain that does not go away, or a yes on the health check, goes to a doctor or physio.', fields: [
    { key: 'complaints', label: 'Pain or complaints now', type: 'text', hint: 'Where, since when, during which movements.' },
    { key: 'past', label: 'Earlier injuries or operations', type: 'text', rows: 2 },
    { key: 'rehab', label: 'How were they treated, and did it work?', type: 'text', rows: 2, hint: 'Physio, exercises, rest; still a problem or solved.' },
    { key: 'conditions', label: 'Medical conditions', type: 'text', rows: 2, hint: 'As they tell it: high or low blood pressure, cholesterol, diabetes, asthma, heart, rheumatism…' },
    { key: 'medication', label: 'Which medication?', type: 'text', rows: 2, hint: 'Name and what it is for, as they tell it. Some medicines change the heart rate or blood pressure (for example beta-blockers): then heart-rate tests such as the YMCA step test do not give a true picture.' },
    { key: 'family', label: 'In the family', type: 'text', rows: 1, hint: 'Heart disease, diabetes or other conditions in the family.' },
    { key: 'doctor', label: 'Doctor', type: 'choice', options: ['Nothing to check', 'Check with a doctor first', 'Cleared by a doctor'] },
    { key: 'pregnant', label: 'Pregnant, or given birth in the last 6 months', type: 'choice', options: ['No', 'Pregnant', 'Gave birth recently', 'Does not apply'], hint: 'Pregnant or recently given birth: check with their doctor or midwife what is allowed.' },
  ] },
  { title: 'Life around training', fields: [
    { key: 'work', label: 'Work and schedule', type: 'text', rows: 2, hint: 'Shifts, travel, kids, busy periods.' },
    { key: 'sleep', label: 'Sleep', type: 'scale', low: 'Bad', high: 'Good' },
    { key: 'stress', label: 'Stress', type: 'scale', low: 'Low', high: 'High' },
    { key: 'smoking', label: 'Smoking or vaping', type: 'choice', options: ['No', 'Sometimes', 'Every day', 'Stopped'] },
    { key: 'smoking_quit', label: 'Willing to cut down or stop smoking?', type: 'choice', options: ['Yes', 'Maybe later', 'No', 'Does not apply'] },
  ] },
  { title: 'Eating and drinking', intro: 'A picture of their habits, as they tell it. As a coach you give general advice; for a personal meal plan, or when eating is a problem, refer to a dietitian.', fields: [
    { key: 'meals', label: 'Meals a day', type: 'choice', options: ['1–2', '3', '4–5', '6 or more'] },
    { key: 'breakfast', label: 'Breakfast', type: 'choice', options: ['Every day', 'Sometimes', 'Never'] },
    { key: 'snacks', label: 'Snacks: when and what', type: 'text', rows: 2, hint: 'In the afternoon, in the evening on the couch, at work…' },
    { key: 'veg', label: 'Vegetables and fruit', type: 'choice', options: ['Hardly', 'Some days', 'Every day', 'With every meal'] },
    { key: 'protein', label: 'Protein sources', type: 'text', rows: 1, hint: 'Meat, fish, eggs, dairy, legumes, a shake…' },
    { key: 'water', label: 'Water a day', type: 'choice', options: ['Less than 1 L', '1–1,5 L', '1,5–2 L', 'More than 2 L'] },
    { key: 'sugary', label: 'Soft drinks, juice or energy drinks', type: 'choice', options: ['Hardly', 'A few a week', 'Every day'] },
    { key: 'alcohol', label: 'Alcoholic drinks a week', type: 'choice', options: ['None', '1–7', '8–14', '15 or more'] },
    { key: 'eating_out', label: 'Takeaway or eating out a week', type: 'choice', options: ['Hardly', '1–2 times', '3 times or more'] },
    { key: 'diets', label: 'Diets tried before', type: 'text', rows: 1, hint: 'What, how long, and how it went.' },
    { key: 'food', label: 'Other notes on eating and drinking', type: 'text', rows: 2, hint: 'Allergies, intolerances, vegetarian…' },
  ] },
  { title: 'Practical', fields: [
    { key: 'days', label: 'Days and times that work', type: 'text', rows: 1 },
    { key: 'per_week', label: 'Sessions a week', type: 'choice', options: ['1', '2', '3', '4', '5+'] },
    { key: 'length', label: 'Time per session', type: 'choice', options: ['30 min', '45 min', '60 min', '90 min'] },
    { key: 'place', label: 'Where and with what', type: 'text', rows: 1, hint: 'Gym, at home with dumbbells, outside…' },
    { key: 'package', label: 'Package or agreement', type: 'text', rows: 1 },
    { key: 'photo_consent', label: 'Photos for the posture screening', type: 'choice', options: ['Agreed', 'Not agreed', 'Not asked yet'], hint: 'Ask before you take photos. They are kept privately in Trainbord, only you and the client see them; blur the face before you use one elsewhere (for school, for example).' },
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


// The posture and movement screening: what the coach sees, ticked per view, then the mobility tests.
// Barefoot, from 3 to 5 m, from the feet up along the five checkpoints. Observations, never a diagnosis.
const SL = ['Knee moves in (valgus)', 'Hip drops or rises', 'Trunk rotates', 'Trunk leans to the side', 'Loses balance'];
const THOMAS = ['Resting thigh rises (hip flexors)', 'Resting knee straightens (rectus femoris)', 'Resting thigh moves out (TFL / IT band)'];
const ASLR = ['Above mid-thigh (good)', 'Between mid-thigh and kneecap (acceptable)', 'Below the kneecap (not good)'];
const SHOULDER = ['Fists less than one hand length apart (good)', 'Less than 1,5 hand lengths (acceptable)', 'More than 1,5 hand lengths (not good)'];
export const SCREENING: Section[] = [
  { title: 'Posture from behind', intro: 'Barefoot, standing relaxed, looking ahead, 3 to 5 m away. Look from the feet up: feet and ankles, knees, pelvis and lower back, upper back and shoulders, head and neck. Tick what you see; nothing ticked means nothing stood out.', fields: [
    { key: 'post_back', label: 'What you see', type: 'checks', options: ['Weight shifted to one side', 'Feet turned out', 'Feet roll in (flat feet)', 'Feet roll out', 'Knees in (X-legs)', 'Knees out (O-legs)', 'One side of the pelvis higher', 'Spine not straight', 'Shoulders at different heights', 'Shoulder blade sticks out (winging)', 'Head tilted to one side'], hint: 'A spine that is not straight is a reason to refer to a doctor or physio.' },
  ] },
  { title: 'Posture from the front', fields: [
    { key: 'post_front', label: 'What you see', type: 'checks', options: ['Weight shifted to one side', 'Feet turned in or out', 'Knees in (X-legs)', 'Knees out (O-legs)', 'One side of the pelvis higher', 'Shoulders at different heights', 'Hands hang at different heights', 'Head tilted to one side'] },
  ] },
  { title: 'Posture from the side', intro: 'Follow a plumb line from the foot up: just in front of the ankle and the knee, just behind the hip, through the shoulder and the ear.', fields: [
    { key: 'post_side', label: 'What you see', type: 'checks', options: ['Knees bent or pushed back', 'Pelvis tilted forward', 'Pelvis tilted back', 'More hollow lower back (lordosis)', 'More rounded upper back (kyphosis)', 'Flat back', 'Hips pushed forward (sway back)', 'Shoulders rounded forward', 'Head forward'] },
    { key: 'post_type', label: 'Overall posture', type: 'choice', options: ['Close to ideal', 'Pronation distortion', 'More kyphosis', 'More lordosis', 'Kyphosis and lordosis', 'Flat back', 'Sway back'] },
  ] },
  { title: 'Overhead squat', intro: 'Barefoot, feet shoulder-width and pointing forward, arms up in line with the trunk. Squat to chair height: 5 reps seen from the front, the side and behind.', fields: [
    { key: 'ohs', label: 'Compensations', type: 'checks', options: ['Feet flatten', 'Feet turn out', 'Knees move in', 'Knees move out', 'Weight shifts to one side', 'Heels come up', 'Trunk leans far forward', 'Arms fall forward', 'Lower back arches', 'Lower back rounds', 'Not down to chair height'] },
    { key: 'ohs_note', label: 'Notes', type: 'text', rows: 2, hint: 'Poor control or a muscle imbalance? The mobility tests below help to tell.' },
  ] },
  { title: 'Single-leg squat', intro: 'Only for clients who can stand well on one leg. Hands on the hips, 5 reps per leg to a comfortable depth.', fields: [
    { key: 'sls_r', label: 'Right leg', type: 'checks', options: SL },
    { key: 'sls_l', label: 'Left leg', type: 'checks', options: SL },
  ] },
  { title: 'Mobility', intro: 'Thomas test on a table; active straight leg raise lying down; shoulder mobility with fists behind the back. Three tries per side, keep the best. Pain: stop and refer.', fields: [
    { key: 'thomas_r', label: 'Thomas test, right leg resting', type: 'checks', options: THOMAS },
    { key: 'thomas_l', label: 'Thomas test, left leg resting', type: 'checks', options: THOMAS },
    { key: 'aslr_r', label: 'Active straight leg raise, right', type: 'choice', options: ASLR },
    { key: 'aslr_l', label: 'Active straight leg raise, left', type: 'choice', options: ASLR },
    { key: 'shoulder_r', label: 'Shoulder mobility, right hand on top', type: 'choice', options: SHOULDER },
    { key: 'shoulder_l', label: 'Shoulder mobility, left hand on top', type: 'choice', options: SHOULDER },
    { key: 'shoulder_flex', label: 'Shoulder flexion against the wall', type: 'checks', options: ['Shoulders rise', 'Lower back arches', 'Head moves forward', 'Thumbs do not reach the wall'] },
  ] },
  // the performance tests that fit this client: chosen and filled in by the coach (screening-tests in the web app)
  { title: 'Performance tests', intro: 'Pick the tests that fit this client: their goal, level and health check. Not every client does every test. Warm up first and take them in this order: low intensity and skill first, strength before endurance, cardio last.', fields: [] },
  { title: 'Conclusion', fields: [
    { key: 'stands_out', label: 'What stands out', type: 'text', rows: 3 },
    { key: 'focus', label: 'Focus in the training', type: 'text', rows: 2, hint: 'Which mobility, stability or strength work goes into the warm-up and the program.' },
    { key: 'refer', label: 'Physio or doctor', type: 'choice', options: ['Not needed', 'Advised to go', 'Already followed by one'] },
  ] },
];

/**
 * Photos with the screening, per section: one or two per view, so a later screening can be held next to the first.
 * The view is the start of the file name (<view>-<file>.jpg), which the database checks.
 */
export type PhotoView = { key: string; label: string; hint: string };
export const PHOTO_VIEWS: Record<string, PhotoView[]> = {
  'Posture from behind': [{ key: 'back', label: 'From behind', hint: 'Whole body, feet to head, camera at hip height and level.' }],
  'Posture from the front': [{ key: 'front', label: 'From the front', hint: 'Whole body, feet to head, camera at hip height and level.' }],
  'Posture from the side': [{ key: 'side', label: 'From the side', hint: 'The right side, camera level with the hip, so the plumb line can be drawn.' }],
  'Overhead squat': [
    { key: 'ohs_front', label: 'Squat, front', hint: 'At the lowest point.' },
    { key: 'ohs_side', label: 'Squat, side', hint: 'At the lowest point.' },
    { key: 'ohs_back', label: 'Squat, behind', hint: 'At the lowest point.' },
  ],
  'Single-leg squat': [
    { key: 'sls_r', label: 'Right leg', hint: 'At the lowest point, from the front.' },
    { key: 'sls_l', label: 'Left leg', hint: 'At the lowest point, from the front.' },
  ],
};
export const PHOTOS_PER_VIEW = 2;
/** The view a photo was taken from, read from its path; '' when the name has none. */
export function photoView(path: string): string {
  const m = /\/([a-z_]{2,12})-[^/]+$/.exec(path);
  return m ? m[1] : '';
}
/** The photos of one view, in the order they were added. */
export const photosOf = (photos: readonly string[], view: string) => photos.filter((p) => photoView(p) === view);

export const FORM: Record<Kind, Section[]> = { intake: INTAKE, review: REVIEW, nutrition: NUTRITION, screening: SCREENING };
export const KIND_LABEL: Record<Kind, string> = { intake: 'Intake', review: 'Follow-up review', nutrition: 'Nutrition talk', screening: 'Posture and movement screening' };

/**
 * Weeks to the next talk: 4 after the intake (adjust early, while habits form), then every 6 (one training block).
 * A nutrition talk is followed up after 4 weeks: long enough to try the new habits.
 */
export const REVIEW_WEEKS: Record<Kind, number> = { intake: 4, review: 6, nutrition: 4, screening: 6 };
/** The training follow-up (intake, reviews), the nutrition follow-up and the screening (retest) run on their own schedules. */
export const track = (k: Kind): 'training' | 'nutrition' | 'screening' => (k === 'nutrition' ? 'nutrition' : k === 'screening' ? 'screening' : 'training');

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
