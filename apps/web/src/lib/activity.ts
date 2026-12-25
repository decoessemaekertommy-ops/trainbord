'use client';
// What happened with a coach's clients lately, for the dashboard: finished sessions, check-ins sent, messages and new
// clients, newest first. Everything is read through the normal tables, so the database rules decide what a coach may
// see (only their own clients, in the company they work in now); nothing here widens that.
import { t } from '@/lib/i18n';
import { type AthleteOption, myAthletes } from '@/lib/data';
import { supabase, userId } from '@/lib/supabase';

export type Activity = {
  id: string; at: string; kind: 'session' | 'checkin' | 'message' | 'client' | 'badge';
  athlete: string; athleteId: string; link: string; what: string; href: string;
  feel?: number | null; pain?: boolean;
  badges?: string[]; notices?: string[]; sent?: boolean;   // badges: their keys; notices: the notifications they came in; sent: already congratulated
};
export type CoachFigures = { active: number; added: number; planned: number; done: number };

const DAY = 864e5;
const NONE = ['00000000-0000-0000-0000-000000000000'];

/** Monday 00:00 of this week. */
function weekStart(now = new Date()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export async function coachActivity(days = 14): Promise<{ figures: CoachFigures; feed: Activity[]; athletes: AthleteOption[] }> {
  const [me, list] = await Promise.all([userId(), myAthletes()]);
  const ids = list.length ? list.map((a) => a.athlete) : NONE;
  const links = list.length ? list.map((a) => a.link) : NONE;
  const byAthlete = new Map(list.map((a) => [a.athlete, a]));
  const byLink = new Map(list.map((a) => [a.link, a]));
  const since = new Date(Date.now() - days * DAY).toISOString();
  const mon = weekStart(), sun = new Date(mon.getTime() + 7 * DAY);

  const [sessions, checkins, messages, added, planned, done, won] = await Promise.all([
    supabase.from('workouts').select('id, athlete_id, title, ended_at, feeling, pain_level').in('athlete_id', ids).eq('status', 'completed')
      .gte('ended_at', since).order('ended_at', { ascending: false }).limit(30),
    supabase.from('check_ins').select('id, coach_athlete_id, submitted_at, reviewed_at').in('coach_athlete_id', links).not('submitted_at', 'is', null)
      .gte('submitted_at', since).order('submitted_at', { ascending: false }).limit(20),
    supabase.from('messages').select('id, coach_athlete_id, created_at, body, read_at').in('coach_athlete_id', links).neq('sender_id', me)
      .gte('created_at', since).order('created_at', { ascending: false }).limit(20),
    supabase.from('coach_athletes').select('id, athlete_id, created_at').in('id', links).gte('created_at', new Date(Date.now() - 30 * DAY).toISOString()).order('created_at', { ascending: false }),
    supabase.from('workouts').select('id', { count: 'exact', head: true }).eq('coach_id', me).eq('status', 'planned')
      .gte('scheduled_at', mon.toISOString()).lt('scheduled_at', sun.toISOString()),
    supabase.from('workouts').select('id', { count: 'exact', head: true }).in('athlete_id', ids).eq('status', 'completed')
      .gte('ended_at', mon.toISOString()).lt('ended_at', sun.toISOString()),
    supabase.from('notifications').select('id, url, created_at, read_at').eq('kind', 'badge').gte('created_at', since).order('created_at', { ascending: false }).limit(40),
  ]);
  const err = sessions.error ?? checkins.error ?? messages.error ?? added.error;
  if (err) throw err;

  const feed: Activity[] = [];
  for (const w of sessions.data ?? []) {
    const a = byAthlete.get(w.athlete_id);
    if (!a || !w.ended_at) continue;
    feed.push({ id: `s-${w.id}`, at: w.ended_at, kind: 'session', athlete: a.name, athleteId: a.link, link: a.link, what: w.title,
      href: `/app/workout?id=${w.id}`, feel: w.feeling, pain: (w.pain_level ?? 0) > 0 });
  }
  for (const c of checkins.data ?? []) {
    const a = byLink.get(c.coach_athlete_id);
    if (!a || !c.submitted_at) continue;
    feed.push({ id: `c-${c.id}`, at: c.submitted_at, kind: 'checkin', athlete: a.name, athleteId: a.link, link: a.link,
      what: t(c.reviewed_at ? 'reviewed' : 'to review'), href: '/app/check-ins' });
  }
  for (const m of messages.data ?? []) {
    const a = byLink.get(m.coach_athlete_id);
    if (!a) continue;
    feed.push({ id: `m-${m.id}`, at: m.created_at, kind: 'message', athlete: a.name, athleteId: a.link, link: a.link,
      what: m.body.length > 90 ? `${m.body.slice(0, 88)}…` : m.body, href: `/app/messages?c=${a.link}` });
  }
  for (const l of added.data ?? []) {
    const a = byLink.get(l.id);
    if (!a || l.created_at < since) continue;
    feed.push({ id: `n-${l.id}`, at: l.created_at, kind: 'client', athlete: a.name, athleteId: a.link, link: a.link, what: '', href: `/app/athletes/view?id=${a.link}` });
  }
  // badges of one training together: "/app?client=<link>&badge=trainings-25"
  const together = new Map<string, Activity>();
  for (const n of won.data ?? []) {
    const q = new URLSearchParams(n.url.split('?')[1] ?? ''), a = byLink.get(q.get('client') ?? ''), badge = q.get('badge');
    if (!a || !badge) continue;
    const k = `${a.link}|${n.created_at}`, had = together.get(k);
    if (had) { had.badges!.push(badge); had.notices!.push(n.id); had.sent = had.sent && !!n.read_at; continue; }
    together.set(k, { id: `b-${n.id}`, at: n.created_at, kind: 'badge', athlete: a.name, athleteId: a.link, link: a.link, what: '', href: `/app/messages?c=${a.link}`, badges: [badge], notices: [n.id], sent: !!n.read_at });
  }
  feed.push(...together.values());
  feed.sort((x, y) => y.at.localeCompare(x.at));

  return {
    athletes: list,
    figures: {
      active: list.length,
      added: (added.data ?? []).length,
      planned: planned.count ?? 0,
      done: done.count ?? 0,
    },
    feed: feed.slice(0, 15),
  };
}
