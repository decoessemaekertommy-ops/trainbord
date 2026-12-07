"""Triathlon (a new goal, 2 to 6 sessions a week) and muscle building for the upper body (2 to 4 a week).
Reuses the helpers of progs6.py. Run notes keep the wording hr_zones.sql recognises.
Run:  python3 progs7.py  ->  programs_triathlon_upper.sql
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
_g = {'__name__': 'progs6', '__file__': os.path.join(HERE, 'progs6.py')}
exec(open(_g['__file__']).read(), _g)
globals().update({k: v for k, v in _g.items() if not k.startswith('__')})
PROGS = []; META = {}
def add(p, goal, level): PROGS.append(p); META[p.title] = (goal, level)

ZONES = ' Hartslagzones staan onderaan; geen meter? Ga op gevoel.'
SWIM_IN = I('Inzwemmen 300 m', 'f', None, dist=300, rest=None, note='Wisselend crawl en schoolslag, rustig.')
SWIM_OUT = I('Uitzwemmen 200 m', 'f', None, dist=200, rest=None, note='Rustig.')
def swim(w, reps, dist, long_m=0):
    n = reps if not light(w) else max(3, reps - 2)
    items = [SWIM_IN, I('Techniek 4× 50 m', 'f', 4, dist=200, rest=20, note='Drills: catch-up en 6-kick zijligging, lange slag.'),
             I(f'{n}× {dist} m borstcrawl', 'f', n, dist=n * dist, rest=20, note='Stevig en gelijkmatig: alle herhalingen even snel. Kijk om de 6 slagen even vooruit, zoals in open water.')]
    if long_m: items.append(I(f'{long_m} m aan één stuk', 'f', None, dist=long_m, rest=None, note='Rustig tempo, adem om de 3 slagen.'))
    return items + [SWIM_OUT]
def brick(bike_min, run_min, hard=False):
    bike = I(f'{bike_min} min fietsen', 'f', None, dur=bike_min * 60, rest=None,
             note='RPE 6 à 7: stevig, je kan nog korte zinnen zeggen.' if hard else 'RPE 4 à 5. Eet en drink elk half uur.')
    run = I(f'Meteen {run_min} min lopen', 'f', None, dur=run_min * 60, rest=None,
            note=(THR if hard else TALK) + ' Wissel snel: je benen voelen eerst zwaar, dat went. Oefen ook je wissel (helm af, schoenen aan).')
    return [bike, run]
def run_easy(m): return [I(f'{m} min rustig lopen', 'f', None, dur=m * 60, rest=None, note=TALK)]
def run_iv(w, n, d, pace=P10):
    n = n if not light(w) else max(3, n - 2)
    return [WU, I(f'{n}× {d} m, 90 s joggen', 'f', n, dist=n * d, rest=90, note=pace), CD]
def run_tempo(w, base):
    t = base + 2 * w if not light(w) else base
    return f'Tempoloop {t} min', [WU, I(f'{t} min op drempeltempo', 'f', None, dur=t * 60, rest=None, note=THR), CD]
def note_w(w, last, race):
    if w == 1: return 'Week 1: rustig instappen. Leer vooral techniek en je materiaal kennen.'
    if w == last: return f'Wedstrijdweek: kort en fris. Op het einde van de week je {race}.'
    return 'Lichtere week: minder volume, zelfde ritme.' if light(w) else ''
def race_day(title, mins, desc): return (title, 'hybrid', mins, [I(title, 'f', None, dur=mins * 60, rest=None, note=desc)])
RACE_NOTE = 'Start het zwemmen rustig en zoek een voetenpaar, fiets gelijkmatig (RPE 6 à 7) en eet op de fiets, loop de eerste kilometer beheerst.'

# ================================================================ TRIATHLON
N = 8
p = P('Triatlon kennismaking (2× per week)', 'hybrid', [WK(w) for w in range(1, N + 1)],
      'Je eerste stappen in triatlon met weinig tijd. 8 weken, 2 trainingen: woensdag zwemmen met wat core, zaterdag fietsen en meteen daarna lopen (een "brick"). '
      'Klaar voor een kwarttriatlon of een recreatieve sprint. Je moet wel al 200 m kunnen zwemmen zonder te stoppen.' + ZONES)
for w in range(1, N + 1):
    p.day(3, 'Zwemmen + core', 'other', 45, swim(w, 4 + w // 2, 50) + [I('Plank {s} s', 't', 3, dur=30, rest=30)], w, w, note_w(w, N, 'eerste triatlon'))
    if w < N:
        b, r = (45, 10) if light(w) else (40 + 5 * w, 10 + w)
        p.day(6, f'Brick: {b} min fiets + {r} min lopen', 'hybrid', b + r + 5, brick(b, r), w, w)
    else:
        p.day(6, *race_day('Je triatlon', 60, RACE_NOTE), w, w)
add(p, 'triathlon', 1)

N = 10
p = P('Sprinttriatlon (3× per week)', 'hybrid', [WK(w) for w in range(1, N + 1)],
      'Klaar voor een sprinttriatlon (750 m zwemmen, 20 km fietsen, 5 km lopen). 10 weken, 3 trainingen: dinsdag zwemmen, donderdag lopen, '
      'zaterdag een brick (fietsen en meteen lopen).' + ZONES)
for w in range(1, N + 1):
    p.day(2, 'Zwemmen', 'other', 45, swim(w, 4 + w // 2, 100), w, w, note_w(w, N, 'sprinttriatlon'))
    if w % 2: p.day(4, 'Lopen: intervallen', 'run', 45, run_iv(w, 4 + w // 3, 800, P10), w, w)
    else: p.day(4, f'{30 + w} min rustig + versnellingen', 'run', 40 + w, run_easy(30 + w) + [I('6× 20 s versnellingen', 'f', 6, dur=120, rest=60, note='Soepel versnellen tot bijna sprint.')], w, w)
    if w < N:
        b, r = (45, 10) if light(w) else (45 + 5 * w, 10 + w)
        p.day(6, f'Brick: {b} min fiets + {r} min lopen', 'hybrid', b + r + 5, brick(b, r, hard=w >= 5 and not light(w)), w, w)
    else:
        p.day(6, *race_day('Sprinttriatlon', 80, RACE_NOTE), w, w)
add(p, 'triathlon', 2)

N = 12
p = P('Olympische triatlon (4× per week)', 'hybrid', [WK(w) for w in range(1, N + 1)],
      'Naar een olympische afstand (1,5 km zwemmen, 40 km fietsen, 10 km lopen). 12 weken, 4 trainingen: dinsdag zwemmen, woensdag lopen, '
      'donderdag fietsen met intervallen, zaterdag de lange brick.' + ZONES)
for w in range(1, N + 1):
    p.day(2, 'Zwemmen', 'other', 55, swim(w, 6 + w // 2, 100, 400 if w > 3 else 0), w, w, note_w(w, N, 'olympische triatlon'))
    if w % 2: t, it = run_tempo(w, 15); p.day(3, t, 'run', 50, it, w, w)
    else: p.day(3, 'Lopen: intervallen', 'run', 50, run_iv(w, 5 + w // 3, 1000, P10), w, w)
    t, iv = intervals(w, 4); p.day(4, t, 'conditioning', 60, iv, w, w)
    if w < N:
        b, r = (60, 15) if light(w) else (60 + 8 * w, 15 + w)
        p.day(6, f'Brick: {b} min fiets + {r} min lopen', 'hybrid', b + r + 5, brick(b, r, hard=w >= 6 and not light(w)), w, w)
    else:
        p.day(6, *race_day('Olympische triatlon', 160, RACE_NOTE), w, w)
add(p, 'triathlon', 3)

N = 12
p = P('Triatlon gevorderd (5× per week)', 'hybrid', [WK(w) for w in range(1, N + 1)],
      'Voor triatleten die sneller willen op de olympische afstand of naar een kwart- of halve triatlon toewerken. 12 weken, 5 trainingen: '
      'maandag zwemmen, dinsdag fietsintervallen, woensdag lopen, vrijdag zwemmen op uithouding, zondag de lange brick.' + ZONES)
for w in range(1, N + 1):
    p.day(1, 'Zwemmen: snelheid', 'other', 55, swim(w, 8 + w // 2, 100), w, w, note_w(w, N, 'triatlon'))
    t, iv = intervals(w, 5); p.day(2, t, 'conditioning', 70, iv, w, w)
    if w % 2: t, it = run_tempo(w, 18); p.day(3, t, 'run', 55, it, w, w)
    else: p.day(3, 'Lopen: intervallen', 'run', 55, run_iv(w, 5 + w // 3, 1000, P10), w, w)
    p.day(5, 'Zwemmen: uithouding', 'other', 60, swim(w, 4, 200, 600 + 100 * min(w, 10)), w, w)
    if w < N:
        b, r = (75, 15) if light(w) else (75 + 10 * w, 15 + 2 * min(w, 10))
        p.day(7, f'Brick: {b} min fiets + {r} min lopen', 'hybrid', b + r + 5, brick(b, r, hard=w >= 5 and not light(w)), w, w)
    else:
        p.day(7, *race_day('Je triatlon', 180, RACE_NOTE), w, w)
add(p, 'triathlon', 4)

N = 14
p = P('Halve triatlon 70.3 (6× per week)', 'hybrid', [WK(w) for w in range(1, N + 1)],
      'Klaar voor een halve triatlon (1,9 km zwemmen, 90 km fietsen, 21,1 km lopen). 14 weken, 6 trainingen (maandag rust): twee keer zwemmen, '
      'twee keer fietsen, twee keer lopen, met op zondag een lange brick tot 4 uur. 8 tot 12 uur per week. De laatste twee weken bouw je af.' + ZONES)
for w in range(1, N + 1):
    taper = w >= 13
    p.day(2, 'Zwemmen: snelheid', 'other', 60, swim(w, 8 + w // 2 if not taper else 6, 100), w, w, note_w(w, N, 'halve triatlon') if w < 13 else ('Afbouwen: minder volume, nog wat tempo.' if w == 13 else note_w(w, N, 'halve triatlon')))
    t, iv = intervals(w, 5); p.day(3, t, 'conditioning', 75, iv, w, w)
    if w % 2: t, it = run_tempo(w if not taper else 1, 20); p.day(4, t, 'run', 60, it, w, w)
    else: p.day(4, 'Lopen: intervallen', 'run', 60, run_iv(w, 5 + w // 3 if not taper else 4, 1600, HM), w, w)
    p.day(5, 'Zwemmen: uithouding', 'other', 60, swim(w, 4, 200, 800 + 100 * min(w, 10)), w, w)
    lr = 50 if (light(w) or taper) else min(110, 50 + 5 * w)
    p.day(6, f'Lange duurloop {lr} min', 'run', lr, run_easy(lr), w, w)
    if w < N:
        b, r = (90, 15) if (light(w) or taper) else (min(240, 90 + 12 * w), 20 + min(w, 10))
        p.day(7, f'Brick: {b} min fiets + {r} min lopen', 'hybrid', b + r + 5, brick(b, r, hard=w in (6, 7, 9, 10, 11)), w, w)
    else:
        p.day(7, *race_day('Halve triatlon', 330, RACE_NOTE + ' Eet en drink volgens je plan: ongeveer 60 g koolhydraten per uur op de fiets.'), w, w)
add(p, 'triathlon', 5)

# ================================================================ MUSCLE: upper body
UPP = 'Focus op het bovenlichaam. Wil je je benen niet verliezen? Doe 1 keer per week squats of leg press erbij.'
p = P('Spieropbouw bovenlichaam (2× per week)', 'strength', STD10,
      'Een breder en sterker bovenlichaam met 2 trainingen per week (maandag en donderdag), elk ongeveer een uur. 10 weken. '
      'Borst, rug, schouders en armen komen elke training aan bod. ' + UPP)
p.day(1, 'Bovenlichaam A', 'strength', 60, [WARM5, I('Bench press', sets=3, r=(6, 10), rest=150, note=RIR), I('Lat pulldown', sets=3, r=(8, 12)), I('Dumbbell shoulder press', sets=3, r=(8, 12)),
      I('Seated cable row', sets=3, r=(10, 12)), I('Lateral raises', 'f', 3, r=15, rest=45), I('Biceps curl', 'f', 3, r=12, rest=60), I('Triceps pushdown', 'f', 3, r=12, rest=60)])
p.day(4, 'Bovenlichaam B', 'strength', 60, [WARM5, I('Pull-ups of assisted pull-ups', sets=3, r=(6, 10), rest=120, note=RIR), I('Incline dumbbell press', sets=3, r=(8, 12)), I('Dumbbell row met één arm', sets=3, r=10, note='Per arm.'),
      I('Dips of machine dips', sets=3, r=(8, 12), rest=90), I('Face pulls', 'f', 3, r=15, rest=45), I('Hammer curls', 'f', 3, r=12, rest=60), I('Overhead triceps extension', 'f', 3, r=12, rest=60)])
add(p, 'muscle', 2)

p = P('Spieropbouw bovenlichaam (3× per week)', 'strength', STD10,
      'Meer volume voor borst, rug, schouders en armen. 10 weken, 3 trainingen: maandag push (borst, schouders, triceps), woensdag pull (rug, biceps), '
      'vrijdag schouders en armen. ' + UPP)
p.day(1, 'Push: borst, schouders, triceps', 'strength', 60, [WARM5, I('Bench press', sets=4, r=(6, 8), rest=150, note=RIR), I('Incline dumbbell press', sets=3, r=(8, 12)), I('Overhead press', sets=3, r=(6, 10), rest=120),
      I('Cable flyes', 'f', 3, r=12, rest=60), I('Triceps pushdown', 'f', 3, r=12, rest=60)])
p.day(3, 'Pull: rug, biceps', 'strength', 60, [WARM5, I('Pull-ups met gewicht of lat pulldown', sets=4, r=(6, 10), rest=120, note=RIR), I('Barbell row', sets=3, r=(6, 10), rest=120), I('Seated cable row', sets=3, r=12),
      I('Rear delt flyes', 'f', 3, r=15, rest=45), I('Barbell curl', 'f', 3, r=(8, 10), rest=60)])
p.day(5, 'Schouders + armen', 'strength', 55, [WARM5, I('Dumbbell shoulder press', sets=3, r=(8, 12)), I('Lateral raises', 'f', 4, r=15, rest=45), I('Face pulls', 'f', 3, r=15, rest=45),
      I('Incline dumbbell curl', 'f', 3, r=12, rest=60), I('Close-grip bench press', sets=3, r=(8, 10), rest=90), I('Hammer curls', 'f', 3, r=12, rest=60), I('Overhead triceps extension', 'f', 3, r=12, rest=60)])
add(p, 'muscle', 3)

p = P('Spieropbouw bovenlichaam (4× per week)', 'strength', STD10,
      'Voor gevorderden die hun bovenlichaam echt willen laten groeien. 10 weken, 4 trainingen: maandag borst en triceps, dinsdag rug en biceps, '
      'donderdag schouders, vrijdag bovenlichaam volume met supersets. ' + UPP)
p.day(1, 'Borst + triceps', 'strength', 60, [WARM5, I('Bench press', sets=4, r=(6, 8), rest=150, note=RIR), I('Incline dumbbell press', sets=3, r=(8, 10)), I('Machine chest press', sets=3, r=12),
      I('Cable flyes', 'f', 3, r=15, rest=45), I('Dips', sets=3, r=(8, 12), rest=90), I('Triceps pushdown', 'f', 3, r=12, rest=60)])
p.day(2, 'Rug + biceps', 'strength', 60, [WARM5, I('Pull-ups met gewicht', sets=4, r=(6, 8), rest=150, note=RIR), I('Barbell row', sets=3, r=8, rest=120), I('Chest-supported row', sets=3, r=10),
      I('Straight-arm pulldown', 'f', 3, r=15, rest=45), I('Barbell curl', 'f', 3, r=(8, 10), rest=60), I('Incline dumbbell curl', 'f', 3, r=12, rest=60)])
p.day(4, 'Schouders', 'strength', 55, [WARM5, I('Overhead press', sets=4, r=(6, 8), rest=150, note=RIR), I('Dumbbell shoulder press', sets=3, r=(10, 12)), I('Lateral raises', 'f', 4, r=15, rest=45),
      I('Cable lateral raises', 'f', 3, r=15, rest=45, note='Per arm.'), I('Rear delt flyes', 'f', 4, r=15, rest=45), I('Shrugs', 'f', 3, r=12, rest=60)])
p.day(5, 'Bovenlichaam volume', 'strength', 55, [WARM5, I('Incline bench press', sets=3, r=(10, 12)), I('Lat pulldown', sets=3, r=(10, 12)), I('Superset: push-ups + inverted rows', sets=3, r=12, rest=90, note='Geen rust tussen de twee oefeningen.'),
      I('Superset: hammer curls + overhead triceps extension', 'f', 3, r=12, rest=60, note='Geen rust tussen de twee oefeningen.'), I('Face pulls', 'f', 3, r=20, rest=45)])
add(p, 'muscle', 4)

if __name__ == '__main__':
    out = []
    for pr in PROGS:
        out.append(pr.sql())
        days = sorted(set(d for d, *_ in pr.wt))
        print(f'{len(days)}x  {pr.title}  ({len(pr.weeks)} wk, {META[pr.title][0]}, level {META[pr.title][1]})')
    out.append('\n'.join(f"update public.plans set goal = {q(g)}, level = {lv} where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, (g, lv) in META.items()))
    open(os.path.join(HERE, 'programs_triathlon_upper.sql'), 'w').write('\n'.join(out) + '\n')
