-- Levels for the programs of the other goals (running got them in 20261203170000_plan_level.sql).
update public.plans set level = v.level
from (values
  ('Core thuis', 1), ('Gezonde rug en betere houding (2× per week)', 1), ('Mobiliteit en stretching', 1), ('Yoga voor sporters (2× per week)', 2), ('Core en rug', 2),
  ('Sneller fietsen (3× per week)', 3),
  ('Fit in 2× per week', 1), ('Afvallen en fit worden', 2), ('Bootcamp buiten (3× per week)', 2),
  ('Functional fitness: AMRAP, EMOM en Tabata (3× per week)', 3), ('Afvallen intensief (5× per week)', 3),
  ('Hyrox basis (2× per week)', 2), ('Hyrox in 12 weken', 3), ('Hyrox gevorderd (5× per week)', 4),
  ('Billen en benen thuis met een band (3× per week)', 1), ('Billen en benen (4× per week)', 2), ('Spieropbouw (hypertrofie)', 3), ('Push / pull / legs (5× per week)', 4),
  ('Kracht voor beginners', 1), ('Kracht en balans voor 50-plussers (2× per week)', 1), ('Kracht thuis met dumbbells (2× per week)', 1),
  ('Full body 2× per week', 2), ('Kracht voor lopers', 2), ('Kettlebell kracht en conditie (3× per week)', 2), ('Calisthenics basis (3× per week)', 2),
  ('Full body 3× per week', 3), ('Sneller en explosiever (3× per week)', 3), ('Hybride: kracht + lopen (4× per week)', 3),
  ('Upper/lower 4× per week', 4), ('Sterker worden (powerlifting-basis)', 4), ('Powerbuilding (4× per week)', 4),
  ('Beter borstcrawl zwemmen (2× per week)', 1), ('Zwemconditie (3× per week)', 2),
  ('In-season ploegsport (1× per week)', 2), ('In-season ploegsport (2× per week)', 2), ('Off-season ploegsport (2× per week)', 2), ('Pre-season ploegsport (2× per week)', 2),
  ('In-season ploegsport (3× per week)', 3), ('Off-season ploegsport (3× per week)', 3), ('Pre-season ploegsport (3× per week)', 3),
  ('Off-season ploegsport (4× per week)', 4), ('Pre-season ploegsport (4× per week)', 4)
) v(title, level)
where plans.owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and plans.title = v.title and plans.level is null;
