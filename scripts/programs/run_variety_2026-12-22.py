# Reads data.json (the library programs, exported from Supabase) and writes changes.json; see supabase/seed/run_variety_2026-12-22.sql.
"""Variety in the library programs (2026-12-22).

1. Running: every run says what kind it is (Interval, Tempo-interval, Tempoloop, Duurloop, Lange duurloop (LSD),
   Herstelloop, Fartlek, Heuvels, Run-walk) with a short explanation in its notes.
2. Running: a recovery run (herstelloop) in plans of 4 or more runs a week, the easy run after the hardest session.
3. Running: plans with a continuous tempo run every week alternate it with tempo intervals (cruise intervals).
4. No week has the same workout twice: beginner run-walk days get a pyramid on the second day, Core thuis gets a
   Core C, Mobiliteit en stretching gets a B variant of each routine and a whole-body flow.
Workouts keep their id (sessions already logged stay linked); their items are replaced.
"""
import json, re, sys
from collections import defaultdict

rows = json.load(open('data.json'))
LIB = '956d1b48-5544-4e86-8602-9c85cc2de5b5'
by_plan = defaultdict(list)
for r in rows: by_plan[r['plan']].append(r)
changed = {}   # wid -> {'title','notes','est','items'(None=keep)}

def item(name, dur=None, sets=None, rest=None, note='', dist=None, rmin=None, rmax=None, rpe=None):
    return {'name': name, 'dur': dur, 'sets': sets, 'rest': rest, 'note': note, 'dist': dist, 'rmin': rmin, 'rmax': rmax, 'rpe': rpe}

def mark(r, title=None, notes=None, est=None, items=None):
    c = changed.setdefault(r['wid'], {'title': r['title'], 'notes': r['notes'], 'est': r['est_minutes'], 'items': None, 'row': r})
    if title is not None: c['title'] = title
    if notes is not None: c['notes'] = notes
    if est is not None: c['est'] = est
    if items is not None: c['items'] = items
    return c

Z2 = 'Zone 2 (60–70% HFmax). Praattempo: je kan nog volzinnen zeggen.'
Z1H = 'Zone 1–2 (55–65% HFmax). Heel rustig: je kan makkelijk praten. Liever te traag dan te snel.'
THR = 'Zone 4 (80–90% HFmax). Drempeltempo: comfortabel zwaar, je kan nog een paar woorden zeggen.'
WU = 'Zone 1–2 (50–70% HFmax); de versnellingen kort hoger. Rustig inlopen, daarna 4× 20 s versnellen.'
CD = 'Zone 1 (50–60% HFmax). Rustig uitlopen en daarna kuiten, hamstrings en heupen stretchen.'

TYPE_NOTE = {
    'Interval': 'Interval: korte, snelle stukken met joggend herstel. Doel: je VO2max en snelheid verbeteren.',
    'Tempo-interval': 'Tempo-interval: blokken op drempeltempo met korte joggingpauzes. Doel: langer een hoog tempo volhouden.',
    'Tempoloop': 'Tempoloop: een aaneengesloten stuk op drempel- of wedstrijdtempo. Doel: je tempo leren vasthouden.',
    'Duurloop': 'Duurloop: rustig lopen op praattempo. Doel: je basisconditie (aerobe uithouding) opbouwen.',
    'Lange duurloop (LSD)': 'Lange duurloop (LSD, long slow distance): de langste loop van de week, traag en rustig. Doel: uithouding en vetverbranding, je lichaam went aan lang lopen.',
    'Herstelloop': 'Herstelloop: kort en heel rustig, de dag na een zware training. Doel: herstellen, niet fitter worden. Te moe? Sla hem over.',
    'Fartlek': 'Fartlek: spelen met tempo, afwisselend vlot en rustig. Doel: snelheid en uithouding op een speelse manier.',
    'Heuvels': 'Heuvels: bergop lopen of sprinten. Doel: beenkracht en looptechniek, met minder impact dan snel op vlak terrein.',
    'Run-walk': 'Run-walk: afwisselend lopen en wandelen. Doel: rustig opbouwen tot je aan één stuk kan lopen.',
}
RACE = re.compile(r'(test|^halve marathon$|^marathon$|^wedstrijd|^10 km$)', re.I)

def run_type(r, longest):
    t = r['title']; tl = t.lower()
    names = ' '.join(i['name'].lower() for i in r['items'] or [])
    if RACE.search(t): return None
    if 'kracht' in tl: return None
    if 'herstel' in tl: return 'Herstelloop'
    if 'run-walk' in tl or 'wandelen' in names and 'lopen' in names and re.match(r'\d+× ', t): return 'Run-walk'
    if 'fartlek' in tl: return 'Fartlek'
    if 'heuvel' in tl: return 'Heuvels'
    if 'trail' in tl: return 'Lange duurloop (LSD)'
    if tl.startswith('intervallen'): return 'Interval'
    if re.match(r'\d+× ', t):
        if re.search(r'drempel|vlot|halvemarathon|hm-tempo|marathontempo|wedstrijdtempo', tl): return 'Tempo-interval'
        return 'Interval'
    if re.search(r'tempoloop|^tempo |op halvemarathontempo|met marathontempo|op hm-tempo|op marathontempo|tempoblok|tempo \+', tl): return 'Tempoloop'
    if r['wid'] == longest: return 'Lange duurloop (LSD)'
    if r['day'] == LONGDAY and re.search(r'duurloop|rustige duurloop', tl): return 'Lange duurloop (LSD)'
    if re.search(r'rustig|duurloop|vlot|aan één stuk|doorlopen', tl): return 'Duurloop'
    return None

def strip_type(t, typ):
    t = re.sub(r'^(lange duurloop|duurloop|herstelloop|run-walk:|fartlek|heuvelsprints|heuvels|intervallen|tempo)\s*', '', t, flags=re.I).strip()
    t = re.sub(r'\s*tempoloop$', '', t).strip()
    if t.lower().startswith('lange trail '): t = t[len('lange trail '):] + ' trail'
    if typ == 'Heuvels' and 'sprint' not in t and r_title_low.startswith('heuvelsprints'): t += ' sprints'
    return t

def minutes(r):
    i = (r['items'] or [None])[0]
    return int(i['dur'] // 60) if i and i['dur'] and len(r['items']) <= 2 else None

def run_len(r):
    """How long a run is, to find the longest of the week: distance in km or minutes, both made comparable."""
    s = 0
    for i in r['items'] or []:
        if i['dist']: s += float(i['dist']) / 1000 * 6   # ~6 min/km
        elif i['dur']: s += i['dur'] / 60
    return s

# ------------------------------------------------------------------ running plans
RECOVERY_DAY = {   # plan -> the day whose easy run becomes the recovery run
    '10 km in 12 weken (4× per week)': 4, '10 km sneller (4× per week)': 3, '10 km sneller (5× per week)': 3,
    '5 km sneller (4× per week)': 3, 'Halve marathon (4× per week)': 6, 'Halve marathon (6× per week)': 3,
    'Marathon (4× per week)': 6, 'Marathon (5× per week)': 3, 'Trailrunning (4× per week)': 3,
}
CRUISE = {'10 km sneller (3× per week)', '10 km sneller (4× per week)', '10 km sneller (5× per week)',
          '5 km sneller (4× per week)', 'Halve marathon (3× per week)', 'Halve marathon (6× per week)'}

def pyramid(total, k):
    w = {2: [3, 2], 3: [1, 2, 1], 4: [1, 2, 2, 1], 5: [1, 2, 3, 2, 1]}[k]
    raw = [total * x / sum(w) for x in w]
    out = [max(0.5, round(x * 2) / 2) for x in raw]
    out[len(out) // 2] += round((total - sum(out)) * 2) / 2
    return out

def fmt(m): return (f'{int(m)}' if m == int(m) else f'{int(m)}:30')

for plan, ws in by_plan.items():
    if plan in ('Core thuis', 'Mobiliteit en stretching'): continue
    weeks = defaultdict(list)
    for r in ws: weeks[r['week']].append(r)
    beginner = plan.startswith('Beginnen') or plan.startswith('5 km in 12')
    # the long-run day: the day the longest run of the week falls on most often
    from collections import Counter
    longday = Counter(max([r for r in rs if r['kind'] == 'run' and not RACE.search(r['title'])] or [None], key=lambda r: run_len(r) if r else 0)['day']
                      for rs in weeks.values() if any(r['kind'] == 'run' for r in rs)).most_common(1)[0][0]
    for wk, rs in sorted(weeks.items()):
        rs.sort(key=lambda r: (r['day'], r['position']))
        runs = [r for r in rs if r['kind'] == 'run' and not RACE.search(r['title'])]
        longest = None if beginner or not runs else max(runs, key=run_len)
        global LONGDAY; LONGDAY = None if beginner else longday
        longest = longest['wid'] if longest and longest['day'] == longday and not any(RACE.search(x['title']) for x in rs) else None
        # 2. recovery run
        rday = RECOVERY_DAY.get(plan)
        for r in rs:
            if r['day'] == rday and len(r['items'] or []) == 1 and re.match(r'^\d+ min rustig$', r['title']):
                m = max(20, min(40, round(minutes(r) * 0.75 / 5) * 5))
                mark(r, title=f'Herstelloop {m} min', est=m,
                     items=[item(f'{m} min heel rustig lopen', dur=m * 60, note=Z1H, rpe=3)])
        # 3. tempo intervals in even weeks
        has_ti = any(re.match(r'^\d+× ', x['title']) and re.search(r'drempel|halvemarathon|marathontempo|vlot', x['title']) for x in rs)
        if plan in CRUISE and wk % 2 == 0 and not has_ti:
            for r in rs:
                if re.match(r'^(\d+ min tempoloop|Tempo \d+ min)$', r['title']):
                    main = [i for i in r['items'] if 'drempeltempo' in i['name']]
                    if len(main) != 1: continue
                    T = main[0]['dur'] // 60
                    if T < 14: continue
                    n = max(2, round(T / 8)); b = round(T / n)
                    new = [dict(i) for i in r['items']]
                    j = new.index(main[0])
                    new[j] = item(f'{n}× {b} min op drempeltempo, 2 min joggen', dur=n * b * 60, sets=n, rest=120, note=THR + ' Joggen in de pauzes, niet stilstaan.')
                    mark(r, title=f'{n}× {b} min drempeltempo', est=(r['est_minutes'] or 0) + 2 * (n - 1) + (n * b - T), items=new)
        # 4. the same workout twice in a week: the later one gets a pyramid (run-walk) or another form
        sig = {}; seen_twice = set()
        for r in rs:
            cur = changed.get(r['wid'])
            items = cur['items'] if cur and cur['items'] is not None else r['items']
            s = json.dumps([(i['name'], i.get('sets'), i.get('dur'), i.get('dist')) for i in items or []])
            if s not in sig: sig[s] = r; continue
            main = next((i for i in items if i.get('sets') and 'lopen' in i['name']), None)
            mm = main and re.match(r'(\d+)× (\d+)(?::(\d+))? min lopen', main['name'])
            if main and main.get('rest') and mm:
                n = int(mm.group(1)); run = int(mm.group(2)) + (int(mm.group(3) or 0) / 60); walk = main['rest'] / 60; total = n * run
                k = 2 if n <= 2 else min(5, n - 1) if n > 3 else 3
                ladder = s in seen_twice
                blocks = sorted(pyramid(total, k)) if ladder else pyramid(total, k)
                if ladder and len(set(blocks)) == 1: blocks = [blocks[0] - 0.5] + blocks[1:-1] + [blocks[-1] + 0.5]
                desc = '-'.join(fmt(x) for x in blocks)
                form = 'ladder' if ladder else 'piramide'
                why = 'Elk blok iets langer dan het vorige' if ladder else 'Elk blok iets langer en daarna weer korter'
                new = [dict(i) for i in items]
                new[new.index(main)] = item(f'{form.capitalize()}: {desc} min lopen, telkens {fmt(walk)} min wandelen', dur=int(total * 60), sets=len(blocks), rest=int(walk * 60),
                                            note=Z2 + f' {why}: zelfde looptijd als je andere trainingen deze week, op een andere manier.')
                mark(r, title=f'Run-walk: {form} {desc} min', est=round(10 + total + walk * (len(blocks) - 1)), items=new)
                seen_twice.add(s)
            else:
                # a continuous beginner run: the second day becomes a longer run with one short walk break
                m = re.match(r'^(\d+) min (aan één stuk|doorlopen)$', r['title'])
                if m:
                    if wk == max(weeks):   # the last week ends with the goal: change the first run, not the last
                        first = sig[s]
                        if first['day'] < r['day']: r, items = first, first['items']
                    mins = int(m.group(1)); half = (mins + 5) // 2
                    new = [dict(i) for i in items]
                    j = next(x for x, i in enumerate(new) if 'zonder stoppen' in i['name'] or 'doorlopen' in i['name'] or 'lopen' in i['name'] and i.get('dur', 0) and i['dur'] >= 600)
                    new[j] = item(f'2× {half} min lopen, 1 min wandelen', dur=2 * half * 60, sets=2, rest=60, note=Z2 + ' Iets langer dan je andere training, met één korte wandelpauze.')
                    mark(r, title=f'2× {half} min lopen', est=10 + 2 * half + 1, items=new)
        # 1. the kind of every run, in the title and the notes
        for r in rs:
            cur = changed.get(r['wid'])
            title = cur['title'] if cur else r['title']
            rr = dict(r, title=title)
            if cur and cur['items'] is not None: rr['items'] = cur['items']
            typ = run_type(rr, longest)
            if not typ: continue
            global r_title_low; r_title_low = title.lower()
            if title.startswith(typ + ':') or title.startswith(typ + ' '): rest = title[len(typ):].lstrip(': ').strip()
            else: rest = strip_type(title, typ)
            if typ == 'Run-walk' and rest.lower().startswith('piramide'): rest = rest
            new_title = f'{typ}: {rest}' if rest else typ
            note = TYPE_NOTE[typ] if not (typ == 'Duurloop' and 'vlot' in new_title) else 'Vlotte duurloop: iets sneller dan praattempo (zone 3), maar nog altijd onder controle. Doel: je aerobe uithouding op een hoger tempo trainen.'
            notes = cur['notes'] if cur else r['notes']
            if not notes.startswith(note): notes = (note + (' ' + notes if notes else '')).strip()
            if new_title != r['title'] or notes != r['notes'] or cur:
                mark(r, title=new_title, notes=notes)

# ------------------------------------------------------------------ Core thuis: Core C on day 5
for r in by_plan['Core thuis']:
    if r['day'] != 5: continue
    hold = lambda s: int(s) if s else 30
    a = {i['name'].split(' ')[0]: i for i in r['items']}
    plank_s = next((i['dur'] for i in r['items'] if i['name'].startswith('Plank')), 30)
    side_s = next((i['dur'] for i in r['items'] if i['name'].startswith('Side plank')), 20)
    hollow_s = next((i['dur'] for i in r['items'] if i['name'].startswith('Hollow')), 15)
    items = [
        item(f'Bear plank {plank_s} s', dur=plank_s, sets=3, rest=30, note='Op handen en tenen, knieën 2 cm boven de grond. Rug plat.'),
        item('Bicycle crunch', sets=2, rmin=12, rmax=12, rest=30, note='12 per kant, rustig en gecontroleerd.'),
        item('Single-leg glute bridge', sets=2, rmin=10, rmax=10, rest=30, note='10 per been. Bekken blijft horizontaal.'),
        item(f'Zijplank met verhoogde arm {side_s} s', dur=side_s, sets=3, rest=30, note='Per kant. Te zwaar? Onderste knie op de grond.'),
        item('Heel taps', sets=2, rmin=16, rmax=16, rest=30, note='Op de rug, knieën 90°. Om beurten een hiel aantikken, onderrug op de grond.'),
        item(f'Flutter kicks {hollow_s + 5} s', dur=hollow_s + 5, sets=3, rest=30, note='Onderrug op de grond, kleine bewegingen. Te zwaar? Handen onder het bekken.'),
    ]
    mark(r, title='Core C', items=items)

# ------------------------------------------------------------------ Mobiliteit en stretching: B variants and a flow
VARIANT = {   # day -> title, then (name pattern, sets, reps or None, note); holds follow the A routine's holds this week
    4: ('Heupen en rug B', [('Hip CARs', 2, 5, 'Grote, trage cirkels met de knie. 5 per kant, de rest van het lichaam stil.'),
                            ('Frog stretch {s} s', 2, None, 'Rustig ademen, ontspannen in de stretch. Spanning mag, pijn niet.'),
                            ('Figure-4 stretch {s} s', 2, None, 'Per kant, op de rug. Rustig ademen, ontspannen in de stretch.'),
                            ('Liggende spinal twist {s} s', 2, None, 'Per kant. Schouders blijven op de grond.'),
                            ('Cossack squat', 2, 6, '6 per kant, zo diep als comfortabel.'),
                            ('Happy baby {l} s', 1, None, 'Rustig ademen, onderrug ontspannen.')]),
    5: ('Schouders en bovenrug B', [('Shoulder CARs', 2, 5, 'Grote, trage cirkels met de arm. 5 per kant, ribben laag.'),
                                    ('Open book', 2, 8, '8 per kant, in zijlig. Volg je hand met je ogen.'),
                                    ('Sleeper stretch {s} s', 2, None, 'Per kant. Zacht duwen, spanning mag, pijn niet.'),
                                    ('Scapula push-up (schouderbladen)', 2, 10, 'Armen gestrekt, alleen de schouderbladen bewegen.'),
                                    ('Cross-body shoulder stretch {s} s', 2, None, 'Per kant. Schouder laag houden.'),
                                    ('Prone Y-T-W', 2, 6, 'Op de buik, duimen omhoog. 6 keer elke letter.')]),
    6: ('Benen en enkels B', [('Ankle CARs', 2, 5, '5 per kant, grote cirkels met de voet.'),
                              ('Staande quadricepsstretch {s} s', 2, None, 'Per been. Knieën naast elkaar, bil aanspannen.'),
                              ('Downward dog met kuiten trappen', 2, 10, 'Om beurten een hiel naar de grond.'),
                              ('Seated straddle stretch {s} s', 2, None, 'Benen gespreid, rug lang, rustig naar voor.'),
                              ('Lateral lunges', 2, 8, '8 per kant, langzaam.'),
                              ('Halfknielende hamstringstretch {s} s', 2, None, 'Per been. Rug recht, kantel vanuit de heup.')]),
    7: ('Mobiliteitsflow heel lichaam', [('Cat-camel', 1, 10, 'Rustig, wervel per wervel.'),
                                         ("World's greatest stretch", 2, 5, '5 per kant.'),
                                         ('Downward dog naar cobra', 2, 6, 'Rustig heen en terug, adem mee.'),
                                         ('Deep squat hold {s} s', 2, None, 'Hou je vast aan iets als dat nodig is.'),
                                         ('Thread the needle', 2, 6, '6 per kant.'),
                                         ("Child's pose {l} s", 1, None, 'Rustig ademen, ontspannen in de stretch.')]),
}
mob = defaultdict(dict)
for r in by_plan['Mobiliteit en stretching']: mob[r['week']][r['day']] = r
for wk, days in mob.items():
    src = days[1]   # Heupen en rug A of this week: its holds
    holds = [i['dur'] for i in src['items'] if i['dur']]
    s = holds[0] if holds else 45; l = max(holds) if holds else 60
    for d, (title, spec) in VARIANT.items():
        r = days.get(d)
        if not r: continue
        items = []
        for name, sets, reps, note in spec:
            hold = '{s}' in name and s or '{l}' in name and l or None
            items.append(item(name.replace('{s}', str(s)).replace('{l}', str(l)), dur=hold, sets=sets, rmin=reps, rmax=reps, note=note))
        mark(r, title=title, items=items)

# ------------------------------------------------------------------ check: no week with the same workout twice
def sig_of(r):
    c = changed.get(r['wid']); items = c['items'] if c and c['items'] is not None else r['items']
    return json.dumps([(i['name'], i.get('sets'), i.get('dur'), i.get('dist')) for i in items or []])
left = []
for plan, ws in by_plan.items():
    wk = defaultdict(list)
    for r in ws: wk[r['week']].append(sig_of(r))
    for w, s in wk.items():
        if len(s) != len(set(s)): left.append((plan, w))
print('duplicate weeks left:', left, file=sys.stderr)
print('changed workouts:', len(changed), 'with new items:', sum(1 for c in changed.values() if c['items'] is not None), file=sys.stderr)
json.dump({w: {k: v for k, v in c.items() if k != 'row'} | {'old_title': c['row']['title'], 'plan': c['row']['plan'], 'week': c['row']['week'], 'day': c['row']['day']} for w, c in changed.items()},
          open('changes.json', 'w'), ensure_ascii=False, indent=1)
