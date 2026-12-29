-- Rest: in these ready-made programs the same muscles (or two hard endurance trainings) came two days in a row while the
-- week has room for a day in between. Only the day changes; the trainings themselves stay as they are.
with moves(plan, what, was, day) as (values
  ('Athletic build (5×%', 'Full body C', 6, 1), ('Athletic build (5×%', 'Onderlichaam A', 1, 3), ('Athletic build (5×%', 'Bovenlichaam A', 2, 4), ('Athletic build (5×%', 'Onderlichaam B', 3, 5), ('Athletic build (5×%', 'Bovenlichaam B', 5, 6),
  ('Kracht 5×%', 'Squat + bench volume', 6, 1), ('Kracht 5×%', 'Squat', 1, 3), ('Kracht 5×%', 'Bench press', 2, 4), ('Kracht 5×%', 'Deadlift', 3, 5), ('Kracht 5×%', 'Press + bovenlichaam', 5, 6),
  ('Powerbuilding (4×%', 'Press + armen', 5, 6), ('Spieropbouw bovenlichaam (4×%', 'Bovenlichaam volume', 5, 6),
  ('Vetverlies en conditie (6×%', 'Kracht bovenlichaam', 3, 2), ('Vetverlies en conditie (6×%', 'Intervallen', 2, 3), ('Vetverlies en conditie (6×%', 'Kracht full body', 5, 4), ('Vetverlies en conditie (6×%', 'Circuit', 4, 6),
  ('Hyrox elite (6×%', 'Engine', 5, 1), ('Hyrox elite (6×%', 'Compromised running', 5, 1), ('Hyrox elite (6×%', 'Kracht bovenlichaam%', 4, 2), ('Hyrox elite (6×%', 'Kracht bovenlichaam%', 3, 2),
  ('Hyrox elite (6×%', 'Intervallen%', 2, 3), ('Hyrox elite (6×%', 'Run-intervallen%', 2, 3), ('Hyrox elite (6×%', 'Kracht onderlichaam%', 1, 4), ('Hyrox elite (6×%', 'Duurloop%', 3, 5), ('Hyrox elite (6×%', 'Duurloop%', 4, 5),
  ('%triatlon%(4×%', 'Intervallen%', 4, 2), ('%triatlon%(4×%', 'Zwemmen%', 2, 3), ('%triatlon%(4×%', '%', 3, 4),
  ('%triatlon%(5×%', '%', 3, 5), ('%triatlon%(5×%', 'Zwemmen%', 5, 3), ('%triatlon%(6×%', 'Intervallen%', 3, 2), ('%triatlon%(6×%', 'Zwemmen%', 2, 3)
), todo as (
  select w.id, m.day from public.plan_workouts w join public.plans p on p.id = w.plan_id join moves m on p.title like m.plan and w.title like m.what and w.day = m.was
  where p.is_public and (p.title not like '%triatlon%' or not exists (select 1 from public.plan_workouts r where r.plan_id = w.plan_id and r.week = w.week and r.title like 'Wedstrijd%'))
)
update public.plan_workouts w set day = t.day from todo t where t.id = w.id;
