// How a session went, from the athlete: how hard (session RPE 1-10), how they felt (1-5) and pain (where, 0-10).
// The coach's overview turns the last weeks into a few plain flags. These are signals to look and talk, never a diagnosis.

export type Feedback = { rpe: number | null; feeling: number | null; pain_area: string; pain_level: number | null; at: string };
export type FeedbackFlags = {
  pain: { area: string; level: number; at: string } | null;   // the newest pain report of the last 7 days
  hardStreak: number;                                         // newest sessions in a row at RPE 9 or more
  lighterWeek: boolean;                                       // 3 or more very hard sessions in a row
  lowFeeling: number;                                         // sessions in the last 7 days that felt bad (1 or 2)
};

export const PAIN_AREAS = ['Knee', 'Lower back', 'Shoulder', 'Hip', 'Ankle or foot', 'Hamstring', 'Calf or Achilles', 'Elbow or wrist', 'Neck', 'Other'] as const;
export const RPE_LABEL: Record<number, string> = {
  1: 'Very easy', 2: 'Easy', 3: 'Easy', 4: 'Moderate', 5: 'Moderate', 6: 'Somewhat hard', 7: 'Hard', 8: 'Very hard', 9: 'Very, very hard', 10: 'Maximal',
};
export const FEELING_LABEL = ['Bad', 'Not great', 'OK', 'Good', 'Great'] as const;

const DAY = 864e5;

/** Flags from an athlete's completed sessions (any order). */
export function feedbackFlags(sessions: Feedback[], now = new Date()): FeedbackFlags {
  const done = [...sessions].sort((a, b) => b.at.localeCompare(a.at));
  const week = done.filter((s) => now.getTime() - new Date(s.at).getTime() <= 7 * DAY);
  const hurt = week.find((s) => (s.pain_level ?? 0) > 0);
  let hardStreak = 0;
  for (const s of done) { if (s.rpe == null) continue; if (s.rpe >= 9) hardStreak++; else break; }
  return {
    pain: hurt ? { area: hurt.pain_area || 'Other', level: hurt.pain_level!, at: hurt.at } : null,
    hardStreak, lighterWeek: hardStreak >= 3,
    lowFeeling: week.filter((s) => s.feeling != null && s.feeling <= 2).length,
  };
}

/** What the athlete reads after reporting pain. Advice to stop and ask, never what it might be. */
/** From this score (0 to 10) pain counts: nothing becomes heavier and the week becomes lighter, or the program starts with the base again. */
export const PAIN_LIMIT = 5;
export function painAdvice(level: number, alone = false): string {
  if (alone) return level >= PAIN_LIMIT ? 'Stop the exercises that hurt. If the pain stays or gets worse, see a doctor or physiotherapist.' : 'Keep an eye on it. If it gets worse, stop the exercise that hurts.';
  if (level >= 7) return 'Stop the exercises that hurt and tell your coach. If the pain stays or gets worse, see a doctor or physiotherapist.';
  if (level >= PAIN_LIMIT) return 'Your coach will see this. Skip or lighten the exercises that hurt until you have talked about it.';
  return 'Thanks, your coach will see this. Keep an eye on it.';
}

/** Days until a program ends (negative when it already ended). */
export function daysLeft(startDate: string, weeks: number, now = new Date()): number {
  const end = new Date(`${startDate}T00:00:00`).getTime() + weeks * 7 * DAY;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((end - today) / DAY);
}
