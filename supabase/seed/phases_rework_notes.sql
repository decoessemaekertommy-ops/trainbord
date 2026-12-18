-- After phases_rework_apply.sql: notes of program days that spoke about the old build-up (reps, lighter, heavier,
-- blocks, weeks) get a short note that fits their phase; empty notes get one in the first, lighter and last week.
-- Other tips stay. Original notes are in backup_phases_2026-12-16.json. Applied in production on 2026-12-16.
with p as (select plan_id, max(week) last_week from plan_workouts where phase is not null group by plan_id),
w as (select pw.id, pw.week, pw.phase, p.last_week, (pw.week - 1) % 4 bw,
        (select phase from plan_workouts n where n.plan_id = pw.plan_id and n.week = pw.week + 1 limit 1) next_phase, pw.notes
        from plan_workouts pw join p on p.plan_id = pw.plan_id where pw.phase is not null),
t as (select id, week, bw, last_week, notes, case
   when week = last_week then 'Laatste week: vergelijk je gewichten en herhalingen met week 1. Een goed moment om opnieuw te testen.'
   when bw = 3 then 'Lichtere week: een set minder en minder zwaar. Daarna start fase ' || next_phase || ' (' || (array['stabilisatie','kracht-uithouding','hypertrofie','maximale kracht','explosieve kracht'])[next_phase] || ').'
   when bw = 0 then 'Fase ' || phase || ' (' || (array['stabilisatie','kracht-uithouding','hypertrofie','maximale kracht','explosieve kracht'])[phase] || '): ' ||
        (array['12 tot 15 herhalingen, traag tempo 4/2/1 (4 s zakken, 2 s stil, 1 s omhoog), korte rust. Focus op controle en houding.',
               '8 tot 12 herhalingen, tempo 2/0/2, korte rust. Kies een gewicht waarbij je nog 2 à 3 herhalingen in reserve hebt.',
               '8 tot 10 herhalingen voor de grote oefeningen, tempo 2/0/2. Meer sets: het volume stijgt.',
               '3 tot 5 zware herhalingen op de basisoefeningen, explosief omhoog, 3 min rust. De andere oefeningen blijven lichter.',
               '3 tot 5 zware herhalingen of 8 tot 10 explosieve, zo snel mogelijk met controle, volledige rust.'])[phase]
   when bw = 1 then 'Iets zwaarder dan vorige week.'
   else 'Een set extra: de zwaarste week van deze fase.' end as n
 from w)
update plan_workouts pw set notes = t.n from t
 where pw.id = t.id and ((coalesce(t.notes, '') = '' and (t.bw in (0, 3) or t.week = t.last_week))
                         or t.notes ~* '(herhaling|lichter|zwaarder|volume omhoog|set extra|piekfase|\yblok \d|\yfase \d|\yweek \d|werkgewicht|rondes)');
-- a lighter week followed by the same phase
update plan_workouts pw set notes = 'Lichtere week: een set minder en minder zwaar. Daarna volgen 4 zwaardere weken in dezelfde fase.'
 where pw.phase is not null and pw.notes like 'Lichtere week: een set minder%Daarna start fase%'
   and exists (select 1 from plan_workouts n where n.plan_id = pw.plan_id and n.week = pw.week + 1 and n.phase = pw.phase);
-- fix (2026-12-18): the phase notes about reps and tempo belong to strength days only
update plan_workouts set notes = '' where phase is not null and kind <> 'strength' and notes ~ '^Fase [1-5] \((stabilisatie|kracht-uithouding|hypertrofie|maximale kracht|explosieve kracht)\): ';
