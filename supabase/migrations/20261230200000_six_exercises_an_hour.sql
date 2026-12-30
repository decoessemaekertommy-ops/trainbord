-- Every strength workout of an hour in the catalogue has at least six exercises next to the warm-up and the cool-down, and no
-- easy cycling to fill it up. Nothing is deleted: the easy cycling becomes an exercise, others are added after it, and lifts
-- with more than three sets give one back where it would take too long.
create or replace function private.six_exercises() returns void language plpgsql set search_path to '' as $$
declare
  w record; pick record; it record; n int; need int; put int; at_pos int; filler uuid; fill_min numeric; over numeric; names text; kind text; doses int; shift int;
begin
  for w in
    select pw.id, pw.day, p.title as plan from public.plan_workouts pw join public.plans p on p.id = pw.plan_id
     where p.is_public and p.archived_at is null and pw.kind = 'strength' and pw.est_minutes between 55 and 65 and pw.title !~* '1RM|^test\M|simulatie|wedstrijd'
  loop
    select count(*) filter (where i.sets is not null and i.exercise_name !~* '^(opwarming|dynamische|inlopen|warm|uitlopen|cool|lichte cooldown|stretch|rustig fietsen)'
             and (i.reps_min is not null or coalesce(i.duration_s, 0) <= 120)),
           string_agg(lower(i.exercise_name), ' | '), max(i.position)
      into n, names, at_pos from public.plan_items i where i.plan_workout_id = w.id;
    select i.id, i.duration_s / 60.0 into filler, fill_min from public.plan_items i where i.plan_workout_id = w.id and i.exercise_name ~* '^rustig fietsen of wandelen' order by i.position limit 1;
    if n = 0 then continue; end if;
    need := greatest(6 - n, case when filler is null then 0 else 1 end);
    if need = 0 then continue; end if;
    kind := case when w.plan ~* 'thuis|kettlebell|calisthenics|trail|50-plus|houding' then 'home'
                 when names ~ 'squat|deadlift|lunge|leg |hip thrust|step-up' and names !~ 'bench|press\M|row|pull|curls|raises' then 'legs'
                 when names !~ 'squat|deadlift|lunge|leg |hip thrust|step-up' and names ~ 'bench|press\M|row|pull' then 'upper' else 'full' end;
    doses := case when coalesce(fill_min, 0) >= 6 * need then 3 else 2 end;
    over := need * (case when doses = 3 then 6 else 4.3 end) - coalesce(fill_min, 0);
    put := 0;
    -- a cool-down stays the last row
    select count(*) into shift from public.plan_items i where i.plan_workout_id = w.id and i.exercise_name ~* '^(uitlopen|cool|lichte cooldown|stretch)' and i.position = at_pos;
    if shift > 0 then update public.plan_items i set position = i.position + 10 where i.plan_workout_id = w.id and i.position = at_pos; at_pos := at_pos - 1; end if;
    for pick in
      select x.* from (values
        ('legs', 1, 'Seated calf raise', 'calf|kuit', null::int, ''), ('legs', 2, 'Zijplank', 'zijplank|side plank|zijbrug', 30, 'Per kant.'), ('legs', 3, 'Seated leg curl', 'leg curl|nordic', null, ''),
        ('legs', 4, 'Dead bug', 'dead bug', null, 'Per kant.'), ('legs', 5, 'Pallof press', 'pallof|houthakker', null, 'Per kant.'), ('legs', 6, 'Reverse crunch', 'crunch|knee raise|leg raise', null, ''),
        ('upper', 1, 'Face pull', 'face pull|pull-apart|rear delt|reverse fly', null, ''), ('upper', 2, 'Hammer curls', 'hammer|barbell curl|biceps|preacher|cable curl|dumbbell curl', null, ''), ('upper', 3, 'Triceps pushdown', 'triceps|skull|dips', null, ''),
        ('upper', 4, 'Lateral raises', 'lateral raise', null, ''), ('upper', 5, 'Zijplank', 'zijplank|side plank|zijbrug', 30, 'Per kant.'), ('upper', 6, 'Dead bug', 'dead bug', null, 'Per kant.'),
        ('full', 1, 'Pallof press', 'pallof|houthakker', null, 'Per kant.'), ('full', 2, 'Seated calf raise', 'calf|kuit', null, ''), ('full', 3, 'Face pull', 'face pull|pull-apart|rear delt|reverse fly', null, ''),
        ('full', 4, 'Zijplank', 'zijplank|side plank|zijbrug', 30, 'Per kant.'), ('full', 5, 'Reverse crunch', 'crunch|knee raise|leg raise', null, ''), ('full', 6, 'Dead bug', 'dead bug', null, 'Per kant.'),
        ('home', 1, 'Dead bug', 'dead bug', null, 'Per kant.'), ('home', 2, 'Single-leg calf raise', 'calf|kuit', null, 'Per been.'), ('home', 3, 'Zijplank op de knieën', 'zijplank|side plank|zijbrug', 30, 'Per kant.'),
        ('home', 4, 'Bird dog', 'bird dog', null, 'Per kant.'), ('home', 5, 'Glute bridge', 'glute bridge|hip thrust|heupheffen', null, ''), ('home', 6, 'Plank', 'plank', 30, ''),
        ('home', 7, 'Superman', 'superman', null, ''), ('home', 8, 'Reverse crunch', 'crunch|knee raise|leg raise', null, '')
      ) x(k, ord, name, family, hold, note)
      where x.k = kind and names !~ x.family
      order by (x.ord + coalesce(w.day, 1)) % 8, x.ord limit need
    loop
      put := put + 1;
      if put = 1 and filler is not null then
        update public.plan_items set exercise_name = pick.name, exercise_id = null, sets = doses, reps_min = case when pick.hold is null then 10 end, reps_max = case when pick.hold is null then 12 end,
          rest_s = 60, duration_s = pick.hold, distance_m = null, tempo = null, rpe = null, group_label = null, notes = pick.note where id = filler;
      else
        at_pos := at_pos + 1;
        insert into public.plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, rest_s, duration_s, notes)
        values (w.id, at_pos, pick.name, doses, case when pick.hold is null then 10 end, case when pick.hold is null then 12 end, 60, pick.hold, pick.note);
      end if;
    end loop;
    update public.plan_items i set position = at_pos + 1 where i.plan_workout_id = w.id and shift > 0 and i.position >= at_pos + 1 and i.exercise_name ~* '^(uitlopen|cool|lichte cooldown|stretch)';
    -- too long now: a set less, the exercise with the most sets first, the last one of them first
    while over > 2 loop
      select i.id, i.rest_s into it from public.plan_items i where i.plan_workout_id = w.id and i.sets > 3 and i.group_label is null and i.reps_min is not null order by i.sets desc, i.position desc limit 1;
      exit when not found;
      update public.plan_items set sets = sets - 1 where id = it.id;
      over := over - (coalesce(it.rest_s, 60) + 35) / 60.0;
    end loop;
  end loop;
end $$;
revoke all on function private.six_exercises() from public, anon, authenticated;
