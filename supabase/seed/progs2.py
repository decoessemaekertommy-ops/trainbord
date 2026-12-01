"""Extra programs: 2x, 4x and 5x per week. Same compact SQL generator as progs.py."""
import sys
sys.argv = ['x']
exec(open('/tmp/nevo-scripts/progs.py').read().split("PROGS = []")[0])
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, daarna heupen, schouders en enkels mobiliseren en 2 lichte sets van de eerste oefening.')
WARM5 = I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig fietsen of roeien en een paar lichte sets van de eerste oefening.')
RIR = 'Laat 2 à 3 herhalingen in reserve: stop voor je techniek slechter wordt.'
HYP = 'Laat 1 à 2 herhalingen in reserve. Haal je de bovenkant van de range in alle sets? Volgende keer zwaarder.'
TALK = 'Praattempo: je kan nog volzinnen zeggen.'
THR = 'Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
P10 = '10 km-tempo: je doeltempo voor de 10 km.'
HM = 'Halvemarathontempo: je doeltempo voor de 21,1 km.'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, daarna 4× 20 s versnellen.')
CD = I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.')
CIRC = '40 s werken, 20 s rust, dan de volgende oefening. Na een ronde 1 min rust.'
def iv(name, sets, dist, rest, note): return I(name, 'f', sets, dist=dist, rest=rest, note=note)
def easy(mins, strides=False):
    out = [I(f'{mins} min rustig lopen', 'f', None, dur=mins * 60, rest=None, note=TALK)]
    if strides: out.append(I('6× 20 s versnellingen', 'f', 6, dur=120, rest=60, note='Soepel versnellen tot bijna sprint.'))
    return out
def longrun(km, note=TALK): return [I(f'{km} km rustige duurloop', 'f', None, dist=km * 1000, rest=None, note=note)]
PROGS = []; GOAL = {}
def add(p, goal): PROGS.append(p); GOAL[p.title] = goal

# ===================================================================== 2x per week
# 1. Full body 2x
B10 = [WK(1, note='Week 1: vind je werkgewichten. Alle sets met nette techniek.'), WK(2), WK(3, da=1), WK(4, da=1),
       WK(5, da=-1, note='Lichtere week: minder sets, zelfde gewicht.'), WK(6, note='Fase 2: iets zwaarder, de onderkant van de herhalingsrange.'), WK(7), WK(8, da=1), WK(9, da=1),
       WK(10, da=-1, note='Laatste week: iets lichter. Vergelijk je gewichten met week 1.')]
p = P('Full body 2× per week', 'strength', B10,
      'Voor wie maar twee keer per week tijd heeft en toch sterker wil worden. 10 weken, 2 full-body trainingen (maandag A, donderdag B). '
      'Elke training raakt alle grote spiergroepen. Lukt de bovenkant van de herhalingsrange in alle sets? Volgende keer iets zwaarder. Week 5 en 10 zijn lichter.')
p.day(1, 'Full body A', 'strength', 55, [WARM, I('Goblet squat of back squat', sets=3, r=(8, 10), rest=120, note=RIR), I('Bench press', sets=3, r=(8, 10), rest=120),
      I('Seated cable row', sets=3, r=(10, 12)), I('Roemeense deadlift', sets=3, r=10, rest=120), I('Plank {s} s', 'f', 3, dur=40, rest=45)])
p.day(4, 'Full body B', 'strength', 55, [WARM, I('Trap bar deadlift', sets=3, r=(6, 8), rest=150, note=RIR), I('Shoulder press met dumbbells', sets=3, r=(8, 10)),
      I('Lat pulldown', sets=3, r=(10, 12)), I('Walking lunges', sets=3, r=10, note='10 per been.'), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
add(p, 'strength')

# 2. Beginnen met lopen 2x (run/walk)
RW = {1: (8, 1, 2), 2: (6, 2, 2), 3: (5, 3, 2), 4: (4, 4, 2), 5: (3, 6, 2), 6: (3, 8, 2), 7: (2, 12, 2)}
p = P('Beginnen met lopen (2× per week)', 'run', [WK(w) for w in range(1, 11)],
      'Van nul naar 30 minuten aan één stuk lopen (ongeveer 5 km). 10 weken, 2 keer per week (dinsdag en zaterdag). '
      'Je start met afwisselend lopen en wandelen; de looptijd groeit elke week. Loop altijd op praattempo: als je niet meer kan praten, ga je te snel. '
      'Is een week te zwaar? Herhaal ze gerust.')
WALK = I('Opwarming: {m} min stevig wandelen', 'f', None, dur=300, rest=None, note='Armen meebewegen, rustig opbouwen.')
COOL = I('Uitwandelen {m} min + stretchen', 'f', None, dur=300, rest=None, note='Kuiten, hamstrings en heupen.')
for wk in range(1, 11):
    if wk in RW:
        n, run, walk = RW[wk]
        main = I(f'{n}× {run} min lopen, {walk} min wandelen', 'f', n, dur=run * 60, rest=walk * 60, note=TALK)
        t = f'{n}× {run} min lopen'; est = 10 + n * (run + walk)
    else:
        mins = {8: 20, 9: 25, 10: 30}[wk]
        main = I(f'{mins} min lopen zonder stoppen', 'f', None, dur=mins * 60, rest=None, note=TALK + (' Gefeliciteerd: je loopt 30 minuten!' if wk == 10 else ''))
        t = f'{mins} min aan één stuk'; est = mins + 10
    note = {1: 'Week 1: gewoon beginnen, rustig tempo.', 8: 'Vanaf nu loop je zonder wandelpauzes.', 10: 'Laatste week: 30 minuten aan één stuk.'}.get(wk, '')
    p.day(2, t, 'run', est, [WALK, main, COOL], wk, wk, note)
    p.day(6, t, 'run', est, [WALK, main, COOL], wk, wk)
add(p, 'running')

# 3. Fit in 2x per week (conditioning circuits)
TM = [100, 110, 120, 100, 115, 130, 145, 120]
p = P('Fit in 2× per week', 'conditioning', [WK(w + 1, da=[0, 0, 1, 0, 0, 1, 1, 0][w], tm=TM[w], note={1: 'Rustig beginnen: techniek eerst.', 4: 'Lichtere week.', 5: 'Fase 2: langere intervallen.', 8: 'Laatste week: iets lichter.'}.get(w + 1, '')) for w in range(8)],
      'Fitter worden met twee trainingen van 45 minuten per week (maandag en donderdag). 8 weken, kracht en conditie in één circuit. '
      'Werken op tijd: 40 seconden werken, 20 seconden rust. Het aantal rondes en de intervaltijd groeien mee met je conditie. Ideaal naast een drukke week.')
CA = [I('Goblet squat {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Push-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC + ' Te zwaar? Handen op een bank.'),
      I('Kettlebell swings {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('TRX row of dumbbell row {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Mountain climbers {s} s', 'a', 3, dur=40, rest=20, note=CIRC)]
CB = [I('Walking lunges {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Dumbbell push press {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Roeien {s} s', 'a', 3, dur=40, rest=20, note=CIRC + ' Of fietsen.'), I('Glute bridge {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Plank {s} s', 'a', 3, dur=40, rest=20, note=CIRC)]
p.day(1, 'Circuit A', 'conditioning', 45, [WARM5] + CA + [I('Rustig fietsen {m} min', 'd', None, dur=300, rest=None, note='Uitbollen.')])
p.day(4, 'Circuit B', 'conditioning', 45, [WARM5] + CB + [I('Intervallen {m} min: 20 s hard, 40 s rustig', 'd', None, dur=360, rest=None, note='Fiets, roeier of loopband.')])
add(p, 'fat_loss')

# 4. Kracht thuis met dumbbells 2x
p = P('Kracht thuis met dumbbells (2× per week)', 'strength', [WK(1, note='Je hebt een paar dumbbells en een stoel of bank nodig.'), WK(2), WK(3, da=1), WK(4, da=1, note='Te licht? Doe de herhalingen trager: 3 s zakken.'), WK(5), WK(6, da=1), WK(7, da=1), WK(8, da=-1, note='Laatste week iets lichter.')],
      'Sterker worden thuis met alleen een paar dumbbells. 8 weken, 2 trainingen per week (dinsdag en vrijdag). '
      'Worden de dumbbells te licht? Doe meer herhalingen of zak trager (3 seconden).')
p.day(2, 'Thuis A', 'strength', 40, [WARM5, I('Goblet squat', sets=3, r=(10, 15)), I('Push-ups', sets=3, r=(6, 12), rest=60, note='Te zwaar? Handen op een bank.'),
      I('Dumbbell row met één arm', sets=3, r=(10, 12), note='Per arm, steun op een stoel.'), I('Roemeense deadlift met dumbbells', sets=3, r=12), I('Dead bug', 'f', 3, r=10, rest=45, note='10 per kant.')])
p.day(5, 'Thuis B', 'strength', 40, [WARM5, I('Bulgarian split squat', sets=3, r=(8, 10), note='Achterste voet op een stoel. Per been.'), I('Floor press met dumbbells', sets=3, r=(10, 12)),
      I('Dumbbell shoulder press', sets=3, r=(10, 12)), I('Glute bridge met dumbbell', sets=3, r=15), I('Side plank {s} s', 'f', 3, dur=30, rest=30, note='Per kant.')])
add(p, 'strength')

# 5. Hyrox basis 2x
p = P('Hyrox basis (2× per week)', 'hybrid', [WK(1, tm=100, note='Leer de stations: techniek voor snelheid.'), WK(2, tm=110), WK(3, da=1, tm=120), WK(4, tm=100, note='Lichtere week.'),
      WK(5, tm=120, note='Fase 2: langer en dichter bij de wedstrijd.'), WK(6, da=1, tm=130), WK(7, da=1, tm=140), WK(8, tm=110, note='Lichtere week.'), WK(9, da=1, tm=150), WK(10, tm=100, note='Laatste week: kort en fris. Doe zaterdag een halve simulatie.')],
      'Een eerste Hyrox halen met maar 2 trainingen per week. 10 weken: dinsdag kracht + stations, zaterdag lopen + stations. '
      'Je oefent alle 8 stations en het lopen ertussen. Loop je daarnaast nog één keer rustig? Dan ben je extra goed voorbereid.')
p.day(2, 'Kracht + stations', 'hybrid', 60, [WARM, I('Back squat', sets=3, r=8, rest=120), I('Wall balls', sets=3, r=(15, 20), rest=60, note='Bal tot aan de lijn, diep zitten.'),
      I('Sled push 4× 25 m', 'a', 4, rest=90, note='Lage armen, korte krachtige passen.'), I('Sandbag lunges 3× 20 m', 'a', 3, rest=90),
      I('Farmers carry 3× 50 m', 'a', 3, rest=60), I('Burpee broad jumps', sets=3, r=10, rest=60)])
p.day(6, 'Lopen + stations', 'hybrid', 60, [I('Inlopen {m} min', 'f', None, dur=600, rest=None, note=TALK),
      I('Rondes: 1 km lopen + 500 m roeien', 'a', 3, rest=120, note='Loop op het tempo dat je in de wedstrijd wil lopen.'),
      I('Skierg 500 m', 'a', 2, rest=90), I('Sled pull 4× 25 m', 'a', 4, rest=90), I('Duurloop {m} min', 'd', None, dur=1200, rest=None, note=TALK)])
add(p, 'hyrox')

# ===================================================================== 4x per week
# 6. 10 km sneller 4x
p = P('10 km sneller (4× per week)', 'run', [WK(w) for w in range(1, 11)],
      'Voor wie al 10 km kan lopen en sneller wil. 10 weken, 4 looptrainingen: dinsdag intervallen, woensdag rustig, donderdag drempeltempo, zondag een duurloop. '
      'Week 4 en 8 zijn lichter, in week 10 loop je een 10 km-test.')
TUE = {1: ('6× 800 m', 6, 800, 90), 2: ('5× 1 km', 5, 1000, 120), 3: ('8× 600 m', 8, 600, 75), 5: ('6× 1 km', 6, 1000, 90), 6: ('4× 1,6 km', 4, 1600, 150),
       7: ('5× 1,2 km', 5, 1200, 90), 9: ('3× 2 km', 3, 2000, 150)}
THU = {1: 15, 2: 18, 3: 20, 5: 22, 6: 25, 7: 25, 9: 28}
SUN = {1: 12, 2: 13, 3: 14, 4: 10, 5: 15, 6: 16, 7: 17, 8: 12, 9: 16}
for wk in range(1, 11):
    light = wk in (4, 8)
    if wk == 10:
        p.day(2, '5× 400 m (scherp blijven)', 'run', 35, [WU, iv('5× 400 m, 90 s joggen', 5, 2000, 90, P10), CD], 10, 10, 'Testweek: weinig volume, fris aan de start.')
        p.day(3, '25 min rustig', 'run', 25, easy(25), 10, 10)
        p.day(4, '20 min rustig + versnellingen', 'run', 28, easy(20, True), 10, 10)
        p.day(7, '10 km-test', 'run', 70, [WU, I('10 km tijdrit', 'f', None, dist=10000, rest=None, note='Eerste 2 km beheerst, dan je doeltempo. Noteer je tijd.'), CD], 10, 10)
        continue
    if light:
        p.day(2, '30 min rustig + versnellingen', 'run', 38, easy(30, True), wk, wk, 'Lichtere week: minder kilometers.')
        p.day(4, '6× 3 min drempeltempo', 'run', 40, [WU, I('6× 3 min drempeltempo, 1 min joggen', 'f', 6, dur=180, rest=60, note=THR), CD], wk, wk)
    else:
        t, n, d, r = TUE[wk]
        p.day(2, t, 'run', 50, [WU, iv(f'{t}, {r} s joggen', n, n * d, r, P10), CD], wk, wk)
        p.day(4, f'{THU[wk]} min tempoloop', 'run', THU[wk] + 20, [WU, I(f'{THU[wk]} min op drempeltempo', 'f', None, dur=THU[wk] * 60, rest=None, note=THR), CD], wk, wk)
    p.day(3, f'{35 if not light else 30} min rustig', 'run', 35 if not light else 30, easy(35 if not light else 30), wk, wk)
    p.day(7, f'Duurloop {SUN[wk]} km', 'run', SUN[wk] * 6 + 5, longrun(SUN[wk]), wk, wk)
add(p, 'running')

# 7. Hybride: kracht + lopen 4x
p = P('Hybride: kracht + lopen (4× per week)', 'hybrid', B10,
      'Sterk én fit: 2 krachttrainingen en 2 looptrainingen per week. 10 weken: maandag kracht onderlichaam, dinsdag intervallen, donderdag kracht bovenlichaam, zaterdag duurloop. '
      'Plan zware beentrainingen niet vlak voor de intervallen. Week 5 en 10 zijn lichter.')
p.day(1, 'Kracht onderlichaam', 'strength', 55, [WARM, I('Back squat', sets=4, r=(5, 6), rest=150, note=RIR), I('Roemeense deadlift', sets=3, r=8, rest=120),
      I('Bulgarian split squat', sets=3, r=8, note='8 per been.'), I('Calf raise', 'f', 3, r=15, rest=45), I('Plank {s} s', 'f', 3, dur=45, rest=45)])
p.day(2, 'Intervallen', 'run', 45, [WU, I('Intervallen {m} min: 2 min snel, 1 min joggen', 'd', None, dur=1080, rest=None, note='Snel = 5 à 10 km-tempo.'), CD])
p.day(4, 'Kracht bovenlichaam', 'strength', 55, [WARM5, I('Bench press', sets=4, r=(5, 6), rest=150, note=RIR), I('Pull-ups of lat pulldown', sets=4, r=(6, 10), rest=120),
      I('Shoulder press met dumbbells', sets=3, r=(8, 10)), I('Seated cable row', sets=3, r=10), I('Farmers carry 40 m', 'f', 3, rest=60)])
p.day(6, 'Duurloop', 'run', 60, [I('Duurloop {m} min', 'd', None, dur=2700, rest=None, note=TALK)])
add(p, 'strength')

# 8. Billen en benen 4x
p = P('Billen en benen (4× per week)', 'strength', B10,
      'Sterkere en stevigere billen en benen, met genoeg bovenlichaam voor balans. 10 weken, 4 trainingen: maandag billen, dinsdag bovenlichaam, donderdag benen, zaterdag full body. '
      'Week 5 en 10 zijn lichter.')
p.day(1, 'Billen', 'strength', 55, [WARM5, I('Hip thrust', sets=4, r=(8, 10), rest=120, note=HYP), I('Roemeense deadlift', sets=3, r=(8, 10), rest=120),
      I('Bulgarian split squat', sets=3, r=10, note='Iets voorover leunen voor meer bilspier. Per been.'), I('Cable kickback', sets=3, r=12, rest=45, note='Per been.'),
      I('Abductor machine of banded side walks', sets=3, r=15, rest=45)])
p.day(2, 'Bovenlichaam', 'strength', 50, [WARM5, I('Lat pulldown', sets=3, r=(10, 12)), I('Dumbbell bench press', sets=3, r=(10, 12)),
      I('Seated cable row', sets=3, r=12), I('Shoulder press met dumbbells', sets=3, r=(10, 12)), I('Face pulls', 'f', 3, r=15, rest=45), I('Dead bug', 'f', 3, r=10, rest=45, note='10 per kant.')])
p.day(4, 'Benen', 'strength', 55, [WARM5, I('Back squat of hack squat', sets=4, r=(8, 10), rest=150, note=HYP), I('Leg press, voeten hoog', sets=3, r=12),
      I('Walking lunges', sets=3, r=12, note='12 per been.'), I('Leg curl', sets=3, r=12, rest=60), I('Calf raise', 'f', 3, r=15, rest=45)])
p.day(6, 'Full body', 'strength', 50, [WARM5, I('Sumo deadlift', sets=3, r=8, rest=120), I('Step-ups met dumbbells', sets=3, r=10, note='Per been.'),
      I('Push-ups', sets=3, r=(8, 12), rest=60), I('Glute bridge single leg', sets=3, r=10, rest=45, note='Per been.'), I('Kettlebell swings', sets=3, r=15, rest=60)])
add(p, 'muscle')

# ===================================================================== 5x per week
# 9. Push/pull/legs 5x
p = P('Push / pull / legs (5× per week)', 'strength',
      [WK(1, note='Vind je werkgewichten: alle sets binnen de herhalingsrange.'), WK(2), WK(3, da=1, note='Volume omhoog: 1 set extra.'), WK(4, da=1),
       WK(5, da=-1, note='Lichtere week.'), WK(6), WK(7, da=1), WK(8, da=1), WK(9, da=2, note='Piekweek: het meeste volume.'), WK(10, da=-1, note='Lichtere week om af te sluiten.')],
      'Voor gevorderden die veel spiermassa willen opbouwen. 10 weken, 5 trainingen: maandag push, dinsdag pull, woensdag benen, vrijdag bovenlichaam, zaterdag onderlichaam. '
      'Slaap en eiwit zijn hier minstens zo belangrijk als de training. Week 5 en 10 zijn lichter.')
p.day(1, 'Push', 'strength', 60, [WARM5, I('Bench press', sets=3, r=(6, 8), rest=150, note=HYP), I('Incline dumbbell press', sets=3, r=(8, 12)),
      I('Overhead press', sets=3, r=(8, 10)), I('Cable fly', sets=3, r=(12, 15), rest=60), I('Lateral raises', sets=3, r=(15, 20), rest=45), I('Triceps pushdown', sets=3, r=12, rest=60)])
p.day(2, 'Pull', 'strength', 60, [WARM5, I('Deadlift', sets=3, r=5, rest=180, note=RIR), I('Pull-ups', sets=3, r=(6, 10), rest=120, note='Met band als 6 niet lukt.'),
      I('Chest-supported row', sets=3, r=(10, 12)), I('Face pulls', 'f', 3, r=15, rest=45), I('Barbell curl', sets=3, r=(10, 12), rest=60), I('Hammer curls', sets=3, r=12, rest=60)])
p.day(3, 'Legs', 'strength', 65, [WARM5, I('Back squat', sets=3, r=(6, 8), rest=180, note=HYP), I('Roemeense deadlift', sets=3, r=(8, 10), rest=120),
      I('Leg press', sets=3, r=(12, 15)), I('Leg curl', sets=3, r=12, rest=60), I('Leg extension', sets=3, r=15, rest=60), I('Calf raise', sets=4, r=(12, 15), rest=45)])
p.day(5, 'Bovenlichaam', 'strength', 60, [WARM5, I('Incline bench press', sets=3, r=(8, 10), rest=120, note=HYP), I('Barbell row', sets=3, r=(8, 10), rest=120),
      I('Dips', sets=3, r=(8, 12), rest=90), I('Lat pulldown', sets=3, r=12), I('Rear delt fly', sets=3, r=15, rest=45), I('Curl + triceps extension (superset)', sets=3, r=12, rest=60, note='12 van elk, zonder rust ertussen.')])
p.day(6, 'Onderlichaam', 'strength', 60, [WARM5, I('Front squat of hack squat', sets=3, r=(8, 10), rest=150), I('Hip thrust', sets=3, r=(8, 12), rest=120),
      I('Bulgarian split squat', sets=3, r=10, note='Per been.'), I('Seated leg curl', sets=3, r=12, rest=60), I('Hanging knee raises', 'f', 3, r=12, rest=60)])
add(p, 'muscle')

# 10. Halve marathon 5x
WEEKS = 14
p = P('Halve marathon (5× per week)', 'run', [WK(w) for w in range(1, WEEKS + 1)],
      'Voor ervaren lopers die een snelle halve marathon willen. 14 weken, 5 looptrainingen: dinsdag intervallen, woensdag rustig, donderdag tempo, vrijdag herstel, zondag de lange duurloop. '
      'Week 4, 8 en 12 zijn lichter, de laatste 2 weken bouw je af naar de wedstrijd.')
LONG = {1: 12, 2: 13, 3: 14, 4: 11, 5: 15, 6: 16, 7: 17, 8: 13, 9: 18, 10: 19, 11: 18, 12: 14, 13: 12}
IVS = {1: ('6× 1 km', 6, 1000, 90), 2: ('5× 1,2 km', 5, 1200, 90), 3: ('4× 1,6 km', 4, 1600, 120), 5: ('6× 1,2 km', 6, 1200, 90), 6: ('5× 1,6 km', 5, 1600, 120),
       7: ('4× 2 km', 4, 2000, 120), 9: ('3× 3 km', 3, 3000, 150), 10: ('6× 1,6 km', 6, 1600, 90), 11: ('3× 3 km', 3, 3000, 120), 13: ('5× 1 km', 5, 1000, 90)}
TEMPO = {1: 20, 2: 22, 3: 25, 5: 6, 6: 8, 7: 10, 9: 12, 10: 14, 11: 15, 13: 6}   # minutes; from week 5 in km at HM pace
for wk in range(1, WEEKS + 1):
    light = wk in (4, 8, 12)
    note = 'Lichtere week.' if light else {1: 'Week 1: rustig instappen. De rustige dagen echt rustig.', 13: 'Afbouwen: minder volume, intensiteit blijft.', 14: 'Wedstrijdweek: fris aan de start.'}.get(wk, '')
    if wk == 14:
        p.day(2, '4× 1 km op wedstrijdtempo', 'run', 40, [WU, iv('4× 1 km, 2 min joggen', 4, 4000, 120, HM), CD], wk, wk, note)
        p.day(3, '30 min rustig', 'run', 30, easy(30), wk, wk)
        p.day(5, '20 min rustig + versnellingen', 'run', 28, easy(20, True), wk, wk)
        p.day(7, 'Halve marathon', 'run', 120, [WU, I('Halve marathon 21,1 km', 'f', None, dist=21100, rest=None, note='Eerste 5 km iets trager dan je doeltempo, dan gelijkmatig. Drink elke 5 km.'), CD], wk, wk)
        continue
    if light:
        p.day(2, '35 min rustig + versnellingen', 'run', 42, easy(35, True), wk, wk, note)
        p.day(4, '6× 3 min drempeltempo', 'run', 40, [WU, I('6× 3 min drempeltempo, 1 min joggen', 'f', 6, dur=180, rest=60, note=THR), CD], wk, wk)
    else:
        t, n, d, r = IVS[wk]
        p.day(2, t, 'run', 60, [WU, iv(f'{t}, {r} s joggen', n, n * d, r, P10), CD], wk, wk, note)
        if wk < 5:
            p.day(4, f'{TEMPO[wk]} min tempoloop', 'run', TEMPO[wk] + 20, [WU, I(f'{TEMPO[wk]} min op drempeltempo', 'f', None, dur=TEMPO[wk] * 60, rest=None, note=THR), CD], wk, wk)
        else:
            km = TEMPO[wk]
            p.day(4, f'{km} km op halvemarathontempo', 'run', km * 5 + 20, [WU, I(f'{km} km op halvemarathontempo', 'f', None, dist=km * 1000, rest=None, note=HM), CD], wk, wk)
    p.day(3, f'{40 if not light else 30} min rustig', 'run', 40 if not light else 30, easy(40 if not light else 30), wk, wk)
    p.day(5, 'Herstelloop 30 min', 'run', 30, easy(30, True), wk, wk)
    p.day(7, f'Duurloop {LONG[wk]} km', 'run', LONG[wk] * 6 + 5, longrun(LONG[wk]), wk, wk)
add(p, 'running')

# 11. Hyrox gevorderd 5x
p = P('Hyrox gevorderd (5× per week)', 'hybrid',
      [WK(1, tm=100, note='Fase 1 (week 1 tot 4): kracht en aerobe basis.'), WK(2, da=1, tm=110), WK(3, da=1, tm=120), WK(4, tm=100, note='Lichtere week.'),
       WK(5, tm=120, note='Fase 2 (week 5 tot 8): langere blokken, dichter bij de wedstrijd.'), WK(6, da=1, tm=130), WK(7, da=1, tm=140), WK(8, tm=110, note='Lichtere week.'),
       WK(9, tm=140, note='Fase 3 (week 9 tot 12): wedstrijdspecifiek. Zaterdag simulaties.'), WK(10, da=1, tm=150), WK(11, tm=120, note='Afbouwen.'), WK(12, tm=90, note='Wedstrijdweek: kort en fris.')],
      'Voor wie een snelle Hyrox-tijd wil of in de Pro-categorie start. 12 weken, 5 trainingen: maandag kracht, dinsdag intervallen, woensdag stations, donderdag rustig lopen, zaterdag compromised running (lopen + stations). '
      'Week 4 en 8 zijn lichter, week 11 en 12 bouw je af.')
p.day(1, 'Kracht', 'strength', 65, [WARM, I('Back squat', sets=4, r=(5, 6), rest=150, note=RIR), I('Deadlift', sets=3, r=5, rest=180),
      I('Overhead press', sets=3, r=(6, 8), rest=120), I('Pull-ups', sets=4, r=(6, 10), rest=90), I('Walking lunges met dumbbells', sets=3, r=12, note='Per been.')])
p.day(2, 'Intervallen', 'run', 50, [WU, I('Intervallen {m} min: 1 km snel, 90 s joggen', 'd', None, dur=1500, rest=None, note='Iets sneller dan je Hyrox-looptempo.'), CD])
p.day(3, 'Stations', 'hybrid', 60, [WARM5, I('Skierg 1000 m', 'a', 2, rest=120), I('Sled push 4× 25 m (wedstrijdgewicht)', 'a', 3, rest=120),
      I('Sled pull 4× 25 m', 'a', 3, rest=120), I('Burpee broad jumps 40 m', 'a', 2, rest=90), I('Roeien 1000 m', 'a', 2, rest=120),
      I('Wall balls', sets=3, r=(25, 30), rest=60)])
p.day(4, 'Rustig lopen', 'run', 50, [I('Duurloop {m} min', 'd', None, dur=2700, rest=None, note=TALK)])
p.day(6, 'Compromised running', 'hybrid', 70, [I('Inlopen {m} min', 'f', None, dur=600, rest=None, note=TALK),
      I('Rondes: 1 km lopen + station', 'a', 4, rest=60, note='Telkens een ander station: sandbag lunges, farmers carry, wall balls, roeien. Op wedstrijdtempo.'),
      I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig, daarna stretchen.')])
add(p, 'hyrox')

# 12. Afvallen intensief 5x
TM = [100, 110, 120, 100, 115, 130, 140, 115]
p = P('Afvallen intensief (5× per week)', 'conditioning', [WK(w + 1, da=[0, 0, 1, 0, 0, 1, 1, 0][w], tm=TM[w], note={1: 'Week 1: rustig instappen.', 4: 'Lichtere week.', 5: 'Fase 2: langer en zwaarder.', 8: 'Laatste week: iets lichter.'}.get(w + 1, '')) for w in range(8)],
      'Voor wie veel tijd heeft en snel fitter en lichter wil worden. 8 weken, 5 trainingen: maandag, woensdag en vrijdag kracht, dinsdag intervallen, zaterdag lang rustig cardio. '
      'Combineer met een klein calorietekort, genoeg eiwit en dagelijks wandelen. Twee rustdagen per week blijven belangrijk.')
p.day(1, 'Kracht onderlichaam', 'strength', 50, [WARM5, I('Goblet squat', sets=3, r=12), I('Roemeense deadlift met dumbbells', sets=3, r=12),
      I('Walking lunges', sets=3, r=10, note='Per been.'), I('Hip thrust', sets=3, r=12), I('Plank {s} s', 't', 3, dur=30, rest=45)])
p.day(2, 'Intervallen', 'conditioning', 35, [WARM5, I('Intervallen {m} min: 30 s hard, 60 s rustig', 'd', None, dur=900, rest=None, note='Fiets, roeier of loopband. Hard = je kan niet meer praten.'),
      I('Cooldown {m} min', 'f', None, dur=300, rest=None, note='Rustig uitbollen.')])
p.day(3, 'Kracht bovenlichaam', 'strength', 50, [WARM5, I('Dumbbell bench press', sets=3, r=12), I('Lat pulldown', sets=3, r=12),
      I('Shoulder press met dumbbells', sets=3, r=12), I('Seated cable row', sets=3, r=12), I('Farmers carry 40 m', 'f', 3, rest=60)])
p.day(5, 'Circuit full body', 'conditioning', 45, [WARM5, I('Kettlebell swings {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Push-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Box step-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Battle ropes {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Mountain climbers {s} s', 'a', 3, dur=40, rest=20, note=CIRC)])
p.day(6, 'Lang rustig cardio', 'conditioning', 50, [I('Rustig cardio {m} min', 'd', None, dur=2400, rest=None, note='Wandelen bergop, fietsen of roeien op praattempo.')])
add(p, 'fat_loss')

if __name__ == '__main__':
    for n, pr in enumerate(PROGS):
        open(f'/tmp/prog2/s{n:02d}.sql', 'w').write(pr.sql())
        print(n, pr.title, len(pr.sql()), len(pr.weeks), 'weeks', sorted(set(d for d, *_ in pr.wt)))
    open('/tmp/prog2/goals.sql', 'w').write('\n'.join(f"update public.plans set goal = '{g}' where owner_id = '{OWNER}' and title = '{t}';" for t, g in GOAL.items()))
