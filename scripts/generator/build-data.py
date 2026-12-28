"""Turns the legacy generator data (dumped from index.html by dump-legacy.mjs) into the compact file the new generator loads:
apps/web/public/generator.json. Run: node scripts/generator/dump-legacy.mjs && python3 scripts/generator/build-data.py"""
import json, os, sys
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gen/legacy.json'
d = json.load(open(src))
# names that stayed English in the first app, in Dutch like the library (migration 20261208160000)
RENAME = {"Decline sit-up": "Sit-up op een afwaartse bank", "Hyperextension": "Rugstrekken (hyperextension)", "Triceps press": "Tricepspress", "Iron cross stretch": "Iron cross-stretch", "Curtsey squat": "Curtsy squat", "Push-up plus": "Push-up plus (schouderbladen)", "Scapula push-up": "Scapula push-up (schouderbladen)", "Scapula dips": "Scapula dips (schouderbladen)"}
KEEP = ['n', 'c', 'm', 'f', 'e', 'h', 'q', 'x', 'lvl', 'mu', 'mu2', 'fo', 'g', 'mc', 'own']
def ex(e):
    o = {k: e[k] for k in KEEP if e.get(k) not in (None, '', [], 0)}
    o['n'] = RENAME.get(o['n'], o['n'])
    o.setdefault('m', []); o.setdefault('mu', [])
    return o
# exercises the first app did not have, so similar ones can stand in for each other (burpees, devil press, squat thrusts)
EXTRA = [
 {
  "n": "Devil press",
  "c": "tot",
  "m": [
   "db"
  ],
  "e": "Burpee, dan de dumbbells eerst naar de schouders",
  "h": "Zwaardere dumbbells",
  "q": "Borst tussen de dumbbells, dan in één zwaai uit de heupen boven het hoofd",
  "x": "kesrp",
  "mu": [
   "glutes",
   "shoulders"
  ],
  "fo": "pull",
  "g": "ukcp",
  "own": 1
 },
 {
  "n": "Squat thrusts",
  "c": "tot",
  "m": [],
  "e": "Voeten één voor één naar achter en terug",
  "h": "Met push-up (burpee)",
  "q": "Handen op de grond, voeten naar achter en terug, heupen laag",
  "x": "kesp",
  "mu": [
   "quads",
   "abs"
  ],
  "fo": "push",
  "g": "uc",
  "own": 1
 },
 {
  "n": "Sprawls",
  "c": "tot",
  "m": [],
  "e": "Op handen en knieën afzakken",
  "h": "Met sprong op het einde",
  "q": "Heupen naar de grond, meteen terug op de voeten",
  "x": "kesp",
  "mu": [
   "abs",
   "quads"
  ],
  "fo": "push",
  "g": "uc",
  "own": 1
 },
 {
  "n": "Man makers",
  "c": "tot",
  "m": [
   "db"
  ],
  "lvl": "gevorderd",
  "e": "Zonder push-up en zonder rij",
  "h": "Zwaardere dumbbells",
  "q": "Push-up, rij links en rechts, clean en boven het hoofd duwen",
  "x": "kesrp",
  "mu": [
   "shoulders",
   "back"
  ],
  "fo": "push",
  "g": "uk",
  "own": 1
 },
 {
  "n": "Dumbbell snatch",
  "c": "tot",
  "m": [
   "db"
  ],
  "e": "Lichtere dumbbell, eerst naar de schouder",
  "h": "Afwisselend links en rechts zonder pauze",
  "q": "Eén arm, kracht uit de heupen, in één beweging boven het hoofd",
  "x": "rs",
  "mu": [
   "shoulders",
   "glutes"
  ],
  "fo": "pull",
  "g": "kupo",
  "own": 1
 }
]
out = {
    'ex': [ex(e) for e in d['EX']] + EXTRA,
    'stretch': [ex(e) for e in d['CDX']],
    'warmup': [{k: w[k] for k in ('n', 'f', 'q', 'x', 'ph', 'z', 'm', 'duo') if w.get(k)} for w in d['WU2']],
    'games': [{k: g[k] for k in ('n', 'm', 'q', 'x') if g.get(k)} for g in d['GAMES2']],
    'cooldown': [{'n': c['n'], 'q': c['q']} for c in d['CD']],
    'machines': [m['k'] for m in d['MAT'] if m.get('mach')],   # one per station is enough
    'cardioMachines': [m['k'] for m in d['MAT'] if m.get('g') == 'cardio'],   # dosed in calories
}
p = os.path.join(os.path.dirname(__file__), '../../apps/web/public/generator.json')
# exercises the first app listed as 'no equipment' while they need a bar, a bench or a ball
MAT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'material_fixes.json')))
for e in out['ex']:
    if e['n'] in MAT: e['m'] = MAT[e['n']]
json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items()}, os.path.getsize(p), 'bytes')
