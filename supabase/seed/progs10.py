"""Hyrox programs, rebuilt in phases: base (weeks 1-4), build (5-9), peak (10-11) and taper (12), with lighter weeks 4 and 8.
The run distances change every week (400 m to 2 km, ladders and pyramids), a half simulation in week 6 and a simulation
at 90 % in week 9, never a full simulation in the last weeks. Phase model after the periodization and session types of
moose-lab/hyrox-training-plan-skill (MIT): Zone 2 base, threshold and strength endurance in the build, race pace at the peak.
Replaces 'Hyrox basis (2×)', 'Hyrox (3×)', 'Hyrox gevorderd (5×)' and 'Hyrox elite (6×)'; 'Hyrox in 12 weken' stays.
Run:  python3 progs10.py  ->  programs_hyrox.sql
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'progs.py')).read().split("PROGS = []")[0])

PROGS = []; META = {}
def add(p, level): PROGS.append(p); META[p.title] = level
WEEKS = range(1, 13)
def phase(w): return 'basis' if w <= 4 else 'opbouw' if w <= 9 else 'piek' if w <= 11 else 'taper'
LIGHT = (4, 8)
W12 = [WK(w, note={
    1: 'Basisfase (week 1 tot 4): uithouding en techniek. Rustig lopen is echt rustig: je kan praten.',
    4: 'Lichtere week: minder volume, zelfde techniek.',
    5: 'Opbouwfase (week 5 tot 9): drempelwerk, kracht-uithouding en lopen op vermoeide benen.',
    6: 'Deze week een halve simulatie: noteer je tijden, in week 9 doe je het opnieuw.',
    8: 'Lichtere week: herstel voor de simulatie van volgende week.',
    9: 'Simulatie op 90 %: vergelijk met week 6.',
    10: 'Piekfase (week 10 en 11): wedstrijdtempo en overgangen. Het volume zakt, de kwaliteit blijft.',
    12: 'Laatste week (taper): minder volume, kort en scherp. Je komt fris aan de start of aan de eindtest.',
}.get(w, '')) for w in WEEKS]

STATIONS = 'Stations in de race: 1000 m SkiErg, 50 m sled push, 50 m sled pull, 80 m burpee broad jumps, 1000 m roeien, 200 m farmers carry, 100 m sandbag lunges, 100 wall balls.'
SUBS = 'Geen sled of SkiErg? Neem de vervanger uit de generator (bv. zware duwkar, battle ropes, roeien).'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, dan 4× 20 s versnellen.')
DYN = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min roeien of fietsen, heupen en schouders mobiliseren, 2 lichte rondes van de eerste stations.')
CD = I('Uitlopen en stretchen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen, dan kuiten, hamstrings, heupen en schouders.')
WARM = I('Opwarming {m} min', 'f', None, dur=600, rest=None, note='5 min fietsen of roeien, heupen en enkels mobiliseren, 2 lichte sets van de eerste oefening.')
HX = 'Hyrox-tempo: iets trager dan je 10 km-tempo. Elke herhaling even snel.'
FAST = 'Iets sneller dan Hyrox-tempo, ontspannen blijven.'
THR = 'Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
Z2 = 'Zone 2: praattempo, je kan volzinnen zeggen. Dit bouwt je motor.'

def km(m): return f"{m / 1000:g} km".replace('.', ',') if m >= 1000 else f'{m} m'

# ---- run intervals: a different format every week ------------------------------------------------------
IV = {  # week: (distances, rest, cue)
    1: ([400] * 6, 60, FAST), 2: ([800] * 5, 90, HX), 3: ([400] * 8, 60, FAST), 4: ([600] * 4, 75, FAST),
    5: ([1000] * 5, 90, HX), 6: ([1500] * 4, 120, THR), 7: ([800] * 6, 75, HX), 8: ([1000] * 3, 90, HX),
    9: ([2000] * 3, 150, THR), 10: ([400, 800, 1200, 800, 400], 90, HX), 11: ([1000] * 6, 75, HX), 12: ([400] * 4, 90, FAST),
}
def intervals(w, less=0):
    d, rest, cue = IV[w]
    if len(set(d)) == 1 and less: d = d[:max(3, len(d) - less)]
    t = f'{len(d)}× {km(d[0])}' if len(set(d)) == 1 else f"Piramide {'-'.join(str(x) for x in d)} m"
    est = round(sum(d) / 1000 * 5.5 + len(d) * rest / 60) + 20
    return f'Intervallen: {t}', est, [WU, I(f'{t}, {rest} s wandelen', 'f', len(d), dist=sum(d), rest=rest, note=cue), CD]

# ---- compromised running: run + station, the distance and pattern change every week ----------------------
CR = {  # week: (distances per round, note on the stations)
    1: ([400] * 4, 'SkiErg 250 m, wall balls 20, roeien 250 m, lunges 20 m'),
    2: ([600] * 4, 'Sled push 25 m, burpee broad jumps 15 m, farmers carry 50 m, wall balls 20'),
    3: ([600] * 5, 'SkiErg 300 m, sled pull 25 m, roeien 300 m, lunges 25 m, wall balls 25'),
    4: ([400] * 3, 'Kies 3 stations, licht'),
    5: ([1000] * 4, 'SkiErg 500 m, sled push 25 m, roeien 500 m, wall balls 30'),
    6: ([1000, 800, 600, 400, 200], 'Elke ronde een ander station, de korte rondes voluit'),
    7: ([800] * 5, 'Sled pull 25 m, burpee broad jumps 20 m, farmers carry 100 m, lunges 30 m, wall balls 30'),
    8: ([600] * 3, 'Kies 3 stations, licht'),
    9: ([400, 800, 1200, 800, 400], 'De zware stations op de lange rondes: sled push, sled pull, lunges'),
    10: ([1000] * 6, 'Stations in raceorde, op 50 % van het racevolume'),
    11: ([1000] * 4, 'Stations 5 tot 8 in raceorde, op wedstrijdtempo'),
    12: ([400] * 3, 'Kort en scherp: wall balls 20, SkiErg 250 m, lunges 20 m'),
}
def compromised(w):
    d, st = CR[w]
    pat = f'{len(d)} rondes: {km(d[0])} lopen + station' if len(set(d)) == 1 else f"{len(d)} rondes: {'-'.join(str(x) for x in d)} m lopen + station"
    est = round(sum(d) / 1000 * 5.5 + len(d) * 3.5) + 20
    return 'Compromised running', est, [DYN, I(pat, 'f', len(d), dist=sum(d), rest=None,
        note=f'Na elke loop meteen het station, zonder rust. {st}. Leer lopen op vermoeide benen: je eerste 200 m na het station rustig, dan je tempo terugvinden.'), CD]

# ---- station complex: two stations back to back, then a run ------------------------------------------------
SC = {
    3: ('SkiErg 500 m + sled push 25 m', 'sled pull 25 m + burpee broad jumps 20 m', 600),
    5: ('Roeien 500 m + farmers carry 100 m', 'lunges 50 m + wall balls 30', 800),
    7: ('SkiErg 500 m + sled push 50 m', 'sled pull 50 m + burpee broad jumps 40 m', 1000),
    10: ('Roeien 1000 m + farmers carry 200 m', 'lunges 100 m + wall balls 50', 1000),
}
def complex_(w):
    a, b, m = SC[w]
    return 'Station complex', 55, [DYN, I(f'3 rondes: {a}, {km(m)} lopen, {b}, {km(m)} lopen', 'f', 3, rest=120,
        note='Twee stations na elkaar zonder rust, dan lopen. Oefen snelle overgangen. 2 min rust tussen de rondes.'), CD]

def half_sim(pct, part):
    return f'Halve simulatie{" op 90 %" if pct == 90 else ""}', 60, [DYN, I(f'4× 1 km lopen + station {part}', 'f', 4, dist=4000, rest=None,
        note=f'{"Op 90 % van je wedstrijdinspanning. " if pct == 90 else ""}Stations op racevolume, in raceorde. Noteer je tijd per kilometer en per station.'), CD]
def full_sim():
    return 'Simulatie op 90 %', 95, [DYN, I('8× 1 km lopen + alle 8 stations', 'f', 8, dist=8000, rest=None,
        note='Volledige race op 90 % van je inspanning. Eerste kilometer 10 s trager dan je doeltempo. Noteer al je splits en vergelijk met week 6.'), CD]
def final_test(full):
    return 'Wedstrijd of eindtest', 90 if full else 60, [DYN, I(('8× 1 km lopen + alle 8 stations' if full else '4× 1 km lopen + station 1 tot 4'), 'f', 8 if full else 4,
        dist=8000 if full else 4000, rest=None, note='Doe je een Hyrox? Dit is je wedstrijddag. Anders is dit je eindtest: vergelijk met week 6 en 9.'), CD]

# ---- strength: general in the base, strength endurance in the build, maintain at the peak ------------------
def strength(w, upper=False):
    p = phase(w)
    if p == 'basis':
        sets, r, rest, note = 3, (8, 10), 120, 'Basisfase: gematigd zwaar, techniek eerst. Laat 3 herhalingen in reserve.'
    elif p == 'opbouw':
        sets, r, rest, note = 4, (12, 15), 75, 'Kracht-uithouding: meer herhalingen, kortere rust. Zoals op de stations.'
    else:
        sets, r, rest, note = 2, (6, 8), 120, 'Onderhoud: zwaar maar weinig, je blijft fris.'
    if w in LIGHT: sets = max(2, sets - 1)
    if upper:
        items = [WARM, I('Pull-ups of lat pulldown', sets=sets, r=r, rest=rest, note=note), I('Push press', sets=sets, r=r, rest=rest),
                 I('Sled pull of roeien met kabel', 'f', sets, rest=rest, note='Sled: 20 m hand over hand. Anders 15 trekken aan de kabel.'),
                 I('Farmers carry 50 m', 'f', sets, rest=60, note='Zwaar, snel wandelen, schouders laag.'),
                 I('SkiErg 4× 250 m', 'f', 4, dist=1000, rest=60, note='Krachtig vanuit de heupen.')]
        return 'Kracht bovenlichaam + carries', 45 if w == 12 else 60, items
    items = [WARM, I('Back squat of goblet squat', sets=sets, r=r, rest=rest, note=note),
             I('Sled push 20 m', 'f', sets, rest=rest, note='Lage heupen, korte snelle passen. Geen sled: zware duwkar of uitvalspassen met gewicht.'),
             I('Walking lunges met sandbag of dumbbells', sets=sets, r=(10, 12) if p != 'opbouw' else (16, 20), rest=rest, note='Per been.'),
             I('Roemeense deadlift', sets=sets, r=r, rest=rest),
             I('Wall balls', sets=sets, r=15 if p == 'basis' else 25 if p == 'opbouw' else 20, rest=60, note='Diep zitten, bal uit de benen omhoog.')]
    return 'Kracht onderlichaam + stations', 45 if w == 12 else 65, items

def easy(mins, title='Rustig lopen'):
    return f'{title} {mins} min', mins, [I(f'{mins} min lopen in zone 2', 'f', None, dur=mins * 60, rest=None, note=Z2)]

ENGINE = {
    1: 'EMOM 20 min: roeien 12 cal / 12 wall balls / SkiErg 10 cal / 10 burpees',
    2: 'AMRAP 20 min: 400 m lopen, 15 kettlebell swings, 10 burpees',
    3: 'EMOM 24 min: roeien 15 cal / 15 wall balls / SkiErg 12 cal / 12 burpee broad jumps',
    4: 'EMOM 16 min, licht: roeien 10 cal / 10 wall balls',
    5: '4 rondes: 500 m roeien, 20 wall balls, 500 m SkiErg, 20 lunges. 2 min rust tussen de rondes',
    6: 'EMOM 24 min: roeien 15 cal / 20 wall balls / SkiErg 15 cal / 10 devil press',
    7: '3 rondes for time: 1000 m roeien, 50 wall balls, 1000 m SkiErg. 3 min rust tussen de rondes',
    8: 'EMOM 16 min, licht: SkiErg 10 cal / 12 kettlebell swings',
    9: 'AMRAP 25 min: 600 m lopen, 20 wall balls, 15 burpee broad jumps, 200 m farmers carry',
    10: 'EMOM 30 min: roeien 15 cal / 20 wall balls / SkiErg 15 cal / 12 burpee broad jumps / 30 m lunges',
    11: 'EMOM 20 min op wedstrijdtempo: roeien 15 cal / 20 wall balls',
    12: 'EMOM 12 min, scherp maar kort: SkiErg 10 cal / 10 wall balls',
}
def engine(w):
    return 'Engine', 45, [DYN, I(ENGINE[w], 'f', None, dur=None, rest=None, note='Elke minuut (EMOM) of zoveel mogelijk rondes (AMRAP): kies een tempo dat je de hele tijd volhoudt.'), CD]

def put(p, day, w, f):
    t, est, items = f
    p.day(day, t, 'hybrid' if 'Kracht' not in t else 'strength', min(600, est), items, w, w)

# ================================================================ 2x
p = P('Hyrox basis (2× per week)', 'hybrid', W12,
      'Je eerste Hyrox met 2 trainingen per week. 12 weken in fases: basis, opbouw, piek en een lichtere laatste week. Maandag kracht voor de stations, '
      'donderdag lopen met stations. De loopafstanden veranderen elke week: van 400 m tot 1 km, ook ladders en piramides. '
      'In week 6 en 9 een halve simulatie om je vooruitgang te meten. ' + STATIONS + ' ' + SUBS)
for w in WEEKS:
    put(p, 1, w, strength(w))
    put(p, 4, w, half_sim(100, '1 tot 4') if w == 6 else half_sim(90, '5 tot 8') if w == 9 else final_test(False) if w == 12
        else complex_(w) if w in SC else compromised(w) if w % 2 == 0 else intervals(w, less=2))
add(p, 2)

# ================================================================ 3x
p = P('Hyrox (3× per week)', 'hybrid', W12,
      'Klaar voor je eerste of snellere Hyrox met 3 trainingen per week. 12 weken in fases: basis, opbouw, piek en taper. Maandag kracht, woensdag looptraining '
      '(elke week een ander format: 400 m tot 2 km, piramides), zaterdag compromised running of een station complex. Halve simulatie in week 6 en 9. ' + STATIONS + ' ' + SUBS)
for w in WEEKS:
    put(p, 1, w, strength(w))
    put(p, 3, w, intervals(w, less=1))
    put(p, 6, w, half_sim(100, '1 tot 4') if w == 6 else half_sim(90, '5 tot 8') if w == 9 else final_test(False) if w == 12 else complex_(w) if w in SC else compromised(w))
add(p, 3)

# ================================================================ 5x
p = P('Hyrox gevorderd (5× per week)', 'hybrid', W12,
      'Voor wie al een Hyrox deed en sneller wil. 12 weken in fases, 5 trainingen: maandag kracht onderlichaam, dinsdag intervallen, woensdag rustig lopen in zone 2, '
      'vrijdag kracht bovenlichaam en carries, zaterdag compromised running, een station complex of een simulatie. ' + STATIONS + ' ' + SUBS)
for w in WEEKS:
    put(p, 1, w, strength(w))
    put(p, 2, w, intervals(w))
    put(p, 3, w, easy(30 if w == 12 else 35 if w in LIGHT else 35 + 3 * min(w, 9)))
    put(p, 5, w, strength(w, upper=True))
    put(p, 6, w, half_sim(100, '1 tot 4') if w == 6 else full_sim() if w == 9 else final_test(True) if w == 12 else complex_(w) if w in SC else compromised(w))
add(p, 4)

# ================================================================ 6x
p = P('Hyrox elite (6× per week)', 'hybrid', W12,
      'Voor ervaren Hyrox-atleten die naar de Pro-divisie of een toptijd mikken. 12 weken in fases, 6 trainingen (zondag rust): twee keer kracht, intervallen, '
      'een lange duurloop in zone 2, een engine-training en op zaterdag compromised running, een station complex of een simulatie. ' + STATIONS + ' ' + SUBS)
for w in WEEKS:
    put(p, 1, w, strength(w))
    put(p, 2, w, intervals(w))
    put(p, 3, w, easy(35 if w == 12 else 45 if w in LIGHT else 45 + 4 * min(w, 9), 'Duurloop'))
    put(p, 4, w, strength(w, upper=True))
    put(p, 5, w, engine(w))
    put(p, 6, w, half_sim(100, '1 tot 4') if w == 6 else full_sim() if w == 9 else final_test(True) if w == 12 else complex_(w) if w in SC else compromised(w))
add(p, 5)

if __name__ == '__main__':
    titles = ', '.join(q(t) for t in META)
    out = [f"update public.plans set archived_at = now() where owner_id = '{OWNER}' and goal = 'hyrox' and title in ({titles}) and archived_at is null;"]
    for pr in PROGS:
        out.append(pr.sql())
        print(f"{len(set(d for d, *_ in pr.wt))}x  {pr.title}  (level {META[pr.title]})  {len(pr.wt)} workouts")
    out.append('\n'.join(f"update public.plans set goal = 'hyrox', level = {lv}, is_public = true where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, lv in META.items()))
    open(os.path.join(HERE, 'programs_hyrox.sql'), 'w').write('\n'.join(out) + '\n')
