"""Short cue (`q`) for every generator exercise, taken from the Dutch steps in the exercise library.
Input: a JSON file {exercise name: [steps]}. Hand-written corrections: cues_fixes.json {name: cue}; these always win.
Run:  python3 cues.py steps.json [--write]   (without --write it only prints the result)"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
GEN = os.path.join(HERE, '../../apps/web/public/generator.json')
FIX = os.path.join(HERE, 'cues_fixes.json')
MAX = 125
ACTION = re.compile(r"^(duw|trek|buig|strek|zak|kom|breng|hef|til|draai|rol|spring|laat|zwaai|kruip|wandel|stap|loop|sprint|gooi|stoot|knijp|kantel|leun|fiets|skip|huppel|kruis|open|schuif|ren|beweeg|land|vang|roei|sla|tik|adem .* en (duw|trek|zak)|maak (cirkels|grote|kleine)|span|druk|reik|werp|sleep|til|scharnier|krul|klim|schop|veer|hou (je|dit|dat|de rek|die|deze) .*(sec|tel|vol|vast|recht|stil))\b", re.I)
# a start position or getting the weight in place, not the movement itself
SETUP = re.compile(r"(uit het rek|van het rek|in elke hand|neem de|stang vast|handvat(ten)? vast|naast je hoofd, alsof|handpalmen? (naar|van)|voeten op (schouder|heup)breedte|gestrekt (boven|voor) je(,|\.|$)|met gestrekte armen boven je|op schouderbreedte (boven|voor) je|een clean (naar|vooraan)|(kettlebells?|dumbbells?) naar je schouders?( \(clean\))?\.?$|tot er spanning|laat iemand|ontgrendel|net onder de nek|in een push-?uphouding erop|loodrecht naar beneden hangen|recht naar beneden hangen|strek (beide|je) armen (recht )?(voor|zodat|langs|boven je borst)|kantel voorover|^breng je (gewicht|voeten)|laat (hem|haar|de \w+) los|beginpositie\.?$)", re.I)
RETURN = re.compile(r"^(laat|duw .*terug|kom .*terug|keer|zak .*terug|strek .*terug|trek .*terug|breng .*terug|rol .*terug|draai .*terug|knijp|land)", re.I)

def sentences(steps):
    out = []
    for st in steps:
        st = re.sub(r'\s+', ' ', st).strip()
        for x in re.split(r'(?<=[.!?])\s+(?=[A-ZÉ‘])', st):
            x = re.sub(r"^(Adem (in|uit)( en|,)|Terwijl je (in|uit)ademt,?) ", '', x)
            x = re.sub(r",? terwijl je (in|uit)ademt|,? (en )?adem (daarbij )?(in|uit)(?=[.;,]|$)", '', x, flags=re.I).strip(' .;')
            if x and not re.match(r"^(adem|pauzeer|herhaal|wissel|doe |werk |dit is|deze|met deze)\b", x, re.I): out.append(x[0].upper() + x[1:])
    return out

def score(x):
    n = 0
    if ACTION.match(x): n += 3
    if re.search(r"\b(tot|omhoog|explosief|zo ver|zo hoog|zo diep)\b", x): n += 1
    if SETUP.search(x): n -= 4
    if RETURN.match(x): n -= 1.5
    if re.search(r"\bterug\b", x): n -= .5
    if len(x) > MAX: n -= 5
    if len(x) < 22: n -= 1
    return n

def cue(steps):
    """The sentence with the movement, and the way back when it fits. Also how sure we are."""
    ss = sentences(steps)
    if not ss: return '', -9
    i = max(range(len(ss)), key=lambda k: (score(ss[k]), -k))
    q, sc = ss[i], score(ss[i])
    for x in ss[i + 1:i + 3]:
        if ACTION.match(x) and not SETUP.search(x) and len(q) + 2 + len(x) <= MAX: q += '. ' + x; break
    return re.sub(r"\s+(en|,)$", '', q), sc

# Movements everybody knows, where the steps in the library start with a long set-up: first match wins.
FAMILY = [(re.compile(a, re.I), q) for a, q in json.load(open(os.path.join(HERE, 'cues_families.json')))] if os.path.exists(os.path.join(HERE, 'cues_families.json')) else []

def main():
    steps = {k.strip().lower(): v for k, v in json.load(open(sys.argv[1])).items()}
    fixes = json.load(open(FIX)) if os.path.exists(FIX) else {}
    d = json.load(open(GEN))
    done, missing = 0, []
    for e in d['ex'] + d['stretch']:
        if e.get('own') and e['n'] not in fixes: continue   # hand-picked exercises only take a hand-written cue
        q, sc = cue(steps.get(e['n'].strip().lower()) or [])
        how = 'steps'
        if e['n'] in fixes: q, how = fixes[e['n']], 'fix'
        elif sc < 3:
            fam = next((c for r, c in FAMILY if r.search(e['n'])), None)
            if fam: q, how = fam, 'family'
            else: how = 'LOW'
        # the sentence stands on its own here, so "hem" and "ze" need their noun
        for pat, noun in ((r'^(Duw|Trek|Til|Zwaai|Stoot|Druk) hem\b', 'het gewicht'), (r'^(Duw|Trek|Til|Zwaai|Stoot|Druk) ze\b', 'de gewichten')):
            q = re.sub(pat, lambda m: f'{m.group(1)} {noun}', q)
        if not q: missing.append(e['n']); continue
        e['q'] = q; done += 1
        if '--write' not in sys.argv: print(f"{how}\t{e['n']} | {q}")
    print(f'{done} cues, {len(missing)} without steps: {missing[:20]}', file=sys.stderr)
    if '--write' in sys.argv: json.dump(d, open(GEN, 'w'), ensure_ascii=False, separators=(',', ':'))
main()
