"""Speed & jumping: a goal of its own with sprinting (2, 3, 4x), jumping higher (2, 3x) and agility (2, 3x),
plus 'Sneller en explosiever (3× per week)' moved to it. 8 weeks each, a test in week 1 and week 8.
Built on the principles: fresh and fast (long rests, stop when speed drops), strength as the base,
jump volume capped and built up, injury prevention for hamstrings, groin, calves and Achilles.
Run:  python3 progs9.py  ->  programs_speed.sql
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'progs.py')).read().split("PROGS = []")[0])

PROGS = []; META = {}
def add(p, level): PROGS.append(p); META[p.title] = level

DYN = I('Dynamische opwarming {m} min', 'f', None, dur=720, rest=None,
        note='5 min rustig joggen, dan beenzwaaien, lunges met rotatie, A-skips, B-skips, hakken-billen en 3 versnellingen tot 80 %.')
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, heupen en enkels mobiliseren, 2 lichte sets van de eerste oefening.')
DRILLS = I('Loopscholing: A-skips, B-skips, high knees', 'f', 3, rest=60, dist=20, note='Telkens 20 m. Op de voorvoet, hoge knie, armen actief mee.')
FAST = 'Maximaal. Volledige rust: stop als je merkbaar trager wordt.'
JUMP = 'Zacht en stil landen, knieën boven de voeten. Elke sprong maximaal: kwaliteit boven aantal.'
RIR = 'Zwaar maar snel omhoog. Laat 2 herhalingen in reserve.'
CALF = I('Kuitheffen op één been', sets=3, r=12, rest=60, note='Traag zakken. Per been. Beschermt kuiten en achillespees.')
NORDIC = I('Nordic hamstring curls', sets=2, r=5, rest=90, note='Zo traag mogelijk zakken. Beschermt tegen hamstringblessures.')
COPEN = I('Copenhagen plank {s} s', 't', 2, dur=20, rest=45, note='Per kant. Beschermt tegen liesblessures.')
TIB = I('Tibialis raises tegen de muur', 'f', 2, r=15, rest=45, note='Rug tegen de muur, tenen omhoog. Beschermt de schenen.')

# sets go up in weeks 3 and 6, down in the lighter week 4 and in the test week 8
W8 = [WK(1, note='Week 1: test eerst je startwaarden (dag 1), dan rustig instappen.'), WK(2), WK(3, da=1),
      WK(4, da=-1, note='Lichtere week: minder sets, zelfde snelheid.'), WK(5), WK(6, da=1), WK(7),
      WK(8, da=-1, note='Laatste week: minder volume, en op dag 1 dezelfde test als in week 1. Vergelijk!')]

def test_day(p, day, title, tests, est=50):
    """The same test in week 1 and week 8."""
    for w in (1, 8):
        p.day(day, title, 'conditioning', est, [DYN] + tests, w, w)

SPRINT_TEST = [I('Test: sprint 10 m', 'f', 3, rest=180, dist=10, note='Vanuit stilstand. Noteer je beste tijd (stopwatch of app).'),
               I('Test: sprint 30 m', 'f', 3, rest=240, dist=30, note='Vanuit stilstand. Noteer je beste tijd.'),
               I('Test: verspringen uit stand', 'f', 3, rest=90, note='Twee voeten, zo ver mogelijk. Meet tot je hiel. Noteer je beste.')]
JUMP_TEST = [I('Test: verticale sprong (muurtest)', 'f', 3, rest=90, note='Zet krijt op je vingers, tik zo hoog mogelijk tegen de muur. Meet het verschil met je reikhoogte. Noteer je beste.'),
             I('Test: verspringen uit stand', 'f', 3, rest=90, note='Twee voeten, zo ver mogelijk. Meet tot je hiel. Noteer je beste.'),
             I('Test: aanloopsprong (3 passen)', 'f', 3, rest=90, note='Zoals bij een smash of lay-up. Tik tegen de muur of het bord. Noteer je beste.')]
AGILITY_TEST = [I('Test: 5-10-5 shuttle', 'f', 3, rest=120, note='Start in het midden, 5 m links, 10 m rechts, 5 m terug. Noteer je beste tijd.'),
                I('Test: T-test', 'f', 2, rest=180, note='10 m vooruit, 5 m zijwaarts links, 10 m zijwaarts rechts, 5 m terug, 10 m achteruit. Noteer je beste tijd.')]

# ================================================================ SPRINT 2x, 3x, 4x
ACCEL = [DYN, DRILLS, I('Sprint 10 m vanuit 3-puntsstart', sets=5, rest=90, dist=10, note=FAST),
         I('Sprint 20 m vanuit stilstand', sets=3, rest=150, dist=20, note=FAST + ' Lage start, krachtig duwen, geleidelijk rechtop komen.'),
         I('Weerstandssprint 15 m (heuvel, slee of elastiek)', sets=3, rest=120, dist=15, note='Licht genoeg dat je techniek goed blijft: je mag maximaal 10 % trager worden.')]
MAXV = [DYN, DRILLS, I('Vliegende sprint 20 m (20 m aanloop)', sets=4, rest=180, dist=20, note=FAST + ' Bouw rustig op in de aanloop, de 20 m daarna op topsnelheid.'),
        I('Sprint 40 m', sets=2, rest=240, dist=40, note=FAST + ' Ontspannen kaak en schouders bij topsnelheid.')]
PLYO_LOW = [I('Pogo jumps', sets=3, r=15, rest=60, note='Kleine snelle sprongen op de voorvoeten, knieën bijna gestrekt. ' + JUMP),
            I('Bounds 20 m', sets=3, rest=90, dist=20, note='Grote sprongpassen, zo ver mogelijk per pas. ' + JUMP)]
STR_LOWER = [WARM, I('Back squat of goblet squat', sets=3, r=5, rest=150, note=RIR), I('Hip thrust', sets=3, r=8, rest=90, note='Kort vasthouden bovenaan.'),
             I('Roemeense deadlift', sets=3, r=6, rest=120, note='Heupen naar achter, rug neutraal.'), NORDIC, CALF]

p = P('Sneller sprinten (2× per week)', 'conditioning', W8,
      'Sneller starten en sneller sprinten, met 2 trainingen per week. 8 weken. Maandag: start en versnelling met kracht voor de benen. '
      'Donderdag: topsnelheid met sprongen en blessurepreventie. Voor atletiek en ploegsporten. Sprints doe je fris en met volledige rust: '
      'dit is geen conditietraining. In week 1 en 8 test je je 10 m, 30 m en verspringen.')
test_day(p, 1, 'Test + versnelling', SPRINT_TEST + [I('Back squat of goblet squat', sets=3, r=5, rest=150, note=RIR)])
p.day(1, 'Versnelling + kracht', 'conditioning', 70, ACCEL + [I('Back squat of goblet squat', sets=3, r=5, rest=150, note=RIR), I('Hip thrust', sets=3, r=8, rest=90), CALF], 2, 7)
p.day(4, 'Topsnelheid + sprongen', 'conditioning', 65, MAXV + PLYO_LOW + [I('Bulgarian split squat', sets=3, r=6, rest=90, note='Per been.'), NORDIC, COPEN])
add(p, 2)

p = P('Sneller sprinten (3× per week)', 'conditioning', W8,
      'Voor sporters die serieus sneller willen worden. 8 weken, 3 trainingen: maandag versnelling, woensdag kracht en power, vrijdag topsnelheid en sprongen. '
      'Tussen twee sprinttrainingen zit altijd minstens een dag. In week 1 en 8 test je je 10 m, 30 m en verspringen.')
test_day(p, 1, 'Test + versnelling', SPRINT_TEST + [ACCEL[2]])
p.day(1, 'Versnelling', 'conditioning', 60, ACCEL + [I('Medicijnbal worp vooruit vanuit squat', sets=3, r=4, rest=60, note='Explosief strekken, gooi zo ver mogelijk.'), COPEN], 2, 7)
p.day(3, 'Kracht + power', 'strength', 65, STR_LOWER[:1] + [I('Trap bar jump squat of jump squat met dumbbells', sets=3, r=4, rest=120, note='Licht (± 20 % van je squat). Maximaal hoog springen.'),
      I('Back squat', sets=4, r=4, rest=180, note=RIR), I('Hip thrust', sets=3, r=6, rest=120), I('Roemeense deadlift', sets=3, r=6, rest=120), NORDIC, CALF])
p.day(5, 'Topsnelheid + sprongen', 'conditioning', 65, MAXV + PLYO_LOW + [I('Hinkelsprongen 15 m', sets=2, rest=90, dist=15, note='Per been. ' + JUMP), TIB])
add(p, 3)

p = P('Sneller sprinten (4× per week)', 'conditioning', W8,
      'Voor gevorderde sprinters en sporters in de voorbereiding. 8 weken, 4 trainingen: maandag versnelling, dinsdag kracht onderlichaam, donderdag topsnelheid, '
      'zaterdag sprongen, power en bovenlichaam. Rust op woensdag, vrijdag en zondag. In week 1 en 8 test je je 10 m, 30 m en verspringen.')
test_day(p, 1, 'Test + versnelling', SPRINT_TEST + [ACCEL[2], ACCEL[4]])
p.day(1, 'Versnelling', 'conditioning', 60, ACCEL + [I('Sprint 30 m vanuit verschillende starthoudingen', sets=3, rest=150, dist=30, note='Vanuit lig, zit of achteruit staand. ' + FAST)], 2, 7)
p.day(2, 'Kracht onderlichaam', 'strength', 65, STR_LOWER + [COPEN])
p.day(4, 'Topsnelheid', 'conditioning', 60, MAXV + [I('Sprint 60 m', sets=2, rest=300, dist=60, note=FAST + ' Alleen als de vliegende sprints goed gingen.'), TIB])
p.day(6, 'Sprongen + power + bovenlichaam', 'strength', 65, [DYN] + PLYO_LOW + [I('Hang power clean of kettlebell swing', sets=4, r=3, rest=120, note='Explosief vanuit de heupen.'),
      I('Medicijnbal slam', sets=3, r=6, rest=60), I('Push press', sets=3, r=5, rest=120), I('Pull-ups', sets=3, r=(5, 8), rest=90, note='Sterke armen helpen je armzwaai.'), CALF])
add(p, 4)

# ================================================================ JUMP HIGHER 2x, 3x
JUMP_TECH = [I('Countermovement jumps', sets=4, r=3, rest=60, note='Snel zakken tot kwartsquat, armen mee naar achter, explosief omhoog. ' + JUMP),
             I('Box jumps', sets=4, r=3, rest=90, note='Spring op een hoge box, stap eraf (niet af springen). ' + JUMP)]
JUMP_REACT = [I('Pogo jumps', sets=3, r=15, rest=60, note='Zo kort mogelijk grondcontact. ' + JUMP),
              I('Hordensprongen (lage horden)', sets=3, r=5, rest=90, note='5 horden op een rij, zo kort mogelijk op de grond tussen de sprongen. ' + JUMP),
              I('Aanloopsprong (3 passen)', sets=4, r=3, rest=90, note='Zoals bij een smash of lay-up: laatste pas lang en laag, dan explosief omhoog. ' + JUMP)]
p = P('Hoger springen (2× per week)', 'strength', W8,
      'Hoger springen voor basketbal, volleybal, hoogspringen en elke sport met sprongen. 8 weken, 2 trainingen: maandag sprongtechniek en zware kracht, '
      'donderdag snelle, reactieve sprongen en werk op één been. Het aantal sprongen blijft beperkt zodat knieën en achillespezen mee kunnen. '
      'In week 1 en 8 test je je verticale sprong, verspringen en aanloopsprong.')
test_day(p, 1, 'Test + kracht', JUMP_TEST + [I('Back squat of goblet squat', sets=3, r=5, rest=150, note=RIR)])
p.day(1, 'Sprongtechniek + kracht', 'strength', 65, [WARM] + JUMP_TECH + [I('Back squat of goblet squat', sets=4, r=5, rest=150, note=RIR),
      I('Roemeense deadlift', sets=3, r=6, rest=120), CALF], 2, 7)
p.day(4, 'Reactieve sprongen + één been', 'strength', 60, [DYN] + JUMP_REACT + [I('Bulgarian split squat', sets=3, r=6, rest=90, note='Per been.'),
      I('Box jump op één been', sets=3, r=3, rest=60, note='Per been. Lage box. ' + JUMP), NORDIC, TIB])
add(p, 2)

p = P('Hoger springen (3× per week)', 'strength', W8,
      'Voor gevorderde springers die er een stap bij willen zetten. 8 weken, 3 trainingen: maandag sprongtechniek en kracht, woensdag power en snelheid in de gewichten, '
      'vrijdag reactieve sprongen. Depth jumps komen er pas bij vanaf week 3. In week 1 en 8 test je je verticale sprong, verspringen en aanloopsprong.')
test_day(p, 1, 'Test + kracht', JUMP_TEST + [I('Back squat', sets=3, r=4, rest=180, note=RIR)])
p.day(1, 'Sprongtechniek + kracht', 'strength', 65, [WARM] + JUMP_TECH + [I('Back squat', sets=4, r=4, rest=180, note=RIR), I('Hip thrust', sets=3, r=6, rest=120), CALF], 2, 7)
p.day(3, 'Power', 'strength', 60, [WARM, I('Hang power clean of kettlebell swing', sets=4, r=3, rest=120, note='Explosief vanuit de heupen.'),
      I('Trap bar jump squat of jump squat met dumbbells', sets=4, r=4, rest=120, note='Licht (± 20 % van je squat). Maximaal hoog springen.'),
      I('Medicijnbal worp over het hoofd naar achter', sets=3, r=4, rest=60, note='Vanuit squat, explosief strekken, gooi zo hoog en ver mogelijk.'),
      I('Roemeense deadlift', sets=3, r=6, rest=120), NORDIC])
p.day(5, 'Reactieve sprongen', 'strength', 55, [DYN] + JUMP_REACT, 1, 2)
p.day(5, 'Reactieve sprongen + depth jumps', 'strength', 60, [DYN] + JUMP_REACT + [I('Depth jumps (box 30 à 40 cm)', sets=3, r=4, rest=120,
      note='Stap van de box, land en spring meteen zo hoog mogelijk. Zo kort mogelijk grondcontact. Vanaf week 3.'), TIB], 3, 8)
add(p, 3)

# ================================================================ AGILITY 2x, 3x
AGI_A = [DYN, I('Ladderdrills', 'f', 4, rest=60, note='Telkens een andere voetvolgorde: één voet per vak, twee voeten, zijwaarts, in-in-uit-uit.'),
         I('5-10-5 shuttle', sets=4, rest=90, note='Laag bij het keren, buitenste voet duwt af. ' + FAST),
         I('Reactiesprint 5 m op signaal', sets=6, rest=60, note='Partner of coach wijst links of rechts, zo snel mogelijk reageren.'),
         I('Spiegeldrill in duo {s} s', 't', 4, dur=15, rest=60, note='De ene leidt zijwaarts, de andere volgt zo dicht mogelijk. Wissel.')]
AGI_B = [DYN, I('Zigzagsprint tussen 6 kegels', sets=4, rest=90, note='Kegels 3 m uit elkaar in zigzag. Kort en laag rond elke kegel.'),
         I('Afremmen: sprint 10 m en stop in 2 passen', sets=5, rest=60, note='Laag zakken, gewicht naar achter. Leert je veilig stoppen.'),
         I('Reactiebal vangen', 'f', 4, rest=45, note='Gooi de bal tegen de muur of grond en vang na de onvoorspelbare stuit.'),
         I('Lateral bounds', sets=3, r=6, rest=60, note='Zijwaarts van been naar been, stabiel landen en even vasthouden. ' + JUMP)]
STR_LAT = [I('Zijwaartse lunge', sets=3, r=8, rest=60, note='Per kant.'), I('Roemeense deadlift op één been', sets=3, r=8, rest=60, note='Per been.'),
           COPEN, I('Pallof press', sets=3, r=10, rest=45, note='Per kant. Romp blijft stil.')]

p = P('Wendbaarheid en reactie (2× per week)', 'conditioning', W8,
      'Sneller van richting veranderen, beter afremmen en sneller reageren. Voor tennis, padel, voetbal, hockey, basketbal en alle sporten met kort, wendbaar werk. '
      '8 weken, 2 trainingen. Een partner of trainer om signalen te geven maakt het leuker en beter, maar het lukt ook alleen. '
      'In week 1 en 8 test je de 5-10-5 shuttle en de T-test.')
test_day(p, 1, 'Test + wendbaarheid', AGILITY_TEST + AGI_A[1:3])
p.day(1, 'Voetenwerk + reactie', 'conditioning', 55, AGI_A + STR_LAT[:2], 2, 7)
p.day(4, 'Richtingsveranderingen + afremmen', 'conditioning', 55, AGI_B + STR_LAT[2:] + [CALF])
add(p, 2)

p = P('Wendbaarheid en reactie (3× per week)', 'conditioning', W8,
      'Voor sporters die wendbaarheid echt willen verbeteren. 8 weken, 3 trainingen: maandag voetenwerk en reactie, woensdag kracht voor stabiel afremmen, '
      'vrijdag richtingsveranderingen en sprongen. In week 1 en 8 test je de 5-10-5 shuttle en de T-test.')
test_day(p, 1, 'Test + wendbaarheid', AGILITY_TEST + AGI_A[1:3])
p.day(1, 'Voetenwerk + reactie', 'conditioning', 55, AGI_A + [I('Sprint 10 m vanuit verschillende starthoudingen', sets=4, rest=90, dist=10, note=FAST)], 2, 7)
p.day(3, 'Kracht voor afremmen', 'strength', 60, [WARM, I('Back squat of goblet squat', sets=3, r=6, rest=120, note=RIR),
      I('Bulgarian split squat', sets=3, r=6, rest=90, note='Per been.')] + STR_LAT + [NORDIC])
p.day(5, 'Richtingsveranderingen + sprongen', 'conditioning', 60, AGI_B + [I('Skater jumps', sets=3, r=8, rest=60, note='Per kant, stabiel landen. ' + JUMP), CALF, TIB])
add(p, 3)

if __name__ == '__main__':
    out = []
    for pr in PROGS:
        out.append(pr.sql())
        print(f"{len(set(d for d, *_ in pr.wt))}x  {pr.title}  (level {META[pr.title]})")
    out.append('\n'.join(f"update public.plans set goal = 'speed', level = {lv}, is_public = true where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, lv in META.items()))
    out.append(f"update public.plans set goal = 'speed' where owner_id = '{OWNER}' and title = 'Sneller en explosiever (3× per week)' and archived_at is null;")
    open(os.path.join(HERE, 'programs_speed.sql'), 'w').write('\n'.join(out) + '\n')
