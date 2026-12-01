"""Team sport programs: off-season, pre-season and in-season, 1 to 4 sessions a week."""
import sys
sys.argv = ['x']
exec(open('/tmp/nevo-scripts/progs.py').read().split("PROGS = []")[0])
PROGS = []
DYN = I('Dynamische opwarming {m} min', 'f', None, dur=600, rest=None, note='Joggen, skippings, hakken-billen, zijwaarts, uitvalspassen, 3 versnellingen.')
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, daarna heupen, schouders en enkels mobiliseren en 2 lichte sets van de eerste oefening.')
RIR = 'Laat 2 à 3 herhalingen in reserve: stop voor je techniek slechter wordt.'
MATCH = 'Match op zaterdag of zondag? Dan klopt deze planning. Speel je op een andere dag, schuif dan mee: de zwaarste training minstens 3 dagen voor de match, de lichte training 1 à 2 dagen ervoor.'
NORD = I('Nordic hamstring curls', sets=3, r=5, rest=90, note='Zo traag mogelijk zakken. Sterkste bescherming tegen hamstringblessures.')
COP = I('Copenhagen plank {s} s', 't', 3, dur=20, rest=45, note='Per kant. Beschermt tegen liesblessures.')
NORD2 = I('Nordic hamstring curls', 'f', 2, r=4, rest=90, note='Ook tijdens het seizoen: 2 sets volstaan om de bescherming te houden.')
COP2 = I('Copenhagen plank {s} s', 'f', 2, dur=20, rest=45, note='Per kant.')
AERO = 'Lopen op 70 à 80% van je maximum: stevig, maar je kan het volhouden.'

def off(n):
    return [WK(1, tm=100, note='Week 1: rustig instappen na de pauze. Techniek eerst.'), WK(2, tm=110), WK(3, da=1, tm=120),
            WK(4, tm=100, note='Lichtere week.'), WK(5, tm=120, note='Fase 2: zwaarder en meer conditie.'), WK(6, da=1, tm=130), WK(7, da=1, tm=140),
            WK(8, da=-1, tm=110, note='Laatste week: iets lichter. Daarna start de voorbereiding (pre-season).')]
def inn(weeks=12):
    out = []
    for w in range(1, weeks + 1):
        note = {1: MATCH}.get(w, '')
        if w % 4 == 0: out.append(WK(w, da=-1, tm=90, note='Lichtere week: minder sets. Voel je je moe na een zware matchweek? Sla gerust een training over.'))
        else: out.append(WK(w, tm=100, note=note))
    return out

# ---------------------------------------------------------------- OFF-SEASON
OFFD = ('Na het seizoen: herstellen van kleine blessures, sterker worden en je conditie op peil houden, zonder balcontact. '
        'Daarna ben je klaar voor de pre-season. Week 4 en 8 zijn lichter.')
p = P('Off-season ploegsport (2× per week)', 'hybrid', off(2),
      'Off-season voor voetbal, hockey, basket, volley, handbal en rugby, met maar 2 trainingen per week (dinsdag en vrijdag). 8 weken. ' + OFFD)
p.day(2, 'Full body kracht', 'strength', 60, [WARM, I('Goblet squat of back squat', sets=3, r=(6, 8), rest=150, note=RIR),
      I('Roemeense deadlift', sets=3, r=8, rest=120), I('Bench press of push-ups', sets=3, r=(8, 10), rest=90), I('Seated cable row', sets=3, r=10),
      NORD, COP])
p.day(5, 'Kracht + conditie', 'hybrid', 60, [WARM, I('Trap bar deadlift', sets=3, r=6, rest=150, note=RIR), I('Bulgarian split squat', sets=3, r=8, note='8 per been.'),
      I('Pull-ups of lat pulldown', sets=3, r=(6, 10), rest=90), I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.'),
      I('Intervallen 4 min hard, 3 min rustig: {m} min', 'd', None, dur=1260, rest=None, note=AERO)])
PROGS.append(p)

p = P('Off-season ploegsport (3× per week)', 'hybrid', off(3),
      'Off-season voor ploegsporters met 3 trainingen per week: maandag kracht A, woensdag conditie, vrijdag kracht B. 8 weken. ' + OFFD)
p.day(1, 'Kracht A', 'strength', 60, [WARM, I('Back squat', sets=3, r=(6, 8), rest=150, note=RIR), I('Bench press', sets=3, r=(6, 8), rest=120),
      I('Roemeense deadlift', sets=3, r=8, rest=120), I('Dumbbell row met één arm', sets=3, r=10, note='Per arm.'), NORD])
p.day(3, 'Conditie + core', 'conditioning', 50, [I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig, daarna 4 versnellingen.'),
      I('Intervallen 4 min hard, 3 min rustig: {m} min', 'd', None, dur=1260, rest=None, note=AERO),
      I('Dead bug', 'f', 3, r=10, rest=45, note='10 per kant.'), COP, I('Side plank {s} s', 't', 2, dur=30, rest=30, note='Per kant.')])
p.day(5, 'Kracht B', 'strength', 60, [WARM, I('Trap bar deadlift', sets=3, r=5, rest=150, note=RIR), I('Walking lunges', sets=3, r=10, note='10 per been.'),
      I('Shoulder press met dumbbells', sets=3, r=(8, 10)), I('Pull-ups', sets=3, r=(6, 10), rest=90), I('Single-leg calf raise', 'f', 3, r=12, rest=45, note='Per been.'),
      I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.')])
PROGS.append(p)

p = P('Off-season ploegsport (4× per week)', 'hybrid', off(4),
      'Off-season voor wie veel tijd heeft of een stap vooruit wil zetten: 4 trainingen per week. Maandag onderlichaam, dinsdag bovenlichaam, donderdag onderlichaam en sprongen, zaterdag bovenlichaam en conditie. 8 weken. ' + OFFD)
p.day(1, 'Onderlichaam', 'strength', 60, [WARM, I('Back squat', sets=4, r=(5, 6), rest=180, note=RIR), I('Roemeense deadlift', sets=3, r=8, rest=120),
      I('Bulgarian split squat', sets=3, r=8, note='8 per been.'), NORD, COP])
p.day(2, 'Bovenlichaam', 'strength', 55, [WARM, I('Bench press', sets=4, r=(5, 6), rest=150, note=RIR), I('Pull-ups', sets=4, r=(6, 10), rest=120),
      I('Shoulder press met dumbbells', sets=3, r=(8, 10)), I('Seated cable row', sets=3, r=10), I('Face pulls', 'f', 3, r=15, rest=45)])
p.day(4, 'Onderlichaam + sprongen', 'strength', 60, [WARM, I('Box jumps', sets=3, r=4, rest=90, note='Maximaal hoog, zacht landen.'),
      I('Trap bar deadlift', sets=4, r=5, rest=150), I('Step-ups met dumbbells', sets=3, r=8, note='Per been.'),
      I('Lateral lunges', 'f', 3, r=8, rest=60, note='8 per kant.'), I('Single-leg calf raise', 'f', 3, r=12, rest=45, note='Per been.')])
p.day(6, 'Bovenlichaam + conditie', 'hybrid', 55, [WARM, I('Push-ups', sets=3, r=(10, 15), rest=60), I('Inverted row', sets=3, r=(8, 12), rest=60),
      I('Pallof press', 'f', 3, r=10, rest=45, note='10 per kant.'),
      I('Intervallen 15-15: {m} min', 'd', None, dur=720, rest=None, note='15 s hard lopen, 15 s wandelen.')])
PROGS.append(p)

# ---------------------------------------------------------------- PRE-SEASON (2x and 4x; 3x exists)
PRE = [WK(1, tm=100, note='Fase 1 (week 1 tot 4): basis leggen. Voldoende rust tussen sprints.'), WK(2, da=1, tm=110), WK(3, da=1, tm=120), WK(4, tm=110),
       WK(5, tm=120, note='Fase 2 (week 5 tot 8): sneller en explosiever, meer conditie.'), WK(6, da=1, tm=130), WK(7, da=1, tm=140),
       WK(8, da=-1, tm=100, note='Laatste week voor het seizoen: minder volume, fris beginnen.')]
p = P('Pre-season ploegsport (2× per week)', 'hybrid', PRE,
      'Klaar voor het seizoen met 2 trainingen per week naast je ploegtrainingen: dinsdag kracht en sprint, vrijdag wendbaarheid en conditie. 8 weken. '
      'Met blessurepreventie voor hamstrings en liezen.')
p.day(2, 'Kracht + sprint', 'strength', 60, [DYN, I('Sprint 20 m', sets=5, rest=90, note='Maximaal, volledig herstellen.'),
      I('Back squat', sets=4, r=5, rest=150, note='Zwaar, snel omhoog.'), I('Box jumps', sets=3, r=4, rest=90), I('Roemeense deadlift', sets=3, r=6, rest=120), NORD, COP])
p.day(5, 'Wendbaarheid + conditie', 'conditioning', 55, [DYN, I('5-10-5 shuttle', sets=6, rest=60, note='5 m links, 10 m rechts, 5 m terug. Laag bij het keren.'),
      I('Reactiesprints 10 m', sets=6, rest=60, note='Start op een signaal van een partner (of met BlazePods).'),
      I('Herhaalde sprints 30 m', sets=2, r=6, rest=180, note='2 series van 6 sprints, 20 s tussen de sprints, 3 min tussen de series.'),
      I('Intervallen 15-15: {m} min', 'd', None, dur=480, rest=None, note='15 s hard lopen, 15 s wandelen.')])
PROGS.append(p)

p = P('Pre-season ploegsport (4× per week)', 'hybrid', PRE,
      'De volledige voorbereiding op het seizoen met 4 trainingen: maandag kracht, dinsdag snelheid en wendbaarheid, donderdag power en sprongen, zaterdag conditie. 8 weken. '
      'Heb je zelf al ploegtrainingen? Kies dan de versie met 2 of 3 trainingen.')
p.day(1, 'Kracht', 'strength', 60, [WARM, I('Back squat', sets=4, r=5, rest=180, note='Zwaar, snel omhoog.'), I('Bench press', sets=3, r=6, rest=150),
      I('Roemeense deadlift', sets=3, r=6, rest=120), I('Pull-ups', sets=3, r=(6, 10), rest=90), NORD])
p.day(2, 'Snelheid + wendbaarheid', 'conditioning', 50, [DYN, I('Sprint 10 m vanuit verschillende starthoudingen', sets=6, rest=60, note='Staand, zijwaarts, vanuit buiklig.'),
      I('Sprint 30 m', sets=4, rest=120, note='Maximaal, volledig herstellen.'), I('Ladderdrills', 'f', 4, rest=60, note='Telkens een andere voetvolgorde.'),
      I('5-10-5 shuttle', sets=5, rest=60), COP])
p.day(4, 'Power + sprongen', 'strength', 55, [DYN, I('Box jumps', sets=4, r=4, rest=90), I('Bounds', sets=3, r=6, rest=90, note='Grote, explosieve passen.'),
      I('Lateral bounds', sets=3, r=6, rest=90, note='Zijwaarts springen en stabiel landen op één been.'),
      I('Trap bar jump squat of hang power clean', sets=4, r=3, rest=150, note='Licht gewicht, maximale snelheid.'), I('Bulgarian split squat', sets=3, r=6, note='Per been.'),
      I('Medicijnbal slam', sets=3, r=6, rest=60)])
p.day(6, 'Conditie', 'conditioning', 50, [DYN, I('Herhaalde sprints 30 m', sets=3, r=6, rest=180, note='3 series van 6 sprints, 20 s tussen de sprints, 3 min tussen de series.'),
      I('Intervallen 15-15: {m} min', 'd', None, dur=720, rest=None, note='15 s hard lopen, 15 s wandelen.'),
      I('Uitlopen en stretchen {m} min', 'f', None, dur=600, rest=None, note='Kuiten, hamstrings, liezen en heupen.')])
PROGS.append(p)

# ---------------------------------------------------------------- IN-SEASON
IND = ('Tijdens het seizoen wil je je kracht en snelheid behouden zonder vermoeid aan de match te beginnen. Weinig sets, zwaar genoeg, nooit tot uitputting. '
       'Elke 4de week is lichter. ')
p = P('In-season ploegsport (1× per week)', 'strength', inn(),
      'Eén korte krachttraining per week tijdens het seizoen, op dinsdag (2 à 3 dagen na de match). Ideaal als je al 2 à 3 ploegtrainingen hebt. 12 weken, herhaal zo lang het seizoen duurt. ' + IND)
p.day(2, 'Full body onderhoud', 'strength', 40, [DYN, I('Back squat of trap bar deadlift', 'f', 3, r=4, rest=150, note='Zwaar maar snel, 2 à 3 herhalingen in reserve.'),
      I('Box jumps', 'f', 3, r=3, rest=60), I('Bench press of push-ups', 'f', 2, r=6, rest=90), I('Pull-ups', 'f', 2, r=(5, 8), rest=90), NORD2, COP2])
PROGS.append(p)

p = P('In-season ploegsport (2× per week)', 'strength', inn(),
      'Twee trainingen per week tijdens het seizoen: dinsdag kracht (2 à 3 dagen na de match), donderdag kort en snel om scherp te blijven. 12 weken, herhaal zo lang het seizoen duurt. ' + IND)
p.day(2, 'Kracht', 'strength', 45, [DYN, I('Back squat', 'f', 3, r=4, rest=150, note='Zwaar maar snel, 2 à 3 herhalingen in reserve.'),
      I('Roemeense deadlift', 'f', 2, r=6, rest=120), I('Bench press', 'f', 3, r=5, rest=120), I('Pull-ups', 'f', 3, r=(5, 8), rest=90), NORD2])
p.day(4, 'Scherp blijven', 'hybrid', 30, [DYN, I('Sprint 10 m', 'f', 4, rest=60, note='Maximaal, maar maar 4 keer.'), I('Box jumps', 'f', 3, r=3, rest=60),
      I('Medicijnbal slam', 'f', 2, r=5, rest=60), COP2, I('Pallof press', 'f', 2, r=8, rest=45, note='8 per kant.')])
PROGS.append(p)

p = P('In-season ploegsport (3× per week)', 'hybrid', inn(),
      'Drie trainingen per week tijdens het seizoen, voor wie weinig ploegtrainingen heeft: maandag herstel, dinsdag kracht, donderdag snelheid en power. 12 weken, herhaal zo lang het seizoen duurt. ' + IND)
p.day(1, 'Herstel', 'mobility', 30, [I('Rustig fietsen {m} min', 'f', None, dur=900, rest=None, note='Heel rustig: je benen moeten loskomen, niet moe worden.'),
      I('Foamrollen kuiten, dijen en bilspieren {m} min', 'f', None, dur=480, rest=None, note='Rustig rollen, 1 min per spiergroep.'),
      I('Stretchen heupen en hamstrings {m} min', 'f', None, dur=420, rest=None, note='30 s per stretch, rustig ademen.')])
p.day(2, 'Kracht', 'strength', 45, [DYN, I('Back squat', 'f', 3, r=4, rest=150, note='Zwaar maar snel, 2 à 3 herhalingen in reserve.'),
      I('Roemeense deadlift', 'f', 3, r=6, rest=120), I('Bench press', 'f', 3, r=5, rest=120), I('Pull-ups', 'f', 3, r=(5, 8), rest=90), NORD2, COP2])
p.day(4, 'Snelheid + power', 'hybrid', 35, [DYN, I('Sprint 10 m', 'f', 4, rest=60, note='Maximaal.'), I('Sprint 20 m', 'f', 3, rest=90),
      I('Box jumps', 'f', 3, r=3, rest=60), I('Hang power clean of medicijnbal slam', 'f', 3, r=3, rest=90, note='Licht en explosief.'),
      I('Pallof press', 'f', 2, r=8, rest=45, note='8 per kant.')])
PROGS.append(p)

if __name__ == '__main__':
    out = []
    for pr in PROGS:
        out.append(pr.sql()); print(pr.title, len(pr.weeks), 'weeks', sorted(set(d for d, *_ in pr.wt)))
    out.append("update public.plans set goal = 'team_sport' where owner_id = '%s' and (title ilike '%%ploegsport%%');" % OWNER)
    out.append("update public.plans set title = 'Pre-season ploegsport (3× per week)' where owner_id = '%s' and title = 'Pre-season ploegsporten';" % OWNER)
    open('/home/claude/trainbord/supabase/seed/programs_teamsport.sql', 'w').write('\n'.join(out))
