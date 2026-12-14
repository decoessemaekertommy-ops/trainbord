-- Gym sessions of the catalogue to about 60 minutes: warm-up and mobility (about 8 minutes), the work (about 45),
-- stretching (about 7). Only sets change: one more set on the first exercises of a short session, one less on the last
-- big exercises of a long one (2 to 5 sets). Runs, rides, swims, mobility, stretching and deload, test or taper weeks
-- are left alone. Every changed value is kept in private.backup_catalog_60min, to put back if wanted.
create table if not exists private.backup_catalog_60min (what text not null, id uuid not null, old int, primary key (what, id));

do $$
declare
  w record; it record; work numeric; est int; pass int; changed boolean;
begin
  for w in
    select pw.id from public.plan_workouts pw join public.plans p on p.id = pw.plan_id
    where p.is_public and pw.kind in ('strength', 'hybrid', 'conditioning')
      and p.goal in ('strength', 'muscle', 'fat_loss', 'hyrox', 'speed', 'team_sport', 'running', 'swimming', 'cycling', 'triathlon')
      and not (p.goal in ('cycling', 'triathlon') and pw.kind <> 'strength')
      and not (pw.title ~* 'deload|lichte|lichter|herstel|test|recovery|taper' or pw.notes ~* 'deload|lichtere week|taper')
  loop
    select coalesce(sum(coalesce(i.sets, 1) * (coalesce(i.duration_s, coalesce(i.reps_max, i.reps_min, 8) * 4) + coalesce(i.rest_s, 75))), 0) / 60.0
      into work from public.plan_items i where i.plan_workout_id = w.id;
    pass := 0;
    while work < 40 and pass < 3 loop          -- short: one more set, first exercises first
      changed := false;
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.sets is not null and i.sets < 5 and coalesce(i.duration_s, 0) <= 120 order by i.position loop
        exit when work >= 40;
        insert into private.backup_catalog_60min values ('sets', it.id, it.sets) on conflict do nothing;
        update public.plan_items set sets = sets + 1 where id = it.id;
        work := work + (coalesce(it.duration_s, coalesce(it.reps_max, it.reps_min, 8) * 4) + coalesce(it.rest_s, 75)) / 60.0;
        changed := true;
      end loop;
      exit when not changed;
      pass := pass + 1;
    end loop;
    pass := 0;
    while work > 52 and pass < 3 loop          -- long: one set less, last big exercises first
      changed := false;
      for it in select i.* from public.plan_items i where i.plan_workout_id = w.id and i.sets is not null and i.sets >= 4 order by i.position desc loop
        exit when work <= 50;
        insert into private.backup_catalog_60min values ('sets', it.id, it.sets) on conflict do nothing;
        update public.plan_items set sets = sets - 1 where id = it.id;
        work := work - (coalesce(it.duration_s, coalesce(it.reps_max, it.reps_min, 8) * 4) + coalesce(it.rest_s, 75)) / 60.0;
        changed := true;
      end loop;
      exit when not changed;
      pass := pass + 1;
    end loop;
    est := greatest(40, least(70, round(15 + work)::int));
    insert into private.backup_catalog_60min select 'est', pw.id, pw.est_minutes from public.plan_workouts pw where pw.id = w.id on conflict do nothing;
    update public.plan_workouts set est_minutes = est where id = w.id;
  end loop;
end $$;
