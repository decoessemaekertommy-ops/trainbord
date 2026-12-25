-- Demo video of the goblet squat.
update public.exercises set media = '{"video":"media/exercises/goblet-squat.mp4","poster":"media/exercises/goblet-squat.jpg"}'
where owner_id is null and slug = 'goblet-squat';
