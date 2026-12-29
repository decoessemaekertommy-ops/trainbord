-- Kracht 6x: the same corrections as the generator. No bird dog after a press or a row, a front squat instead of a light goblet
-- squat in the heavy phase, and in that phase the heavy lifts come before the core. Nothing is deleted.
update public.plan_items i set exercise_name = case when w.day in (1, 4) then 'Shoulder press met één dumbbell' else 'Face pull' end, notes = case when w.day in (1, 4) then 'Per arm.' else '' end
  from public.plan_workouts w join public.plans p on p.id = w.plan_id
  where w.id = i.plan_workout_id and p.title = 'Kracht 6× per week (push, pull, benen)' and p.is_public and i.exercise_name = 'Bird dog' and i.group_label is not null;
update public.plan_items i set exercise_name = 'Front squat'
  from public.plan_workouts w join public.plans p on p.id = w.plan_id
  where w.id = i.plan_workout_id and p.title = 'Kracht 6× per week (push, pull, benen)' and p.is_public and i.exercise_name = 'Goblet squat' and w.week >= 9;
with l as (select w.id, max(i.position) as last from public.plan_workouts w join public.plans p on p.id = w.plan_id join public.plan_items i on i.plan_workout_id = w.id
  where p.title = 'Kracht 6× per week (push, pull, benen)' and p.is_public and w.week >= 9 and i.rpe is not null group by w.id)
update public.plan_items i set position = case when i.position = 1 then l.last else i.position - 1 end
  from l where i.plan_workout_id = l.id and i.position between 1 and l.last and exists (select 1 from public.plan_items c where c.plan_workout_id = l.id and c.position = 1 and c.rpe is null);
