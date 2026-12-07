"""Triathlon by distance: sprint, olympic, half and full, each at the frequencies that make sense for it.
Replaces the five mixed triathlon programs from progs7.py (none were assigned yet).
Run:  python3 progs8.py  ->  programs_triathlon_distances.sql
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
_g = {'__name__': 'progs7', '__file__': os.path.join(HERE, 'progs7.py')}
exec(open(_g['__file__']).read(), _g)
globals().update({k: v for k, v in _g.items() if not k.startswith('__')})
PROGS = []; META = {}
def add(p, goal, level): PROGS.append(p); META[p.title] = (goal, level)

OLD = ['Triatlon kennismaking (2× per week)', 'Sprinttriatlon (3× per week)', 'Olympische triatlon (4× per week)',
       'Triatlon gevorderd (5× per week)', 'Halve triatlon 70.3 (6× per week)']

P5 = '5 km-tempo: je doeltempo voor de 5 km.'
MP = 'Marathontempo: rustiger dan je denkt, je moet het lang kunnen volhouden.'
# per distance: label, swim/bike/run km, weeks, taper weeks, swim reps (n, m), long swim (start, peak),
# brick bike min (start, peak), brick run min (start, peak), long run min (start, peak), run intervals (n, m, pace),
# bike interval base, race minutes, who it is for, frequencies -> level
D = {
 'sprint': dict(name='Sprinttriatlon', dist='750 m zwemmen, 20 km fietsen, 5 km lopen', short='750 m, 20 km, 5 km', weeks=10, taper=1,
                swim=(6, 50), lswim=(300, 800), bike=(40, 75), brun=(10, 20), lrun=(35, 55), riv=(5, 600, P5), biv=4, race=80,
                who='Ideaal als eerste triatlon. Je moet 200 m kunnen zwemmen zonder te stoppen. Wedstrijdduur meestal 1 tot 1,5 uur.',
                freq={2: 1, 3: 1, 4: 2}),
 'olympic': dict(name='Olympische triatlon', dist='1,5 km zwemmen, 40 km fietsen, 10 km lopen', short='1,5 km, 40 km, 10 km', weeks=12, taper=1,
                 swim=(6, 100), lswim=(600, 1600), bike=(60, 120), brun=(15, 30), lrun=(50, 80), riv=(5, 1000, P10), biv=4, race=170,
                 who='De klassieke afstand, ook de kwarttriatlon zit in deze buurt. Je zwemt al vlot 750 m. Wedstrijdduur meestal 2,5 tot 3,5 uur.',
                 freq={3: 2, 4: 3, 5: 4}),
 'half': dict(name='Halve triatlon', dist='1,9 km zwemmen, 90 km fietsen, 21,1 km lopen', short='1,9 km, 90 km, 21,1 km', weeks=16, taper=2,
              swim=(8, 100), lswim=(1000, 2400), bike=(90, 240), brun=(15, 40), lrun=(60, 110), riv=(4, 1600, HM), biv=5, race=360,
              who='Voor wie al een olympische triatlon deed. Het fietsen en de uithouding worden belangrijker dan snelheid. Wedstrijdduur meestal 5 tot 7 uur.',
              freq={4: 3, 5: 4, 6: 5}),
 'full': dict(name='Hele triatlon', dist='3,8 km zwemmen, 180 km fietsen, 42,2 km lopen', short='3,8 km, 180 km, 42,2 km', weeks=20, taper=3,
              swim=(8, 200), lswim=(1500, 4000), bike=(120, 330), brun=(20, 45), lrun=(75, 160), riv=(3, 3000, MP), biv=5, race=720,
              who='Voor ervaren triatleten met minstens een halve triatlon achter de rug. Reken op 10 tot 16 uur training per week op het hoogtepunt. Wedstrijdduur meestal 10 tot 16 uur.',
              freq={5: 4, 6: 5}),
}
# which sessions on which day (1 = Monday), per number of sessions a week
LAYOUT = {
 2: [(3, 'swim'), (6, 'brick')],
 3: [(2, 'swim'), (4, 'run'), (6, 'brick')],
 4: [(2, 'swim'), (3, 'run'), (4, 'bike'), (6, 'brick')],
 5: [(1, 'swim'), (2, 'bike'), (3, 'run'), (5, 'swim2'), (7, 'brick')],
 6: [(2, 'swim'), (3, 'bike'), (4, 'run'), (5, 'swim2'), (6, 'longrun'), (7, 'brick')],
}
WHAT = {2: 'zwemmen (met wat core) en een combitraining: fietsen en meteen lopen',
        3: 'zwemmen, lopen en een combitraining (fietsen en meteen lopen)',
        4: 'zwemmen, lopen, fietsintervallen en een lange combitraining',
        5: 'twee keer zwemmen, fietsintervallen, lopen en een lange combitraining',
        6: 'twee keer zwemmen, fietsintervallen, lopen, een lange duurloop en een lange combitraining'}

def lerp(a, b, f): return round(a + (b - a) * f)
def r5(x): return max(5, int(round(x / 5.0)) * 5)

for key, d in D.items():
    for n, level in d['freq'].items():
        N, T = d['weeks'], d['taper']; peak = N - T
        p = P(f"{d['name']}: {d['short']} ({n}× per week)", 'hybrid', [WK(w) for w in range(1, N + 1)],
              f"Afstand: {d['dist']}. {d['who']} {N} weken, {n} trainingen per week: {WHAT[n]}. "
              f"Elke 4de week is lichter, de laatste {'week' if T == 1 else f'{T} weken'} bouw je af naar je wedstrijd." + ZONES)
        for w in range(1, N + 1):
            f = min(1.0, (w - 1) / max(1, peak - 1))
            taper = w > peak
            scale = 0.7 if (light(w) and not taper) else (0.75 - 0.15 * (w - peak - 1) if taper else 1.0)
            hard = (not taper) and (not light(w)) and 0.3 < f < 0.95 and w % 2 == 1
            note = note_w(w, N, d['name'].lower()) if not (taper and w < N) else 'Afbouwen: minder volume, nog wat tempo om scherp te blijven.'
            first = True
            for day, kind in LAYOUT[n]:
                nt = note if first else ''; first = False
                if w == N and day == LAYOUT[n][-1][0]:
                    t_, k_, est_, it_ = race_day(f"Wedstrijd: {d['name'].lower()}", d['race'], RACE_NOTE + f" Afstand: {d['dist']}.")
                    p.day(day, t_, k_, min(est_, 600), it_, w, w, nt); continue  # est_minutes is capped at 600 in the schema
                if kind == 'swim':
                    reps = max(4, round((d['swim'][0] + w // 2) * scale))
                    items = swim(w, reps, d['swim'][1], int(round(lerp(*d['lswim'], f) * scale * 0.5 / 100.0)) * 100 if n <= 3 else 0)
                    if n == 2: items = items[:-1] + [I('Plank {s} s', 't', 3, dur=30, rest=30), I('Side plank {s} s', 't', 2, dur=20, rest=30, note='Per kant.')] + items[-1:]
                    p.day(day, 'Zwemmen' + (' + core' if n == 2 else ': techniek en snelheid'), 'other', 50, items, w, w, nt)
                elif kind == 'swim2':
                    lm = int(round(lerp(*d['lswim'], f) * scale / 100.0)) * 100
                    p.day(day, f'Zwemmen: uithouding {lm} m', 'other', 30 + lm // 60, swim(w, 4, 100, lm), w, w, nt)
                elif kind == 'bike':
                    t, iv = intervals(w, d['biv']); p.day(day, t, 'conditioning', 70, iv, w, w, nt)
                elif kind == 'run':
                    cyc = (w - 1) % (3 if n <= 4 else 2)
                    if cyc == 0:
                        k = max(3, round((d['riv'][0] + w // 4) * scale))
                        p.day(day, f"Lopen: {k}× {d['riv'][1]} m", 'run', 50, run_iv(w, k, d['riv'][1], d['riv'][2]), w, w, nt)
                    elif cyc == 1:
                        t, it = run_tempo(w if not taper else 1, 15 if key == 'sprint' else 20); p.day(day, t, 'run', 55, it, w, w, nt)
                    else:
                        m = r5(lerp(*d['lrun'], f) * scale)
                        p.day(day, f'Duurloop {m} min', 'run', m, run_easy(m), w, w, nt)
                elif kind == 'longrun':
                    m = r5(lerp(*d['lrun'], f) * scale)
                    p.day(day, f'Lange duurloop {m} min', 'run', m, run_easy(m), w, w, nt)
                elif kind == 'brick':
                    b, r = r5(lerp(*d['bike'], f) * scale), r5(lerp(*d['brun'], f) * scale)
                    p.day(day, f'Fiets {b} min + meteen lopen {r} min', 'hybrid', b + r + 5, brick(b, r, hard=hard), w, w, nt)
        add(p, 'triathlon', level)

if __name__ == '__main__':
    out = ['delete from public.plans where owner_id = \'%s\' and goal = \'triathlon\' and title in (%s)\n  and not exists (select 1 from public.plan_assignments a where a.plan_id = plans.id);'
           % (OWNER, ', '.join(q(t) for t in OLD))]
    for pr in PROGS:
        out.append(pr.sql())
        print(f'{len(set(d for d, *_ in pr.wt))}x  {pr.title}  ({len(pr.weeks)} wk, level {META[pr.title][1]})')
    out.append('\n'.join(f"update public.plans set goal = {q(g)}, level = {lv} where owner_id = '{OWNER}' and title = {q(t)} and archived_at is null;" for t, (g, lv) in META.items()))
    open(os.path.join(HERE, 'programs_triathlon_distances.sql'), 'w').write('\n'.join(out) + '\n')
