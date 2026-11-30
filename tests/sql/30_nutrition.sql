-- Nutrition module: calculations, missing values, RLS.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email) values ('e1000000-0000-0000-0000-000000000001', 'eater@trainbord.test'), ('e1000000-0000-0000-0000-000000000002', 'other@trainbord.test');
-- shared cache rows, as the edge function writes them (service role): oats complete, cola without fibre value
insert into foods (id, source, source_id, barcode, name, brand, basis, kcal, protein_g, carbs_g, fat_g, sat_fat_g, sugars_g, fiber_g, salt_g, serving_size)
values ('f0000000-0000-0000-0000-000000000001', 'off', '5410000000001', '5410000000001', 'Oats', 'Brand', 'g', 372, 13.5, 58.7, 7, 1.2, 0.7, 10.1, 0.01, 40),
       ('f0000000-0000-0000-0000-000000000002', 'off', '5410000000002', '5410000000002', 'Cola', 'Brand', 'ml', 42, 0, 10.6, 0, 0, 10.6, null, 0, 330);

select pg_temp.act('e1000000-0000-0000-0000-000000000001');
select add_diary_item(current_date, 'breakfast', 'f0000000-0000-0000-0000-000000000001', 60, 'g') as oats \gset
select add_diary_item(current_date, 'lunch', 'f0000000-0000-0000-0000-000000000002', 330, 'ml') as cola \gset
select pg_temp.ok((select kcal from food_diary_items where id = :'oats') = 223.20, 'kcal = 372/100 × 60 = 223.2');
select pg_temp.ok((select protein_g from food_diary_items where id = :'oats') = 8.10, 'protein = 13.5/100 × 60 = 8.1');
select pg_temp.ok((select fiber_g is null from food_diary_items where id = :'cola'), 'missing fibre stays empty, never 0');
select pg_temp.ok((select count(*) from food_diary) = 1, 'one diary row per day');
update food_diary_items set amount = 30 where id = :'oats';
select pg_temp.ok((select kcal from food_diary_items where id = :'oats') = 111.60, 'changing the amount recalculates');
do $$ begin
  update food_diary_items set kcal = 1 where meal = 'breakfast';
  raise exception 'FAIL: computed value was editable';
exception when insufficient_privilege then raise notice 'ok  computed values cannot be edited by hand'; end $$;
do $$ begin
  perform add_diary_item(current_date, 'dinner', 'f0000000-0000-0000-0000-000000000002', 200, 'g');
  raise exception 'FAIL: grams accepted for a liquid';
exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok  unit must match the food (ml for liquids)'; end $$;

insert into water_tracking (athlete_id, day, ml) select id, current_date, 500 from athletes where user_id = auth.uid();
insert into water_tracking (athlete_id, day, ml) select id, current_date, 250 from athletes where user_id = auth.uid();
insert into daily_nutrition_goals (athlete_id, kcal, protein_g, water_ml) select id, 2400, 140, 2500 from athletes where user_id = auth.uid();
insert into favorite_foods (athlete_id, food_id) select id, 'f0000000-0000-0000-0000-000000000001' from athletes where user_id = auth.uid();
select pg_temp.ok((select kcal from nutrition_daily where day = current_date) = 250.20 and (select water_ml from nutrition_daily where day = current_date) = 750,
                  'daily totals: 111.6 + 138.6 kcal, 750 ml water');
select pg_temp.ok((select items_without_kcal from nutrition_daily where day = current_date) = 0, 'no item without calories');

-- custom food: own only; external cache is read-only for users
insert into foods (source, name, basis, kcal, protein_g, created_by) values ('custom', 'Grandma soup', 'ml', 35, 2, auth.uid());
do $$ begin
  insert into foods (source, source_id, name, kcal) values ('off', '1', 'Fake', 1);
  raise exception 'FAIL: user wrote into the shared food cache';
exception when insufficient_privilege or check_violation then raise notice 'ok  users cannot write external foods'; end $$;
update foods set kcal = 1 where source = 'off';
select pg_temp.ok((select kcal from foods where source_id = '5410000000001') = 372, 'shared food values cannot be changed by users');

select pg_temp.act('e1000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from food_diary) + (select count(*) from food_diary_items) + (select count(*) from water_tracking)
                  + (select count(*) from daily_nutrition_goals) + (select count(*) from favorite_foods) + (select count(*) from nutrition_daily) = 0,
                  'another user sees nothing of this diary');
select pg_temp.ok((select count(*) from foods) = 2, 'another user sees the shared foods but not the custom one');

reset role;
\echo NUTRITION TESTS PASSED
