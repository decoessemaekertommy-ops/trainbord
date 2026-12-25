import { t as tr } from '@/lib/i18n';
import { supabase } from './supabase';

// Version of the privacy statement (app/privacy). Raise it after an important change: everyone is asked again.
export const PRIVACY_VERSION = '2026-12-12';   // gyms and teams: every coach of a company sees its clients
export const PRIVACY_UPDATED = '12 december 2026';

/** Record consent: the database stamps the moment itself. */
export async function giveConsent(userId: string, birthDate?: string) {
  const now = new Date().toISOString();
  const { error } = await supabase.from('profiles').update({ privacy_version: PRIVACY_VERSION, privacy_accepted_at: now, health_consent_at: now, ...(birthDate ? { birth_date: birthDate } : {}) }).eq('id', userId);
  if (error) throw new Error(tr('Your answer could not be saved. Check your connection and try again.'));
}

/** Everything that is yours, as a JSON file download. */
export async function downloadMyData() {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error || !data) throw new Error(tr('Your data could not be collected. Try again in a moment.'));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `trainbord-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Age in whole years on a yyyy-mm-dd birth date. */
export function ageOn(birth: string, today = new Date()) {
  const [y, m, d] = birth.split('-').map(Number);
  let a = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) a--;
  return a;
}
