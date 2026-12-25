'use client';
import { dateLocale, t as tr } from '@/lib/i18n';
import type { Database } from '@trainbord/db';
import { supabase } from './supabase';
import { shared } from './cache';

export type Food = Database['public']['Tables']['foods']['Row'];
export type Item = Database['public']['Tables']['food_diary_items']['Row'] & { foods: Pick<Food, 'name' | 'brand' | 'basis'> | null };
export type Meal = Database['public']['Enums']['meal'];
export type Goals = Database['public']['Tables']['daily_nutrition_goals']['Row'];

export const MEALS: { k: Meal; n: string }[] = [
  { k: 'breakfast', n: 'Breakfast' },
  { k: 'morning_snack', n: 'Morning snack' },
  { k: 'lunch', n: 'Lunch' },
  { k: 'afternoon_snack', n: 'Afternoon snack' },
  { k: 'dinner', n: 'Dinner' },
  { k: 'evening_snack', n: 'Evening snack' },
];

export const FOOD_COLS = 'id, source, source_id, barcode, name, brand, basis, kcal, protein_g, carbs_g, fat_g, sat_fat_g, sugars_g, fiber_g, salt_g, serving_label, serving_size, created_by, fetched_at, created_at, updated_at';

/** Search or barcode lookup through the food-lookup edge function (Open Food Facts + USDA, cached in foods). */
export async function lookup(params: { q?: string; barcode?: string }): Promise<{ foods: Food[]; warnings?: string[]; error?: string }> {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  const { data, error } = await supabase.functions.invoke(`food-lookup?${qs}`, { method: 'GET' });
  if (error) {
    let msg = tr('The food database could not be reached. Try again in a moment.');
    try { const body = await (error as { context?: Response }).context?.json(); if (body?.error) msg = body.error; } catch {}
    return { foods: [], error: msg };
  }
  return data;
}

const RANK: Record<Food['source'], number> = { custom: 0, nevo: 1, off: 2, usda: 3 };

/** Foods in the database (NEVO, cached OFF/USDA, the user's own), every word must match. No external call. */
export async function searchLocal(q: string): Promise<Food[]> {
  let query = supabase.from('foods').select(FOOD_COLS);
  for (const w of q.split(/\s+/).filter(Boolean).slice(0, 5)) query = query.ilike('name', `%${w.replace(/[%_]/g, '')}%`);
  const { data } = await query.limit(40);
  return (data ?? []).sort((a, b) => RANK[a.source] - RANK[b.source] || a.name.length - b.name.length).slice(0, 25);
}

/** Goals that apply on a day: the newest row with valid_from on or before that day. */
export async function goalsFor(athleteId: string, day: string): Promise<Goals | null> {
  const { data } = await supabase.from('daily_nutrition_goals').select('*').eq('athlete_id', athleteId)
    .lte('valid_from', day).order('valid_from', { ascending: false }).limit(1).maybeSingle();
  return data;
}

export function myAthleteId(): Promise<string> {
  return shared('athlete-id', loadAthleteId);   // asked by almost every screen: once per visit
}
async function loadAthleteId(): Promise<string> {
  const { data: s } = await supabase.auth.getSession();
  const { data, error } = await supabase.from('athletes').select('id').eq('user_id', s.session?.user.id ?? '').single();
  if (error || !data) throw new Error(tr('Your profile could not be loaded. Reload the page or sign in again.'));
  return data.id;
}

/** 1234.5 → "1,235"; null → "–" */
export const fmt = (n: number | null | undefined, decimals = 0) =>
  n == null ? '–' : new Intl.NumberFormat(dateLocale(), { maximumFractionDigits: decimals }).format(n);

/** Required wording of the NEVO conditions of use, plus the other sources. */
export const ATTRIBUTION = 'Based on data from NEVO online version 2025/9.0, RIVM, Bilthoven and other data sources: Open Food Facts (ODbL) and USDA FoodData Central (public domain).';
