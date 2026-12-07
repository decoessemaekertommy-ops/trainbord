"""Fill the gaps: for every goal a program for each number of sessions a week (2 to 6; team sport up to 5,
core & mobility 2 to 5 next to the daily one). 18 programs, same compact SQL generator as progs.py.
Running and cycling notes reuse the wording hr_zones.sql recognises, so it adds the heart rate zone to each part.
Run:  python3 progs6.py  ->  programs_every_frequency.sql
"""
import os, sys
sys.argv = ['x']
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'progs.py')).read().split("PROGS = []")[0])

PROGS = []; META = {}
def add(p, goal, level): PROGS.append(p); META[p.title] = (goal, level)

# ---------------------------------------------------------------- shared pieces
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, daarna heupen, schouders en enkels mobiliseren en 2 lichte sets van de eerste oefening.')
WARM5 = I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig losmaken en een paar lichte herhalingen van de eerste oefening.')
DYN = I('Dynamische opwarming {m} min', 'f', None, dur=600, rest=None, note='Joggen, skippings, hakken-billen, zijwaarts, uitvalspassen, 3 versnellingen.')
RIR = 'Laat 2 à 3 herhalingen in reserve: stop voor je techniek slechter wordt.'
MAIN = 'Sets, herhalingen en RPE veranderen per week. RPE 7 = nog 3 herhalingen in reserve, RPE 8 = nog 2, RPE 9 = nog 1.'
TALK = 'Praattempo: je kan nog volzinnen zeggen.'
THR = 'Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
HM = 'Halvemarathontempo: je doeltempo voor de 21,1 km.'
P10 = '10 km-tempo: je doeltempo voor de 10 km.'
VLOT = 'Vlot: duidelijk sneller dan rustig, maar niet voluit.'
HILL = 'Krachtig, korte passen, armen mee.'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, daarna 4× 20 s versnellen.')
CD = I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.')
CIRC = '40 s werken, 20 s rust, dan de volgende oefening. Na een ronde 1 min rust.'

# 10 weeks of main lifts by RPE, a lighter 4th and 8th week
BLOCK10 = [WK(1, 3, 8, None, 7, 0, note='Blok 1 (week 1 tot 4): 8 herhalingen, techniek en volume.'), WK(2, 4, 8, None, 7, 1), WK(3, 4, 8, None, 8, 1),
           WK(4, 2, 8, None, 6, -1, note='Lichtere week: minder sets, lichter gewicht.'),
           WK(5, 4, 6, None, 7, 0, note='Blok 2 (week 5 tot 8): 6 herhalingen, zwaarder.'), WK(6, 4, 6, None, 8, 1), WK(7, 5, 5, None, 8, 1),
           WK(8, 2, 5, None, 6, -1, note='Lichtere week.'),
           WK(9, 4, 3, None, 8, 0, note='Piekfase: 3 zware herhalingen.'), WK(10, 3, 2, None, 9, 0, note='Laatste week: zwaar maar weinig. Test eventueel je 1RM op het einde.')]
STD8 = [WK(1, note='Week 1: techniek en werkgewichten vinden.'), WK(2), WK(3, da=1), WK(4, da=-1, note='Lichtere week.'), WK(5), WK(6, da=1), WK(7, da=1), WK(8, da=-1, note='Laatste week: iets lichter. Vergelijk met week 1.')]
STD10 = [WK(1, note='Week 1: techniek en werkgewichten vinden.'), WK(2), WK(3, da=1), WK(4, da=-1, note='Lichtere week.'), WK(5), WK(6, da=1), WK(7, da=1),
         WK(8, da=-1, note='Lichtere week.'), WK(9, da=1), WK(10, note='Laatste week: vergelijk je gewichten met week 1.')]
TM8 = [WK(1, tm=100, note='Week 1: rustig instappen.'), WK(2, tm=110), WK(3, da=1, tm=120), WK(4, tm=100, note='Lichtere week.'), WK(5, tm=120), WK(6, da=1, tm=130), WK(7, da=1, tm=140), WK(8, tm=110, note='Laatste week: iets lichter.')]
MOB6 = [WK(1, tm=100, note='Ga nooit tot pijn: rekken mag trekken, niet steken.'), WK(2, tm=110), WK(3, tm=120), WK(4, tm=110), WK(5, da=1, tm=130), WK(6, da=1, tm=140)]
def light(w): return w % 4 == 0

# ================================================================ STRENGTH 5x and 6x
p = P('Kracht 5× per week (squat, bench, deadlift)', 'strength', BLOCK10,
      'Voor gevorderde krachtsporters die meer frequentie willen. 10 weken, 5 trainingen: maandag squat, dinsdag bench press, woensdag deadlift, '
      'vrijdag overhead press en bovenlichaam, zaterdag squat en bench met lichtere variaties. De hoofdoefeningen gaan van 8 naar 2 herhalingen, gestuurd met RPE.')
p.day(1, 'Squat', 'strength', 65, [WARM, I('Back squat', 'm', rest=180, note=MAIN), I('Pause squat (2 s onderaan)', sets=3, r=4, rest=150), I('Leg press', sets=3, r=10), I('Leg curl', sets=3, r=12, rest=60), I('Ab wheel rollout', 'f', 3, r=10, rest=60)])
p.day(2, 'Bench press', 'strength', 65, [WARM, I('Bench press', 'm', rest=180, note=MAIN), I('Bench press met smalle greep', sets=3, r=(6, 8), rest=120), I('Chest-supported row', sets=4, r=10), I('Face pulls', 'f', 3, r=15, rest=45), I('Triceps pushdown', 'f', 3, r=12, rest=60)])
p.day(3, 'Deadlift', 'strength', 65, [WARM, I('Deadlift', 'm', rest=210, note=MAIN), I('Roemeense deadlift', sets=3, r=8, rest=120), I('Pull-ups', sets=4, r=(5, 8), rest=120), I('Back extensions', 'f', 3, r=12, rest=60), I('Farmers carry 40 m', 'f', 3, rest=60)])
p.day(5, 'Press + bovenlichaam', 'strength', 60, [WARM, I('Overhead press', 'm', rest=150, note=MAIN), I('Incline dumbbell press', sets=3, r=(8, 10)), I('Barbell row', sets=3, r=8, rest=120), I('Lateral raises', 'f', 3, r=15, rest=45), I('Hammer curls', 'f', 3, r=12, rest=60)])
p.day(6, 'Squat + bench volume', 'strength', 60, [WARM, I('Front squat', sets=4, r=5, rest=150, note=RIR), I('Bench press met pauze op de borst', sets=4, r=5, rest=150, note=RIR), I('Bulgarian split squat', sets=3, r=8, note='Per been.'), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
add(p, 'strength', 4)

p = P('Kracht 6× per week (hoge frequentie)', 'strength', BLOCK10,
      'Voor ervaren lifters: elke dag kort en gericht, de grote oefeningen bijna dagelijks maar nooit tot het uiterste. 10 weken, 6 trainingen van 45 tot 60 minuten '
      '(maandag tot zaterdag, zondag rust). Zware dagen en lichte dagen wisselen elkaar af. Slaap en eten zijn hier even belangrijk als de training.')
LIGHT = 'Lichte dag: ongeveer 70% van het gewicht van je zware set, snel en technisch perfect.'
p.day(1, 'Zwaar: squat + bench', 'strength', 60, [WARM, I('Back squat', 'm', rest=180, note=MAIN), I('Bench press', 'm', rest=180, note=MAIN), I('Chest-supported row', sets=3, r=10)])
p.day(2, 'Licht: deadlift + press', 'strength', 50, [WARM, I('Deadlift', sets=4, r=3, rest=120, note=LIGHT), I('Overhead press', sets=4, r=5, rest=120, note=LIGHT), I('Pull-ups', sets=3, r=(5, 8), rest=90)])
p.day(3, 'Licht: squat + bench', 'strength', 50, [WARM, I('Pause squat (2 s onderaan)', sets=4, r=3, rest=120, note=LIGHT), I('Bench press met pauze op de borst', sets=4, r=4, rest=120, note=LIGHT), I('Face pulls', 'f', 3, r=15, rest=45)])
p.day(4, 'Zwaar: deadlift + press', 'strength', 60, [WARM, I('Deadlift', 'm', rest=210, note=MAIN), I('Overhead press', 'm', rest=150, note=MAIN), I('Barbell row', sets=3, r=8, rest=90)])
p.day(5, 'Licht: alles snel', 'strength', 45, [WARM, I('Speed squats', sets=6, r=2, rest=60, note='Licht (± 60%), elke herhaling zo snel mogelijk omhoog.'), I('Speed bench press', sets=6, r=3, rest=60, note='Licht en explosief.'), I('Back extensions', 'f', 3, r=12, rest=60)])
p.day(6, 'Volume + zwakke punten', 'strength', 60, [WARM, I('Front squat', sets=3, r=6, rest=120, note=RIR), I('Bench press met smalle greep', sets=3, r=6, rest=120, note=RIR), I('Roemeense deadlift', sets=3, r=8, rest=120), I('Dips', 'f', 3, r=10, rest=90), I('Hanging knee raises', 'f', 3, r=12, rest=60)])
add(p, 'strength', 5)

# ================================================================ MUSCLE 2x and 6x
p = P('Spieropbouw full body (2× per week)', 'strength', STD10,
      'Spieren opbouwen met weinig tijd: 2 full-body trainingen per week (maandag en donderdag) van ongeveer een uur. 10 weken. '
      'Per spiergroep genoeg sets om te groeien, met oefeningen op toestellen en dumbbells die veilig zwaar te maken zijn.')
p.day(1, 'Full body A', 'strength', 60, [WARM5, I('Leg press', sets=3, r=(8, 12), note=RIR), I('Dumbbell bench press', sets=3, r=(8, 12)), I('Lat pulldown', sets=3, r=(10, 12)),
      I('Roemeense deadlift met dumbbells', sets=3, r=10), I('Lateral raises', 'f', 3, r=15, rest=45), I('Biceps curl', 'f', 2, r=12, rest=60), I('Triceps pushdown', 'f', 2, r=12, rest=60)])
p.day(4, 'Full body B', 'strength', 60, [WARM5, I('Goblet squat of hack squat', sets=3, r=(8, 12), note=RIR), I('Seated cable row', sets=3, r=(10, 12)), I('Incline dumbbell press', sets=3, r=(8, 12)),
      I('Hip thrust', sets=3, r=10), I('Leg curl', 'f', 3, r=12, rest=60), I('Face pulls', 'f', 3, r=15, rest=45), I('Calf raise', 'f', 3, r=15, rest=45)])
add(p, 'muscle', 2)

p = P('Push / pull / legs (6× per week)', 'strength', STD10,
      'Maximale spieropbouw voor gevorderden: push, pull en legs, elk twee keer per week (maandag tot zaterdag). 10 weken, trainingen van 60 tot 70 minuten. '
      'De eerste ronde van de week is zwaarder (6 tot 8 herhalingen), de tweede lichter met meer herhalingen (10 tot 15).')
p.day(1, 'Push zwaar', 'strength', 65, [WARM, I('Bench press', sets=4, r=(6, 8), rest=150, note=RIR), I('Overhead press', sets=3, r=(6, 8), rest=120), I('Incline dumbbell press', sets=3, r=(8, 10)), I('Lateral raises', 'f', 4, r=15, rest=45), I('Triceps dips', 'f', 3, r=(8, 12), rest=90)])
p.day(2, 'Pull zwaar', 'strength', 65, [WARM, I('Pull-ups met gewicht', sets=4, r=(6, 8), rest=150), I('Barbell row', sets=4, r=(6, 8), rest=120), I('Chest-supported row', sets=3, r=10), I('Face pulls', 'f', 3, r=15, rest=45), I('Barbell curl', 'f', 3, r=(8, 10), rest=60)])
p.day(3, 'Legs zwaar', 'strength', 70, [WARM, I('Back squat', sets=4, r=(6, 8), rest=180, note=RIR), I('Roemeense deadlift', sets=3, r=8, rest=150), I('Leg press', sets=3, r=10), I('Leg curl', 'f', 3, r=10, rest=60), I('Staande calf raise', 'f', 4, r=10, rest=60)])
p.day(4, 'Push licht', 'strength', 60, [WARM5, I('Incline bench press', sets=3, r=(10, 12)), I('Machine chest press', sets=3, r=(12, 15)), I('Dumbbell shoulder press', sets=3, r=12), I('Cable lateral raises', 'f', 4, r=15, rest=45), I('Overhead triceps extension', 'f', 3, r=15, rest=60)])
p.day(5, 'Pull licht', 'strength', 60, [WARM5, I('Lat pulldown', sets=3, r=(10, 12)), I('Seated cable row', sets=3, r=12), I('Dumbbell row met één arm', sets=3, r=12, note='Per arm.'), I('Rear delt flyes', 'f', 3, r=15, rest=45), I('Hammer curls', 'f', 3, r=12, rest=60)])
p.day(6, 'Legs licht', 'strength', 60, [WARM5, I('Hack squat of goblet squat', sets=3, r=12), I('Hip thrust', sets=3, r=12), I('Walking lunges', sets=3, r=12, note='Per been.'), I('Leg extension', 'f', 3, r=15, rest=60), I('Seated calf raise', 'f', 4, r=15, rest=45), I('Hanging knee raises', 'f', 3, r=12, rest=60)])
add(p, 'muscle', 4)

# ================================================================ FAT LOSS 6x
p = P('Vetverlies en conditie (6× per week)', 'conditioning', TM8,
      'Voor wie al regelmatig traint en een duidelijke stap wil zetten. 8 weken, 6 trainingen: drie keer kracht om je spieren te behouden, '
      'twee keer intensieve conditie en één lange wandeling of rustige rit. Combineer met een klein, haalbaar calorietekort (zie Nutrition): sneller afvallen werkt zelden.')
p.day(1, 'Kracht onderlichaam', 'strength', 50, [WARM5, I('Goblet squat', sets=3, r=(10, 12), note=RIR), I('Roemeense deadlift met dumbbells', sets=3, r=10), I('Walking lunges', sets=3, r=10, note='Per been.'), I('Glute bridge', sets=3, r=15, rest=45), I('Plank {s} s', 't', 3, dur=30, rest=30)])
p.day(2, 'Intervallen', 'conditioning', 35, [WARM5, I('10× 30 s hard, 30 s rustig', 'f', 10, dur=30, rest=30, note='Op de roeier, fiets of loopband. Hard = RPE 8: zwaar maar vol te houden.'), I('Uitfietsen {m} min', 'd', None, dur=300, rest=None, note='Rustig.')])
p.day(3, 'Kracht bovenlichaam', 'strength', 50, [WARM5, I('Dumbbell bench press', sets=3, r=(10, 12)), I('Lat pulldown', sets=3, r=12), I('Dumbbell shoulder press', sets=3, r=12), I('Seated cable row', sets=3, r=12), I('Dead bug', 'f', 3, r=10, rest=30, note='10 per kant.')])
p.day(4, 'Circuit', 'conditioning', 40, [WARM5, I('Kettlebell swings {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Push-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Box step-ups {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Mountain climbers {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Burpees {s} s', 'a', 3, dur=40, rest=20, note=CIRC)])
p.day(5, 'Kracht full body', 'strength', 50, [WARM5, I('Trap bar deadlift of deadlift met dumbbells', sets=3, r=8, rest=120, note=RIR), I('Incline dumbbell press', sets=3, r=10), I('Dumbbell row met één arm', sets=3, r=10, note='Per arm.'), I('Step-ups', sets=3, r=10, note='Per been.'), I('Farmers carry 40 m', 'f', 3, rest=60)])
p.day(7, 'Lange wandeling of rit {m} min', 'conditioning', 60, [I('Stevig wandelen of rustig fietsen {m} min', 'd', None, dur=3600, rest=None, note='Rustig en gelijkmatig: je kan praten. Goed voor je herstel en je energieverbruik.')])
add(p, 'fat_loss', 4)

# ================================================================ RUNNING 6x: half marathon
N = 12
LONGKM = {1: 14, 2: 15, 3: 16, 4: 13, 5: 17, 6: 18, 7: 19, 8: 15, 9: 20, 10: 21, 11: 16, 12: None}
p = P('Halve marathon (6× per week)', 'run', [WK(w) for w in range(1, N + 1)],
      'Voor ervaren lopers die een snelle halve marathon willen. 12 weken, 6 looptrainingen: dinsdag intervallen, donderdag drempeltempo, zondag een lange duurloop, '
      'de andere dagen rustig (maandag rustdag). Wekelijks 50 tot 70 km. Elke 4de week is lichter, de laatste twee weken bouw je af naar je wedstrijd.')
IV = [('6× 1 km', 6, 1000, 90, P10), ('5× 1600 m', 5, 1600, 120, HM), ('8× 800 m', 8, 800, 75, P10), ('4× 2 km', 4, 2000, 120, HM), ('6× 1200 m', 6, 1200, 90, P10), ('3× 3 km', 3, 3000, 150, HM)]
for w in range(1, N + 1):
    lw, taper = light(w) and w < 11, w >= 11
    note = {1: 'Week 1: alles rustig instappen, ook de snelle trainingen niet voluit.', 4: 'Lichtere week: minder kilometers, zelfde ritme.', 8: 'Lichtere week: minder kilometers, zelfde ritme.',
            11: 'Afbouwen: minder kilometers, nog wat tempo om scherp te blijven.', 12: 'Wedstrijdweek: kort en fris. Zondag je halve marathon.'}.get(w, '')
    easy_m = 30 if (lw or taper) else 40 + min(w, 9)
    p.day(2, 'Intervallen', 'run', 60, [WU, (lambda t: I(f'{t[0]}, {t[3]} s joggen', 'f', t[1], dist=t[1] * t[2], rest=t[3], note=t[4]))(IV[(w - 1) % len(IV)] if not (lw or taper) else ('5× 800 m', 5, 800, 90, P10)), CD], w, w, note)
    p.day(3, f'{easy_m} min rustig', 'run', easy_m, [I(f'{easy_m} min rustig lopen', 'f', None, dur=easy_m * 60, rest=None, note=TALK)], w, w)
    t = 15 if (lw or taper) else min(35, 15 + 3 * w)
    p.day(4, f'Tempo {t} min', 'run', t + 25, [WU, I(f'{t} min op drempeltempo', 'f', None, dur=t * 60, rest=None, note=THR), CD], w, w)
    p.day(5, f'{easy_m} min rustig + versnellingen', 'run', easy_m + 5, [I(f'{easy_m} min rustig lopen', 'f', None, dur=easy_m * 60, rest=None, note=TALK), I('6× 20 s versnellingen', 'f', 6, dur=120, rest=60, note='Soepel versnellen tot bijna sprint.')], w, w)
    v = 40 if (lw or taper) else 50
    p.day(6, f'{v} min vlot', 'run', v, [I(f'{v} min, laatste 10 min vlot', 'f', None, dur=v * 60, rest=None, note=VLOT)], w, w)
    if w < N:
        km = LONGKM[w]
        p.day(7, f'Lange duurloop {km} km', 'run', km * 6, [I(f'{km} km rustige duurloop', 'f', None, dist=km * 1000, rest=None, note=TALK + ' Neem drinken en vanaf 90 min ook energie mee.')], w, w)
    else:
        p.day(7, 'Wedstrijd: halve marathon', 'run', 120, [WU, I('21,1 km wedstrijd', 'f', None, dist=21100, rest=None, note='Eerste 5 km iets trager dan je doeltempo, dan gelijkmatig, de laatste 3 km alles geven.')], w, w)
add(p, 'running', 5)

# ================================================================ CYCLING 2x, 4x, 5x, 6x
RIDE_WU = I('Opwarmen {m} min', 'f', None, dur=900, rest=None, note='Rustig opbouwen, 3× 30 s sneller.')
RIDE_CD = I('Uitfietsen {m} min', 'f', None, dur=600, rest=None, note='Rustig.')
def intervals(w, base=4):
    n = base + w // 2 if not light(w) else base - 1
    return f'Intervallen {n}× 4 min', [RIDE_WU, I(f'{n}× 4 min hard, 3 min rustig', 'f', n, dur=240, rest=180, note='Hard = RPE 8: zwaar maar vol te houden.'), RIDE_CD]
def tempo_ride(w, base=15):
    t = base + 3 * w if not light(w) else base
    return f'Tempo {t} min', t + 25, [I('Opwarmen {m} min', 'f', None, dur=900, rest=None, note='Rustig opbouwen.'), I(f'{t} min tempo', 'f', None, dur=t * 60, rest=None, note='RPE 6 à 7: stevig, je kan nog korte zinnen zeggen.'), RIDE_CD]
def long_ride(mins): return [I(f'{mins} min rustig fietsen', 'f', None, dur=mins * 60, rest=None, note='RPE 4 à 5. Eet en drink elk half uur.')]
def easy_ride(mins): return [I(f'{mins} min herstelrit', 'f', None, dur=mins * 60, rest=None, note='RPE 4 à 5: heel rustig, soepel trappen.')]
def sprints(w):
    n = 6 + w // 2 if not light(w) else 4
    return [RIDE_WU, I(f'{n}× 15 s sprint, 2 min rustig', 'f', n, dur=15, rest=120, note='Kort en snel: je hartslag loopt achter, ga op gevoel.'), I('20 min rustig', 'f', None, dur=1200, rest=None, note='RPE 4 à 5.'), RIDE_CD]
CYC_ZONES = ' Werkt met hartslag of gevoel (RPE).'

p = P('Fietsconditie opbouwen (2× per week)', 'conditioning', [WK(w) for w in range(1, 9)],
      'Voor recreatieve fietsers die fitter willen worden en langer willen kunnen rijden. 8 weken, 2 ritten: woensdag een korte rit met tempoblokken, zaterdag een rustige lange rit die elke week iets langer wordt.' + CYC_ZONES)
for w in range(1, 9):
    n = 2 + w // 3 if not light(w) else 2
    p.day(3, f'Tempoblokken {n}× 6 min', 'conditioning', 50, [I('Opwarmen {m} min', 'f', None, dur=900, rest=None, note='Rustig opbouwen.'), I(f'{n}× 6 min tempo, 4 min rustig', 'f', n, dur=360, rest=240, note='RPE 6 à 7: stevig, je kan nog korte zinnen zeggen.'), RIDE_CD], w, w, 'Lichtere week.' if light(w) else '')
    p.day(6, f'Lange rit {(60, 70, 80, 60, 90, 100, 110, 90)[w - 1]} min', 'conditioning', (60, 70, 80, 60, 90, 100, 110, 90)[w - 1], long_ride((60, 70, 80, 60, 90, 100, 110, 90)[w - 1]), w, w)
add(p, 'cycling', 1)

p = P('Sneller fietsen (4× per week)', 'conditioning', [WK(w) for w in range(1, 9)],
      'Meer vermogen en uithouding op de fiets. 8 weken, 4 ritten: dinsdag intervallen, woensdag een herstelrit, donderdag tempo, zaterdag een lange rit.' + CYC_ZONES)
for w in range(1, 9):
    t, iv = intervals(w); p.day(2, t, 'conditioning', 60, iv, w, w, 'Lichtere week.' if light(w) else '')
    p.day(3, 'Herstelrit 45 min', 'conditioning', 45, easy_ride(45), w, w)
    t, m, tp = tempo_ride(w); p.day(4, t, 'conditioning', m, tp, w, w)
    lr = (90, 105, 120, 90, 135, 150, 165, 105)[w - 1]; p.day(6, f'Lange rit {lr} min', 'conditioning', lr, long_ride(lr), w, w)
add(p, 'cycling', 3)

p = P('Wielrennen gevorderd (5× per week)', 'conditioning', [WK(w) for w in range(1, 11)],
      'Voor fietsers die 8 tot 12 uur per week rijden en sneller willen worden in de groep of in een cyclo. 10 weken, 5 ritten: '
      'dinsdag intervallen, woensdag rustig, donderdag tempo, zaterdag sprints en duur, zondag de lange rit.' + CYC_ZONES)
for w in range(1, 11):
    t, iv = intervals(w, 5); p.day(2, t, 'conditioning', 70, iv, w, w, 'Lichtere week.' if light(w) else '')
    p.day(3, 'Herstelrit 60 min', 'conditioning', 60, easy_ride(60), w, w)
    t, m, tp = tempo_ride(w, 20); p.day(4, t, 'conditioning', m, tp, w, w)
    p.day(6, 'Sprints + duur', 'conditioning', 75, sprints(w), w, w)
    lr = (120, 135, 150, 105, 165, 180, 195, 120, 210, 150)[w - 1]; p.day(7, f'Lange rit {lr} min', 'conditioning', lr, long_ride(lr), w, w)
add(p, 'cycling', 4)

p = P('Cyclo en granfondo (6× per week)', 'conditioning', [WK(w) for w in range(1, 13)],
      'Klaar voor een cyclo of granfondo van 150 km of meer. 12 weken, 6 ritten (maandag rust): dinsdag intervallen, woensdag rustig, donderdag tempo of sweetspot, '
      'vrijdag een korte herstelrit, zaterdag sprints en duur, zondag de lange rit tot 5 uur. De laatste week bouw je af.' + CYC_ZONES)
for w in range(1, 13):
    lw = light(w) or w == 12
    t, iv = intervals(w, 5); p.day(2, t, 'conditioning', 75, iv, w, w, {12: 'Afbouwweek: kort en fris, zondag je cyclo.'}.get(w, 'Lichtere week.' if light(w) else ''))
    p.day(3, 'Duurrit 75 min', 'conditioning', 75, long_ride(75 if not lw else 60), w, w)
    t, m, tp = tempo_ride(w, 20); p.day(4, t, 'conditioning', m, tp, w, w)
    p.day(5, 'Herstelrit 45 min', 'conditioning', 45, easy_ride(45), w, w)
    p.day(6, 'Sprints + duur', 'conditioning', 75, sprints(w), w, w)
    lr = (150, 165, 180, 120, 195, 210, 240, 150, 255, 270, 300, 90)[w - 1]
    p.day(7, 'Cyclo' if w == 12 else f'Lange rit {lr} min', 'conditioning', lr, long_ride(lr) if w < 12 else [I('Je cyclo of granfondo', 'f', None, dur=18000, rest=None, note='RPE 4 à 5 in het begin: start rustig, eet elk half uur en drink elk kwartier.')], w, w)
add(p, 'cycling', 5)

# ================================================================ SWIMMING 4x, 5x, 6x
def swim_tech(w):
    reps = 8 + w if not light(w) else 6
    return [I('Inzwemmen 300 m', 'f', None, dist=300, rest=None, note='Wisselend crawl, rug en schoolslag.'), I('Techniek 6× 50 m (25 m drill, 25 m crawl)', 'f', 6, dist=300, rest=20, note='Drills: vuist, catch-up, 6-kick zijligging.'),
            I(f'{reps}× 25 m snel', 'f', reps, dist=reps * 25, rest=30, note='Snel maar met lange slag.'), I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')]
def swim_int(w, base=6, dist=100):
    n = base + w // 2 if not light(w) else base - 1
    return f'Intervallen {n}× {dist} m', [I('Inzwemmen 400 m', 'f', None, dist=400, rest=None, note='Rustig.'), I(f'{n}× {dist} m borstcrawl', 'f', n, dist=n * dist, rest=20, note='Stevig en gelijkmatig: alle herhalingen even snel.'),
                                          I('Pull buoy 4× 100 m', 'f', 4, dist=400, rest=20, note='Alleen armen.'), I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')]
def swim_long(m): return [I('Inzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.'), I(f'{m} m borstcrawl aan één stuk', 'f', None, dist=m, rest=None, note='Rustig tempo, adem om de 3 slagen.')]
def swim_mix(w):
    return [I('Inzwemmen 300 m', 'f', None, dist=300, rest=None, note='Rustig.'), I('4× 100 m wisselslag', 'f', 4, dist=400, rest=20, note='25 m vlinder (of crawl), rug, school, crawl.'),
            I('Benen met plank 6× 50 m', 'f', 6, dist=300, rest=15, note='Vanuit de heupen, enkels los.'), I('8× 50 m rug of schoolslag', 'f', 8, dist=400, rest=15, note='Rustig en technisch.'), I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')]
DRY = [WARM5, I('Lat pulldown', sets=3, r=12), I('Push-ups', sets=3, r=(10, 15), rest=60), I('Face pulls', 'f', 3, r=15, rest=45), I('Goblet squat', sets=3, r=12), I('Dead bug', 'f', 3, r=10, rest=30, note='10 per kant.'), I('Elastiek: externe rotatie', 'f', 3, r=15, rest=30, note='Per arm. Beschermt je schouders.')]

p = P('Zwemmen gevorderd (4× per week)', 'other', [WK(w) for w in range(1, 9)],
      'Voor wie vlot 1000 m borstcrawl zwemt en sneller en langer wil zwemmen. 8 weken, 4 trainingen: maandag techniek en snelheid, woensdag intervallen, '
      'donderdag droogtraining voor schouders en core, zaterdag een lange afstand.')
for w in range(1, 9):
    p.day(1, 'Techniek + snelheid', 'other', 45, swim_tech(w), w, w, 'Lichtere week.' if light(w) else '')
    t, it = swim_int(w); p.day(3, t, 'other', 50, it, w, w)
    p.day(4, 'Droogtraining', 'strength', 35, DRY, w, w)
    lg = (1200, 1400, 1600, 1200, 1800, 2000, 2200, 1500)[w - 1]; p.day(6, f'{lg} m duur', 'other', 50, swim_long(lg), w, w)
add(p, 'swimming', 3)

p = P('Zwemmen voor triatlon (5× per week)', 'other', [WK(w) for w in range(1, 11)],
      'Voor triatleten en masterszwemmers: sterker in het water, ook in open water. 10 weken, 5 trainingen: maandag techniek, dinsdag intervallen, '
      'donderdag wisselslag en benen, vrijdag droogtraining, zaterdag een lange afstand (in de zomer gerust in open water, met een boei en nooit alleen).')
for w in range(1, 11):
    p.day(1, 'Techniek + snelheid', 'other', 45, swim_tech(w), w, w, 'Lichtere week.' if light(w) else '')
    t, it = swim_int(w, 6, 200); p.day(2, t, 'other', 60, it, w, w)
    p.day(4, 'Wisselslag + benen', 'other', 45, swim_mix(w), w, w)
    p.day(5, 'Droogtraining', 'strength', 35, DRY, w, w)
    lg = (1500, 1800, 2000, 1500, 2200, 2500, 2800, 2000, 3000, 2000)[w - 1]; p.day(6, f'{lg} m duur', 'other', 60, swim_long(lg), w, w)
add(p, 'swimming', 4)

p = P('Zwemmen competitie (6× per week)', 'other', [WK(w) for w in range(1, 11)],
      'Voor competitiezwemmers en ervaren masters. 10 weken, 6 trainingen (zondag rust): vijf zwemtrainingen met techniek, snelheid, drempel, wisselslag en afstand, '
      'en één droogtraining. Elke 4de week is lichter.')
for w in range(1, 11):
    p.day(1, 'Techniek + snelheid', 'other', 50, swim_tech(w), w, w, 'Lichtere week.' if light(w) else '')
    t, it = swim_int(w, 8, 100); p.day(2, t, 'other', 60, it, w, w)
    p.day(3, 'Droogtraining', 'strength', 40, DRY, w, w)
    t, it = swim_int(w, 4, 400); p.day(4, t.replace('Intervallen', 'Drempel'), 'other', 60, it, w, w)
    p.day(5, 'Wisselslag + benen', 'other', 50, swim_mix(w), w, w)
    lg = (2000, 2300, 2600, 2000, 2800, 3000, 3200, 2400, 3500, 2500)[w - 1]; p.day(6, f'{lg} m duur', 'other', 70, swim_long(lg), w, w)
add(p, 'swimming', 5)

# ================================================================ HYROX 3x and 6x
STATIONS = 'Stations: 1000 m SkiErg, 50 m sled push, 50 m sled pull, 80 m burpee broad jumps, 1000 m roeien, 200 m farmers carry, 100 m sandbag lunges, 100 wall balls.'
def hyrox_run(w):
    n = 4 + w // 3 if not light(w) else 3
    return f'Run-intervallen {n}× 1 km', [WU, I(f'{n}× 1 km, 90 s rust', 'f', n, dist=n * 1000, rest=90, note='Op je Hyrox-looptempo: iets sneller dan je 10 km-tempo voelt. Gelijkmatig.'), CD]
def compromised(w):
    r = 3 + w // 4 if not light(w) else 2
    return [DYN, I(f'{r} rondes: 1 km lopen + 1 station', 'f', r, rest=120, note='Wissel per ronde van station (SkiErg, wall balls, lunges, roeien). Leren lopen met vermoeide benen.'), I('Stretchen {m} min', 'f', None, dur=300, rest=None, note='Heupen, kuiten, schouders.')]
STR_HY = [WARM, I('Back squat', sets=4, r=(5, 6), rest=150, note=RIR), I('Sled push 4× 20 m', 'f', 4, rest=90, note='Zwaar, lage heupen, korte snelle passen.'), I('Walking lunges met sandbag', sets=3, r=12, note='Per been.'),
          I('Roemeense deadlift', sets=3, r=8, rest=120), I('Wall balls', sets=3, r=20, rest=60)]
UPPER_HY = [WARM, I('Pull-ups', sets=4, r=(6, 10), rest=120), I('Sled pull 4× 20 m', 'f', 4, rest=90, note='Hand over hand, achteruit lopend.'), I('Push press', sets=3, r=6, rest=120), I('Farmers carry 50 m', 'f', 4, rest=60, note='Zwaar, snel wandelen.'), I('SkiErg 5× 250 m', 'f', 5, dist=1250, rest=60, note='Krachtig vanuit de heupen.')]

p = P('Hyrox (3× per week)', 'hybrid', [WK(w) for w in range(1, 11)],
      'Klaar voor je eerste of snellere Hyrox met 3 trainingen per week. 10 weken: maandag kracht voor de stations, woensdag lopen, zaterdag een gecombineerde Hyrox-training. ' + STATIONS)
for w in range(1, 11):
    p.day(1, 'Kracht voor de stations', 'strength', 60, STR_HY, w, w, {1: 'Week 1: leer elke beweging rustig, ook met lichte gewichten.', 10: 'Wedstrijdweek: kort en fris.'}.get(w, 'Lichtere week.' if light(w) else ''))
    t, r = hyrox_run(w); p.day(3, t, 'run', 50, r, w, w)
    p.day(6, 'Compromised running', 'hybrid', 60, compromised(w), w, w)
add(p, 'hyrox', 2)

p = P('Hyrox elite (6× per week)', 'hybrid', [WK(w) for w in range(1, 13)],
      'Voor ervaren Hyrox-atleten die naar de Pro-divisie of een toptijd mikken. 12 weken, 6 trainingen (zondag rust): twee keer kracht, twee keer lopen (intervallen en duur), '
      'één keer gecombineerd en één keer een korte simulatie of herstel. ' + STATIONS)
for w in range(1, 13):
    lw = light(w) or w == 12
    p.day(1, 'Kracht onderlichaam', 'strength', 65, STR_HY, w, w, {1: 'Week 1: instappen, techniek op de stations.', 12: 'Wedstrijdweek: alleen kort en scherp.'}.get(w, 'Lichtere week.' if light(w) else ''))
    t, r = hyrox_run(w); p.day(2, t, 'run', 55, r, w, w)
    p.day(3, 'Kracht bovenlichaam + carries', 'strength', 60, UPPER_HY, w, w)
    m = 40 if lw else 50 + min(w, 8)
    p.day(4, f'Duurloop {m} min', 'run', m, [I(f'{m} min rustig lopen', 'f', None, dur=m * 60, rest=None, note=TALK)], w, w)
    p.day(5, 'Compromised running', 'hybrid', 65, compromised(w), w, w)
    if w in (6, 10):
        p.day(6, 'Halve simulatie', 'hybrid', 70, [DYN, I('4× (1 km lopen + station 1 tot 4)', 'f', 4, rest=None, note='Wedstrijdtempo, noteer je tijd per kilometer en per station.'), I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig.')], w, w)
    else:
        p.day(6, 'Engine: EMOM {m} min', 'hybrid', 45, [DYN, I('EMOM {m} min: roeien 15 kcal / SkiErg 12 kcal / 15 wall balls / 12 burpee broad jumps', 'f', None, dur=1440, rest=None, note='Elke minuut een andere opdracht, de rest van de minuut rust.')], w, w)
add(p, 'hyrox', 5)

# ================================================================ TEAM SPORT 5x (off-season)
p = P('Off-season ploegsport (5× per week)', 'hybrid', TM8,
      'Voor ploegsporters (voetbal, hockey, basket, handbal …) die de zomer gebruiken om echt sterker en fitter te worden. 8 weken, 5 trainingen: '
      'maandag en donderdag kracht, dinsdag sprint en wendbaarheid, woensdag een rustige duurloop, zaterdag conditie zoals in de wedstrijd. Met blessurepreventie voor hamstrings en liezen.')
p.day(1, 'Kracht onderlichaam', 'strength', 60, [DYN, I('Back squat', sets=4, r=5, rest=150, note=RIR), I('Roemeense deadlift', sets=3, r=8, rest=120), I('Nordic hamstring curls', sets=3, r=5, rest=90, note='Zo traag mogelijk zakken.'),
      I('Copenhagen plank {s} s', 't', 3, dur=20, rest=45, note='Per kant. Beschermt tegen liesblessures.'), I('Single-leg calf raise', 'f', 3, r=12, rest=45, note='Per been.')])
p.day(2, 'Sprint + wendbaarheid', 'conditioning', 50, [DYN, I('Sprint 10 m vanuit stilstand', sets=6, rest=60, note='Maximaal.'), I('5-10-5 shuttle', sets=6, rest=60, note='Laag bij het keren.'),
      I('Sprint 30 m met aanloop', sets=4, rest=120), I('Ladderdrills', 'f', 4, rest=60, note='Telkens een andere voetvolgorde.')])
p.day(3, 'Duurloop {m} min', 'run', 40, [I('Rustige duurloop {m} min', 'd', None, dur=2100, rest=None, note=TALK)])
p.day(4, 'Kracht bovenlichaam + power', 'strength', 60, [DYN, I('Box jumps', sets=4, r=3, rest=90, note='Maximaal hoog, zacht landen.'), I('Bench press', sets=4, r=6, rest=120, note=RIR), I('Pull-ups', sets=4, r=(6, 10), rest=120),
      I('Push press', sets=3, r=5, rest=120), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
p.day(6, 'Wedstrijdconditie', 'conditioning', 50, [DYN, I('Intervallen 15-15: {m} min', 'd', None, dur=600, rest=None, note='15 s hard lopen, 15 s wandelen.'),
      I('Herhaalde sprints 30 m', sets=3, r=6, rest=180, note='3 series van 6 sprints, 20 s tussen de sprints, 3 min tussen de series.'), I('Small-sided game of balcircuit {m} min', 'd', None, dur=900, rest=None, note='Met de bal: korte acties, veel richtingsveranderingen.')])
add(p, 'team_sport', 4)

# ================================================================ CORE & MOBILITY 4x and 5x
MOBA = [I('Kat-koe {s} s', 't', 2, dur=45, rest=15), I('Wereldbeste stretch {s} s', 't', 2, dur=45, rest=15, note='Per kant: uitvalspas, elleboog naar de voet, draaien naar het plafond.'),
        I('90/90 heupen {s} s', 't', 2, dur=60, rest=15, note='Per kant, rustig wisselen.'), I('Thoracale rotatie in zijligging {s} s', 't', 2, dur=45, rest=15, note='Per kant.'), I('Diepe squat met hulp {s} s', 't', 2, dur=45, rest=15, note='Hou je vast aan een paal of deur.')]
MOBB = [I('Hamstring stretch met band {s} s', 't', 2, dur=45, rest=15, note='Per been.'), I('Couch stretch {s} s', 't', 2, dur=60, rest=15, note='Per kant: heupbuigers en quadriceps.'),
        I('Duivenhouding {s} s', 't', 2, dur=60, rest=15, note='Per kant.'), I('Schouders: wall slides', 'f', 2, r=10, rest=30), I('Kuiten tegen de muur {s} s', 't', 2, dur=45, rest=15, note='Per been.')]
COREA = [I('Dead bug', sets=3, r=10, rest=30, note='10 per kant. Onderrug blijft op de grond.'), I('Plank {s} s', 't', 3, dur=30, rest=30), I('Side plank {s} s', 't', 3, dur=20, rest=30, note='Per kant.'), I('Bird dog', sets=3, r=8, rest=30, note='8 per kant, 3 s vasthouden.')]
COREB = [I('Hollow hold {s} s', 't', 3, dur=20, rest=30, note='Te zwaar? Knieën gebogen.'), I('Pallof press met elastiek', sets=3, r=10, rest=30, note='10 per kant.'), I('Glute bridge op één been', sets=3, r=10, rest=30, note='Per been.'), I('Superman', sets=3, r=12, rest=30, note='2 s vasthouden bovenaan.')]

p = P('Core en mobiliteit (4× per week)', 'mobility', MOB6,
      'Soepeler en sterker in je romp, in korte sessies thuis. 6 weken, 4 trainingen van 20 tot 25 minuten: maandag en donderdag core, dinsdag en zaterdag mobiliteit. '
      'Ideaal naast andere sporten of als je veel zit. Een matje en een elastiek volstaan.')
p.day(1, 'Core A', 'strength', 20, COREA); p.day(2, 'Mobiliteit A', 'mobility', 25, MOBA); p.day(4, 'Core B', 'strength', 20, COREB); p.day(6, 'Mobiliteit B', 'mobility', 25, MOBB)
add(p, 'core_mobility', 2)

p = P('Core en mobiliteit (5× per week)', 'mobility', MOB6,
      'Elke werkdag een korte sessie: drie keer mobiliteit en twee keer core, telkens 15 tot 25 minuten. 6 weken. '
      'Goed als dagelijkse gewoonte, als herstel naast zware trainingen of om terug soepel te worden na een periode stilzitten.')
p.day(1, 'Mobiliteit A', 'mobility', 25, MOBA); p.day(2, 'Core A', 'strength', 20, COREA); p.day(3, 'Mobiliteit B', 'mobility', 25, MOBB); p.day(4, 'Core B', 'strength', 20, COREB)
p.day(5, 'Mobiliteit: hele lichaam', 'mobility', 20, [MOBA[0], MOBA[1], MOBB[1], MOBB[2], MOBA[4]])
add(p, 'core_mobility', 3)

if __name__ == '__main__':
    out = []
    for pr in PROGS:
        out.append(pr.sql())
        days = sorted(set(d for d, *_ in pr.wt))
        print(f'{len(days)}x  {pr.title}  ({len(pr.weeks)} wk, {META[pr.title][0]}, level {META[pr.title][1]})')
    out.append('\n'.join(f"update public.plans set goal = {q(g)}, level = {lv} where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, (g, lv) in META.items()))
    open(os.path.join(HERE, 'programs_every_frequency.sql'), 'w').write('\n'.join(out) + '\n')
