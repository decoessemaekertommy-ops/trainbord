// The coaches of the signed-in client, with the conversation they share.
import { t as tr } from '@/lib/i18n';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

export type MyCoach = { link: string; name: string };
export async function myCoaches(): Promise<MyCoach[]> {
  const { data, error } = await supabase.from('coach_athletes').select('id, coach_id').eq('athlete_id', await myAthleteId()).neq('status', 'ended').order('created_at');
  if (error) throw error;
  if (!data.length) return [];
  const { data: names } = await supabase.from('profiles').select('id, first_name, last_name').in('id', data.map((l) => l.coach_id));
  return data.map((l) => {
    const p = names?.find((n) => n.id === l.coach_id);
    return { link: l.id, name: p ? `${p.first_name} ${p.last_name}`.trim() || tr('Your coach') : tr('Your coach') };
  });
}
