-- All ready-made programs checked against the rules of the generator. Nobody was following one of these at that moment.
create table if not exists private.plan_items_before_check as select i.* from public.plan_items i join public.plan_workouts w on w.id = i.plan_workout_id join public.plans p on p.id = w.plan_id where p.is_public and p.archived_at is null;
create table if not exists private.plan_workouts_before_check as select w.* from public.plan_workouts w join public.plans p on p.id = w.plan_id where p.is_public and p.archived_at is null;
revoke all on private.plan_items_before_check, private.plan_workouts_before_check from public, anon, authenticated;
create temp table c on commit drop as select i.id, i.plan_workout_id wid, i.exercise_name n, p.title, p.level, w.week, w.day, w.kind from public.plan_items i join public.plan_workouts w on w.id = i.plan_workout_id join public.plans p on p.id = w.plan_id where p.is_public and p.archived_at is null;

-- 1. pull-ups are for the advanced; the others pull down a bar or get help
update public.plan_items i set exercise_name = case when c.title like 'Athletic build%' or c.n = 'Pull-ups of assisted pull-ups' then 'Pull-up met hulp' when c.title like 'Calisthenics%' then 'Pull-up met hulpband' else 'Lat pulldown' end,
  notes = case when c.title like 'Boksen%' then '' else i.notes end
from c where c.id = i.id and c.level < 4 and c.n in ('Pull-ups', 'Chin-ups', 'Pull-ups of lat pulldown', 'Pull-ups of assisted pull-ups', 'Pull-ups met gewicht of lat pulldown');

-- 2. no easy cycling to fill the hour: a short piece goes and the workout is that much shorter, a long one is real endurance work
update public.plan_workouts w set est_minutes = greatest(20, 5 * round((w.est_minutes - f.m) / 5.0)::int)
from (select wid, sum(substring(n from '\d+')::int) m from c where n ~ '^Rustig fietsen of wandelen \d+ min' and substring(n from '\d+')::int < 15 group by wid) f where f.wid = w.id;
delete from public.plan_items i using c where c.id = i.id and c.n ~ '^Rustig fietsen of wandelen \d+ min' and substring(c.n from '\d+')::int < 15;
update public.plan_items i set exercise_name = replace(c.n, 'Rustig fietsen of wandelen', 'Rustig duurwerk') from c where c.id = i.id and c.n ~ '^Rustig fietsen of wandelen \d+ min' and substring(c.n from '\d+')::int >= 15;

-- 3. sprints: a full rest (about a minute for every ten metres), ticked off one by one so the rest starts by itself
update public.plan_items i set reps_min = 1, reps_max = 1, distance_m = null, rest_s = greatest(i.rest_s, case when c.n ~ '^Vliegende sprint 20' or c.n ~ '^Sprint 40' then 240 when c.n ~ '^Sprint 30' then 180 when c.n ~ '^Sprint 20' then 120 else 60 end)
from c where c.id = i.id and c.n ~ '^(Sprint \d+ m|Vliegende sprint|Weerstandssprint)' and i.sets is not null and i.reps_min is null;
-- the first two weeks: smooth running up to 80%, for everybody but the advanced; in the season they sprint already
update public.plan_items i set exercise_name = s.new, sets = s.sets, reps_min = s.lo, reps_max = s.hi, rest_s = s.rest, distance_m = null, notes = s.note
from c, (values ('^Vliegende sprint', 'Versnellingsloop 40 m', 3, 1, 1, 90, ''), ('^Sprint 40', 'Versnellingsloop 20 m', 2, 1, 1, 60, ''), ('^Sprint 30', 'Versnellingsloop 40 m', 3, 1, 1, 90, ''), ('^Sprint 20', 'Versnellingsloop 20 m', 4, 1, 1, 60, ''), ('^Sprint 10', 'Versnellingsloop 10 m', 4, 1, 1, 60, ''),
  ('^Weerstandssprint', 'Versnellingsdrill tegen de muur', 2, 6, 8, 45, 'Per been. Je lichaam in één schuine lijn, hoge knie.')) s(old, new, sets, lo, hi, rest, note)
where c.id = i.id and c.level < 4 and c.week <= 2 and c.title !~ '^In-season' and c.n ~ s.old;
update public.plan_items i set notes = 'Versnel rustig tot ongeveer 80 %. Loop rechtop, met ontspannen schouders, en loop rustig uit.' from c where c.id = i.id and i.exercise_name like 'Versnellingsloop %';

-- 4. the back is not trained hard two days in a row, nor the legs
update public.plan_items i set exercise_name = 'Barbell row' from c where c.id = i.id and c.title = 'Push / pull / legs (5× per week)' and c.day = 2 and c.n = 'Deadlift';
update public.plan_items i set exercise_name = 'Hip thrust', reps_min = 8, reps_max = 10, notes = '' from c where c.id = i.id and c.title like 'Kracht 5×%' and c.day = 5 and c.n in ('Pull-ups', 'Pull-ups met gewicht');
update public.plan_items i set exercise_name = 'Pull-ups', reps_min = 5, reps_max = 8 from c where c.id = i.id and c.title like 'Kracht 5×%' and c.day = 6 and c.n = 'Barbell row';

-- 5. the week of a triathlon: no tempo run after the intervals and no long run on the day before the race
create temp table easy on commit drop as select w.id, case when w.title like 'Lange duurloop%' then 20 else 25 end m from public.plan_workouts w join public.plans p on p.id = w.plan_id
where p.is_public and p.goal = 'triathlon' and w.week = p.duration_weeks and (w.day = 6 and w.title like 'Lange duurloop%' or w.title like 'Tempoloop%' and exists (select 1 from public.plan_workouts b where b.plan_id = p.id and b.week = w.week and b.day = w.day - 1 and b.title like 'Intervallen%'));
delete from public.plan_items i using easy where i.plan_workout_id = easy.id;
insert into public.plan_items (plan_workout_id, position, exercise_name, duration_s, notes) select id, 0, m || ' min heel rustig lopen', m * 60, 'Zone 1–2 (55–65% HFmax). Heel rustig: je kan makkelijk praten. Liever te traag dan te snel.' from easy;
update public.plan_workouts w set title = 'Herstelloop: ' || easy.m || ' min', est_minutes = easy.m from easy where w.id = easy.id;

-- 6. the core programs take longer than they said; the heaviest week gets one set less, so it still fits in an hour
update public.plan_items i set sets = i.sets - 1 from c where c.id = i.id and c.week = 3 and i.sets >= 4 and (c.title = 'Core en rug' or c.title = 'Core thuis' and c.day = 3);
update public.plan_workouts w set est_minutes = e.m from (values
('Core en mobiliteit (4× per week)',1,35,'{1,2,5,6}'),
('Core en mobiliteit (4× per week)',4,40,'{1,2,4}'),
('Core en mobiliteit (4× per week)',4,50,'{3}'),
('Core en mobiliteit (4× per week)',1,30,'{4,7,8}'),
('Core en mobiliteit (4× per week)',4,35,'{5,6,7,8}'),
('Core en mobiliteit (5× per week)',2,35,'{1,2,5,6}'),
('Core en mobiliteit (5× per week)',4,40,'{1,2,4}'),
('Core en mobiliteit (5× per week)',4,50,'{3}'),
('Core en mobiliteit (5× per week)',2,30,'{4,7,8}'),
('Core en mobiliteit (5× per week)',4,35,'{5,6,7,8}'),
('Core en rug',1,50,'{1,2,5,7,8}'),
('Core en rug',3,50,'{1,2,4}'),
('Core en rug',5,55,'{1,2,5,6,7,8}'),
('Core en rug',1,65,'{3}'),
('Core en rug',3,50,'{3}'),
('Core en rug',5,70,'{3}'),
('Core en rug',1,55,'{4,6}'),
('Core en rug',5,60,'{4}'),
('Core en rug',3,45,'{5,6,7,8}'),
('Core thuis',1,45,'{1,2,5,7,8}'),
('Core thuis',3,45,'{1,2,4,5,6,7,8}'),
('Core thuis',5,35,'{1,2,4,8}'),
('Core thuis',1,50,'{3,6}'),
('Core thuis',3,60,'{3}'),
('Core thuis',5,40,'{3,5,6,7}'),
('Core thuis',1,40,'{4}')
) e(title, day, m, weeks), public.plans p where p.id = w.plan_id and p.is_public and p.title = e.title and w.day = e.day and w.week = any(e.weeks::int[]) and w.kind = 'strength';
