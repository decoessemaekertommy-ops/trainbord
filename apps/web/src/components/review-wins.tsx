'use client';
import { useT } from '@/lib/i18n';
// At the top of a follow-up review: what went forward since the last talk that is not on the scale.
// Records, sessions done (and compared with the period before), kilometres run. Read-only.
import { wins } from '@trainbord/core/measurements';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function ReviewWins({ athleteId, since, until }: { athleteId: string; since: string; until: string }) {
  const tx = useT();
  const [lines, setLines] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const from = new Date(`${since}T00:00`), to = new Date(`${until}T23:59`);
      const days = Math.max(7, Math.round((to.getTime() - from.getTime()) / 864e5));
      const before = new Date(from.getTime() - days * 864e5);
      const [pr, wo] = await Promise.all([
        supabase.from('personal_records').select('exercise_name').eq('athlete_id', athleteId).gte('achieved_at', from.toISOString()).lte('achieved_at', to.toISOString()).limit(200),
        supabase.from('workouts').select('scheduled_at, started_at, run_metrics(distance_m)').eq('athlete_id', athleteId).eq('status', 'completed')
          .gte('scheduled_at', before.toISOString()).lte('scheduled_at', to.toISOString()).limit(1000),
      ]);
      if (!live) return;
      type W = { scheduled_at: string | null; started_at: string | null; run_metrics: { distance_m: number } | null };
      const all = (wo.data ?? []) as unknown as W[];
      const at = (w: W) => new Date(w.started_at ?? w.scheduled_at ?? 0).getTime();
      const now = all.filter((w) => at(w) >= from.getTime()), prev = all.filter((w) => at(w) < from.getTime());
      const km = now.reduce((n, w) => n + Number(w.run_metrics?.distance_m ?? 0), 0) / 1000;
      setLines(wins({ records: (pr.data ?? []) as { exercise_name: string }[], sessions: now.length, weeks: Math.max(1, Math.round(days / 7)), runKm: km, prevSessions: prev.length }));
    })();
    return () => { live = false; };
  }, [athleteId, since, until]);

  if (!lines) return null;
  return (
    <aside className="mt-6 rounded-lg border border-line bg-surface p-4 text-sm" aria-labelledby="h-wins">
      <p id="h-wins" className="font-semibold">{tx('Since the last talk')}</p>
      {lines.length
        ? <ul className="mt-1 list-disc space-y-0.5 pl-5">{lines.map((l) => <li key={l}>{tx(l)}</li>)}</ul>
        : <p className="mt-1 text-muted">{tx('No sessions or records logged in the app in this period. Ask what they did on their own.')}</p>}
    </aside>
  );
}
