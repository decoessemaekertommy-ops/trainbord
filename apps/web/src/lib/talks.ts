// Intake, follow-up review and nutrition talk: sessions that are a conversation instead of a training.
/** Talks instead of training: what the coach and the athlete read about them. */
export const TALK = {
  intake: { title: 'Intake', fill: 'Fill in the intake', coach: 'Intake talk: goal, background, health, life around training and what you agree.', athlete: 'A first talk with your coach about your goal, your background and your health. Wear sports clothes: there may be a few short tests.' },
  review: { title: 'Follow-up review', fill: 'Fill in the review', coach: 'Follow-up review: look back, retest and set the next goals.', athlete: 'A follow-up with your coach: how it went, a few retests, and the plan for the next weeks.' },
  nutrition: { title: 'Nutrition talk', fill: 'Fill in the nutrition talk', coach: 'Nutrition talk: a normal day of eating, habits, needs and one to three small changes.', athlete: 'A talk with your coach about your eating: what a normal day looks like and a few small changes that fit you. Think about what you ate the last few days.' },
} as const;
