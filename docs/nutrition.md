# Nutrition module

Web: `/app/nutrition` (diary per meal, calorie ring, macros, fibre/sugars/saturated fat/salt, water),
`/water`, `/stats` (7/30/90 days, weekly totals, monthly averages, per meal), `/goals` (goals + estimate).

## Data
Migration `supabase/migrations/20261130120000_nutrition.sql`, tests `tests/sql/30_nutrition.sql`.

| Table | What |
|---|---|
| `foods` | Shared cache of Open Food Facts (`off`) and USDA (`usda`) foods, written only by the edge function; plus each user's own foods (`custom`). Values per 100 g or per 100 ml (`basis`). Unique per source + source id. |
| `food_nutrients` | Vitamins and minerals per 100 (mg / µg). |
| `food_portions` | Named portions ("1 slice" = 30 g). |
| `food_diary` | One row per athlete per day. |
| `food_diary_items` | What was eaten, per meal. Calories and nutrients are computed by a trigger: (value per 100 / 100) × amount, and kept as a snapshot. Users cannot edit them. |
| `daily_nutrition_goals` | Goals from a date on (history of goals is kept). |
| `water_tracking` | Each glass, per day. |
| `favorite_foods` | Starred foods. |
| `nutrition_daily` (view) | Totals per day for statistics. |

Only the user sees their own diary, goals, water and favourites (RLS). Missing values stay `NULL` and are
shown as "–"; totals say how many items had no value.

## Food lookup
Edge function `supabase/functions/food-lookup` (signed-in users only):
`?q=oats` searches Open Food Facts and, when the secret `USDA_API_KEY` is set, USDA FoodData Central
(Foundation + SR Legacy); `?barcode=5410…` looks up one product on Open Food Facts. Results are normalised
(kJ→kcal, sodium→salt ×2.5, out-of-range values dropped) and stored in `foods`.

To enable USDA: get a free key at https://fdc.nal.usda.gov/api-key-signup and add it in Supabase →
Edge Functions → Secrets as `USDA_API_KEY`. Without it, search uses Open Food Facts only.

Licences: Open Food Facts data is ODbL (attribution shown in the app); USDA FoodData Central is public domain.

## Barcode
Camera via the browser's BarcodeDetector where available, otherwise ZXing; a code can also be typed.
Not found → "Add it yourself" with the barcode filled in.

## NEVO 2025/9.0 (RIVM)

- 2,328 Dutch foods from NEVO-online 2025/9.0, stored as `foods.source = 'nevo'` with `source_id` = NEVO code.
- Values are copied unchanged, per 100 g (or 100 ml for the products NEVO lists that way). Empty cells stay NULL.
- One derived value: `salt_g = sodium_mg × 2.5 / 1000` (EU label rule). Sodium itself is kept in `food_nutrients`.
- Search ranks own foods first, then NEVO, then Open Food Facts and USDA. Every word must match.
- Conditions of use: the screens that show calculated nutrition carry the required line
  "Based on data from NEVO online version 2025/9.0, RIVM, Bilthoven and other data sources". Using NEVO data
  must stay free of charge for end users. The dataset itself is not in this repo.
- Reload or update: `python3 scripts/nevo-to-sql.py NEVO2025_v9.0.csv out/` and run the files in order (idempotent upserts).
