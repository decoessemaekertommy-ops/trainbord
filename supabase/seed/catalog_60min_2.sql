-- Second pass: every gym session of the catalogue (strength, muscle, fat loss, Hyrox, speed, team sport, and the gym
-- sessions of runners and swimmers) to 60 minutes: work between 42 and 48 minutes plus warm-up and stretching.
-- Sets first (2 to 6); time blocks (an AMRAP, EMOM or Hyrox block of more than 2 minutes) are made longer or shorter
-- (at most +60% or -40%) when sets are not enough. Deload, test and taper weeks stay lighter on purpose.
-- Old values go to private.backup_catalog_60min (the first value seen is kept).
do $$
declare
  w record; it record; work numeric; pass int; changed boolean; need numeric; nd int;
begin
  for w in
    select pw.id from public.plan_workouts pw join public.plans p on p.id = pw.plan_id
    where p.is_public and pw.kind in ('strength', 'hybrid', 'conditioning')
      and p.goal in ('strength', 'muscle', 'fat_loss', 'hyrox', 'speed', 'team_sport', 'running', 'swimming')
      and not (pw.title ~* 'deload|lichte|lichter|herstel|test|recovery|taper' or pw.notes ~* 'deload|lichtere week|taper')
  loop
    select coalesce(sum(coalesce(i.sets, 1) * (coalesce(i.duration_s, coalesce(i.reps_max, i.reps_min, 8) * 4) + coalesce(i.rest_s, 75))), 0) / 60.0
      into work from public.plan_items i where i.plan_workout_id = w.id;
    -- too short: more sets, then longer time blocks
    pass := 0;
    while work < 42 and pass < 4 loop
      changed := false;
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.sets is not null and i.sets < 6 and coalesce(i.duration_s, 0) <= 120 order by i.position loop
        exit when work >= 42;
        insert into private.backup_catalog_60min values ('sets', it.id, it.sets) on conflict do nothing;
        update public.plan_items set sets = sets + 1 where id = it.id;
        work := work + (coalesce(it.duration_s, coalesce(it.reps_max, it.reps_min, 8) * 4) + coalesce(it.rest_s, 75)) / 60.0;
        changed := true;
      end loop;
      exit when not changed;
      pass := pass + 1;
    end loop;
    if work < 42 then
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.duration_s > 120 order by i.duration_s * coalesce(i.sets, 1) desc loop
        exit when work >= 42;
        need := (45 - work) * 60 / coalesce(it.sets, 1);
        nd := least(round(it.duration_s * 1.6), it.duration_s + round(need))::int;
        nd := (round(nd / 60.0) * 60)::int;
        if nd > it.duration_s then
          insert into private.backup_catalog_60min values ('dur', it.id, it.duration_s) on conflict do nothing;
          update public.plan_items set duration_s = nd where id = it.id;
          work := work + (nd - it.duration_s) * coalesce(it.sets, 1) / 60.0;
        end if;
      end loop;
    end if;
    -- too long: fewer sets, then shorter time blocks
    pass := 0;
    while work > 48 and pass < 4 loop
      changed := false;
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.sets is not null and i.sets >= 3 order by i.position desc loop
        exit when work <= 48;
        insert into private.backup_catalog_60min values ('sets', it.id, it.sets) on conflict do nothing;
        update public.plan_items set sets = sets - 1 where id = it.id;
        work := work - (coalesce(it.duration_s, coalesce(it.reps_max, it.reps_min, 8) * 4) + coalesce(it.rest_s, 75)) / 60.0;
        changed := true;
      end loop;
      exit when not changed;
      pass := pass + 1;
    end loop;
    if work > 48 then
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.duration_s > 120 order by i.duration_s * coalesce(i.sets, 1) desc loop
        exit when work <= 48;
        need := (work - 45) * 60 / coalesce(it.sets, 1);
        nd := greatest(round(it.duration_s * 0.6), it.duration_s - round(need))::int;
        nd := greatest(180, (round(nd / 60.0) * 60)::int);
        if nd < it.duration_s then
          insert into private.backup_catalog_60min values ('dur', it.id, it.duration_s) on conflict do nothing;
          update public.plan_items set duration_s = nd where id = it.id;
          work := work - (it.duration_s - nd) * coalesce(it.sets, 1) / 60.0;
        end if;
      end loop;
    end if;
    insert into private.backup_catalog_60min select 'est', pw.id, pw.est_minutes from public.plan_workouts pw where pw.id = w.id on conflict do nothing;
    update public.plan_workouts set est_minutes = case when work between 40 and 50 then 60 else greatest(40, least(75, round(15 + work)::int)) end where id = w.id;
  end loop;
end $$;
