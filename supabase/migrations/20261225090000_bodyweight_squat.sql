-- The plain squat without weight was missing from the library (the generator does use it, as "Squats"). With a demo video.
insert into public.exercises (slug, name, names, category, modality, tracking, equipment, primary_muscles, secondary_muscles, instructions, media)
select 'bodyweight-squat', 'Squat met lichaamsgewicht', '{"en":"Bodyweight squat"}', 'lower', 'strength', 'weight_reps', '{}', '{quads}', '{glutes,hamstrings,calves}',
  jsonb_build_object('nl', jsonb_build_array(
    'Sta met je voeten op schouderbreedte en je tenen licht naar buiten.',
    'Duw je heupen naar achteren en buig tegelijk je knieën. Strek je armen voor je uit om je evenwicht te houden.',
    'Zak tot je bovenbenen ongeveer horizontaal zijn. Hou je hielen op de grond, je rug recht en je knieën in de lijn van je tenen.',
    'Duw via je hele voet terug omhoog tot je weer rechtop staat.',
    'Te zwaar? Zak dan minder diep of squat naar een bank.')),
  '{"video":"media/exercises/bodyweight-squat.mp4","poster":"media/exercises/bodyweight-squat.jpg"}'
where not exists (select 1 from public.exercises where owner_id is null and slug = 'bodyweight-squat');

-- Not "squat" on its own: in programs that is the barbell squat ("Squat: top set").
insert into public.exercise_aliases (alias, exercise_id)
select a, e.id from public.exercises e, unnest(array['squats','air squat','air squats','lucht-squats','bodyweight squats','squat zonder gewicht','squats zonder gewicht']) a
where e.owner_id is null and e.slug = 'bodyweight-squat'
on conflict (alias) do nothing;
