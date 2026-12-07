-- Heart rate zones for the running and cycling programs of coach Tommy.
-- Each run/ride part gets its zone in front of its notes; each program explains the zones in its description.
-- Safe to run twice: parts that already start with "Zone" and descriptions that already mention them are skipped.
with z(ord, pat, zone) as (values
  -- order matters: the first matching pattern wins
  (1, 'Eerst rustig, dan overschakelen. Marathontempo%', 'Zone 2, het laatste stuk zone 3 (70–80% HFmax)'),
  (2, 'Eerst rustig, dan overschakelen. HM-tempo%',      'Zone 2, het laatste stuk zone 4 (80–88% HFmax)'),
  (3, 'Praattempo%',                       'Zone 2 (60–70% HFmax)'),
  (4, 'Rustig en gelijkmatig%',            'Zone 2 (60–70% HFmax)'),
  (5, 'RPE 4 à 5%',                        'Zone 2 (60–70% HFmax)'),
  (6, 'Rustig inlopen%',                   'Zone 1–2 (50–70% HFmax); de versnellingen kort hoger'),
  (7, 'Rustig uitlopen%',                  'Zone 1 (50–60% HFmax)'),
  (8, 'Rustig opbouwen, 3× 30 s sneller%', 'Zone 1–2 (50–70% HFmax); de 30 s sneller in zone 3'),
  (9, 'Rustig opbouwen.',                  'Zone 1–2 (50–70% HFmax)'),
  (10, 'Rustig.',                           'Zone 1 (50–60% HFmax)'),
  (11, 'Rustig opbouwen, schouders los.',   'Zone 1 (50–60% HFmax)'),
  (12, 'Armen meebewegen%',                 'Zone 1 (50–60% HFmax)'),
  (13, 'Kuiten, hamstrings en heupen%',     'Zone 1 (50–60% HFmax)'),
  (14, 'Vlot:%',                            'Zone 3 (70–80% HFmax)'),
  (15, 'Marathontempo%',                    'Zone 3 (70–80% HFmax)'),
  (16, 'RPE 6 à 7%',                        'Zone 3 (70–80% HFmax)'),
  (17, 'Halvemarathontempo%',               'Zone 4 (80–88% HFmax)'),
  (18, 'HM-tempo%',                         'Zone 4 (80–88% HFmax)'),
  (19, 'Drempeltempo%',                     'Zone 4 (80–90% HFmax)'),
  (20, 'Hard = RPE 8%',                     'Zone 4 (85–90% HFmax)'),
  (21, '10 km-tempo%',                      'Zone 4–5 (85–92% HFmax)'),
  (22, '5 km-tempo%',                       'Zone 5 (90–95% HFmax)'),
  (23, 'Op je 5 km-tempo%',                 'Zone 5 (90–95% HFmax)'),
  (24, 'Iets sneller dan je 5 km-tempo%',   'Zone 5 (90–95% HFmax)'),
  (25, 'Krachtig, korte passen%',           'Zone 4–5 (85–95% HFmax) op het einde van de heuvel'),
  (26, 'Snel maar ontspannen, wandelend%',  'Zone 5: kort en snel, je hartslag loopt achter, ga op gevoel'),
  (27, 'Snel en ontspannen%',               'Zone 5: kort en snel, ga op gevoel'),
  (28, 'Soepel versnellen%',                'Kort en snel: je hartslag loopt achter, ga op gevoel'),
  (29, 'Rustig vertrekken%',                'Zone 3–4, de laatste kilometer(s) zone 5'),
  (30, 'Eerste km niet te snel%',           'Zone 4–5 (85–95% HFmax)'),
  (31, 'Eerste 2 km beheerst%',             'Zone 4 (85–90% HFmax), het einde zone 5'),
  (32, 'Eerste 5 km iets trager%',          'Zone 4 (80–88% HFmax)')
),
items as (
  select i.id, i.notes, i.exercise_name,
    (select zone from z where i.notes like z.pat order by z.ord limit 1) as zone
  from plan_items i join plan_workouts w on w.id = i.plan_workout_id join plans p on p.id = w.plan_id
  where p.owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and p.goal in ('running', 'cycling', 'triathlon') and i.notes not like 'Zone%'
)
update plan_items i set notes = items.zone || '. ' || items.notes
  from items where items.id = i.id and items.zone is not null;

update plans set description = description || E'\n\nHartslagzones (% van je maximale hartslag, HFmax):\n'
  || E'Zone 1 · 50–60% · herstel: wandelen, inlopen en uitlopen\n'
  || E'Zone 2 · 60–70% · rustig: praattempo, duurlopen en lange ritten\n'
  || E'Zone 3 · 70–80% · tempo: vlot, marathontempo\n'
  || E'Zone 4 · 80–90% · drempel: comfortabel zwaar, halve marathon- tot 10 km-tempo\n'
  || E'Zone 5 · 90–100% · maximaal: korte intervallen, 5 km-tempo, heuvels\n'
  || 'Je HFmax: het beste uit een test (bv. na opwarmen 3 min alles geven heuvel op), anders ongeveer 220 min je leeftijd. '
  || 'Geen hartslagmeter? Ga op gevoel: zone 2 is praattempo.'
 where owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and goal in ('running', 'cycling', 'triathlon') and description not like '%Hartslagzones%';

-- two sprint parts had no notes yet
update plan_items i set notes = 'Kort en snel: je hartslag loopt achter, ga op gevoel. Soepel versnellen tot bijna sprint.'
  from plan_workouts w join plans p on p.id = w.plan_id
 where w.id = i.plan_workout_id and p.owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and p.goal in ('running', 'cycling', 'triathlon')
   and i.notes = '' and i.exercise_name like '%versnellingen%';
