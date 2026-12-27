// "Week 5 · Tue · Full body A" in the chosen language.
import { t } from './i18n';
import { exText } from './i18n/exercises';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const workoutLabel = (w: { week: number; day: number | null; title: string }) =>
  [t('Week {a}', { a: w.week }), w.day && t(DAY[w.day - 1]), exText(t(w.title))].filter(Boolean).join(' · ');
