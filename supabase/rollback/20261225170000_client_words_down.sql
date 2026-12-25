-- Puts the message notice and the program texts back.
do $$
declare f text := pg_get_functiondef('private.message_notice()'::regprocedure);
begin
  execute replace(f, $q$who := l.user_id; link := '/app/messages?c=' || new.coach_athlete_id;$q$, $q$who := l.user_id; link := '/app';$q$);
end $$;
update public.plans set description = replace(description, 'Op het einde bekijkt je coach je houding opnieuw. Daarna ga je verder met gewone training.',
  'Doe op het einde de screening opnieuw en ga daarna verder met gewone personal training.') where goal = 'posture' and is_public and title like 'Houding: %';
update public.plan_workouts w set notes = replace(w.notes, 'Laatste week: je coach bekijkt je houding opnieuw, met foto''s. Daarna spreken jullie af hoe je verdergaat.',
  'Laatste week: doe de screening opnieuw, met foto''s, en vergelijk met de eerste. Beter? Ga verder met gewone personal training. Nog niet? Herhaal blok 2.')
from public.plans p where p.id = w.plan_id and p.goal = 'posture' and p.is_public and p.title like 'Houding: %';
delete from public.exercise_aliases where alias = 'kuitstretch';
