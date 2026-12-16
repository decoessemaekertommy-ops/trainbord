-- "Sterker worden (powerlifting-basis)", weeks 1–11 (week 12 is the 1RM test and stays):
--  · day 1 becomes the leg day: squat top set 1 × 4, back-offs 3 × 5 on feel (RPE 7), then leg extension,
--    lying leg curl, abductor and adductor machine, all 3 × 12
--  · day 5: bench press top set 1 × 3 and back-offs 3 × 5 (RPE 7)
--  · accessories 3 × 12: lat pulldown and back extensions (day 3), ab wheel rollout (day 5)
-- Light weeks 4 and 8 stay light: top set RPE 6, back-offs RPE 5. The rows before this change are kept in
-- backup_powerlifting_basis_2026-12-16.json.
do $$
declare
  pid constant uuid := '2ffc2e11-8576-48d0-b01a-f33ea386ac89';
  w record;
  light boolean;
  top numeric;
begin
  for w in select pw.id, pw.week, pw.day, pw.owner_id from public.plan_workouts pw where pw.plan_id = pid and pw.week between 1 and 11 loop
    light := w.week in (4, 8);
    if w.day = 1 then
      select greatest(8, coalesce(max(i.rpe), 8)) into top from public.plan_items i where i.plan_workout_id = w.id and i.exercise_name in ('Squat', 'Squat: top set');
      if light then top := 6; end if;
      update public.plan_workouts set title = 'Squat + benen' where id = w.id;
      delete from public.plan_items where plan_workout_id = w.id and position >= 1;
      insert into public.plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, rpe, rest_s, notes) values
        (w.id, 1, 'Squat: top set', 1, 4, 4, top, 240, 'Eén zware set van 4. RPE ' || replace(top::text, '.0', '') || ': nog ' || (10 - top)::int || ' herhalingen in reserve. Bouw op met 3 à 4 lichtere sets.'),
        (w.id, 2, 'Squat: back-off', 3, 5, 5, case when light then 5 else 7 end, 180, 'Lichter dan de top set, op gevoel: RPE ' || case when light then '5' else '7' end || ', nog ' || case when light then '5' else '3' end || ' herhalingen in reserve.'),
        (w.id, 3, 'Leg extension', 3, 12, 12, null, 75, ''),
        (w.id, 4, 'Lying leg curl', 3, 12, 12, null, 75, 'Hamstrings'),
        (w.id, 5, 'Abductorentoestel', 3, 12, 12, null, 60, ''),
        (w.id, 6, 'Adductorentoestel', 3, 12, 12, null, 60, '');
    elsif w.day = 3 then
      update public.plan_items set sets = 3, reps_min = 12, reps_max = 12 where plan_workout_id = w.id and exercise_name in ('Lat pulldown', 'Back extensions');
    elsif w.day = 5 then
      if not exists (select 1 from public.plan_items where plan_workout_id = w.id and exercise_name = 'Bench press: back-off') then
        select greatest(8, coalesce(max(i.rpe), 8)) into top from public.plan_items i where i.plan_workout_id = w.id and i.exercise_name = 'Bench press';
        if light then top := 6; end if;
        update public.plan_items set position = position + 1 where plan_workout_id = w.id and position >= 2;
        update public.plan_items set exercise_name = 'Bench press: top set', sets = 1, reps_min = 3, reps_max = 3, load_pct_1rm = null, rpe = top, rest_s = 240,
          notes = 'Eén zware set van 3. RPE ' || replace(top::text, '.0', '') || ': nog ' || (10 - top)::int || ' herhalingen in reserve. Bouw op met 3 à 4 lichtere sets.'
          where plan_workout_id = w.id and exercise_name = 'Bench press';
        insert into public.plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, rpe, rest_s, notes) values
          (w.id, 2, 'Bench press: back-off', 3, 5, 5, case when light then 5 else 7 end, 180, 'Lichter dan de top set, op gevoel: RPE ' || case when light then '5' else '7' end || ', nog ' || case when light then '5' else '3' end || ' herhalingen in reserve.');
      end if;
      update public.plan_items set sets = 3, reps_min = 12, reps_max = 12 where plan_workout_id = w.id and exercise_name = 'Ab wheel rollout';
    end if;
  end loop;
end $$;
