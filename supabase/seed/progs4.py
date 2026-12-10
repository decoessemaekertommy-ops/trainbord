"""More variety: kettlebell, calisthenics, powerbuilding, 50+, glutes at home, trail, hills, functional fitness,
bootcamp, back and posture, yoga for athletes, swimming, cycling, explosiveness."""
import sys
sys.argv = ['x']
exec(open('/tmp/nevo-scripts/progs.py').read().split("PROGS = []")[0])
PROGS = []; GOAL = {}
def add(p, g): PROGS.append(p); GOAL[p.title] = g
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, daarna heupen, schouders en enkels mobiliseren en 2 lichte sets van de eerste oefening.')
WARM5 = I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig losmaken en een paar lichte herhalingen van de eerste oefening.')
RIR = 'Laat 2 à 3 herhalingen in reserve: stop voor je techniek slechter wordt.'
TALK = 'Praattempo: je kan nog volzinnen zeggen.'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, daarna 4× 20 s versnellen.')
CD = I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.')
STD8 = [WK(1, note='Week 1: techniek en werkgewichten vinden.'), WK(2), WK(3, da=1), WK(4, da=-1, note='Lichtere week.'), WK(5), WK(6, da=1), WK(7, da=1), WK(8, da=-1, note='Laatste week: iets lichter. Vergelijk met week 1.')]
TM8 = [WK(1, tm=100, note='Week 1: rustig instappen.'), WK(2, tm=110), WK(3, da=1, tm=120), WK(4, tm=100, note='Lichtere week.'), WK(5, tm=120), WK(6, da=1, tm=130), WK(7, da=1, tm=140), WK(8, tm=110, note='Laatste week: iets lichter.')]
CIRC = '40 s werken, 20 s rust, dan de volgende oefening. Na een ronde 1 min rust.'

# 1 Kettlebell kracht 3x
p = P('Kettlebell kracht en conditie (3× per week)', 'strength', STD8,
      'Sterker en fitter met alleen kettlebells. 8 weken, 3 trainingen (maandag, woensdag, vrijdag). Eén of twee kettlebells volstaan (vrouwen vaak 8 tot 16 kg, mannen 12 tot 24 kg). '
      'Swings, goblet squats, presses en carries: veel kracht en conditie in korte tijd.')
p.day(1, 'Kettlebell A', 'strength', 45, [WARM5, I('Kettlebell swings', sets=4, r=15, rest=60, note='Explosief vanuit de heupen, niet vanuit de armen.'), I('Goblet squat', sets=3, r=(8, 10)),
      I('Kettlebell press met één arm', sets=3, r=(6, 8), note='Per arm.'), I('Kettlebell row met één arm', sets=3, r=10, note='Per arm.'), I('Farmers carry 40 m', 'f', 3, rest=60)])
p.day(3, 'Kettlebell B', 'conditioning', 40, [WARM5, I('Kettlebell clean met één arm', sets=3, r=6, note='Per arm.'), I('Reverse lunge met kettlebell', sets=3, r=8, note='Per been.'),
      I('Push-ups', sets=3, r=(8, 12), rest=60), I('EMOM {m} min: 10 swings + 5 goblet squats', 'd', None, dur=480, rest=None, note='Elke minuut opnieuw starten; de rest van de minuut rust.')])
p.day(5, 'Kettlebell C', 'strength', 45, [WARM5, I('Kettlebell deadlift', sets=3, r=10, rest=90), I('Turkish get-up', sets=3, r=2, rest=60, note='2 per kant, traag en gecontroleerd.'),
      I('Kettlebell front squat', sets=3, r=8), I('Kettlebell high pull', sets=3, r=10), I('Suitcase carry 30 m', 'f', 3, rest=60, note='Per kant: blijf recht staan.')])
add(p, 'strength')

# 2 Calisthenics basis 3x
p = P('Calisthenics basis (3× per week)', 'strength', STD8,
      'Sterk worden met je eigen lichaamsgewicht: van je eerste pull-up naar dips, pistols en L-sits. 8 weken, 3 trainingen. Je hebt een stang (of rings) en een dipstation nodig. '
      'Kies telkens de variant waarmee je de herhalingen net haalt.')
p.day(1, 'Trekken + benen', 'strength', 45, [WARM5, I('Pull-ups (of negatieven / met band)', sets=4, r=(3, 8), rest=120, note='Lukt er geen? Spring omhoog en zak in 5 s.'),
      I('Inverted row', sets=3, r=(8, 12)), I('Bulgarian split squat', sets=3, r=10, note='Per been.'), I('Hangend knieheffen', sets=3, r=(8, 12), rest=60)])
p.day(3, 'Duwen + core', 'strength', 45, [WARM5, I('Dips (of bankdips)', sets=4, r=(5, 10), rest=120), I('Push-ups (moeilijker: voeten hoger)', sets=3, r=(8, 15)),
      I('Pike push-up', sets=3, r=(5, 10), note='Voorbereiding op de handstand push-up.'), I('Hollow hold {s} s', 't', 3, dur=20, rest=45), I('L-zit voorbereiding {s} s', 't', 3, dur=10, rest=60, note='Op de grond of tussen twee stoelen.')])
p.day(5, 'Full body skills', 'strength', 45, [WARM5, I('Chin-ups', sets=3, r=(3, 8), rest=120), I('Pistol squat naar een bank', sets=3, r=(4, 8), note='Per been. Bank lager naarmate het lukt.'),
      I('Archer push-ups (of brede push-ups)', sets=3, r=(4, 8), note='Per kant.'), I('Glute bridge op één been', sets=3, r=10, rest=45), I('Handstand tegen de muur {s} s', 't', 3, dur=20, rest=60)])
add(p, 'strength')

# 3 Powerbuilding 4x
p = P('Powerbuilding (4× per week)', 'strength', [WK(1), WK(2), WK(3, da=1), WK(4, da=1), WK(5, da=-1, note='Lichtere week.'), WK(6), WK(7, da=1), WK(8, da=1), WK(9, da=2, note='Piekweek.'), WK(10, da=-1, note='Lichtere week. Test eventueel je 1RM.')],
      'Sterk én gespierd: elke training start met een zware basisoefening (squat, bench, deadlift, press), daarna hypertrofiewerk. 10 weken, 4 trainingen. Voor gevorderden.')
p.day(1, 'Squat + benen', 'strength', 70, [WARM, I('Back squat', sets=4, r=(3, 5), rest=180, note=RIR), I('Leg press', sets=3, r=(10, 12)), I('Roemeense deadlift', sets=3, r=10, rest=120), I('Leg curl', sets=3, r=12, rest=60), I('Calf raise', sets=3, r=15, rest=45)])
p.day(2, 'Bench + borst/rug', 'strength', 70, [WARM, I('Bench press', sets=4, r=(3, 5), rest=180, note=RIR), I('Incline dumbbell press', sets=3, r=(8, 12)), I('Chest-supported row', sets=3, r=(10, 12)), I('Lateral raises', sets=3, r=15, rest=45), I('Triceps pushdown', sets=3, r=12, rest=60)])
p.day(4, 'Deadlift + rug', 'strength', 70, [WARM, I('Deadlift', sets=3, r=(3, 5), rest=210, note=RIR), I('Pull-ups', sets=4, r=(6, 10), rest=120), I('Barbell row', sets=3, r=(8, 10)), I('Face pulls', 'f', 3, r=15, rest=45), I('Barbell curl', sets=3, r=(10, 12), rest=60)])
p.day(5, 'Press + armen', 'strength', 65, [WARM, I('Overhead press', sets=4, r=(4, 6), rest=150, note=RIR), I('Bench press met smalle greep', sets=3, r=(6, 8), rest=120), I('Dips', sets=3, r=(8, 12), rest=90), I('Hammer curls', sets=3, r=12, rest=60), I('Hanging knee raises', 'f', 3, r=12, rest=60)])
add(p, 'strength')

# 4 Kracht en balans 50+ 2x
p = P('Kracht en balans voor 50-plussers (2× per week)', 'strength', [WK(1, note='Rustig starten: techniek en een goed gevoel staan voorop.'), WK(2), WK(3), WK(4, da=1), WK(5), WK(6, da=1), WK(7), WK(8, note='Herhaal gerust: blijven bewegen is het doel.')],
      'Sterker, steviger op je benen en zelfstandig blijven. 8 weken, 2 trainingen van 45 minuten (dinsdag en vrijdag). Met oefeningen voor balans, opstaan en dragen. '
      'Pijn op de borst, duizeligheid of een recente operatie? Overleg eerst met je arts.')
p.day(2, 'Kracht + balans A', 'strength', 45, [I('Opwarming {m} min', 'f', None, dur=480, rest=None, note='Rustig wandelen of fietsen, armen en heupen losmaken.'),
      I('Opstaan uit een stoel', sets=3, r=(8, 12), rest=60, note='Zonder handen als het lukt.'), I('Muur-push-ups', sets=3, r=(8, 12), rest=60),
      I('Roeien met elastiek', sets=3, r=12, rest=60), I('Op één been staan {s} s', 't', 3, dur=20, rest=30, note='Per been, hou je vast aan een stoel als dat nodig is.'), I('Tandem lopen 5 m', 'f', 3, rest=30, note='Hiel tegen tenen, alsof je op een lijn loopt.')])
p.day(5, 'Kracht + balans B', 'strength', 45, [I('Opwarming {m} min', 'f', None, dur=480, rest=None, note='Rustig wandelen of fietsen.'),
      I('Step-ups op een lage trede', sets=3, r=8, rest=60, note='Per been, hou de leuning vast als dat nodig is.'), I('Dumbbell deadlift of een zware tas', sets=3, r=10, rest=60, note='Rug recht, vanuit de heupen.'),
      I('Shoulder press met lichte dumbbells', sets=3, r=10, rest=60), I('Boodschappen dragen 30 m', 'f', 3, rest=45, note='Een gewicht in elke hand, rechtop wandelen.'), I('Hielen- en tenengang 10 m', 'f', 2, rest=30)])
add(p, 'strength')

# 5 Billen thuis met band 3x
p = P('Billen en benen thuis met een band (3× per week)', 'strength', TM8,
      'Sterkere billen en benen thuis, met een miniband en eventueel een dumbbell. 8 weken, 3 korte trainingen van 30 minuten.')
GB = 'Knijp bovenaan 1 s in je bilspieren.'
p.day(1, 'Billen A', 'strength', 30, [WARM5, I('Glute bridge met band', sets=3, r=15, rest=45, note=GB), I('Squat met band boven de knieën', sets=3, r=15, rest=45), I('Zijwaartse band walk 10 passen', 'f', 3, rest=30, note='Per kant, knieën naar buiten.'), I('Donkey kicks met band', sets=3, r=12, rest=30, note='Per been.'), I('Clamshells {s} s', 't', 2, dur=30, rest=20, note='Per kant.')])
p.day(3, 'Benen B', 'strength', 30, [WARM5, I('Reverse lunges', sets=3, r=10, rest=45, note='Per been.'), I('Roemeense deadlift op één been', sets=3, r=8, rest=45, note='Per been, met een dumbbell of fles water.'), I('Sumo squat pulses {s} s', 't', 3, dur=30, rest=30), I('Wall sit {s} s', 't', 3, dur=30, rest=45)])
p.day(5, 'Billen C', 'strength', 30, [WARM5, I('Hip thrust met band (schouders op de bank)', sets=3, r=15, rest=45, note=GB), I('Curtsy lunges', sets=3, r=10, rest=45, note='Per been.'), I('Fire hydrants met band', sets=3, r=12, rest=30, note='Per been.'), I('Glute bridge op één been', sets=3, r=10, rest=30, note='Per been.'), I('Frog pumps {s} s', 't', 2, dur=40, rest=20)])
add(p, 'muscle')

# 6 Trailrun 3x
p = P('Trailrunning (3× per week)', 'run', [WK(w) for w in range(1, 11)],
      'Klaar voor je eerste trail van 15 tot 25 km. 10 weken, 3 trainingen: dinsdag heuvels, donderdag kracht en stabiliteit, zondag een lange duurloop op onverhard terrein. '
      'Wandel gerust steile stukken: dat doen goede trailers ook.')
LONGT = {1: 60, 2: 70, 3: 80, 4: 60, 5: 90, 6: 100, 7: 110, 8: 75, 9: 120, 10: 60}
for wk in range(1, 11):
    light = wk in (4, 8, 10)
    n = 6 + (wk - 1) // 2 if not light else 5
    p.day(2, f'Heuvels {n}× 60 s', 'run', 50, [WU, I(f'{n}× 60 s heuvel op, rustig terug', 'f', n, dur=60, rest=90, note='Krachtig, korte passen, armen mee.'), CD], wk, wk,
          {1: 'Week 1: rustig starten op onverhard terrein.', 4: 'Lichtere week.', 8: 'Lichtere week.', 10: 'Laatste week: fris aan je wedstrijd.'}.get(wk, ''))
    p.day(4, 'Kracht + stabiliteit', 'strength', 40, [WARM5, I('Step-ups', sets=3, r=10, rest=60, note='Per been, met gewicht als het makkelijk gaat.'), I('Single-leg deadlift', sets=3, r=8, rest=60, note='Per been.'),
          I('Lateral lunges', sets=3, r=8, rest=60, note='Per kant.'), I('Single-leg calf raise', sets=3, r=12, rest=45, note='Per been.'), I('Side plank {s} s', 'f', 3, dur=30, rest=30, note='Per kant.')], wk, wk)
    p.day(7, f'Lange trail {LONGT[wk]} min', 'run', LONGT[wk], [I(f'{LONGT[wk]} min op onverhard terrein', 'f', None, dur=LONGT[wk] * 60, rest=None, note=TALK + ' Wandel steile hellingen, oefen eten en drinken onderweg.')], wk, wk)
add(p, 'running')

# 7 Heuvels en snelheid 3x
p = P('Sneller lopen met heuvels en intervallen (3× per week)', 'run', [WK(w) for w in range(1, 9)],
      'Voor lopers die al 30 minuten kunnen lopen en sneller willen worden, zonder veel kilometers. 8 weken, 3 trainingen: dinsdag heuvels, donderdag intervallen, zondag een rustige duurloop.')
for wk in range(1, 9):
    light = wk in (4, 8)
    h = 6 + wk // 2 if not light else 5
    p.day(2, f'Heuvelsprints {h}× 30 s', 'run', 45, [WU, I(f'{h}× 30 s snel heuvel op', 'f', h, dur=30, rest=90, note='Snel maar ontspannen, wandelend of joggend terug.'), CD], wk, wk, 'Lichtere week.' if light else '')
    iv = {1: ('8× 400 m', 8, 400, 75), 2: ('6× 600 m', 6, 600, 90), 3: ('5× 800 m', 5, 800, 90), 5: ('8× 400 m', 8, 400, 60), 6: ('6× 800 m', 6, 800, 90), 7: ('4× 1200 m', 4, 1200, 120)}
    if light: p.day(4, '20 min rustig + versnellingen', 'run', 30, [I('20 min rustig lopen', 'f', None, dur=1200, rest=None, note=TALK), I('6× 20 s versnellingen', 'f', 6, dur=20, rest=60)], wk, wk)
    else:
        t, n, d, r = iv[wk]; p.day(4, t, 'run', 45, [WU, I(f'{t}, {r} s joggen', 'f', n, dist=n * d, rest=r, note='Op je 5 km-tempo of iets sneller.'), CD], wk, wk)
    p.day(7, f'Duurloop {40 + 5 * min(wk, 6) if not light else 40} min', 'run', 50, [I('Rustige duurloop {m} min', 'f', None, dur=(40 + 5 * min(wk, 6) if not light else 40) * 60, rest=None, note=TALK)], wk, wk)
add(p, 'running')

# 8 Functional fitness 3x
p = P('Functional fitness: AMRAP, EMOM en Tabata (3× per week)', 'conditioning', TM8,
      'Afwisselende, intensieve trainingen in CrossFit-stijl: elke training een andere vorm. 8 weken, 3 trainingen. Schaal gewichten en herhalingen zodat je techniek goed blijft.')
p.day(1, 'EMOM kracht', 'conditioning', 45, [WARM, I('EMOM {m} min: min 1 = 5 deadlifts, min 2 = 10 push-ups, min 3 = 12 wall balls', 'd', None, dur=900, rest=None, note='Elke minuut een nieuwe opdracht, de rest van de minuut rust.'),
      I('Core: hollow rocks', 'f', 3, r=15, rest=45)])
p.day(3, 'AMRAP', 'conditioning', 40, [WARM, I('AMRAP {m} min: 10 kettlebell swings, 10 box step-ups, 10 burpees, 200 m roeien', 'd', None, dur=1080, rest=None, note='Zoveel mogelijk rondes in de tijd. Noteer je score.'),
      I('Stretchen {m} min', 'f', None, dur=300, rest=None, note='Heupen, hamstrings, schouders.')])
p.day(5, 'Tabata + kracht', 'conditioning', 45, [WARM, I('Front squat', sets=4, r=6, rest=120), I('Tabata {m} min: air bike of roeier', 'd', None, dur=240, rest=None, note='20 s maximaal, 10 s rust, 8 keer.'),
      I('Tabata {m} min: push-ups en mountain climbers', 'd', None, dur=240, rest=None, note='Wissel elke 20 s af.')])
add(p, 'fat_loss')

# 9 Bootcamp buiten 3x
p = P('Bootcamp buiten (3× per week)', 'conditioning', TM8,
      'Trainen in het park, zonder materiaal of met een springtouw. 8 weken, 3 trainingen van 45 minuten. Perfect als groepsles of met een vriend.')
p.day(1, 'Park circuit', 'conditioning', 45, [I('Inlopen + dynamisch {m} min', 'f', None, dur=480, rest=None, note='Joggen, skippings, armzwaaien, uitvalspassen.'),
      I('Squat jumps {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Push-ups op een bank {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Step-ups op een bank {s} s', 'a', 3, dur=40, rest=20, note=CIRC),
      I('Mountain climbers {s} s', 'a', 3, dur=40, rest=20, note=CIRC), I('Bankdips {s} s', 'a', 3, dur=40, rest=20, note=CIRC)])
p.day(3, 'Sprints + core', 'conditioning', 40, [I('Inlopen {m} min', 'f', None, dur=480, rest=None, note=TALK), I('Sprints 30 m', sets=8, rest=60, note='Wandelend terug.'),
      I('Plank {s} s', 't', 3, dur=40, rest=30), I('Russian twists {s} s', 't', 3, dur=30, rest=30), I('Uitlopen {m} min', 'f', None, dur=300, rest=None, note='Rustig.')])
p.day(5, 'Partner bootcamp', 'conditioning', 45, [I('Inlopen + dynamisch {m} min', 'f', None, dur=480, rest=None, note='Joggen en losmaken.'),
      I('Rondes: A loopt 100 m, B doet squats tot A terug is; dan wisselen', 'a', 4, rest=60, note='Ook alleen te doen: 100 m lopen + 15 squats.'),
      I('Rondes: A plank, B 10 burpees; dan wisselen', 'a', 4, rest=60, note='Alleen? Plank 30 s + 8 burpees.'), I('Springtouw {s} s', 't', 4, dur=45, rest=30, note='Of jumping jacks.')])
add(p, 'fat_loss')

# 10 Rug en houding 2x
p = P('Gezonde rug en betere houding (2× per week)', 'mobility', [WK(1, tm=100), WK(2, tm=100), WK(3, tm=115), WK(4, tm=115), WK(5, da=1, tm=125), WK(6, da=1, tm=135)],
      'Voor wie veel zit: een sterkere rug, open borst en soepele heupen. 6 weken, 2 trainingen van 30 minuten, makkelijk thuis te doen. Doe de stretches ook tussendoor op het werk. '
      'Heb je uitstralende pijn of tintelingen? Laat dat eerst nakijken door een arts of kinesitherapeut.')
p.day(2, 'Rug A', 'mobility', 30, [I('Kat-koe {s} s', 'f', 2, dur=45, rest=15, note='Rustig met je ademhaling mee.'), I('Bird dog', sets=3, r=8, rest=30, note='Per kant, 2 s vasthouden.'),
      I('Glute bridge', sets=3, r=12, rest=30), I('Band pull-aparts', sets=3, r=15, rest=30), I('Heupbuigerstretch {s} s', 'f', 2, dur=45, rest=15, note='Per kant.'), I('Borststretch in een deuropening {s} s', 'f', 2, dur=45, rest=15)])
p.day(5, 'Rug B', 'mobility', 30, [I('Thoracale rotatie in zijlig', 'f', 2, r=8, rest=15, note='Per kant.'), I('Dead bug', sets=3, r=8, rest=30, note='Per kant.'),
      I('Superman {s} s', 't', 3, dur=20, rest=30), I('Wall slides', sets=3, r=10, rest=30, note='Rug en armen tegen de muur.'), I('Side plank {s} s', 't', 2, dur=20, rest=30, note='Per kant.'), I('Kinderhouding {s} s', 'f', 2, dur=60, rest=15)])
add(p, 'core_mobility')

# 11 Yoga voor sporters 2x
p = P('Yoga voor sporters (2× per week)', 'mobility', [WK(1, tm=100), WK(2, tm=110), WK(3, tm=120), WK(4, tm=120), WK(5, tm=130), WK(6, tm=140)],
      'Soepeler, beter herstel en meer controle. 6 weken, 2 rustige yoga-flows van 30 tot 40 minuten, ideaal op rustdagen of na een wedstrijd.')
p.day(3, 'Flow heupen en hamstrings', 'mobility', 35, [I('Zonnegroet A {m} min', 'd', None, dur=300, rest=None, note='Rustig met je adem.'), I('Krijger 1 en 2 {s} s', 'd', 2, dur=45, rest=15, note='Per kant.'),
      I('Lage lunge met draai {s} s', 'd', 2, dur=45, rest=15, note='Per kant.'), I('Duif {s} s', 'd', 2, dur=60, rest=15, note='Per kant.'), I('Voorwaartse buiging zittend {s} s', 'd', 2, dur=60, rest=15), I('Savasana {m} min', 'f', None, dur=180, rest=None, note='Liggen en ontspannen.')])
p.day(6, 'Flow rug en schouders', 'mobility', 35, [I('Kat-koe en draad de naald {m} min', 'd', None, dur=240, rest=None, note='Rustig met je adem.'), I('Neerwaartse hond {s} s', 'd', 3, dur=45, rest=15),
      I('Cobra en sfinx {s} s', 'd', 3, dur=30, rest=15), I('Adelaarsarmen {s} s', 'd', 2, dur=45, rest=15, note='Per kant.'), I('Liggende draai {s} s', 'd', 2, dur=60, rest=15, note='Per kant.'), I('Savasana {m} min', 'f', None, dur=180, rest=None, note='Liggen en ontspannen.')])
add(p, 'core_mobility')

# 12 Zwemmen: borstcrawl 2x
p = P('Beter borstcrawl zwemmen (2× per week)', 'other', [WK(w) for w in range(1, 9)],
      'Van een paar baantjes naar 1000 m borstcrawl aan één stuk. 8 weken, 2 zwemtrainingen (25 m-bad). Met techniekoefeningen voor ademhaling, ligging en armslag. '
      'Lukt een afstand niet aan één stuk? Rust gerust even aan de kant.')
CRAWL = {1: (8, 25), 2: (10, 25), 3: (8, 50), 4: (6, 75), 5: (5, 100), 6: (4, 150), 7: (3, 200), 8: (2, 400)}
for wk in range(1, 9):
    n, d = CRAWL[wk]
    p.day(2, f'Techniek + {n}× {d} m', 'other', 45, [I('Inzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig, schoolslag of crawl.'),
          I('Techniek: 4× 25 m zijligging met benen', 'f', 4, dist=100, rest=30, note='Hoofd laag, kijk naar de bodem, adem naar opzij.'),
          I('Techniek: 4× 25 m catch-up', 'f', 4, dist=100, rest=30, note='Een hand wacht vooraan tot de andere aantikt.'),
          I(f'{n}× {d} m borstcrawl', 'f', n, dist=n * d, rest=30, note='Adem om de 3 slagen als het lukt.'), I('Uitzwemmen 100 m', 'f', None, dist=100, rest=None, note='Rustig.')], wk, wk,
          {1: 'Week 1: rustig wennen, techniek voor snelheid.', 8: 'Laatste week: zondag 1000 m aan één stuk.'}.get(wk, ''))
    long = {1: 300, 2: 400, 3: 500, 4: 550, 5: 650, 6: 750, 7: 850, 8: 1000}[wk]
    p.day(6, f'{long} m duurzwemmen', 'other', 40, [I('Inzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.'),
          I(f'{long} m borstcrawl, zo weinig mogelijk stoppen', 'f', None, dist=long, rest=None, note='Rustig tempo, lange slagen. Kort rusten mag.'), I('Benen met plankje 4× 25 m', 'f', 4, dist=100, rest=20, note='Vanuit de heup, enkels los.')], wk, wk)
add(p, 'swimming')

# 13 Zwemconditie 3x
p = P('Zwemconditie (3× per week)', 'other', [WK(w) for w in range(1, 9)],
      'Voor wie al 400 m borstcrawl kan en fitter en sneller wil zwemmen. 8 weken, 3 trainingen: techniek, intervallen en duur. Ideaal als voorbereiding op een triatlon.')
for wk in range(1, 9):
    light = wk in (4, 8)
    reps = 8 + wk if not light else 6
    p.day(1, 'Techniek + snelheid', 'other', 45, [I('Inzwemmen 300 m', 'f', None, dist=300, rest=None, note='Wisselend crawl, rug en schoolslag.'),
          I('Techniek 6× 50 m (25 m drill, 25 m crawl)', 'f', 6, dist=300, rest=20, note='Drills: vuist, catch-up, 6-kick zijligging.'),
          I(f'{reps}× 25 m snel', 'f', reps, dist=reps * 25, rest=30, note='Snel maar met lange slag.'), I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')], wk, wk, 'Lichtere week.' if light else '')
    n = 6 + wk // 2 if not light else 5
    p.day(3, f'Intervallen {n}× 100 m', 'other', 50, [I('Inzwemmen 300 m', 'f', None, dist=300, rest=None, note='Rustig.'),
          I(f'{n}× 100 m borstcrawl', 'f', n, dist=n * 100, rest=20, note='Stevig en gelijkmatig: alle 100 m even snel.'), I('Pull buoy 4× 50 m', 'f', 4, dist=200, rest=20, note='Alleen armen.'), I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')], wk, wk)
    long = {1: 800, 2: 900, 3: 1000, 4: 800, 5: 1200, 6: 1300, 7: 1500, 8: 1000}[wk]
    p.day(6, f'{long} m duur', 'other', 45, [I('Inzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.'), I(f'{long} m borstcrawl aan één stuk', 'f', None, dist=long, rest=None, note='Rustig tempo, adem om de 3 slagen.')], wk, wk)
add(p, 'swimming')

# 14 Fietsen sneller 3x
p = P('Sneller fietsen (3× per week)', 'conditioning', [WK(w) for w in range(1, 9)],
      'Meer vermogen op de fiets, binnen op de rollen of buiten. 8 weken, 3 ritten: dinsdag intervallen, donderdag tempo, zaterdag een lange rit. Werkt met hartslag of gevoel (RPE).')
for wk in range(1, 9):
    light = wk in (4, 8)
    n = 4 + wk // 2 if not light else 3
    p.day(2, f'Intervallen {n}× 4 min', 'conditioning', 60, [I('Opwarmen {m} min', 'f', None, dur=900, rest=None, note='Rustig opbouwen, 3× 30 s sneller.'),
          I(f'{n}× 4 min hard, 3 min rustig', 'f', n, dur=240, rest=180, note='Hard = RPE 8: zwaar maar vol te houden.'), I('Uitfietsen {m} min', 'f', None, dur=600, rest=None, note='Rustig.')], wk, wk, 'Lichtere week.' if light else '')
    t = 15 + 3 * wk if not light else 15
    p.day(4, f'Tempo {t} min', 'conditioning', t + 25, [I('Opwarmen {m} min', 'f', None, dur=900, rest=None, note='Rustig opbouwen.'),
          I(f'{t} min tempo', 'f', None, dur=t * 60, rest=None, note='RPE 6 à 7: stevig, je kan nog korte zinnen zeggen.'), I('Uitfietsen {m} min', 'f', None, dur=600, rest=None, note='Rustig.')], wk, wk)
    long = {1: 90, 2: 100, 3: 110, 4: 90, 5: 120, 6: 135, 7: 150, 8: 100}[wk]
    p.day(6, f'Lange rit {long} min', 'conditioning', long, [I(f'{long} min rustig fietsen', 'f', None, dur=long * 60, rest=None, note='RPE 4 à 5. Eet en drink elk half uur.')], wk, wk)
add(p, 'cycling')

# 15 Sneller en explosiever 3x
p = P('Sneller en explosiever (3× per week)', 'strength', [WK(1, note='Kwaliteit boven aantal: volledig herstellen tussen sprints en sprongen.'), WK(2), WK(3, da=1), WK(4, da=-1, note='Lichtere week.'), WK(5), WK(6, da=1), WK(7, da=1), WK(8, da=-1, note='Test je 20 m-sprint en verspringen uit stand.')],
      'Voor sporters die sneller willen starten, hoger springen en explosiever worden. 8 weken, 3 trainingen: maandag kracht, woensdag sprint en sprongen, vrijdag power.')
DYN = I('Dynamische opwarming {m} min', 'f', None, dur=600, rest=None, note='Joggen, skippings, hakken-billen, uitvalspassen, 3 versnellingen.')
p.day(1, 'Kracht', 'strength', 55, [WARM, I('Back squat', sets=4, r=(4, 5), rest=180, note=RIR), I('Roemeense deadlift', sets=3, r=6, rest=150), I('Bulgarian split squat', sets=3, r=6, note='Per been.'), I('Nordic hamstring curls', sets=3, r=5, rest=90), I('Calf raise', sets=3, r=12, rest=60)])
p.day(3, 'Sprint + sprongen', 'hybrid', 50, [DYN, I('Sprint 10 m vanuit stilstand', sets=6, rest=60, note='Maximaal.'), I('Sprint 30 m met aanloop', sets=4, rest=120),
      I('Verspringen uit stand', sets=4, r=3, rest=90), I('Bounds 20 m', sets=3, rest=90, note='Grote, explosieve passen.'), I('Hinkelsprongen', sets=3, r=6, rest=90, note='Per been.')])
p.day(5, 'Power', 'strength', 50, [WARM, I('Box jumps', sets=4, r=3, rest=90, note='Maximaal hoog, zacht landen.'), I('Hang power clean of kettlebell swing', sets=4, r=3, rest=150, note='Licht, maximale snelheid.'),
      I('Jump squats met lichte dumbbells', sets=3, r=5, rest=90), I('Medicijnbal worp tegen de muur', sets=3, r=6, rest=60), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
add(p, 'strength')

if __name__ == '__main__':
    out = []
    for pr in PROGS:
        out.append(pr.sql()); print(pr.title, len(pr.weeks), 'weeks', sorted(set(d for d, *_ in pr.wt)))
    out += [f"update public.plans set goal = '{g}' where owner_id = '{OWNER}' and title = '{t}';" for t, g in GOAL.items()]
    open('/home/claude/trainbord/supabase/seed/programs_variety.sql', 'w').write('\n'.join(out))
