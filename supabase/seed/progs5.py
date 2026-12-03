"""More running programs: the same distances in more sessions per week, plus a level (1 beginner … 5 expert).
Same compact SQL generator as progs.py. The notes reuse the wording of the existing running programs, so
hr_zones.sql (run afterwards) puts the heart rate zone in front of every part.
"""
import sys
sys.argv = ['x']
exec(open('/tmp/nevo-scripts/progs.py').read().split("PROGS = []")[0])

TALK = 'Praattempo: je kan nog volzinnen zeggen.'
THR = 'Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
P5 = '5 km-tempo: je doeltempo voor de 5 km. Snel maar gecontroleerd.'
P5F = 'Iets sneller dan je 5 km-tempo.'
P10 = '10 km-tempo: je doeltempo voor de 10 km.'
HM = 'Halvemarathontempo: je doeltempo voor de 21,1 km.'
MP = 'Marathontempo: iets sneller dan rustig, je moet het 42 km kunnen volhouden.'
VLOT = 'Vlot: duidelijk sneller dan rustig, maar niet voluit.'
HILL = 'Krachtig, korte passen, armen mee.'
LONGNOTE = TALK + ' Neem drinken en vanaf 90 min ook energie mee.'
WU = I('Inlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig inlopen, daarna 4× 20 s versnellen.')
CD = I('Uitlopen {m} min', 'f', None, dur=600, rest=None, note='Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.')
WARM5 = I('Opwarming {m} min', 'f', None, dur=300, rest=None, note='Rustig losmaken en een paar lichte herhalingen van de eerste oefening.')

def ivl(name, n, dist, rest, note): return I(name, 'f', n, dist=n * dist, rest=rest, note=note)
def easy(mins, strides=False):
    out = [I(f'{mins} min rustig lopen', 'f', None, dur=mins * 60, rest=None, note=TALK)]
    if strides: out.append(I('6× 20 s versnellingen', 'f', 6, dur=120, rest=60, note='Soepel versnellen tot bijna sprint.'))
    return out
def longrun(km, note=TALK): return [I(f'{km} km rustige duurloop', 'f', None, dist=km * 1000, rest=None, note=note)]
def tempo(mins): return [WU, I(f'{mins} min op drempeltempo', 'f', None, dur=mins * 60, rest=None, note=THR), CD]

def curve(w, n, start, peak, taper=1):
    """A value that grows from start to peak, with a lighter 4th week and a taper at the end."""
    last_build = n - taper
    v = start + (peak - start) * min(1, (w - 1) / max(1, last_build - 1))
    if w % 4 == 0 and w < last_build: v *= 0.8
    if w > last_build: v = peak * (0.75, 0.5, 0.35)[w - last_build - 1]   # taper: less each week before the race
    return v

def light(w, n, taper=1): return (w % 4 == 0 and w < n - taper) or w > n - taper
def wnote(w, n, first, race):
    if w == 1: return first
    if w == n: return race
    if w % 4 == 0 and w < n - 1: return 'Lichtere week: minder kilometers, zelfde ritme.'
    return ''

PROGS = []; META = {}
def add(p, level): PROGS.append(p); META[p.title] = level

def test5k(): return [WU, I('5 km tijdrit', 'f', None, dist=5000, rest=None, note='Eerste km niet te snel, daarna gelijkmatig, de laatste 1 km alles geven. Noteer je tijd.'), CD]
def test10k(): return [WU, I('10 km tijdrit', 'f', None, dist=10000, rest=None, note='Eerste 2 km beheerst, dan je doeltempo. Noteer je tijd.'), CD]

INT5 = [('6× 400 m', 6, 400, 90, P5F), ('5× 800 m', 5, 800, 120, P5), ('8× 400 m', 8, 400, 75, P5F), ('4× 1 km', 4, 1000, 120, P5), ('10× 400 m', 10, 400, 60, P5F), ('5× 1 km', 5, 1000, 90, P5)]
INT10 = [('6× 800 m', 6, 800, 90, P10), ('5× 1 km', 5, 1000, 90, P10), ('4× 1600 m', 4, 1600, 120, P10), ('6× 1 km', 6, 1000, 75, P10), ('3× 2 km', 3, 2000, 150, P10), ('8× 800 m', 8, 800, 75, P10)]

# ============================================================ 5 km sneller: 2x and 4x (the 3x exists)
for per, days in ((2, (2, 6)), (4, (2, 3, 4, 7))):
    N = 8
    p = P(f'5 km sneller ({per}× per week)', 'run', [WK(w) for w in range(1, N + 1)],
          f'Voor wie al 5 km kan lopen en een snellere tijd wil. {N} weken, {per} looptrainingen per week. '
          + ('Dinsdag intervallen, zaterdag een duurloop met een tempoblok. ' if per == 2 else 'Dinsdag intervallen, woensdag rustig, donderdag drempeltempo, zondag een duurloop. ')
          + 'Week 4 is lichter, in week 8 loop je een 5 km-test.')
    for w in range(1, N + 1):
        k = INT5[(w - 1) % len(INT5)]
        note = wnote(w, N, 'Week 1: vind je tempo. Liever iets te traag dan te snel.', 'Testweek: kort en fris, op de laatste dag je 5 km.')
        if light(w, N): p.day(days[0], '30 min rustig + versnellingen', 'run', 38, easy(30, True), w, w, note)
        else: p.day(days[0], k[0], 'run', 45, [WU, ivl(f'{k[0]}, {k[3]} s joggen', k[1], k[2], k[3], k[4]), CD], w, w, note)
        if per == 4:
            p.day(days[1], f'{int(curve(w, N, 30, 40))} min rustig', 'run', int(curve(w, N, 30, 40)), easy(int(curve(w, N, 30, 40))), w, w)
            if w < N: p.day(days[2], f'{int(curve(w, N, 15, 25))} min tempoloop', 'run', 40, tempo(int(curve(w, N, 15, 25))), w, w)
            else: p.day(days[2], '20 min rustig + versnellingen', 'run', 28, easy(20, True), w, w)
        last = days[-1]
        if w == N: p.day(last, '5 km-test', 'run', 40, test5k(), w, w)
        elif per == 2:
            km = round(curve(w, N, 6, 9))
            p.day(last, f'Duurloop {km} km met tempoblok', 'run', km * 6 + 5,
                  [I(f'{km - 2} km rustig', 'f', None, dist=(km - 2) * 1000, rest=None, note=TALK), I('2 km op drempeltempo', 'f', None, dist=2000, rest=None, note=THR)], w, w)
        else:
            km = round(curve(w, N, 8, 11)); p.day(last, f'Duurloop {km} km', 'run', km * 6 + 5, longrun(km), w, w)
    add(p, 3)

# ============================================================ 10 km (from 5 km): 2x and 4x (the 3x exists)
for per, days in ((2, (3, 7)), (4, (2, 4, 5, 7))):
    N = 12
    p = P(f'10 km in 12 weken ({per}× per week)', 'run', [WK(w) for w in range(1, N + 1)],
          f'Van 5 naar 10 km. Voor wie al 5 km kan doorlopen. {N} weken, {per} looptrainingen per week. '
          + ('Woensdag een snellere training, zondag de lange duurloop die elke week iets langer wordt. ' if per == 2 else 'Dinsdag een snellere training, donderdag en vrijdag rustig, zondag de lange duurloop. ')
          + 'Elke 4de week is lichter, in week 12 loop je je eerste 10 km.')
    for w in range(1, N + 1):
        note = wnote(w, N, 'Week 1: rustig opbouwen. De lange duurloop altijd op praattempo.', 'Laatste week: rustig aan, zondag je 10 km.')
        fast = [('Fartlek 6× 1 min', [WU, I('6× 1 min op vlot, 1 min joggen', 'f', 6, dur=660, rest=None, note=VLOT), CD], 32),
                ('3× 5 min vlot', [WU, I('3× 5 min op vlot, 2 min joggen', 'f', 3, dur=1140, rest=None, note=VLOT), CD], 40),
                ('15 min tempoloop', tempo(15), 35), ('5× 3 min op 10 km-tempo', [WU, I('5× 3 min op 10 km-tempo, 90 s joggen', 'f', 5, dur=1170, rest=None, note=P10), CD], 40)]
        if light(w, N): p.day(days[0], '25 min rustig + versnellingen', 'run', 32, easy(25, True), w, w, note)
        else: t, its, est = fast[(w - 1) % 4]; p.day(days[0], t, 'run', est, its, w, w, note)
        if per == 4:
            m = int(curve(w, N, 25, 40)); p.day(days[1], f'{m} min rustig', 'run', m, easy(m), w, w)
            p.day(days[2], f'{m} min rustig + versnellingen', 'run', m + 5, easy(m, True), w, w)
        if w == N: p.day(days[-1], '10 km', 'run', 70, [I('10 km lopen', 'f', None, dist=10000, rest=None, note='Rustig vertrekken; de laatste kilometer mag sneller. Noteer je tijd.')], w, w)
        else: km = round(curve(w, N, 6, 11)); p.day(days[-1], f'Duurloop {km} km', 'run', km * 7, longrun(km), w, w)
    add(p, 2)

# ============================================================ 10 km sneller: 3x and 5x (the 4x exists)
for per, days in ((3, (2, 4, 7)), (5, (2, 3, 4, 5, 7))):
    N = 10
    p = P(f'10 km sneller ({per}× per week)', 'run', [WK(w) for w in range(1, N + 1)],
          f'Voor wie al 10 km kan lopen en sneller wil. {N} weken, {per} looptrainingen: dinsdag intervallen, donderdag drempeltempo, zondag een duurloop'
          + (', woensdag en vrijdag rustig. ' if per == 5 else '. ') + 'Week 4 en 8 zijn lichter, in week 10 loop je een 10 km-test.')
    for w in range(1, N + 1):
        note = wnote(w, N, 'Week 1: intervallen op gevoel, niet sneller dan je doeltempo.', 'Testweek: fris blijven, zondag je 10 km.')
        k = INT10[(w - 1) % len(INT10)]
        if light(w, N): p.day(2, '35 min rustig + versnellingen', 'run', 42, easy(35, True), w, w, note)
        else: p.day(2, k[0], 'run', 55, [WU, ivl(f'{k[0]}, {k[3]} s joggen', k[1], k[2], k[3], k[4]), CD], w, w, note)
        if per == 5:
            m = int(curve(w, N, 35, 50)); p.day(3, f'{m} min rustig', 'run', m, easy(m), w, w)
            p.day(5, f'{m - 5} min rustig + versnellingen', 'run', m, easy(m - 5, True), w, w)
        if w < N: tm = int(curve(w, N, 20, 35)); p.day(4, f'{tm} min tempoloop', 'run', tm + 20, tempo(tm), w, w)
        else: p.day(4, '25 min rustig + versnellingen', 'run', 32, easy(25, True), w, w)
        if w == N: p.day(7, '10 km-test', 'run', 65, test10k(), w, w)
        else: km = round(curve(w, N, 12, 18 if per == 5 else 16)); p.day(7, f'Duurloop {km} km', 'run', km * 6, longrun(km), w, w)
    add(p, 4)

# ============================================================ Halve marathon 3x (4x and 5x exist)
N = 16
p = P('Halve marathon (3× per week)', 'run', [WK(w) for w in range(1, N + 1)],
      'Van 10 km naar 21,1 km met maar 3 looptrainingen per week. Voor wie al 10 km kan doorlopen. 16 weken: dinsdag een snellere training, donderdag drempeltempo, zondag de lange duurloop. '
      'Elke 4de week is lichter, de laatste 2 weken bouw je af naar de wedstrijd.')
for w in range(1, N + 1):
    note = wnote(w, N, 'Week 1: rustig opbouwen, de lange duurloop op praattempo.', 'Wedstrijdweek: kort en fris, zondag je halve marathon.')
    fast = [('5× 1 km op 10 km-tempo', [WU, ivl('5× 1 km, 90 s joggen', 5, 1000, 90, P10), CD], 50),
            ('3× 2 km op halvemarathontempo', [WU, ivl('3× 2 km, 2 min joggen', 3, 2000, 120, HM), CD], 55),
            ('Fartlek 8× 2 min', [WU, I('8× 2 min op vlot, 1 min joggen', 'f', 8, dur=1440, rest=None, note=VLOT), CD], 45),
            ('2× 4 km op halvemarathontempo', [WU, ivl('2× 4 km, 3 min joggen', 2, 4000, 180, HM), CD], 60)]
    if light(w, N, 2): p.day(2, '35 min rustig + versnellingen', 'run', 42, easy(35, True), w, w, note)
    else: t, its, est = fast[(w - 1) % 4]; p.day(2, t, 'run', est, its, w, w, note)
    if w < N: tm = int(curve(w, N, 15, 30, 2)); p.day(4, f'{tm} min tempoloop', 'run', tm + 20, tempo(tm), w, w)
    else: p.day(4, '20 min rustig + versnellingen', 'run', 28, easy(20, True), w, w)
    if w == N: p.day(7, 'Halve marathon', 'run', 130, [I('Halve marathon 21,1 km', 'f', None, dist=21097, rest=None, note='Eerste 5 km iets trager dan je doeltempo, dan gelijkmatig. Drink elke 5 km.')], w, w)
    else: km = round(curve(w, N, 11, 19, 2)); p.day(7, f'Duurloop {km} km', 'run', km * 7, longrun(km, LONGNOTE if km >= 15 else TALK), w, w)
add(p, 3)

# ============================================================ Marathon 3x and 5x (4x exists)
for per, days in ((3, (2, 4, 7)), (5, (2, 3, 4, 5, 7))):
    N = 18
    p = P(f'Marathon ({per}× per week)', 'run', [WK(w) for w in range(1, N + 1)],
          ('Naar 42,2 km met 3 looptrainingen per week: elke training telt. Voor wie al 15 km rustig kan lopen. '
           if per == 3 else 'Voor ervaren lopers die een snelle marathon willen. Je loopt al 40 km of meer per week. ')
          + f'{N} weken: dinsdag een snellere training, donderdag marathontempo, zondag de lange duurloop'
          + (', woensdag en vrijdag rustig. ' if per == 5 else '. ') + 'Elke 4de week is lichter, de laatste 3 weken bouw je af.')
    for w in range(1, N + 1):
        note = wnote(w, N, 'Week 1: rustig beginnen. De lange duurloop is de belangrijkste training van de week.', 'Wedstrijdweek: weinig en rustig, zondag je marathon.')
        fast = [('Heuvels 8× 60 s', [WU, I('8× 60 s heuvel op, rustig terug', 'f', 8, dur=60, rest=90, note=HILL), CD], 45),
                ('5× 1 km op 10 km-tempo', [WU, ivl('5× 1 km, 90 s joggen', 5, 1000, 90, P10), CD], 50),
                ('3× 10 min drempeltempo', [WU, I('3× 10 min op drempeltempo, 2 min joggen', 'f', 3, dur=1800, rest=120, note=THR), CD], 55),
                ('6× 1 km op 10 km-tempo', [WU, ivl('6× 1 km, 75 s joggen', 6, 1000, 75, P10), CD], 55)]
        if light(w, N, 3): p.day(2, '40 min rustig + versnellingen', 'run', 48, easy(40, True), w, w, note)
        else: t, its, est = fast[(w - 1) % 4]; p.day(2, t, 'run', est, its, w, w, note)
        if per == 5:
            m = int(curve(w, N, 40, 60, 3)); p.day(3, f'{m} min rustig', 'run', m, easy(m), w, w)
            p.day(5, f'{m - 10} min rustig + versnellingen', 'run', m - 5, easy(m - 10, True), w, w)
        if w < N:
            km = round(curve(w, N, 6, 14 if per == 5 else 12, 3))
            p.day(4, f'{km} km met marathontempo', 'run', km * 6 + 20, [WU, I(f'{km} km op marathontempo', 'f', None, dist=km * 1000, rest=None, note=MP), CD], w, w)
        else: p.day(4, '20 min rustig + 4 versnellingen', 'run', 28, easy(20, True), w, w)
        if w == N:
            p.day(7, 'Marathon', 'run', 240, [I('Marathon 42,2 km', 'f', None, dist=42195, rest=None, note='Marathontempo vanaf de start, niet sneller. Eet en drink vanaf het begin, elke 5 km. Noteer je tijd.')], w, w)
        else:
            km = round(curve(w, N, 16 if per == 5 else 14, 34 if per == 5 else 32, 3))
            p.day(7, f'Duurloop {km} km', 'run', km * 7, longrun(km, LONGNOTE), w, w)
    add(p, 5 if per == 5 else 4)

# ============================================================ Trail 2x and 4x (3x exists)
for per in (2, 4):
    N = 10
    p = P(f'Trailrunning ({per}× per week)', 'run', [WK(w) for w in range(1, N + 1)],
          f'Klaar voor je eerste trail van 15 tot 25 km. {N} weken, {per} trainingen: '
          + ('woensdag heuvels, zondag een lange duurloop op onverhard terrein. ' if per == 2 else 'dinsdag heuvels, woensdag rustig, donderdag kracht en stabiliteit, zondag een lange duurloop op onverhard terrein. ')
          + 'Wandel gerust steile stukken: dat doen goede trailers ook.')
    LONGT = {1: 60, 2: 70, 3: 80, 4: 60, 5: 90, 6: 100, 7: 110, 8: 75, 9: 120, 10: 60}
    hd = 3 if per == 2 else 2
    for w in range(1, N + 1):
        lw = w in (4, 8, 10)
        n = 6 + (w - 1) // 2 if not lw else 5
        p.day(hd, f'Heuvels {n}× 60 s', 'run', 50, [WU, I(f'{n}× 60 s heuvel op, rustig terug', 'f', n, dur=60, rest=90, note=HILL), CD], w, w,
              {1: 'Week 1: rustig starten op onverhard terrein.', 4: 'Lichtere week.', 8: 'Lichtere week.', 10: 'Laatste week: fris aan je wedstrijd.'}.get(w, ''))
        if per == 4:
            m = 30 if lw else 40; p.day(3, f'{m} min rustig', 'run', m, easy(m), w, w)
            p.day(4, 'Kracht + stabiliteit', 'strength', 40, [WARM5, I('Step-ups', sets=3, r=10, rest=60, note='Per been, met gewicht als het makkelijk gaat.'), I('Single-leg deadlift', sets=3, r=8, rest=60, note='Per been.'),
                  I('Lateral lunges', sets=3, r=8, rest=60, note='Per kant.'), I('Single-leg calf raise', sets=3, r=12, rest=45, note='Per been.'), I('Side plank {s} s', 'f', 3, dur=30, rest=30, note='Per kant.')], w, w)
        lt = LONGT[w] if per == 4 else min(LONGT[w], 100)
        p.day(7, f'Lange trail {lt} min', 'run', lt, [I(f'{lt} min op onverhard terrein', 'f', None, dur=lt * 60, rest=None, note=TALK + ' Wandel steile hellingen, oefen eten en drinken onderweg.')], w, w)
    add(p, 3)

if __name__ == '__main__':
    import os, hashlib
    out = []
    for pr in PROGS:
        out.append(pr.sql())
        print(pr.title, len(pr.weeks), 'weeks', sorted(set(d for d, *_ in pr.wt)), META[pr.title])
    out.append('\n'.join(f"update public.plans set goal = 'running', level = {lv} where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, lv in META.items()))
    open('/home/claude/trainbord/supabase/seed/programs_running_more.sql', 'w').write('\n'.join(out) + '\n')
