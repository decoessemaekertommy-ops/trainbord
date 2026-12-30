// The places somebody trains at, with the material that is there. The one used last is where they train now.
import { useEffect, useState } from 'react';
import { doable } from '@trainbord/core/places';
import { myAthleteId } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

export type Place = { id: string; name: string; gear: string[]; used_at: string };
export const PLACE_GEAR: [string, string][] = [['gym', 'Full gym'], ['barbell', 'Barbell with rack'], ['dumbbells', 'Dumbbells'], ['kettlebell', 'Kettlebell'], ['bands', 'Resistance bands'], ['pull_up_bar', 'Pull-up bar'], ['bench', 'Bench'], ['box', 'Box or step'], ['medicine_ball', 'Medicine ball'], ['trx', 'TRX or rings'], ['fitball', 'Fitball']];

export async function loadPlaces(athlete: string): Promise<Place[]> {
  const { data, error } = await supabase.from('training_places').select('id, name, gear, used_at').eq('athlete_id', athlete).order('used_at', { ascending: false }).order('created_at').limit(6);
  if (error) throw error;
  return data ?? [];
}

/** The places of a person; empty when there are none, or without a connection. */
export function usePlaces(athlete: string | null | undefined): [Place[], (l: Place[]) => void] {
  const [got, setGot] = useState<{ of: string; list: Place[] } | null>(null);
  useEffect(() => {
    if (!athlete) return;
    let live = true;
    loadPlaces(athlete).then((list) => { if (live) setGot({ of: athlete, list }); }).catch(() => { /* everything also works without places */ });
    return () => { live = false; };
  }, [athlete]);
  return [got && got.of === athlete ? got.list : [], (list) => athlete && setGot({ of: athlete, list })];
}

/** The profile of whoever is signed in, for their own places; a coach has one too. */
export function useMe(): string | null {
  const [me, setMe] = useState<string | null>(null);
  useEffect(() => { let live = true; myAthleteId().then((x) => { if (live) setMe(x); }).catch(() => { /* no places then */ }); return () => { live = false; }; }, []);
  return me;
}

/** The material an exercise needs, from the library; null: not known, so nothing is said about it. */
const known = new Map<string, string[] | null>();
async function needsOf(e: { name: string; id?: string | null }): Promise<string[] | null> {
  const k = e.name.toLowerCase(); if (known.has(k)) return known.get(k)!;
  const id = e.id ?? (await supabase.rpc('find_exercise', { p_name: e.name })).data;
  if (!id) { known.set(k, null); return null; }
  const { data } = await supabase.from('exercises').select('equipment').eq('id', id as string).maybeSingle();
  const needs = data?.equipment ?? null; if (data) known.set(k, needs);
  return needs;
}

/** The exercises of a workout that cannot be done at this place. */
export function useMissing(place: Place | undefined, list: { name: string; id?: string | null }[]): Set<string> {
  const key = place && !place.gear.includes('gym') ? `${place.id}|${place.gear.join()}|${list.map((e) => e.name).join('|')}` : '';
  const [got, setGot] = useState<{ key: string; names: Set<string> }>({ key: '', names: new Set() });
  useEffect(() => {
    if (!key || !place) return;
    let live = true;
    Promise.all(list.map(async (e) => ({ n: e.name, needs: await needsOf(e) }))).then((all) => {
      if (live) setGot({ key, names: new Set(all.filter((x) => x.needs && !doable(x.needs, place.gear)).map((x) => x.n)) });
    }).catch(() => { /* no connection: nothing is marked */ });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key holds the place and the names
  }, [key]);
  return key && got.key === key ? got.names : new Set();
}
