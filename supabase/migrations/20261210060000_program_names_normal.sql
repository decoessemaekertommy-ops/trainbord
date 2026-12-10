-- The last half-Dutch names in programs, the way trainers say them ("Shoulder press met dumbbells" is "Dumbbell shoulder press").
create temp table ren (old text primary key, new text not null);
insert into ren values ('Shoulder press met dumbbells, zittend', 'Dumbbell shoulder press'), ('Shoulder press met dumbbells', 'Dumbbell shoulder press'), ('Overhead press met dumbbells', 'Dumbbell shoulder press'), ('Step-ups met dumbbells', 'Step-ups'), ('Walking lunges met dumbbells', 'Dumbbell walking lunges'), ('Kickback aan de kabel', 'Cable kickback'), ('Floor press met dumbbells', 'Dumbbell floor press'), ('Bent-over row met dumbbells', 'Dumbbell row'), ('Trap bar deadlift of deadlift met dumbbells', 'Trap bar deadlift of dumbbell deadlift'), ('Deadlift met dumbbells of een tas', 'Dumbbell deadlift of een zware tas'), ('Trap bar jump squat of jump squat met dumbbells', 'Trap bar jump squat of dumbbell jump squat');
update public.plan_items x set exercise_name = r.new from ren r where x.exercise_name = r.old;
update public.workout_exercises x set exercise_name = r.new from ren r where x.exercise_name = r.old;
update public.personal_records x set exercise_name = r.new from ren r where x.exercise_name = r.old;
drop table ren;
insert into public.exercise_aliases (alias, exercise_id)
  select a, e.id from (values ('dumbbell walking lunges', 'Walking lunges'), ('dumbbell row', 'One-arm dumbbell row'), ('dumbbell floor press', 'Floor press met dumbbells')) v(a, t)
  join public.exercises e on e.owner_id is null and e.name = v.t
  on conflict (alias) do update set exercise_id = excluded.exercise_id;
