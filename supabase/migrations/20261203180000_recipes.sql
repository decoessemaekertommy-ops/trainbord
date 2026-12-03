-- Recipes: healthy, mostly high-protein meals with their preparation. Every ingredient points to a food in the
-- food database (NEVO), so calories and macros per portion are worked out from real values and a recipe can go
-- into the food diary ingredient by ingredient. Everyone signed in can read them; only the seed writes.
create table public.recipes (
  id        text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  title     text not null check (char_length(title) between 1 and 120),
  meal      text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  minutes   int not null check (minutes between 1 and 600),
  servings  int not null check (servings between 1 and 12),
  tags      text[] not null default '{}' check (tags <@ array['high_protein', 'vegetarian', 'vegan', 'quick', 'meal_prep', 'recovery']),
  intro     text not null default '' check (char_length(intro) <= 600),
  steps     text[] not null check (cardinality(steps) between 1 and 15),
  tip       text not null default '' check (char_length(tip) <= 400),
  position  int not null default 0
);

create table public.recipe_ingredients (
  recipe_id text not null references public.recipes(id) on delete cascade,
  position  int not null,
  label     text not null check (char_length(label) between 1 and 120),   -- as shown: "50 g havervlokken"
  food_id   uuid references public.foods(id) on delete restrict,          -- null: not counted (salt, pepper, herbs)
  amount    numeric(7,1) check (amount is null or amount > 0),           -- for the whole recipe, in the food's basis (g or ml)
  primary key (recipe_id, position),
  check ((food_id is null) = (amount is null))
);

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
create policy recipes_read on public.recipes for select to authenticated using (true);
create policy recipe_ingredients_read on public.recipe_ingredients for select to authenticated using (true);
grant select on public.recipes, public.recipe_ingredients to authenticated;

-- per portion, from the food values (a missing value counts as 0)
create view public.recipe_nutrition with (security_invoker = true) as
select r.id as recipe_id,
  round(sum(i.amount * coalesce(f.kcal, 0) / 100) / r.servings)::int as kcal,
  round(sum(i.amount * coalesce(f.protein_g, 0) / 100) / r.servings, 1) as protein_g,
  round(sum(i.amount * coalesce(f.carbs_g, 0) / 100) / r.servings, 1) as carbs_g,
  round(sum(i.amount * coalesce(f.fat_g, 0) / 100) / r.servings, 1) as fat_g,
  round(sum(i.amount * coalesce(f.fiber_g, 0) / 100) / r.servings, 1) as fiber_g
from public.recipes r
join public.recipe_ingredients i on i.recipe_id = r.id and i.food_id is not null
join public.foods f on f.id = i.food_id
group by r.id, r.servings;
grant select on public.recipe_nutrition to authenticated;
