"""Puts English and French texts together from phrases.txt; sentences_*.txt (whole sentences) always win."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
P = {}
for l in open(os.path.join(HERE, 'phrases.txt')):
    l = l.rstrip('\n')
    if l and not l.startswith('#'):
        n, e, f = l.split('='); P[tuple(re.findall(r"[\w’'‘/%°-]+|[;,:]", n.lower()))] = (e, f)
MAXN = max(map(len, P))
def pre(s):
    s = s.strip().rstrip('.'); s = s[:1].lower() + s[1:]
    s = re.sub(r'\blaat ((?:(?! en |[;,]).)*?) ?\bzakken\b', r'daal \1', s)       # laat ... zakken
    s = re.sub(r'\btil ((?:(?! en |[;,]).)*?) op\b(?! (?:de|je|één|een))', r'til \1', s)          # til ... op
    s = re.sub(r'\btrek (je knieën|één knie|je armen) op\b', r'trek \1 omhoog', s)
    return re.sub(r'\s+', ' ', s)
def compose(s):
    """(english, french) or None with the first part that is not in the phrases."""
    w = re.findall(r"[\w’'‘/%°-]+|[;,:]", pre(s)); i = 0; en = []; fr = []
    while i < len(w):
        if w[i] in ';,:': en.append(w[i]); fr.append(w[i]); i += 1; continue
        for n in range(min(MAXN, len(w) - i), 0, -1):
            hit = P.get(tuple(x.lower() for x in w[i:i + n]))
            if hit: en.append(hit[0]); fr.append(hit[1]); i += n; break
        else: return None, ' '.join(w[i:i + 5])
    j = lambda a: re.sub(r'\s+([;,:])', r'\1', ' '.join(a))
    e = j(en); f = j(fr).replace(';', ' ;').replace(':', ' :')
    for a, b in ((' de les ', ' des '), (' de le ', ' du '), (' à les ', ' aux '), (' à le ', ' au '), (', and ', ' and '), (', et ', ' et ')): e = e.replace(a, b) if 'and' in a else e; f = f.replace(a, b)
    return (e[:1].upper() + e[1:], f[:1].upper() + f[1:]), None
