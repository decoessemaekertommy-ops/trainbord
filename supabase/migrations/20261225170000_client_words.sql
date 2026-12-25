-- For the client: a message notice opens the conversation, and the posture programs no longer hold instructions meant for the coach
-- (the coach reads those under the screening). Only the text of our own ready-made programs changes.
do $$
declare f text;
begin
  f := pg_get_functiondef('private.message_notice()'::regprocedure);
  if position($q$link := '/app';$q$ in f) = 0 then raise exception 'message_notice changed'; end if;
  execute replace(f, $q$link := '/app';$q$, $q$link := '/app/messages?c=' || new.coach_athlete_id;$q$);
end $$;

update public.plans set description = replace(description,
  'Doe op het einde de screening opnieuw en ga daarna verder met gewone personal training.',
  'Op het einde bekijkt je coach je houding opnieuw. Daarna ga je verder met gewone training.')
where goal = 'posture' and is_public and title like 'Houding: %';

update public.plan_workouts w set notes = replace(w.notes,
  'Laatste week: doe de screening opnieuw, met foto''s, en vergelijk met de eerste. Beter? Ga verder met gewone personal training. Nog niet? Herhaal blok 2.',
  'Laatste week: je coach bekijkt je houding opnieuw, met foto''s. Daarna spreken jullie af hoe je verdergaat.')
from public.plans p where p.id = w.plan_id and p.goal = 'posture' and p.is_public and p.title like 'Houding: %';

insert into public.exercise_aliases (alias, exercise_id)
select 'kuitstretch', id from public.exercises where name = 'Kuitstretch tegen de muur' and owner_id is null
on conflict do nothing;
