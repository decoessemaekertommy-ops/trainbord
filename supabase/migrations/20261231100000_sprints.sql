-- Sprints for the new goals in the generator: get faster, and faster and higher.
insert into public.exercises (slug, name, names, category, modality, tracking, equipment, primary_muscles, secondary_muscles, is_unilateral, instructions)
select v.slug, v.name, jsonb_build_object('en', v.en), t.category, t.modality, t.tracking, array[]::text[], array['hamstrings', 'glutes']::text[], array['quads', 'calves']::text[], false, v.ins
from (values
  ('build-up-run-10-m', 'Versnellingsloop 10 m', 'Build-up run 10 m', '{"nl": ["Zoek een rechte, vlakke strook met plaats om uit te lopen.", "Begin rustig en versnel gelijkmatig tot ongeveer 80 %.", "Loop rechtop, met ontspannen schouders en kaak.", "Loop rustig uit en wandel terug."]}'::jsonb),
  ('build-up-run-20-m', 'Versnellingsloop 20 m', 'Build-up run 20 m', '{"nl": ["Zoek een rechte, vlakke strook met plaats om uit te lopen.", "Begin rustig en versnel gelijkmatig tot ongeveer 80 %.", "Loop rechtop, met ontspannen schouders en kaak.", "Loop rustig uit en wandel terug."]}'::jsonb),
  ('build-up-run-40-m', 'Versnellingsloop 40 m', 'Build-up run 40 m', '{"nl": ["Zoek een rechte, vlakke strook met plaats om uit te lopen.", "Begin rustig en versnel gelijkmatig tot ongeveer 80 %.", "Loop rechtop, met ontspannen schouders en kaak.", "Loop rustig uit en wandel terug."]}'::jsonb),
  ('sprint-10-m', 'Sprint 10 m', '10 m sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Sta in spreidstand, met je gewicht op je voorste been.", "Duw krachtig naar achter weg, met grote armzwaai.", "Blijf de eerste passen laag en kom geleidelijk rechtop.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('sprint-20-m', 'Sprint 20 m', '20 m sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Sta in spreidstand, met je gewicht op je voorste been.", "Duw krachtig naar achter weg, met grote armzwaai.", "Blijf de eerste passen laag en kom geleidelijk rechtop.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('sprint-30-m', 'Sprint 30 m', '30 m sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Sta in spreidstand, met je gewicht op je voorste been.", "Versnel krachtig en kom na ongeveer 15 m rechtop.", "Loop rechtop verder, op je voorvoet en met hoge knieën.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('sprint-40-m', 'Sprint 40 m', '40 m sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Sta in spreidstand, met je gewicht op je voorste been.", "Versnel krachtig en kom na ongeveer 15 m rechtop.", "Loop rechtop verder, op je voorvoet en met hoge knieën.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('three-point-start-sprint-10-m', 'Sprint 10 m uit driepuntsstart', '10 m sprint from a three-point start', '{"nl": ["Warm goed op, met enkele versnellingen.", "Zet je sterkste voet voor en steun op de andere kant met één hand op de grond.", "Breng je gewicht naar voor, heupen iets hoger dan je schouders.", "Duw krachtig naar achter weg, met grote armzwaai.", "Blijf de eerste passen laag en kom geleidelijk rechtop.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('lying-start-sprint-10-m', 'Sprint 10 m uit lig', '10 m sprint from lying down', '{"nl": ["Warm goed op, met enkele versnellingen.", "Lig op je buik, met je handen naast je borst.", "Duw je snel recht en vertrek meteen.", "Blijf de eerste passen laag en kom geleidelijk rechtop.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('flying-sprint-10-m', 'Vliegende sprint 10 m', '10 m flying sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Bouw 15 m op tot je topsnelheid.", "Loop de 10 m daarna zo snel als je kan, rechtop en ontspannen.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('flying-sprint-20-m', 'Vliegende sprint 20 m', '20 m flying sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Bouw 20 m op tot je topsnelheid.", "Loop de 20 m daarna zo snel als je kan, rechtop en ontspannen.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb),
  ('resisted-sprint-15-m', 'Weerstandssprint 15 m', '15 m resisted sprint', '{"nl": ["Warm goed op, met enkele versnellingen.", "Kies een lichte heuvel, een lichte slee of een elastiek dat iemand vasthoudt.", "Leun met je hele lichaam naar voor en duw krachtig door.", "Word je veel trager dan zonder weerstand, neem dan minder weerstand.", "Loop rustig uit en rust volledig uit voor de volgende."]}'::jsonb)
) v(slug, name, en, ins)
cross join (select category, modality, tracking from public.exercises where slug = 'skater-jumps' and owner_id is null limit 1) t
where not exists (select 1 from public.exercises x where x.owner_id is null and (x.slug = v.slug or lower(x.name) = lower(v.name)));

-- With sprints, like with jumps, more repetitions are no record.
create or replace function private.no_record_for_jumps() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.metric in ('max_reps', 'e1rm') and (new.exercise_name ~* '\m(jumps?|bounds?|hops?)\M|sprong' and new.exercise_name !~* 'jump rope|jumping|touw|zonder sprong|burpee'
    or new.exercise_name ~* '^(vliegende |weerstands)?sprint \d|^versnellings(loop|drill)|^[ab]-skips') then return null; end if;
  return new;
end $$;
