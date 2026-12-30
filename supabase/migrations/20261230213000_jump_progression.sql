-- Jumps for the new build-up in the generator: first landing, then real jumps, then straight up again from the floor.
insert into public.exercises (slug, name, names, category, modality, tracking, equipment, primary_muscles, secondary_muscles, is_unilateral, instructions)
select v.slug, v.name, jsonb_build_object('en', v.en), t.category, t.modality, t.tracking, v.eq, v.m1, v.m2, v.uni, v.ins
from (values
  ('squat-jump-held-landing', 'Squat jump met stille landing', 'Squat jump with a held landing', array[]::text[], array['quads']::text[], array['glutes','calves']::text[], false, '{"nl": ["Sta met je voeten op heupbreedte en zwaai je armen naar achter terwijl je licht door je knieën zakt.", "Spring recht omhoog.", "Land zacht op je hele voet, heupen naar achter en knieën boven je tenen.", "Blijf 2 seconden stil staan en kom dan pas recht voor de volgende sprong."]}'::jsonb),
  ('broad-jump-held-landing', 'Broad jump met stille landing', 'Broad jump with a held landing', array[]::text[], array['glutes']::text[], array['quads','hamstrings','calves']::text[], false, '{"nl": ["Sta met je voeten op heupbreedte, armen naar achter en je gewicht iets naar voor.", "Spring met twee voeten vooruit, ongeveer op driekwart van wat je kan.", "Land met beide voeten samen, heupen naar achter, en vang de sprong op met je benen.", "Blijf 2 seconden stil staan zonder nog een pasje te zetten."]}'::jsonb),
  ('skater-jump-held-landing', 'Skater jump met stille landing', 'Skater jump with a held landing', array[]::text[], array['glutes']::text[], array['quads','adductors','calves']::text[], true, '{"nl": ["Sta op één been, licht gebogen.", "Spring een korte afstand zijwaarts naar je andere been.", "Hou je knie boven je voet en laat ze niet naar binnen vallen.", "Sta 2 seconden stil op dat ene been en spring dan terug."]}'::jsonb),
  ('broad-jumps', 'Broad jumps', 'Broad jumps', array[]::text[], array['glutes']::text[], array['quads','hamstrings','calves']::text[], false, '{"nl": ["Sta met je voeten op heupbreedte en zwaai je armen naar achter.", "Zwaai je armen naar voor en spring met twee voeten zo ver mogelijk.", "Land zacht op twee voeten, met je heupen naar achter.", "Ga weer goed klaarstaan voor je opnieuw springt."]}'::jsonb),
  ('depth-jumps', 'Depth jumps', 'Depth jumps', array['box']::text[], array['quads']::text[], array['glutes','calves']::text[], false, '{"nl": ["Sta op een lage, stevige box van ongeveer 30 cm.", "Stap eraf, spring er niet af.", "Land op beide voeten en spring meteen zo hoog mogelijk omhoog.", "Land zacht, stap rustig terug op de box en neem je tijd."]}'::jsonb)
) v(slug, name, en, eq, m1, m2, uni, ins)
cross join (select category, modality, tracking from public.exercises where slug = 'skater-jumps' and owner_id is null limit 1) t
where not exists (select 1 from public.exercises x where x.owner_id is null and (x.slug = v.slug or lower(x.name) = lower(v.name)));

-- With jumps more repetitions are no record: a set of ten tired jumps is worse than four high ones. An estimated 1RM means nothing there either.
create or replace function private.no_record_for_jumps() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.metric in ('max_reps', 'e1rm') and new.exercise_name ~* '\m(jumps?|bounds?|hops?)\M|sprong' and new.exercise_name !~* 'jump rope|jumping|touw|zonder sprong|burpee' then return null; end if;
  return new;
end $$;
revoke all on function private.no_record_for_jumps() from public, anon, authenticated;
create or replace trigger no_record_for_jumps before insert on public.personal_records for each row execute function private.no_record_for_jumps();
