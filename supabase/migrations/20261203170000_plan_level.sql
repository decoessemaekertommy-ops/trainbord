-- Programs get a level, so lists run from beginner to expert:
-- 1 beginner · 2 novice · 3 intermediate · 4 advanced · 5 expert. Null: not set.
alter table public.plans add column level smallint check (level between 1 and 5);

-- the running programs that already exist, with names that show how often you run
update public.plans set level = v.level, title = coalesce(v.new_title, plans.title)
from (values
  ('Beginnen met lopen (2× per week)', 1, null),
  ('5 km in 12 weken', 1, '5 km in 12 weken (3× per week)'),
  ('10 km in 12 weken', 2, '10 km in 12 weken (3× per week)'),
  ('5 km sneller lopen', 3, '5 km sneller (3× per week)'),
  ('Sneller lopen met heuvels en intervallen (3× per week)', 3, null),
  ('Trailrunning (3× per week)', 3, null),
  ('Halve marathon in 16 weken', 3, 'Halve marathon (4× per week)'),
  ('10 km sneller (4× per week)', 4, null),
  ('Halve marathon (5× per week)', 4, null),
  ('Marathon in 18 weken', 4, 'Marathon (4× per week)')
) v(title, level, new_title)
where plans.owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and plans.title = v.title and plans.goal = 'running';
