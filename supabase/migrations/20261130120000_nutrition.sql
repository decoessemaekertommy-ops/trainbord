-- =====================================================================
-- Nutrition module: food database (Open Food Facts, USDA FoodData Central, own foods),
-- daily food diary per meal, goals, water and favourites.
-- Rule: nutrition values are never invented. A value the source does not give stays NULL.
-- All diary data belongs to the athlete record of the signed-in user (RLS: only the user).
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

create type public.food_source as enum ('off', 'usda', 'custom');
create type public.meal as enum ('breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'dinner', 'evening_snack');

-- ---------------------------------------------------------------------
-- Foods. External foods (off/usda) are a shared cache written only by the food-lookup edge function
-- (service role); custom foods belong to the user who made them.
-- Values are per 100 g, or per 100 ml when basis = 'ml'.
-- ---------------------------------------------------------------------
create table public.foods (
  id            uuid primary key default gen_random_uuid(),
  source        public.food_source not null,
  source_id     text check (source_id is null or char_length(source_id) <= 64),   -- OFF barcode or USDA fdcId
  barcode       text check (barcode is null or barcode ~ '^[0-9]{6,14}$'),
  name          text not null check (char_length(name) between 1 and 200),
  brand         text check (brand is null or char_length(brand) <= 200),
  basis         text not null default 'g' check (basis in ('g', 'ml')),
  kcal          numeric(7,2) check (kcal is null or kcal between 0 and 1000),
  protein_g     numeric(6,2) check (protein_g is null or protein_g between 0 and 100),
  carbs_g       numeric(6,2) check (carbs_g is null or carbs_g between 0 and 100),
  fat_g         numeric(6,2) check (fat_g is null or fat_g between 0 and 100),
  sat_fat_g     numeric(6,2) check (sat_fat_g is null or sat_fat_g between 0 and 100),
  sugars_g      numeric(6,2) check (sugars_g is null or sugars_g between 0 and 100),
  fiber_g       numeric(6,2) check (fiber_g is null or fiber_g between 0 and 100),
  salt_g        numeric(6,3) check (salt_g is null or salt_g between 0 and 100),
  serving_label text check (serving_label is null or char_length(serving_label) <= 80),
  serving_size  numeric(7,2) check (serving_size is null or serving_size > 0),    -- in g or ml (basis)
  created_by    uuid references auth.users(id) on delete cascade,
  fetched_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check ((source = 'custom') = (created_by is not null))
);
alter table public.foods add constraint foods_source_unique unique (source, source_id);   -- custom foods have no source_id (NULLs never clash)
create unique index foods_custom on public.foods (created_by, lower(name), lower(coalesce(brand, ''))) where source = 'custom';
create index foods_barcode on public.foods (barcode) where barcode is not null;
create index foods_name_trgm on public.foods using gin (lower(name) extensions.gin_trgm_ops);

-- vitamins and minerals, per 100 g/ml
create table public.food_nutrients (
  food_id   uuid not null references public.foods(id) on delete cascade,
  nutrient  text not null check (nutrient ~ '^[a-z0-9_]{2,40}$'),
  amount    numeric(10,3) not null check (amount >= 0),
  unit      text not null check (unit in ('g', 'mg', 'µg')),
  primary key (food_id, nutrient)
);

-- named portions ("1 slice", "1 cup")
create table public.food_portions (
  id       uuid primary key default gen_random_uuid(),
  food_id  uuid not null references public.foods(id) on delete cascade,
  label    text not null check (char_length(label) between 1 and 80),
  amount   numeric(7,2) not null check (amount > 0),   -- in g or ml (the food's basis)
  unique (food_id, label)
);

-- ---------------------------------------------------------------------
-- Diary: one row per athlete per day, items per meal with a snapshot of the computed values
-- (so the history stays the same when a food is corrected later).
-- ---------------------------------------------------------------------
create table public.food_diary (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  day         date not null,
  notes       text not null default '' check (char_length(notes) <= 2000),
  created_at  timestamptz not null default now(),
  unique (athlete_id, day)
);

create table public.food_diary_items (
  id          uuid primary key default gen_random_uuid(),
  diary_id    uuid not null references public.food_diary(id) on delete cascade,
  meal        public.meal not null,
  food_id     uuid not null references public.foods(id) on delete restrict,
  amount      numeric(8,2) not null check (amount > 0 and amount <= 10000),   -- in g or ml (the food's basis)
  unit        text not null check (unit in ('g', 'ml')),
  -- computed by trigger: (value per 100 / 100) × amount; NULL when the food has no value
  kcal        numeric(8,2),
  protein_g   numeric(7,2),
  carbs_g     numeric(7,2),
  fat_g       numeric(7,2),
  sat_fat_g   numeric(7,2),
  sugars_g    numeric(7,2),
  fiber_g     numeric(7,2),
  salt_g      numeric(7,3),
  created_at  timestamptz not null default now()
);
create index on public.food_diary_items (diary_id, meal);
create index on public.food_diary_items (food_id);

create table public.daily_nutrition_goals (
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  valid_from  date not null default current_date,   -- goals apply from this day until the next row
  kcal        int check (kcal is null or kcal between 800 and 8000),
  protein_g   int check (protein_g is null or protein_g between 0 and 600),
  carbs_g     int check (carbs_g is null or carbs_g between 0 and 1500),
  fat_g       int check (fat_g is null or fat_g between 0 and 600),
  water_ml    int check (water_ml is null or water_ml between 0 and 10000),
  created_at  timestamptz not null default now(),
  primary key (athlete_id, valid_from)
);

create table public.water_tracking (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  day         date not null,
  ml          int not null check (ml between 1 and 5000),
  logged_at   timestamptz not null default now()
);
create index on public.water_tracking (athlete_id, day);

create table public.favorite_foods (
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  food_id     uuid not null references public.foods(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (athlete_id, food_id)
);
create index on public.favorite_foods (food_id);

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------
create trigger touch before update on public.foods for each row execute function private.touch_updated_at();

create or replace function private.compute_diary_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f public.foods; k numeric;
begin
  select * into f from public.foods where id = new.food_id;
  if not found then raise exception 'unknown food'; end if;
  if new.unit <> f.basis then raise exception 'amount must be in % for this food', f.basis; end if;
  k := new.amount / 100.0;
  new.kcal      := round(f.kcal * k, 2);
  new.protein_g := round(f.protein_g * k, 2);
  new.carbs_g   := round(f.carbs_g * k, 2);
  new.fat_g     := round(f.fat_g * k, 2);
  new.sat_fat_g := round(f.sat_fat_g * k, 2);
  new.sugars_g  := round(f.sugars_g * k, 2);
  new.fiber_g   := round(f.fiber_g * k, 2);
  new.salt_g    := round(f.salt_g * k, 3);
  return new;
end $$;
create trigger compute before insert or update of food_id, amount, unit on public.food_diary_items
  for each row execute function private.compute_diary_item();

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
create or replace function private.my_diary(p_diary uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.food_diary d join public.athletes a on a.id = d.athlete_id
                 where d.id = p_diary and a.user_id = (select auth.uid()))
$$;
create or replace function private.food_visible(p_food uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.foods f where f.id = p_food and (f.created_by is null or f.created_by = (select auth.uid())))
$$;
create or replace function private.my_custom_food(p_food uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.foods f where f.id = p_food and f.source = 'custom' and f.created_by = (select auth.uid()))
$$;
revoke all on function private.compute_diary_item(), private.my_diary(uuid), private.food_visible(uuid), private.my_custom_food(uuid) from public, anon;
grant execute on function private.my_diary(uuid), private.food_visible(uuid), private.my_custom_food(uuid) to authenticated;

alter table public.foods enable row level security;
alter table public.food_nutrients enable row level security;
alter table public.food_portions enable row level security;
alter table public.food_diary enable row level security;
alter table public.food_diary_items enable row level security;
alter table public.daily_nutrition_goals enable row level security;
alter table public.water_tracking enable row level security;
alter table public.favorite_foods enable row level security;

-- foods: shared external cache + own custom foods; users create and edit only custom foods
create policy foods_select on public.foods for select to authenticated using (created_by is null or created_by = (select auth.uid()));
create policy foods_insert on public.foods for insert to authenticated with check (source = 'custom' and created_by = (select auth.uid()));
create policy foods_update on public.foods for update to authenticated
  using (source = 'custom' and created_by = (select auth.uid())) with check (source = 'custom' and created_by = (select auth.uid()));
create policy foods_delete on public.foods for delete to authenticated using (source = 'custom' and created_by = (select auth.uid()));

create policy fn_select on public.food_nutrients for select to authenticated using (private.food_visible(food_id));
create policy fn_insert on public.food_nutrients for insert to authenticated with check (private.my_custom_food(food_id));
create policy fn_update on public.food_nutrients for update to authenticated using (private.my_custom_food(food_id)) with check (private.my_custom_food(food_id));
create policy fn_delete on public.food_nutrients for delete to authenticated using (private.my_custom_food(food_id));

create policy fp_select on public.food_portions for select to authenticated using (private.food_visible(food_id));
create policy fp_insert on public.food_portions for insert to authenticated with check (private.my_custom_food(food_id));
create policy fp_update on public.food_portions for update to authenticated using (private.my_custom_food(food_id)) with check (private.my_custom_food(food_id));
create policy fp_delete on public.food_portions for delete to authenticated using (private.my_custom_food(food_id));

-- diary, goals, water, favourites: only the athlete themselves
create policy fd_all on public.food_diary for all to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy fdi_select on public.food_diary_items for select to authenticated using (private.my_diary(diary_id));
create policy fdi_insert on public.food_diary_items for insert to authenticated with check (private.my_diary(diary_id) and private.food_visible(food_id));
create policy fdi_update on public.food_diary_items for update to authenticated
  using (private.my_diary(diary_id)) with check (private.my_diary(diary_id) and private.food_visible(food_id));
create policy fdi_delete on public.food_diary_items for delete to authenticated using (private.my_diary(diary_id));
create policy goals_all on public.daily_nutrition_goals for all to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy water_all on public.water_tracking for all to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy fav_all on public.favorite_foods for all to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id) and private.food_visible(food_id));

do $$ declare t text; begin
  foreach t in array array['foods','food_nutrients','food_portions','food_diary','food_diary_items','daily_nutrition_goals','water_tracking','favorite_foods'] loop
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
-- the computed columns are written by the trigger only: users may change meal, food and amount, nothing else
revoke update on public.food_diary_items from authenticated;
grant update (meal, food_id, amount, unit) on public.food_diary_items to authenticated;

-- ---------------------------------------------------------------------
-- API: add a food to a day and meal in one call (creates the day if needed)
-- ---------------------------------------------------------------------
create or replace function public.add_diary_item(p_day date, p_meal public.meal, p_food uuid, p_amount numeric, p_unit text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare me uuid := private.my_athlete_id(); d uuid; i uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  insert into public.food_diary (athlete_id, day) values (me, p_day)
    on conflict (athlete_id, day) do nothing;
  select id into d from public.food_diary where athlete_id = me and day = p_day;
  insert into public.food_diary_items (diary_id, meal, food_id, amount, unit) values (d, p_meal, p_food, p_amount, p_unit)
    returning id into i;
  return i;
end $$;
revoke all on function public.add_diary_item(date, public.meal, uuid, numeric, text) from public, anon;
grant execute on function public.add_diary_item(date, public.meal, uuid, numeric, text) to authenticated;

-- ---------------------------------------------------------------------
-- Read model for statistics: one row per athlete per day
-- ---------------------------------------------------------------------
create view public.nutrition_daily with (security_invoker = true) as
with food as (
  select d.athlete_id, d.day,
         sum(i.kcal) as kcal, sum(i.protein_g) as protein_g, sum(i.carbs_g) as carbs_g, sum(i.fat_g) as fat_g,
         sum(i.sat_fat_g) as sat_fat_g, sum(i.sugars_g) as sugars_g, sum(i.fiber_g) as fiber_g, sum(i.salt_g) as salt_g,
         count(i.id) as items, count(i.id) filter (where i.kcal is null) as items_without_kcal
  from public.food_diary d join public.food_diary_items i on i.diary_id = d.id
  group by d.athlete_id, d.day
), water as (
  select athlete_id, day, sum(ml) as water_ml from public.water_tracking group by athlete_id, day
)
select coalesce(f.athlete_id, w.athlete_id) as athlete_id, coalesce(f.day, w.day) as day,
       f.kcal, f.protein_g, f.carbs_g, f.fat_g, f.sat_fat_g, f.sugars_g, f.fiber_g, f.salt_g,
       coalesce(f.items, 0) as items, coalesce(f.items_without_kcal, 0) as items_without_kcal, coalesce(w.water_ml, 0) as water_ml
from food f full join water w on w.athlete_id = f.athlete_id and w.day = f.day;
revoke all on public.nutrition_daily from anon;
