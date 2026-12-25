import { t as tr } from '@/lib/i18n';
import type { Meal } from './nutrition';
import { supabase } from './supabase';

// Recipes: healthy meals with their preparation. Calories and macros per portion come from the view
// recipe_nutrition (worked out from the NEVO values of every ingredient).

export type Recipe = {
  id: string; title: string; meal: 'breakfast' | 'lunch' | 'dinner' | 'snack'; minutes: number; servings: number; tags: string[];
  intro: string; steps: string[]; tip: string; position: number;
  kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number;
};
export type Ingredient = { position: number; label: string; food_id: string | null; amount: number | null; foods: { basis: string } | null };

export const MEAL_LABEL: Record<Recipe['meal'], string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };
export const TAG_LABEL: Record<string, string> = {
  high_protein: 'High protein', vegetarian: 'Vegetarian', vegan: 'Vegan', quick: 'Quick', meal_prep: 'Meal prep', recovery: 'After training',
};
/** the diary meal a recipe goes to by default, from the time of day for snacks */
export function diaryMeal(r: Recipe, now = new Date()): Meal {
  if (r.meal !== 'snack') return r.meal;
  const h = now.getHours();
  return h < 11 ? 'morning_snack' : h < 17 ? 'afternoon_snack' : 'evening_snack';
}

export async function loadRecipes(): Promise<Recipe[]> {
  const [r, n] = await Promise.all([
    supabase.from('recipes').select('id, title, meal, minutes, servings, tags, intro, steps, tip, position').order('position'),
    supabase.from('recipe_nutrition').select('recipe_id, kcal, protein_g, carbs_g, fat_g, fiber_g'),
  ]);
  if (r.error) throw new Error(tr('The recipes could not be loaded. Reload the page to try again.'));
  const by = new Map((n.data ?? []).map((x) => [x.recipe_id, x]));
  return (r.data ?? []).map((x) => {
    const v = by.get(x.id);
    return { ...x, kcal: Number(v?.kcal ?? 0), protein_g: Number(v?.protein_g ?? 0), carbs_g: Number(v?.carbs_g ?? 0), fat_g: Number(v?.fat_g ?? 0), fiber_g: Number(v?.fiber_g ?? 0) } as Recipe;
  });
}

/** One recipe per day, the same for everyone, cycling through main meals (breakfast, lunch, dinner). */
export function recipeOfDay(list: Recipe[], day = new Date()): Recipe | null {
  const mains = list.filter((r) => r.meal !== 'snack');
  if (!mains.length) return null;
  const n = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5);
  return mains[n % mains.length];
}

/** Puts `portions` portions of a recipe in the diary: every counted ingredient as its own line. */
export async function addRecipeToDiary(recipeId: string, servings: number, portions: number, day: string, meal: Meal) {
  const { data, error } = await supabase.from('recipe_ingredients').select('food_id, amount, foods(basis)').eq('recipe_id', recipeId).not('food_id', 'is', null);
  if (error || !data?.length) throw new Error(tr('The recipe could not be added. Try again.'));
  for (const i of data as { food_id: string | null; amount: number | null; foods: { basis: string } | null }[]) {
    if (!i.food_id || !i.amount) continue;   // salt, pepper, herbs: not counted
    const amount = Math.round((Number(i.amount) * portions / servings) * 10) / 10;
    const { error: e } = await supabase.rpc('add_diary_item', { p_day: day, p_meal: meal, p_food: i.food_id, p_amount: amount, p_unit: i.foods?.basis ?? 'g' });
    if (e) throw new Error(tr('Part of the recipe could not be added. Check your diary and try again.'));
  }
}
