"""Writes apps/web/public/exercises-en.json and exercises-fr.json: names (n) and sentences of the explanations (s).
Sources: names.json, sentences.json (hand-translated, Dutch sentence -> [en, fr]) and phrases.txt (the regular ones, put together).
Run after a change in generator.json; it stops when a sentence or name has no translation."""
import json, os, re, sys
from compose import compose
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, '../../../apps/web/public')
g = json.load(open(os.path.join(PUB, 'generator.json')))
T = json.load(open(os.path.join(HERE, 'sentences.json'))); N = json.load(open(os.path.join(HERE, 'names.json')))
split = lambda t: [x.strip().rstrip('.') for x in re.split(r'(?<=[.!?])\s+(?=[A-ZÉ‘0-9])', re.sub(r'\s+', ' ', t)) if x.strip()]
# the same split as sentences() in packages/core/src/exercise-text.ts
S = set(); T = {k.rstrip('.'): v for k, v in T.items()}
for k in ('ex', 'stretch', 'warmup', 'games', 'cooldown'):
    for e in g[k]:
        for f in ('q', 'e', 'h'):
            if e.get(f): S.update([e[f].rstrip('.')] if e[f].rstrip('.') in T else split(e[f]))   # games are translated as a whole
out = {'en': {'n': {}, 's': {}}, 'fr': {'n': {}, 's': {}}}; miss = []
for s in sorted(S):
    r = T.get(s) or compose(s)[0]
    if not r:
        miss.append(s); continue
    for i, l in enumerate(('en', 'fr')): out[l]['s'][s] = r[i].rstrip('.')
for k in ('ex', 'stretch', 'warmup', 'games', 'cooldown'):
    miss += [e['n'] for e in g[k] if e['n'] not in N]
for n, v in N.items():
    for l in ('en', 'fr'):
        if v[l] != n: out[l]['n'][n] = v[l]
        else: out[l].setdefault('same', []).append(n)
for l in open(os.path.join(HERE, 'session.txt')):   # Hyrox, boxing, classes, warnings, materials
    nl, *r = l.rstrip('\n').split('=')
    for i, x in enumerate(('en', 'fr')): out[x]['s'][nl.rstrip('.')] = r[i]
if miss: sys.exit(f'{len(miss)} without a translation: {miss[:40]}')
# the full steps of the library (step_list.json: their Dutch sentences), a file of their own because it only loads when somebody opens an exercise
P = json.load(open(os.path.join(HERE, 'steps.json'))); steps = {'en': {}, 'fr': {}}
for s in json.load(open(os.path.join(HERE, 'step_list.json'))):
    r = P.get(s) or T.get(s) or compose(s)[0]
    if not r: miss.append(s); continue
    for i, l in enumerate(('en', 'fr')): steps[l][s] = r[i].rstrip('.')
for d in (steps['fr'], out['fr']['s']):   # feminine in French
    for k in d: d[k] = re.sub(r'\b([Uu])n kettlebell\b', r'\1ne kettlebell', d[k])
if miss: sys.exit(f'{len(miss)} steps without a translation: {miss[:40]}')
# later.json: translations that were added or corrected straight in the finished files; they win, so running this never loses them
for l, d in json.load(open(os.path.join(HERE, 'later.json'))).items():
    out[l]['n'].update(d['n']); out[l]['s'].update(d['s']); steps[l].update(d['steps'])
    out[l]['same'] = sorted({*out[l].get('same', []), *d['same']} - set(out[l]['n']))
for l in ('en', 'fr'): json.dump(steps[l], open(os.path.join(PUB, f'steps-{l}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for l in ('en', 'fr'): json.dump(out[l], open(os.path.join(PUB, f'exercises-{l}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({l: (len(out[l]['n']), len(out[l]['s'])) for l in out})
# the descriptions of the programs (programs.json: Dutch sentence -> [en, fr]), loaded where a description is shown or searched
D = json.load(open(os.path.join(HERE, 'programs.json')))
for i, l in enumerate(('en', 'fr')): json.dump({k: v[i] for k, v in D.items()}, open(os.path.join(PUB, f'programs-{l}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
