// The coaches of the signed-in client, with the conversation they share.
import { useEffect, useState } from 'react';
import { recent } from '@/lib/cache';
import { t as tr } from '@/lib/i18n';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

export type MyCoach = { link: string; name: string };
export async function myCoaches(): Promise<MyCoach[]> {
  const { data, error } = await supabase.from('coach_athletes').select('id, coach_id').eq('athlete_id', await myAthleteId()).neq('status', 'ended').order('created_at');
  if (error) throw error;
  if (!data.length) return [];
  const { data: names } = await supabase.rpc('people_names', { p_ids: data.map((l) => l.coach_id) });
  return data.map((l) => {
    const p = names?.find((n) => n.id === l.coach_id);
    return { link: l.id, name: p ? `${p.first_name} ${p.last_name}`.trim() || tr('Your coach') : tr('Your coach') };
  });
}

/** True when the signed-in athlete has no coach, so texts do not promise that one is reading along. Unknown (offline) counts as false. */
export function useAlone(ask = true): boolean {
  const [alone, setAlone] = useState(false);
  useEffect(() => {
    if (!ask) return;
    let live = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (auth.session?.user.user_metadata?.with_coach) return;
      const count = await recent('alone', 60_000, async () => {
        const { count, error } = await supabase.from('coach_athletes').select('id', { count: 'exact', head: true }).eq('athlete_id', await myAthleteId()).neq('status', 'ended');
        if (error) throw error;
        return count;
      });
      if (live) setAlone(count === 0);
    })().catch(() => {});
    return () => { live = false; };
  }, [ask]);
  return alone;
}
