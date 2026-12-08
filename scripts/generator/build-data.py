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
out = {
    'ex': [ex(e) for e in d['EX']],
    'stretch': [ex(e) for e in d['CDX']],
    'warmup': [{k: w[k] for k in ('n', 'f', 'q', 'x', 'ph', 'z', 'm', 'duo') if w.get(k)} for w in d['WU2']],
    'games': [{k: g[k] for k in ('n', 'm', 'q', 'x') if g.get(k)} for g in d['GAMES2']],
    'cooldown': [{'n': c['n'], 'q': c['q']} for c in d['CD']],
    'machines': [m['k'] for m in d['MAT'] if m.get('mach')],   # one per station is enough
    'cardioMachines': [m['k'] for m in d['MAT'] if m.get('g') == 'cardio'],   # dosed in calories
}
p = os.path.join(os.path.dirname(__file__), '../../apps/web/public/generator.json')
json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items()}, os.path.getsize(p), 'bytes')
