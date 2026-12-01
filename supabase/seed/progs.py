"""Strength/conditioning/mobility programs -> compact SQL that expands weeks server-side.

Per program one statement:
  plan insert -> workouts (templates x weeks) -> items (templates x weeks, with progression).
Item modes:  f fixed | a sets+da | t sets+da and time*tm | d time*tm only | m main lift from week row
Name placeholders: {s} = seconds, {m} = minutes (after scaling).
"""
import sys
OWNER = '956d1b48-5544-4e86-8602-9c85cc2de5b5'

def q(v):
    if v is None: return 'null'
    if isinstance(v, (int, float)): return repr(v) if isinstance(v, float) else str(v)
    return "'" + str(v).replace("'", "''") + "'"

def I(name, mode='a', sets=3, r=None, dur=None, rest=90, dist=None, note=''):
    r1, r2 = (r if isinstance(r, tuple) else (r, r)) if r is not None else (None, None)
    return dict(n=name, mode=mode, sets=sets, r1=r1, r2=r2, dur=dur, rest=rest, dist=dist, note=note)

def WK(w, ms=None, r=None, pct=None, rpe=None, da=0, tm=100, note=''):
    r1, r2 = (r if isinstance(r, tuple) else (r, r)) if r is not None else (None, None)
    return (w, ms, r1, r2, pct, rpe, da, tm, note)

class P:
    def __init__(s, title, kind, weeks, desc):
        s.title, s.kind, s.desc, s.weeks, s.wt, s.it = title, kind, desc, weeks, [], []
    def day(s, day, title, kind, est, items, wf=1, wt=99, note=''):
        s.wt.append((day, title, kind, est, wf, wt, note))
        for i, it in enumerate(items):
            s.it.append((day, wf, wt, i, it))
        return s

    def sql(s):
        notes = {}
        def nid(t):
            if not t: return 'null'
            notes.setdefault(t, len(notes) + 1)
            return str(notes[t])
        wk = ', '.join('(' + ','.join(q(x) for x in r) + ')' for r in s.weeks)
        wt = ', '.join('(' + ','.join(q(x) for x in r) + ')' for r in s.wt)
        it = ', '.join('(' + ','.join([q(d), q(f), q(t), q(i), q(x['n']), q(x['mode']), q(x['sets']), q(x['r1']), q(x['r2']),
                                       q(x['dur']), q(x['rest']), q(x['dist']), nid(x['note'])]) + ')' for d, f, t, i, x in s.it)
        nt = ', '.join(f'({i},{q(t)})' for t, i in notes.items())
        return f"""with p as (insert into public.plans (owner_id, title, description, kind, duration_weeks)
  values ('{OWNER}', {q(s.title)}, {q(s.desc)}, {q(s.kind)}::workout_kind, {len(s.weeks)}) returning id),
k as (select w::int, ms::int, r1::int, r2::int, pct::numeric, rpe::numeric, da::int, tm::int, note::text from (values {wk}) v(w, ms, r1, r2, pct, rpe, da, tm, note)),
t(day, title, kind, est, wf, wt, note) as (values {wt}),
i as (select day::int, wf::int, wt::int, pos::int, n::text, mode::text, sets::int, r1::int, r2::int, dur::int, rest::int, dist::numeric, x::int from (values {it}) v(day, wf, wt, pos, n, mode, sets, r1, r2, dur, rest, dist, x)),
n(x, txt) as (values {nt or '(0, null)'}),
w as (insert into public.plan_workouts (owner_id, plan_id, week, day, position, title, kind, est_minutes, notes)
  select '{OWNER}', p.id, k.w, t.day, row_number() over (partition by k.w order by t.day) - 1, t.title, t.kind::workout_kind, t.est,
         case when t.day = min(t.day) over (partition by k.w) and k.note <> '' then k.note else t.note end
  from p, k join t on k.w between t.wf and t.wt
  returning id, week, day),
x as (select w.id, i.pos, i.mode, i.n, i.rest, i.dist, i.x, k.*, i.sets as isets, i.r1 as ir1, i.r2 as ir2,
        case when i.mode in ('t','d') then (round(i.dur * k.tm / 500.0) * 5)::int else i.dur end as d
      from w join k on k.w = w.week join i on i.day = w.day and w.week between i.wf and i.wt)
insert into public.plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, load_pct_1rm, rpe, duration_s, rest_s, distance_m, notes)
select x.id, x.pos, replace(replace(x.n, '{{s}}', coalesce(x.d::text, '')), '{{m}}', coalesce(round(x.d / 60.0)::text, '')),
  case x.mode when 'm' then x.ms when 'a' then greatest(1, x.isets + x.da) when 't' then greatest(1, x.isets + x.da) else x.isets end,
  case when x.mode = 'm' then x.r1 else x.ir1 end, case when x.mode = 'm' then x.r2 else x.ir2 end,
  case when x.mode = 'm' then x.pct end, case when x.mode = 'm' then x.rpe end,
  x.d, x.rest, x.dist, coalesce(n.txt, '')
from x left join n on n.x = x.x;
"""

PROGS = []
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, daarna heupen, schouders en enkels mobiliseren en 2 lichte sets van de eerste oefening.')
WARM5 = I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig fietsen of roeien en een paar lichte sets van de eerste oefening.')
RIR = 'Laat 2 à 3 herhalingen in reserve: stop voor je techniek slechter wordt.'

# 1 ---------------------------------------------------------------- Kracht voor beginners
p = P('Kracht voor beginners', 'strength',
      [WK(1, da=0, note='Week 1: leer de bewegingen. Licht gewicht, perfecte techniek.'), WK(2), WK(3, da=1), WK(4, da=1),
       WK(5, note='Nieuwe fase: meer vrije gewichten en iets zwaarder (8 tot 10 herhalingen).'), WK(6), WK(7, da=1), WK(8, da=1)],
      'Voor nieuwe klanten die nog weinig of geen krachttraining deden. 8 weken, 3 trainingen per week (A, B, C). Lukt maar 2 keer per week? Doe A en B. '
      'Week 1 tot 4: de basisbewegingen leren met toestellen en dumbbells. Week 5 tot 8: meer vrije gewichten en iets zwaarder. '
      'Kies altijd een gewicht waarbij je nog 2 à 3 herhalingen in reserve hebt.')
p.day(1, 'Training A', 'strength', 45, [WARM5, I('Leg press', sets=2, r=(10, 12), note=RIR), I('Chest press (toestel)', sets=2, r=(10, 12)),
      I('Lat pulldown', sets=2, r=(10, 12), note='Trek naar je borst, schouders laag.'), I('Box squat met dumbbell', sets=2, r=10, note='Zit kort op de bank en sta op zonder te veren.'),
      I('Dead bug', 'f', 2, r=8, rest=45, note='8 per kant. Onderrug blijft op de grond.'), I('Farmers carry 30 m', 'f', 2, rest=60, note='Rechte rug, schouders laag.')], 1, 4)
p.day(3, 'Training B', 'strength', 45, [WARM5, I('Roemeense deadlift met dumbbells', sets=2, r=10, note='Heupen naar achteren, rug recht. Oefen eerst met een stok.'),
      I('Seated row (toestel)', sets=2, r=(10, 12)), I('Shoulder press met dumbbells, zittend', sets=2, r=(10, 12)),
      I('Step-ups', sets=2, r=8, note='8 per been, op een bank op kniehoogte.'), I('Glute bridge', sets=2, r=12, rest=60),
      I('Plank {s} s', 't', 2, dur=20, rest=45, note='Lichaam in één lijn, buik en billen aanspannen.')], 1, 4)
p.day(5, 'Training C', 'strength', 45, [WARM5, I('Goblet squat', sets=2, r=10, note='Borst omhoog, knieën in de lijn van de tenen.'),
      I('Incline dumbbell press', sets=2, r=(10, 12)), I('Dumbbell row met één arm', sets=2, r=10, note='10 per arm.'),
      I('Leg curl (toestel)', sets=2, r=12, rest=60), I('Pallof press', 'f', 2, r=10, rest=45, note='10 per kant. Weersta de draaiing.'),
      I('Suitcase carry 20 m', 'f', 2, rest=60, note='Per kant. Blijf rechtop, niet naar opzij hangen.')], 1, 4)
p.day(1, 'Training A', 'strength', 50, [WARM5, I('Back squat', sets=3, r=8, rest=120, note='Begin met de lege stang. ' + RIR),
      I('Dumbbell bench press', sets=3, r=(8, 10)), I('Lat pulldown', sets=3, r=(8, 10)), I('Walking lunges', 'f', 3, r=8, note='8 per been.'),
      I('Dead bug', 'f', 3, r=10, rest=45, note='10 per kant.'), I('Farmers carry 40 m', 'f', 3, rest=60)], 5, 8)
p.day(3, 'Training B', 'strength', 50, [WARM5, I('Roemeense deadlift met stang', sets=3, r=8, rest=120, note=RIR),
      I('Seated cable row', sets=3, r=(8, 10)), I('Shoulder press staand', sets=3, r=(8, 10)), I('Step-ups met dumbbells', 'f', 3, r=8, note='8 per been.'),
      I('Hip thrust', sets=3, r=10), I('Side plank {s} s', 't', 3, dur=20, rest=45, note='Per kant.')], 5, 8)
p.day(5, 'Training C', 'strength', 50, [WARM5, I('Trap bar deadlift', sets=3, r=(6, 8), rest=120, note='Of deadlift met dumbbells. ' + RIR),
      I('Push-ups', sets=3, r=(6, 12), rest=60, note='Te zwaar? Handen op een bank.'), I('Dumbbell row met één arm', sets=3, r=10),
      I('Bulgarian split squat', 'f', 2, r=8, note='8 per been.'), I('Leg curl (toestel)', 'f', 2, r=(10, 12), rest=60), I('Farmers carry 40 m', 'f', 3, rest=60)], 5, 8)
PROGS.append(p)

# 2 ---------------------------------------------------------------- Full body 3x
BLOCK = [WK(1, 3, 10, None, 7, 0, note='Blok 1 (week 1 tot 4): 10 herhalingen, techniek en volume.'), WK(2, 4, 10, None, 7, 1), WK(3, 4, 10, None, 8, 1),
         WK(4, 2, 10, None, 6, -1, note='Lichtere week: minder sets, lichter gewicht.'),
         WK(5, 4, 8, None, 7, 0, note='Blok 2 (week 5 tot 8): 8 herhalingen, zwaarder.'), WK(6, 4, 8, None, 8, 1), WK(7, 5, 8, None, 8, 1),
         WK(8, 2, 8, None, 6, -1, note='Lichtere week.'),
         WK(9, 4, 6, None, 8, 0, note='Blok 3 (week 9 tot 12): 5 à 6 herhalingen, kracht.'), WK(10, 5, 6, None, 8, 1), WK(11, 5, 5, None, 9, 1),
         WK(12, 3, 5, None, 7, 0, note='Laatste week: iets lichter. Noteer je gewichten en vergelijk met week 1.')]
MAIN = 'Sets, herhalingen en RPE veranderen per week. RPE 7 = nog 3 herhalingen in reserve, RPE 8 = nog 2, RPE 9 = nog 1.'
p = P('Full body 3× per week', 'strength', BLOCK,
      'Voor wie al wat ervaring heeft met krachttraining. 12 weken, 3 full-body trainingen per week (maandag, woensdag, vrijdag). '
      'De hoofdoefeningen worden elke week zwaarder: van 10 naar 5 herhalingen, gestuurd met RPE (hoe zwaar het voelt). Elke 4de week is lichter.')
p.day(1, 'Full body A', 'strength', 60, [WARM, I('Back squat', 'm', rest=150, note=MAIN), I('Bench press', 'm', rest=150, note=MAIN),
      I('Seated cable row', sets=3, r=(10, 12)), I('Roemeense deadlift', sets=3, r=(8, 10)), I('Plank {s} s', 'f', 3, dur=40, rest=45)])
p.day(3, 'Full body B', 'strength', 60, [WARM, I('Deadlift', 'm', rest=180, note=MAIN), I('Overhead press', 'm', rest=150, note=MAIN),
      I('Pull-ups of lat pulldown', sets=3, r=(6, 10)), I('Bulgarian split squat', sets=3, r=8, note='8 per been.'), I('Face pulls', 'f', 3, r=15, rest=60)])
p.day(5, 'Full body C', 'strength', 55, [WARM, I('Hip thrust', sets=3, r=(8, 10)), I('Incline dumbbell press', sets=3, r=(8, 12)),
      I('Dumbbell row met één arm', sets=3, r=10, note='10 per arm.'), I('Walking lunges', sets=3, r=10, note='10 per been.'),
      I('Hanging knee raises', 'f', 3, r=12, rest=60), I('Farmers carry 40 m', 'f', 3, rest=60)])
PROGS.append(p)

# 3 ---------------------------------------------------------------- Upper/lower 4x
p = P('Upper/lower 4× per week', 'strength', BLOCK,
      'Voor gevorderden die meer volume willen. 12 weken, 4 trainingen per week: maandag upper, dinsdag lower, donderdag upper, vrijdag lower. '
      'De hoofdoefeningen gaan van 10 naar 5 herhalingen, gestuurd met RPE. Elke 4de week is lichter.')
p.day(1, 'Upper A', 'strength', 65, [WARM, I('Bench press', 'm', rest=150, note=MAIN), I('Barbell row', 'm', rest=120, note=MAIN),
      I('Overhead press met dumbbells', sets=3, r=(8, 10)), I('Lat pulldown', sets=3, r=(10, 12)), I('Biceps curl', 'f', 3, r=12, rest=60), I('Triceps pushdown', 'f', 3, r=12, rest=60)])
p.day(2, 'Lower A', 'strength', 65, [WARM, I('Back squat', 'm', rest=180, note=MAIN), I('Roemeense deadlift', sets=3, r=(8, 10), rest=120),
      I('Leg press', sets=3, r=12), I('Leg curl', sets=3, r=12, rest=60), I('Staande calf raise', 'f', 4, r=12, rest=60), I('Ab wheel rollout', 'f', 3, r=10, rest=60)])
p.day(4, 'Upper B', 'strength', 65, [WARM, I('Overhead press', 'm', rest=150, note=MAIN), I('Pull-ups', sets=4, r=(6, 10), rest=120, note='Met gewicht als 10 lukt, met band als 6 niet lukt.'),
      I('Incline dumbbell press', sets=3, r=(8, 12)), I('Chest-supported row', sets=3, r=(10, 12)), I('Lateral raises', 'f', 3, r=15, rest=60), I('Hammer curls', 'f', 3, r=12, rest=60)])
p.day(5, 'Lower B', 'strength', 65, [WARM, I('Deadlift', 'm', rest=180, note=MAIN), I('Front squat', sets=3, r=(6, 8), rest=120),
      I('Bulgarian split squat', sets=3, r=8, note='8 per been.'), I('Hip thrust', sets=3, r=10), I('Seated calf raise', 'f', 3, r=15, rest=60), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
PROGS.append(p)

# 4 ---------------------------------------------------------------- Powerlifting basis
PCT = '% van je 1RM (je maximale gewicht voor 1 herhaling). Geen 1RM? Schat het: gewicht van een zware set van 5 × 1,15.'
p = P('Sterker worden (powerlifting-basis)', 'strength',
      [WK(1, 4, 8, 65, 6, note='Bepaal of schat eerst je 1RM voor squat, bench press en deadlift. Alle percentages zijn daarop gebaseerd.'),
       WK(2, 4, 8, 67.5, 7), WK(3, 4, 6, 72.5, 7), WK(4, 3, 5, 60, 5, -1, note='Lichtere week.'),
       WK(5, 5, 5, 75, 7), WK(6, 5, 5, 77.5, 8), WK(7, 4, 4, 80, 8), WK(8, 3, 3, 65, 5, -1, note='Lichtere week.'),
       WK(9, 4, 3, 85, 8), WK(10, 3, 2, 87.5, 8.5), WK(11, 3, 1, 90, 9, -1, note='Zware singles: perfecte techniek, geen grinders.'),
       WK(12, note='Testweek: nieuwe 1RM voor squat, bench press en deadlift. Neem een spotter of safety bars.')],
      'Squat, bench press en deadlift sterker maken. 12 weken, 3 trainingen per week (maandag, woensdag, vrijdag), met percentages van je 1RM. '
      'Van 8 herhalingen op 65% naar singles op 90%, met een lichtere week om de 4 weken en een testweek op het einde.')
p.day(1, 'Squat + bench', 'strength', 75, [WARM, I('Squat', 'm', rest=180, note=PCT), I('Bench press', 'm', rest=180, note=PCT),
      I('Roemeense deadlift', sets=3, r=8, rest=120), I('Dumbbell row', sets=3, r=10), I('Plank {s} s', 'f', 3, dur=45, rest=45)], 1, 11)
p.day(3, 'Deadlift', 'strength', 70, [WARM, I('Deadlift', 'm', rest=180, note=PCT), I('Overhead press', sets=3, r=(6, 8), rest=120),
      I('Paused squat', sets=3, r=4, rest=120, note='2 s stil onderaan, op 60 à 65% van je squat-1RM.'), I('Lat pulldown', sets=3, r=10), I('Back extension', 'f', 3, r=12, rest=60)], 1, 11)
p.day(5, 'Bench + squat assistentie', 'strength', 70, [WARM, I('Bench press', 'm', rest=180, note=PCT), I('Front squat', sets=3, r=5, rest=150),
      I('Close-grip bench press', sets=3, r=(6, 8), rest=120), I('Chin-ups', sets=3, r=(6, 10), rest=90), I('Ab wheel rollout', 'f', 3, r=10, rest=60)], 1, 11)
TEST = 'Opbouwen: 5× 50%, 3× 70%, 2× 80%, 1× 90%, dan 1 tot 3 pogingen op een nieuw maximum. 3 à 5 min rust.'
p.day(1, 'Test: squat', 'strength', 60, [WARM, I('Squat: 1RM-test', 'f', None, rest=240, note=TEST), I('Lichte cooldown {m} min', 'f', None, dur=600, rest=None, note='Rustig fietsen en stretchen.')], 12, 12)
p.day(3, 'Test: bench press', 'strength', 60, [WARM, I('Bench press: 1RM-test', 'f', None, rest=240, note=TEST + ' Altijd met spotter.'), I('Lichte cooldown {m} min', 'f', None, dur=600, rest=None, note='Rustig fietsen en stretchen.')], 12, 12)
p.day(5, 'Test: deadlift', 'strength', 60, [WARM, I('Deadlift: 1RM-test', 'f', None, rest=240, note=TEST), I('Lichte cooldown {m} min', 'f', None, dur=600, rest=None, note='Rustig fietsen en stretchen. Noteer je nieuwe totaal.')], 12, 12)
PROGS.append(p)

# 5 ---------------------------------------------------------------- Hypertrofie
HYP = 'Laat 1 à 2 herhalingen in reserve. Haal je bovenkant van de range in alle sets? Volgende keer zwaarder.'
p = P('Spieropbouw (hypertrofie)', 'strength',
      [WK(1, note='Vind je werkgewichten: alle sets binnen de herhalingsrange.'), WK(2), WK(3, da=1, note='Volume omhoog: 1 set extra per oefening.'), WK(4, da=1),
       WK(5, da=-1, note='Lichtere week: minder sets, zelfde gewicht.'), WK(6), WK(7, da=1), WK(8, da=1), WK(9, da=2, note='Piekweek: het meeste volume van het programma.'),
       WK(10, da=-1, note='Lichtere week om af te sluiten.')],
      'Meer spiermassa. 10 weken, 4 trainingen per week: maandag push, dinsdag pull, donderdag benen, zaterdag bovenlichaam. '
      'Meer herhalingen (8 tot 15) en het volume stijgt over de weken. Week 5 en 10 zijn lichter.')
p.day(1, 'Push: borst, schouders, triceps', 'strength', 60, [WARM5, I('Bench press', sets=3, r=(8, 10), rest=120, note=HYP), I('Incline dumbbell press', sets=3, r=(10, 12)),
      I('Shoulder press met dumbbells', sets=3, r=(10, 12)), I('Cable fly', sets=3, r=(12, 15), rest=60), I('Lateral raises', sets=3, r=(15, 20), rest=45), I('Triceps pushdown', sets=3, r=(12, 15), rest=60)])
p.day(2, 'Pull: rug, biceps', 'strength', 60, [WARM5, I('Pull-ups of lat pulldown', sets=3, r=(8, 12), rest=120, note=HYP), I('Barbell row', sets=3, r=(8, 10), rest=120),
      I('Seated cable row', sets=3, r=(10, 12)), I('Face pulls', sets=3, r=15, rest=60), I('Barbell curl', sets=3, r=(10, 12), rest=60), I('Hammer curls', sets=3, r=12, rest=60)])
p.day(4, 'Benen', 'strength', 65, [WARM5, I('Back squat', sets=3, r=(8, 10), rest=150, note=HYP), I('Roemeense deadlift', sets=3, r=(8, 10), rest=120),
      I('Leg press', sets=3, r=(12, 15)), I('Leg curl', sets=3, r=(12, 15), rest=60), I('Leg extension', sets=3, r=(12, 15), rest=60), I('Calf raise', sets=4, r=(12, 15), rest=45)])
p.day(6, 'Bovenlichaam', 'strength', 60, [WARM5, I('Incline bench press', sets=3, r=(8, 12), rest=120, note=HYP), I('Chest-supported row', sets=3, r=(10, 12)),
      I('Arnold press', sets=3, r=(10, 12)), I('Rear delt fly', sets=3, r=15, rest=45), I('Curl + triceps extension (superset)', sets=3, r=12, rest=60, note='12 van elk, zonder rust ertussen.'),
      I('Cable crunch', sets=3, r=(12, 15), rest=45)])
PROGS.append(p)

# 6 ---------------------------------------------------------------- Kracht voor lopers
p = P('Kracht voor lopers', 'strength',
      [WK(1, note='Combineer met een loopprogramma: plan deze trainingen niet de dag voor een snelle training of lange duurloop.'), WK(2), WK(3, da=1, tm=120), WK(4, da=1, tm=130),
       WK(5, da=-1, tm=100, note='Lichtere week.'),
       WK(6, tm=120, note='Fase 2: zwaarder en explosiever (sprongen).'), WK(7, tm=130), WK(8, da=1, tm=140), WK(9, da=1, tm=150), WK(10, da=-1, tm=120, note='Lichtere week.')],
      'Aanvulling op je loopprogramma: sterkere kuiten, heupen en core en minder kans op blessures. 10 weken, 2 trainingen per week (maandag en donderdag), 30 à 40 minuten. '
      'Week 1 tot 5: basiskracht. Week 6 tot 10: zwaarder en explosiever met sprongen.')
CALF = 'Langzaam zakken (3 s). Achillespees en kuit zijn bij lopers het vaakst geblesseerd.'
p.day(1, 'Kracht A', 'strength', 35, [WARM5, I('Goblet squat', sets=3, r=10), I('Single-leg Roemeense deadlift', sets=3, r=8, note='8 per been. Heup blijft recht.'),
      I('Step-ups', sets=3, r=8, note='8 per been, rustig zakken.'), I('Single-leg calf raise', sets=3, r=12, rest=60, note='12 per been. ' + CALF),
      I('Side plank {s} s', 't', 3, dur=30, rest=45, note='Per kant.'), I('Copenhagen plank op de knie {s} s', 't', 2, dur=15, rest=45, note='Per kant. Versterkt de adductoren.')], 1, 5)
p.day(4, 'Kracht B', 'strength', 35, [WARM5, I('Split squat', sets=3, r=8, note='8 per been.'), I('Hip thrust', sets=3, r=10),
      I('Clamshells met band', 'f', 3, r=15, rest=45, note='15 per kant. Werk voor de bilspier die je knie stabiliseert.'), I('Seated calf raise', sets=3, r=15, rest=60, note='Knie gebogen: traint de soleus. ' + CALF),
      I('Pallof press', sets=3, r=10, rest=45, note='10 per kant.'), I('Bird dog', 'f', 2, r=8, rest=30, note='8 per kant, 3 s vasthouden.')], 1, 5)
p.day(1, 'Kracht A (zwaar)', 'strength', 40, [WARM5, I('Back squat', sets=4, r=5, rest=150, note='Zwaar maar snel omhoog.'), I('Single-leg Roemeense deadlift met dumbbell', sets=3, r=8, note='8 per been, zwaarder dan in fase 1.'),
      I('Box jumps', sets=3, r=5, rest=90, note='Zacht landen, stap naar beneden.'), I('Single-leg calf raise met gewicht', sets=3, r=10, rest=60, note='10 per been. ' + CALF),
      I('Copenhagen plank {s} s', 't', 3, dur=15, rest=45, note='Per kant, op de voet als het lukt.'), I('Side plank {s} s', 't', 2, dur=30, rest=45, note='Per kant.')], 6, 10)
p.day(4, 'Kracht B (explosief)', 'strength', 40, [WARM5, I('Bulgarian split squat', sets=3, r=6, rest=120, note='6 per been, zwaar.'), I('Hip thrust', sets=3, r=(6, 8), rest=120),
      I('Pogo jumps', sets=3, r=20, rest=60, note='Kleine snelle sprongjes op de voorvoet, stijve enkels.'), I('Skater jumps', sets=3, r=6, rest=60, note='6 per kant, stabiel landen.'),
      I('Pallof press', sets=3, r=10, rest=45, note='10 per kant.'), I('Tibialis raises', 'f', 2, r=15, rest=45, note='Rug tegen de muur, tenen omhoog. Helpt tegen scheenbeenklachten.')], 6, 10)
PROGS.append(p)

# 7 ---------------------------------------------------------------- 5 km sneller (explicit weeks, run items)
TALK = 'Praattempo: je kan nog volzinnen zeggen.'
P5 = '5 km-tempo: je doeltempo voor de 5 km. Snel maar gecontroleerd.'
P5F = 'Iets sneller dan je 5 km-tempo.'
THR = 'Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, daarna 4× 20 s versnellen.')
CD = I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.')
def iv(name, sets, dist, rest, note): return I(name, 'f', sets, dist=dist, rest=rest, note=note)
def easy(mins, strides=False):
    out = [I(f'{mins} min rustig lopen', 'f', None, dur=mins * 60, rest=None, note=TALK)]
    if strides: out.append(I('6× 20 s versnellingen', 'f', 6, dur=120, rest=60, note='Soepel versnellen tot bijna sprint.'))
    return out
def longrun(km): return [I(f'{km} km rustige duurloop', 'f', None, dist=km * 1000, rest=None, note=TALK)]
p = P('5 km sneller lopen', 'run', [WK(w) for w in range(1, 9)],
      'Voor wie al 5 km kan lopen en een snellere tijd wil. 8 weken, 3 looptrainingen per week: dinsdag intervallen, donderdag drempeltempo, zondag een rustige duurloop. '
      'Week 4 is lichter, in week 8 loop je een 5 km-test. Tempo op gevoel: 5 km-tempo = je doeltempo, drempeltempo = comfortabel zwaar.')
TUE = {1: ('6× 400 m', [WU, iv('6× 400 m, 90 s joggen', 6, 2400, 90, P5F), CD], 40),
       2: ('5× 800 m', [WU, iv('5× 800 m, 2 min joggen', 5, 4000, 120, P5), CD], 45),
       3: ('8× 400 m', [WU, iv('8× 400 m, 75 s joggen', 8, 3200, 75, P5F), CD], 45),
       4: ('30 min rustig + versnellingen', easy(30, True), 38),
       5: ('4× 1 km', [WU, iv('4× 1 km, 2 min joggen', 4, 4000, 120, P5), CD], 45),
       6: ('10× 400 m', [WU, iv('10× 400 m, 60 s joggen', 10, 4000, 60, P5F), CD], 48),
       7: ('5× 1 km', [WU, iv('5× 1 km, 90 s joggen', 5, 5000, 90, P5), CD], 50),
       8: ('4× 400 m (scherp blijven)', [WU, iv('4× 400 m, 90 s joggen', 4, 1600, 90, P5), CD], 32)}
THU = {1: ('3× 6 min drempeltempo', [WU, I('3× 6 min op drempeltempo, 2 min joggen', 'f', 3, dur=1080, rest=120, note=THR), CD], 42),
       2: ('20 min tempoloop', [WU, I('20 min op drempeltempo', 'f', None, dur=1200, rest=None, note=THR), CD], 40),
       3: ('3× 8 min drempeltempo', [WU, I('3× 8 min op drempeltempo, 2 min joggen', 'f', 3, dur=1440, rest=120, note=THR), CD], 48),
       4: ('25 min rustig', easy(25), 25),
       5: ('2× 12 min drempeltempo', [WU, I('2× 12 min op drempeltempo, 3 min joggen', 'f', 2, dur=1440, rest=180, note=THR), CD], 47),
       6: ('25 min tempoloop', [WU, I('25 min op drempeltempo', 'f', None, dur=1500, rest=None, note=THR), CD], 45),
       7: ('15 min tempo + 4× 200 m', [WU, I('15 min op drempeltempo', 'f', None, dur=900, rest=None, note=THR), iv('4× 200 m snel, 200 m wandelen', 4, 800, 90, 'Snel en ontspannen.'), CD], 45),
       8: ('20 min rustig + versnellingen', easy(20, True), 28)}
SUN = {1: 8, 2: 9, 3: 10, 4: 7, 5: 10, 6: 11, 7: 10}
for wk in range(1, 9):
    t, its, est = TUE[wk]; p.day(2, t, 'run', est, its, wk, wk, 'Lichtere week.' if wk == 4 else ('Testweek: kort en fris, zondag je 5 km.' if wk == 8 else ''))
    t, its, est = THU[wk]; p.day(4, t, 'run', est, its, wk, wk)
    if wk < 8:
        p.day(7, f'Duurloop {SUN[wk]} km', 'run', SUN[wk] * 6 + 5, longrun(SUN[wk]), wk, wk)
    else:
        p.day(7, '5 km-test', 'run', 40, [WU, I('5 km tijdrit', 'f', None, dist=5000, rest=None, note='Eerste km niet te snel, daarna gelijkmatig, de laatste 1 km alles geven. Noteer je tijd.'), CD], 8, 8)
PROGS.append(p)

# 8 ---------------------------------------------------------------- Afvallen / fit worden
TMS = [100, 110, 120, 100, 110, 120, 130, 110, 120, 130, 140, 120]
DAS = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0]
NOTES8 = {1: 'Week 1: rustig beginnen. Kies gewichten waarmee alle herhalingen netjes lukken.', 5: 'Fase 2: iets langer en zwaarder.', 9: 'Fase 3: de zwaarste weken.'}
p = P('Afvallen en fit worden', 'conditioning', [WK(w + 1, da=DAS[w], tm=TMS[w], note=NOTES8.get(w + 1, '')) for w in range(12)],
      'Voor de typische PT-klant die fitter wil worden en vet wil verliezen. 12 weken, 4 trainingen per week: maandag en donderdag kracht, dinsdag intervallen, zaterdag een circuit met rustig duurwerk. '
      'Combineer met voldoende eiwit, een klein calorietekort en dagelijks wandelen (bv. 8.000 stappen).')
p.day(1, 'Kracht A', 'strength', 50, [WARM5, I('Goblet squat', sets=3, r=(10, 12)), I('Dumbbell bench press', sets=3, r=(10, 12)),
      I('Lat pulldown', sets=3, r=(10, 12)), I('Roemeense deadlift met dumbbells', sets=3, r=(10, 12)), I('Farmers carry 40 m', 'f', 3, rest=60), I('Plank {s} s', 't', 3, dur=30, rest=45)])
p.day(2, 'Intervallen', 'conditioning', 35, [I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig op fiets, roeier of loopband.'),
      I('Intervallen {m} min: 30 s hard, 90 s rustig', 'd', None, dur=960, rest=None, note='Op fiets, roeier, crosstrainer of lopend. Hard = je kan niet meer praten.'),
      I('Cooldown {m} min', 'f', None, dur=300, rest=None, note='Rustig uitbollen.')])
p.day(4, 'Kracht B', 'strength', 50, [WARM5, I('Leg press', sets=3, r=12), I('Seated cable row', sets=3, r=12), I('Step-ups met dumbbells', sets=3, r=10, note='10 per been.'),
      I('Push-ups', sets=3, r=(8, 12), rest=60, note='Te zwaar? Handen op een bank.'), I('Hip thrust', sets=3, r=12), I('Dead bug', 'f', 3, r=10, rest=45, note='10 per kant.')])
CIRC = '40 s werken, 20 s rust, dan de volgende oefening. Na een ronde 1 min rust.'
p.day(6, 'Circuit + duurwerk', 'conditioning', 50, [I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig fietsen of wandelen.'),
      I('Kettlebell swings {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Mountain climbers {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Box step-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Battle ropes of jumping jacks {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Squat jumps {s} s', 'a', 3, dur=40, rest=20, note=CIRC + ' Te zwaar? Gewone squats.'),
      I('Rustig duurwerk {m} min', 'd', None, dur=1200, rest=None, note='Fietsen, wandelen bergop of roeien op praattempo.')])
PROGS.append(p)

# 9 ---------------------------------------------------------------- Core en rug
BACK = 'Pijnvrij werken. Pijn die uitstraalt naar het been of erger wordt? Stop en raadpleeg een arts of kinesitherapeut.'
p = P('Core en rug', 'strength', [WK(1, tm=100, note=BACK), WK(2, tm=115), WK(3, da=1, tm=130), WK(4, da=1, tm=130), WK(5, da=1, tm=145), WK(6, da=1, tm=160)],
      'Een sterke, stabiele romp voor klanten met lage rugklachten of als aanvulling op andere training. 6 weken, 3 korte trainingen per week (maandag A, woensdag B, vrijdag A), 20 à 25 minuten. '
      'De rug blijft neutraal: geen sit-ups of zware rotaties. ' + BACK)
p.day(1, 'Core en rug A', 'strength', 25, [I('Cat-camel', 'f', 1, r=10, rest=None, note='Rustig, binnen een pijnvrij bereik.'),
      I('McGill curl-up', sets=3, r=6, rest=30, note='Eén been gebogen, handen onder de onderrug, hoofd en schouders net los, 8 s vasthouden.'),
      I('Side plank op de knieën {s} s', 't', 3, dur=15, rest=30, note='Per kant.'), I('Bird dog', sets=3, r=6, rest=30, note='6 per kant, 8 s vasthouden. Rug blijft stil.'),
      I('Glute bridge', sets=3, r=12, rest=45), I('Stevig wandelen {m} min', 'd', None, dur=600, rest=None, note='Wandelen is een van de beste dingen voor een gevoelige rug.')])
p.day(3, 'Core en rug B', 'strength', 25, [I('Cat-camel', 'f', 1, r=10, rest=None, note='Rustig, binnen een pijnvrij bereik.'),
      I('Dead bug', sets=3, r=8, rest=30, note='8 per kant. Onderrug blijft op de grond.'), I('Pallof press', sets=3, r=10, rest=30, note='10 per kant.'),
      I('Hip hinge met stok', sets=2, r=10, rest=30, note='Stok raakt achterhoofd, bovenrug en stuit. Leer buigen vanuit de heupen.'),
      I('Suitcase carry 20 m', sets=3, rest=45, note='Per kant. Blijf rechtop.'), I('Bird dog', sets=2, r=6, rest=30, note='6 per kant, 8 s vasthouden.')])
p.day(5, 'Core en rug A', 'strength', 25, [I('Cat-camel', 'f', 1, r=10, rest=None, note='Rustig, binnen een pijnvrij bereik.'),
      I('McGill curl-up', sets=3, r=6, rest=30, note='Eén been gebogen, handen onder de onderrug, hoofd en schouders net los, 8 s vasthouden.'),
      I('Side plank op de knieën {s} s', 't', 3, dur=15, rest=30, note='Per kant. Lukt 30 s goed? Doe hem op de voeten.'), I('Bird dog', sets=3, r=6, rest=30, note='6 per kant, 8 s vasthouden.'),
      I('Glute bridge op één been', sets=3, r=8, rest=45, note='8 per been.'), I('Stevig wandelen {m} min', 'd', None, dur=600, rest=None)])
PROGS.append(p)

# 10 --------------------------------------------------------------- Mobiliteit en stretching (daily)
HOLD = 'Rustig ademen, ontspannen in de stretch. Spanning mag, pijn niet.'
p = P('Mobiliteit en stretching', 'mobility', [WK(1, tm=100, note='Elke dag 10 à 15 minuten. Ideaal na het opstaan of na een training.'), WK(2, tm=100), WK(3, tm=120), WK(4, tm=120), WK(5, tm=135), WK(6, tm=135)],
      'Soepeler worden met elke dag 10 à 15 minuten. 6 weken, 3 routines die elkaar afwisselen: heupen en rug, schouders en bovenrug, benen en enkels. '
      'De stretches worden elke 2 weken iets langer.')
HIPS = [I('90/90 hip switches', 'f', 2, r=8, rest=None, note='8 per kant, rug rechtop.'), I('Kneeling hip flexor stretch {s} s', 'd', 2, dur=45, rest=None, note='Per kant. Bil aanspannen. ' + HOLD),
        I('Pigeon stretch {s} s', 'd', 2, dur=45, rest=None, note='Per kant. ' + HOLD), I("World's greatest stretch", 'f', 2, r=5, rest=None, note='5 per kant.'),
        I('Cat-camel', 'f', 1, r=10, rest=None), I("Child's pose {s} s", 'd', 1, dur=60, rest=None, note=HOLD)]
SHOU = [I('Thoracic rotations op handen en knieën', 'f', 2, r=8, rest=None, note='8 per kant, volg je hand met je ogen.'), I('Wall slides', 'f', 2, r=10, rest=None, note='Rug en armen tegen de muur.'),
        I('Doorway chest stretch {s} s', 'd', 2, dur=45, rest=None, note=HOLD), I('Thread the needle', 'f', 2, r=6, rest=None, note='6 per kant.'),
        I('Band pull-aparts', 'f', 2, r=15, rest=None), I('Lat stretch op een bank {s} s', 'd', 2, dur=45, rest=None, note=HOLD)]
LEGS = [I('Hamstring stretch met band {s} s', 'd', 2, dur=45, rest=None, note='Per been, op de rug. ' + HOLD), I('Kuitstretch tegen de muur {s} s', 'd', 2, dur=45, rest=None, note='Per been, eerst met gestrekte knie, dan gebogen.'),
        I('Knee-to-wall', 'f', 2, r=10, rest=None, note='10 per kant. Knie naar de muur zonder dat de hiel loskomt.'), I('Deep squat hold {s} s', 'd', 2, dur=45, rest=None, note='Hou je vast aan iets als dat nodig is.'),
        I('Adductor rock-backs', 'f', 2, r=8, rest=None, note='8 per kant.'), I('Couch stretch {s} s', 'd', 2, dur=45, rest=None, note='Per kant. ' + HOLD)]
for d, (t, its) in {1: ('Heupen en rug', HIPS), 2: ('Schouders en bovenrug', SHOU), 3: ('Benen en enkels', LEGS), 4: ('Heupen en rug', HIPS),
                    5: ('Schouders en bovenrug', SHOU), 6: ('Benen en enkels', LEGS), 7: ('Heupen en rug', HIPS)}.items():
    p.day(d, t, 'mobility', 15, its)
PROGS.append(p)

# 11 --------------------------------------------------------------- Pre-season ploegsporten
p = P('Pre-season ploegsporten', 'hybrid',
      [WK(1, tm=100, note='Fase 1 (week 1 tot 4): basis leggen. Voldoende rust tussen sprints.'), WK(2, da=1, tm=110), WK(3, da=1, tm=120), WK(4, da=0, tm=110),
       WK(5, da=0, tm=120, note='Fase 2 (week 5 tot 8): sneller en explosiever, meer conditie.'), WK(6, da=1, tm=130), WK(7, da=1, tm=140),
       WK(8, da=-1, tm=100, note='Laatste week voor het seizoen: minder volume, fris beginnen.')],
      'Klaar voor het seizoen in voetbal, hockey, basket en andere ploegsporten. 8 weken, 3 trainingen per week: maandag kracht en sprint, woensdag wendbaarheid en conditie, vrijdag kracht en sprongkracht. '
      'Met blessurepreventie voor hamstrings en liezen (Nordic curls, Copenhagen plank).')
DYN = I('Dynamische opwarming {m} min', 'f', None, dur=600, rest=None, note='Joggen, skippings, hakken-billen, zijwaarts, uitvalspassen, 3 versnellingen.')
p.day(1, 'Kracht + sprint', 'strength', 65, [DYN, I('Sprint 20 m', sets=6, rest=90, note='Maximaal, volledig herstellen tussen de sprints.'),
      I('Back squat', sets=4, r=5, rest=150, note='Zwaar, snel omhoog.'), I('Roemeense deadlift', sets=3, r=8, rest=120),
      I('Nordic hamstring curls', sets=3, r=5, rest=90, note='Zo traag mogelijk zakken. Sterkste bescherming tegen hamstringblessures.'),
      I('Copenhagen plank {s} s', 't', 3, dur=20, rest=45, note='Per kant. Beschermt tegen liesblessures.'), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
p.day(3, 'Wendbaarheid + conditie', 'conditioning', 55, [DYN, I('Ladderdrills', 'f', 4, rest=60, note='Telkens een andere voetvolgorde, snel en licht.'),
      I('5-10-5 shuttle', sets=6, rest=60, note='5 m links, 10 m rechts, 5 m terug. Laag bij het keren.'),
      I('Reactiesprints 10 m', sets=6, rest=60, note='Start op een signaal van de trainer of een partner (of met BlazePods).'),
      I('Intervallen 15-15: {m} min', 'd', None, dur=600, rest=None, note='15 s hard lopen, 15 s wandelen.'),
      I('Herhaalde sprints 30 m', sets=2, r=6, rest=180, note='2 series van 6 sprints, 20 s tussen de sprints, 3 min tussen de series.')])
p.day(5, 'Kracht + sprongkracht', 'strength', 60, [DYN, I('Box jumps', sets=4, r=4, rest=90, note='Maximaal hoog, zacht landen.'), I('Bounds', sets=3, r=6, rest=90, note='Grote, explosieve passen.'),
      I('Trap bar deadlift', sets=4, r=5, rest=150), I('Bulgarian split squat', sets=3, r=8, rest=90, note='8 per been.'),
      I('Bench press of push-ups', sets=3, r=8, rest=90), I('Pull-ups', sets=3, r=(6, 10), rest=90), I('Lateral lunges', 'f', 2, r=8, rest=60, note='8 per kant.')])
PROGS.append(p)

# 12 --------------------------------------------------------------- Core thuis
HOME = 'Geen materiaal nodig: een matje volstaat.'
p = P('Core thuis', 'strength', [WK(1, tm=100, note=HOME), WK(2, tm=110), WK(3, tm=125), WK(4, tm=110, note='Iets lichtere week.'), WK(5, da=1, tm=135), WK(6, da=1, tm=150)],
      'Een sterke core thuis, zonder materiaal. 6 weken, 3 korte trainingen per week (maandag A, woensdag B, vrijdag A), ongeveer 20 minuten. '
      'De oefeningen op tijd worden elke week iets langer, in week 5 en 6 komt er een ronde bij.')
CA = [I('Dead bug', sets=3, r=10, rest=30, note='10 per kant. Onderrug blijft op de grond.'), I('Plank {s} s', 't', 3, dur=30, rest=30, note='Lichaam in één lijn.'),
      I('Side plank {s} s', 't', 3, dur=20, rest=30, note='Per kant.'), I('Glute bridge', sets=3, r=15, rest=30),
      I('Bird dog', sets=3, r=8, rest=30, note='8 per kant, 3 s vasthouden.'), I('Hollow hold {s} s', 't', 3, dur=15, rest=30, note='Te zwaar? Knieën gebogen.')]
CB = [I('Mountain climbers {s} s', 't', 3, dur=30, rest=30), I('Reverse crunch', sets=3, r=12, rest=30, note='Bekken omhoog krullen, rustig zakken.'),
      I('Side plank hip dips', sets=3, r=10, rest=30, note='10 per kant.'), I('Superman', sets=3, r=12, rest=30, note='2 s vasthouden bovenaan.'),
      I('Plank shoulder taps', sets=3, r=16, rest=30, note='Heupen stil houden.'), I('Russian twist', sets=3, r=20, rest=30, note='Rustig, rug recht. Voeten op de grond als het moeilijk is.')]
p.day(1, 'Core A', 'strength', 20, CA); p.day(3, 'Core B', 'strength', 20, CB); p.day(5, 'Core A', 'strength', 20, CA)
PROGS.append(p)

if __name__ == '__main__':
    for n, pr in enumerate(PROGS):
        open(f'/tmp/prog/s{n:02d}.sql', 'w').write(pr.sql())
        print(n, pr.title, len(pr.sql()))
