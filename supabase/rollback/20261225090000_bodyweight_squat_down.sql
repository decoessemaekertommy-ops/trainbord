-- Rolls back 20261225090000_bodyweight_squat. Hides it instead of deleting, so programs and logs that use it keep working.
delete from public.exercise_aliases where exercise_id in (select id from public.exercises where owner_id is null and slug = 'bodyweight-squat');
update public.exercises set hidden = true where owner_id is null and slug = 'bodyweight-squat';
