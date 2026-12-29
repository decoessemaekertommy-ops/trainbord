-- Kracht 6x per week: squat, bench and deadlift came nearly every day. Now push, pull and legs twice, so every muscle gets at least 48 hours.
-- The new program stands next to the old one, which is archived: nothing is deleted.
do $$ declare o uuid := (select id from public.plans where title = 'Kracht 6× per week (hoge frequentie)' and is_public and archived_at is null); v uuid; begin
  if o is null then return; end if;
  insert into public.plans (owner_id, title, description, kind, duration_weeks, goal, sessions_per_week, level, is_public)
  select owner_id, 'Kracht 6× per week (push, pull, benen)', 'Voor ervaren sporters: zes dagen per week, verdeeld over duwen (borst, schouders, triceps), trekken (rug, biceps) en benen. Elke spier traint twee keer per week en krijgt telkens minstens 48 uur rust. 12 weken, 6 trainingen van ongeveer 60 minuten (maandag tot zaterdag, zondag rust). Slaap en eten zijn hier even belangrijk als de training.' || substring(description from position(E'\n\n' in description)), kind, duration_weeks, goal, sessions_per_week, level, true from public.plans where id = o returning id into v;
  insert into public.plan_workouts (owner_id, plan_id, week, day, position, title, kind, est_minutes, phase, notes)
  select owner_id, v, week, day, position, (array['Push: borst, schouders, triceps', 'Pull: rug, biceps', 'Benen', 'Push: borst, schouders, triceps', 'Pull: rug, biceps', 'Benen'])[day], kind, 60, phase, notes from public.plan_workouts where plan_id = o;
  insert into public.plan_items (plan_workout_id, position, exercise_name, group_label, sets, reps_min, reps_max, rest_s, duration_s, tempo, rpe, notes)
  select w.id, split_part(t, ':', 2)::int, r[2], nullif(r[3], ''), nullif(split_part(t, ':', 3), '')::int, nullif(r[4], '')::int, nullif(r[5], '')::int, nullif(r[6], '')::int, nullif(r[7], '')::int, nullif(r[8], ''), nullif(split_part(t, ':', 4), '')::numeric,
    (array['Rustig opwarmen, daarna dynamische mobiliteit voor de spieren van vandaag.', '', 'Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.', 'Per kant.', 'Praattempo: je kan nog volzinnen zeggen.', 'Rustig uitstappen en de spieren van vandaag rekken.', 'Per been. Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.', 'Per been.', 'Per arm.'])[r[9]::int + 1]
  from (select string_to_array(line, '|') r from unnest(string_to_array('1|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
1|Knieën intrekken op een fitbal||8|12|45||2/0/2|1|1:1:3:,2:1:3:
1|Bench press|A1|8|12|0||2/0/2|1|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
1|Push-ups|A2|8|12|60||4/2/1|2|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
1|Overhead press|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:4:8,4:4:2:5.5
1|Bird dog|B2|8|12|60||4/2/1|3|1:5:3:7,2:5:3:7.5,3:5:4:8,4:5:2:5.5
1|Incline dumbbell press||8|12|60||2/0/2|1|1:6:3:7,2:6:3:7.5,3:6:4:8,4:6:2:5.5
1|Rustig fietsen of wandelen 11 min|||||660||4|1:7::,2:7::
1|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:8::,7:8::,8:8::,9:6::,10:5::,11:5::,12:5::
2|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
2|Staande lift aan de kabel (van laag naar hoog)||8|12|45||2/0/2|3|1:1:3:,2:1:3:
2|Pull-ups|A1|8|12|0||2/0/2|2|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
2|TRX row|A2|8|12|60||4/2/1|2|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
2|Barbell row|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:4:8,4:4:2:5.5
2|Bird dog|B2|8|12|60||4/2/1|3|1:5:3:7,2:5:3:7.5,3:5:4:8,4:5:2:5.5
2|Chest-supported row||8|12|60||2/0/2|1|1:6:3:7,2:6:3:7.5,3:6:4:8,4:6:2:5.5
2|Rustig fietsen of wandelen 9 min|||||540||4|1:7::,2:7::
2|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:8::,7:8::,8:8::,9:6::,10:5::,11:5::,12:5::
3|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
3|Afwisselend hielen tikken||8|12|45||2/0/2|3|1:1:3:,2:1:3:
3|Back squat|A1|8|12|0||2/0/2|1|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
3|Step-ups|A2|8|12|60||4/2/1|6|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
3|Roemeense deadlift|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:4:8,4:4:2:5.5
3|Single-leg deadlift|B2|8|12|60||4/2/1|7|1:5:3:7,2:5:3:7.5,3:5:4:8,4:5:2:5.5
3|Bulgarian split squat||8|12|60||2/0/2|7|1:6:3:7,2:6:3:7.5,3:6:3:8,4:6:2:5.5
3|Rustig fietsen of wandelen 4 min|||||240||4|1:7::,2:7::
3|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:8::,7:8::,8:8::,9:7::,10:6::,11:6::,12:6::
4|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
4|Hanging knee raises||8|12|45||2/0/2|1|1:1:3:,2:1:3:
4|Dumbbell bench press|A1|8|12|0||2/0/2|1|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
4|Push-up op een fitbal|A2|8|12|60||4/2/1|2|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
4|Dumbbell shoulder press|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:4:8,4:4:2:5.5
4|Bird dog|B2|8|12|60||4/2/1|3|1:5:3:7,2:5:3:7.5,3:5:4:8,4:5:2:5.5
4|Push-ups||8|12|60||2/0/2|2|1:6:3:7,2:6:3:7.5,3:6:4:8,4:6:2:5.5
4|Rustig fietsen of wandelen 11 min|||||660||4|1:7::,2:7::
4|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:8::,7:8::,8:8::,9:8::,10:8::,11:8::,12:8::
5|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
5|Glute bridge met marcheren||8|12|45||2/0/2|3|1:1:3:,2:1:3:
5|Lat pulldown|A1|8|12|0||2/0/2|1|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
5|TRX row|A2|8|12|60||4/2/1|2|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
5|Seated cable row|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:4:8,4:4:2:5.5
5|Bird dog|B2|8|12|60||4/2/1|3|1:5:3:7,2:5:3:7.5,3:5:4:8,4:5:2:5.5
5|One-arm dumbbell row||8|12|60||2/0/2|8|1:6:3:7,2:6:3:7.5,3:6:4:8,4:6:2:5.5
5|Rustig fietsen of wandelen 7 min|||||420||4|1:7::,2:7::
5|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:8::,7:8::,8:8::,9:8::,10:8::,11:8::,12:8::
6|Opwarming 10 min|||||600||0|1:0::,2:0::,3:0::,4:0::,5:0::,6:0::,7:0::,8:0::,9:0::,10:0::,11:0::,12:0::
6|Plank punches||8|12|45||2/0/2|3|1:1:3:,2:1:3:
6|Deadlift|A1|8|12|0||2/0/2|1|1:2:3:7,2:2:3:7.5,3:2:4:8,4:2:2:5.5
6|Glute bridge op één been|A2|8|12|60||4/2/1|6|1:3:3:7,2:3:3:7.5,3:3:4:8,4:3:2:5.5
6|Leg press|B1|8|12|0||2/0/2|1|1:4:3:7,2:4:3:7.5,3:4:3:8,4:4:2:5.5
6|Reverse lunges|B2|8|12|60||4/2/1|7|1:5:3:7,2:5:3:7.5,3:5:3:8,4:5:2:5.5
6|Lateral lunges||8|12|60||2/0/2|7|1:6:3:7,2:6:3:7.5,3:6:3:8,4:6:2:5.5
6|Rustig fietsen of wandelen 4 min|||||240||4|1:7::,2:7::,7:7::,9:6::
6|Cooldown 5 min|||||300||5|1:8::,2:8::,3:7::,4:8::,5:8::,6:7::,7:8::,8:8::,9:7::,10:6::,11:6::,12:6::
1|Staande houthakker aan de kabel||8|12|45||2/0/2|3|3:1:3:,4:1:2:
2|Zijbrug met heupabductie||8|12|45||2/0/2|3|3:1:3:,4:1:2:
3|Crunch op een fitbal||8|12|45||2/0/2|1|3:1:3:,4:1:2:
4|Omgekeerde plank met been heffen||8|12|45||2/0/2|3|3:1:3:,4:1:2:
5|Hollow rocks||8|12|45||2/0/2|1|3:1:3:,4:1:2:
6|Russian twist||8|12|45||2/0/2|3|3:1:3:,4:1:2:
1|Rustig fietsen of wandelen 20 min|||||1200||4|4:7::
2|Rustig fietsen of wandelen 20 min|||||1200||4|4:7::
3|Rustig fietsen of wandelen 18 min|||||1080||4|4:7::
4|Rustig fietsen of wandelen 20 min|||||1200||4|4:7::
5|Rustig fietsen of wandelen 20 min|||||1200||4|4:7::
6|Rustig fietsen of wandelen 16 min|||||960||4|4:7::
1|Zijplank||||45|40||3|5:1:3:,6:1:3:
1|Bench press||8|10|60||2/0/2|1|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
1|Overhead press||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
1|Chest press machine||8|10|60||2/0/2|1|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
1|Cable lateral raise||10|12|60||2/0/2|1|5:5:3:7.5,6:5:3:8,7:5:3:8,8:5:3:6
1|Dips||10|12|60||2/0/2|2|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
1|Rustig fietsen of wandelen 10 min|||||600||4|5:7::
2|Reverse crunch aan de TRX||8|12|45||2/0/2|1|5:1:3:,6:1:3:
2|Pull-ups||8|10|60||2/0/2|2|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
2|Barbell row||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
2|Inverted row||8|10|60||2/0/2|2|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
2|Rear delt fly||10|12|60||2/0/2|1|5:5:3:7.5,6:5:3:8,7:5:3:8,8:5:3:6
2|Cable curl||10|12|60||2/0/2|1|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
2|Rustig fietsen of wandelen 12 min|||||720||4|5:7::,8:7::
3|Rugstrekking op een fitbal||8|12|45||2/0/2|1|5:1:3:,6:1:3:
3|Back squat||8|10|60||2/0/2|1|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
3|Roemeense deadlift met dumbbells||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
3|Bulgarian split squat||8|10|60||2/0/2|7|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
3|Leg curl op fitbal||10|12|60||2/0/2|1|5:5:3:7.5,6:5:3:8,7:5:3:8,8:5:3:6
3|Kuitpress op de beenpers||10|12|60||2/0/2|1|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
3|Rustig fietsen of wandelen 10 min|||||600||4|5:7::
4|Hollow hold||||45|40||1|5:1:3:,6:1:3:
4|Dumbbell bench press||8|10|60||2/0/2|1|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
4|Dumbbell shoulder press||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
4|Floor press met dumbbells||8|10|60||2/0/2|1|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
4|Lateral raises||10|12|60||2/0/2|1|5:5:3:7.5,6:5:3:8,7:5:3:8,8:5:3:6
4|Rope triceps pushdown||10|12|60||2/0/2|1|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
4|Rustig fietsen of wandelen 12 min|||||720||4|5:7::
5|Elleboog naar knie||8|12|45||2/0/2|3|5:1:3:,6:1:3:
5|Lat pulldown||8|10|60||2/0/2|1|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
5|Seated cable row||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
5|Seated row machine||8|10|60||2/0/2|1|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
5|Reverse fly machine||10|12|60||2/0/2|1|5:5:3:7.5,6:5:3:8,7:5:3:8,8:5:3:6
5|Preacher curl||10|12|60||2/0/2|1|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
5|Rustig fietsen of wandelen 10 min|||||600||4|5:7::,8:7::
6|Zijwaarts buigen met dumbbell||8|12|45||2/0/2|3|5:1:3:,6:1:3:
6|Deadlift||8|10|60||2/0/2|1|5:2:3:7.5,6:2:4:8,7:2:4:8.5,8:2:3:6
6|Front squat||8|10|60||2/0/2|1|5:3:3:7.5,6:3:4:8,7:3:4:8.5,8:3:3:6
6|Walking lunges||8|10|60||2/0/2|7|5:4:3:7.5,6:4:4:8,7:4:4:8.5,8:4:3:6
6|Barbell glute bridge||8|10|60||2/0/2|1|5:5:3:7.5,6:5:4:8,7:5:4:8.5,8:5:3:6
6|Seated calf raise||10|12|60||2/0/2|1|5:6:3:7.5,6:6:3:8,7:6:3:8,8:6:3:6
6|Rustig fietsen of wandelen 9 min|||||540||4|5:7::
1|Rustig fietsen of wandelen 5 min|||||300||4|6:7::,9:5::
2|Rustig fietsen of wandelen 7 min|||||420||4|6:7::,7:7::
3|Rustig fietsen of wandelen 5 min|||||300||4|6:7::
4|Rustig fietsen of wandelen 7 min|||||420||4|6:7::
5|Rustig fietsen of wandelen 5 min|||||300||4|6:7::,7:7::
1|Schaarbewegingen met de benen||8|12|45||2/0/2|1|7:1:3:,8:1:3:
1|Rustig fietsen of wandelen 7 min|||||420||4|7:7::
2|Back extensions||8|12|45||2/0/2|1|7:1:3:,8:1:3:
3|Plank shoulder taps||8|12|45||2/0/2|3|7:1:3:,8:1:3:
3|Rustig fietsen of wandelen 3 min|||||180||4|7:7::,9:6::
4|Fietscrunch||8|12|45||2/0/2|3|7:1:3:,8:1:3:
4|Rustig fietsen of wandelen 5 min|||||300||4|7:7::
5|Suitcase carry||||45|40||3|7:1:3:,8:1:3:
6|Cable crunch||8|12|45||2/0/2|1|7:1:3:,8:1:3:
1|Rustig fietsen of wandelen 12 min|||||720||4|8:7::
3|Rustig fietsen of wandelen 8 min|||||480||4|8:7::
4|Rustig fietsen of wandelen 10 min|||||600||4|8:7::
6|Rustig fietsen of wandelen 11 min|||||660||4|8:7::
1|Glute bridge met marcheren||8|12|45||2/0/2|3|9:1:3:,10:1:3:
1|Bench press||3|5|180||X/X/X|1|9:2:4:8,10:2:5:8.5,11:2:5:9,12:2:5:9
1|Overhead press||3|5|180||X/X/X|1|9:3:4:8,10:3:5:8.5,11:3:5:9,12:3:5:9
1|Incline bench press||6|8|90||2/0/2|1|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
2|Dead bug||8|12|45||2/0/2|3|9:1:3:,10:1:3:
2|Pull-ups||3|5|180||X/X/X|2|9:2:4:8,10:2:5:8.5,11:2:5:9,12:2:5:9
2|Barbell row||3|5|180||X/X/X|1|9:3:4:8,10:3:5:8.5,11:3:5:9,12:3:5:9
2|T-bar row||6|8|90||2/0/2|1|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
2|Rustig fietsen of wandelen 5 min|||||300||4|9:5::
3|Staande houthakker aan de kabel||8|12|45||2/0/2|3|9:1:3:,10:1:3:
3|Back squat||3|5|180||X/X/X|1|9:2:4:8,10:2:5:8.5,11:2:5:9,12:2:5:9
3|Sumo deadlift||6|8|90||2/0/2|1|9:3:3:8,10:3:3:8.5,11:3:3:9,12:3:3:9
3|Bulgarian split squat||6|8|90||2/0/2|7|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
3|Lying leg curl||8|10|90||2/0/2|1|9:5:3:8,10:5:3:8,11:5:3:8,12:5:3:8
4|Zijplank||||45|50||3|9:1:3:,10:1:3:
4|Dumbbell bench press||6|8|90||2/0/2|1|9:2:3:8,10:2:3:8.5,11:2:3:9,12:2:3:9
4|Dumbbell shoulder press||6|8|90||2/0/2|1|9:3:3:8,10:3:3:8.5,11:3:3:9,12:3:3:9
4|Incline dumbbell press||6|8|90||2/0/2|1|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
4|Cable lateral raise||8|10|90||2/0/2|1|9:5:3:8,10:5:3:8,11:5:3:8,12:5:3:8
4|Skull crusher met EZ-stang||8|10|90||2/0/2|1|9:6:3:8,10:6:3:8,11:6:3:8,12:6:3:8
4|Rustig fietsen of wandelen 3 min|||||180||4|9:7::,10:7::
5|Crunch op een fitbal||8|12|45||2/0/2|1|9:1:3:,10:1:3:
5|Lat pulldown||6|8|90||2/0/2|1|9:2:3:8,10:2:3:8.5,11:2:3:9,12:2:3:9
5|Seated cable row||6|8|90||2/0/2|1|9:3:3:8,10:3:3:8.5,11:3:3:9,12:3:3:9
5|Chest-supported row||6|8|90||2/0/2|1|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
5|Band pull-apart||8|10|90||2/0/2|1|9:5:3:8,10:5:3:8,11:5:3:8,12:5:3:8
5|Hammer curls||8|10|90||2/0/2|1|9:6:3:8,10:6:3:8,11:6:3:8,12:6:3:8
5|Rustig fietsen of wandelen 6 min|||||360||4|9:7::,10:7::,11:7::,12:7::
6|Omgekeerde plank met been heffen||8|12|45||2/0/2|3|9:1:3:,10:1:3:
6|Deadlift||3|5|180||X/X/X|1|9:2:4:8,10:2:5:8.5,11:2:5:9,12:2:5:9
6|Goblet squat||6|8|90||2/0/2|1|9:3:3:8,10:3:3:8.5,11:3:3:9,12:3:3:9
6|Walking lunges||6|8|90||2/0/2|7|9:4:3:8,10:4:3:8.5,11:4:3:9,12:4:3:9
6|Barbell glute bridge||6|8|90||2/0/2|1|9:5:3:8,10:5:3:8.5,11:5:3:9,12:5:3:9
1|Fallout aan de TRX||8|12|45||2/0/2|1|11:1:3:,12:1:3:
2|Pallof press met rotatie||8|12|45||2/0/2|3|11:1:3:,12:1:3:
3|Zijplank op de knieën||||45|50||3|11:1:3:,12:1:3:
4|Reverse crunch||8|12|45||2/0/2|1|11:1:3:,12:1:3:
4|Rustig fietsen of wandelen 6 min|||||360||4|11:7::,12:7::
5|Rugstrekking op een fitbal||8|12|45||2/0/2|1|11:1:3:,12:1:3:
6|Ab wheel rollout||8|12|45||2/0/2|1|11:1:3:,12:1:3:', E'\n')) line) x, unnest(string_to_array(r[10], ',')) t
  join public.plan_workouts w on w.plan_id = v and w.week = split_part(t, ':', 1)::int
  where w.day = r[1]::int;
  update public.plans set archived_at = now() where id = o;
end $$;
