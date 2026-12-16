"""Rebuilds the strength-related catalogue programs in phases of four weeks (OPT model, personal trainer course,
chapter 5 Trainingsopbouw), and makes every program 4, 8 or 12 weeks long.

Input: the backup JSON of the programs (supabase/seed/backup_phases_2026-12-16.json).
Output: SQL that only UPDATEs existing rows and INSERTs the extra weeks: nothing is deleted.

What changes per exercise (strength workouts only; tests, warm-up, cool-down, cardio, distances and holds stay):
  phase 1 stabilisation      12-15 reps, 2-3 sets, tempo 4/2/1, rest 60 s,  RPE 6
  phase 2 strength endurance  8-12 reps, 3-4 sets, tempo 2/0/2, rest 60 s,  RPE 7
  phase 3 hypertrophy         8-10 reps, 3-5 sets, tempo 2/0/2, rest 60 s,  RPE 7.5
  phase 4 maximal strength     3-5 reps, 4-5 sets, tempo X/X/X, rest 180 s, RPE 8   (main lifts only; others 6-8 or 8-10, max 3 sets)
  phase 5 power                3-5 reps heavy + 8-10 explosive, tempo X/X/X, rest 90 s
Week 1-3 of a block build up (a set more, RPE up); week 4 is lighter when another block follows.
"""
import json, re, sys, uuid

SRC = sys.argv[1] if len(sys.argv) > 1 else 'supabase/seed/backup_phases_2026-12-16.json'
P = json.load(open(SRC))

# ---- which phases, per program -------------------------------------------------------------------------------
def length(old):  # 4, 8 or 12 weeks, never shorter than now
    return 4 if old <= 4 else 8 if old <= 8 else 12

def sequence(p, n):
    g, lvl, t = p['goal'], p['level'] or 1, p['title']
    blocks = n // 4
    if g == 'core_mobility': seq = [1, 2, 2]
    elif g == 'fat_loss': seq = [1, 2, 2] if lvl <= 2 else [2, 2, 3]
    elif g == 'muscle': seq = [1, 2, 3] if lvl <= 2 else [2, 3, 3]
    elif g == 'strength': seq = [1, 2, 2] if lvl <= 2 else [1, 2, 4] if lvl == 3 else [2, 3, 4]
    elif g == 'team_sport':
        if t.startswith('In-season'): seq = [5, 5, 5]
        elif t.startswith('Pre-season'): seq = [2, 5] if lvl <= 2 else [4, 5]
        else: seq = [1, 2] if lvl <= 2 else [2, 4]
    elif g == 'speed': seq = [2, 5] if lvl <= 2 else [4, 5]
    else: seq = [2, 5]  # Boksen + kracht
    seq = (seq + [seq[-1]] * 3)[:blocks] if blocks > len(seq) else seq[:blocks]
    return seq

# ---- what kind of exercise -------------------------------------------------------------------------------------
SKIP = re.compile(r'^(test|opwarming|dynamische opwarming|inlopen|uitlopen|cooldown|cool-down|stretchen)|cat-camel|hip hinge met stok|turkish get-up', re.I)
OWN_REPS = re.compile(r'pull-?ups|chin-?ups|\bdips\b|pistol|archer|nordic|pike push-up|muur-push-ups', re.I)  # body-weight: reps the client can do
EXPLOSIVE = re.compile(r'jump|sprong|bound|pogo|slam|worp|clean|swing|speed (squat|bench)|high pull|skater|depth|hordensprong', re.I)
CORE = re.compile(r'pallof|dead bug|knee raise|bird dog|ab wheel|superman|mcgill|crunch|back extension|side plank|plank shoulder|russian', re.I)
SMALL = re.compile(r'face pull|lateral raise|triceps|leg curl|calf|hammer|curl|rear delt|fly|leg extension|kickback|abductor|donkey|fire hydrant|clamshell|shrug|straight-arm|tibialis|glute bridge', re.I)

# the main lifts: in phase 4 and 5 only these go heavy (course: 1-3 strength exercises); the rest stays 6-8
MAIN = re.compile(r'back squat|front squat|deadlift|bench press|overhead press|push press|barbell row|hip thrust|trap bar|sumo|pause squat|pull-ups met gewicht', re.I)
NOT_MAIN = re.compile(r'roemeense|romanian|op één been|dumbbell|jump', re.I)

def kind(name):
    if SKIP.search(name): return None
    if EXPLOSIVE.search(name): return 'explosive'
    if CORE.search(name): return 'core'
    if SMALL.search(name): return 'small'
    return 'big'

#                      reps by kind                                                  sets per block week   tempo big/small   rest big/small/core/explosive  rpe   %1RM
RULES = {
    1: dict(big=(12, 15), small=(12, 15), core=(12, 20), explosive=(5, 8),  sets=[2, 2, 3, 2], tempo=('4/2/1', '4/2/1', '4/2/1', None), rest=(60, 60, 45, 60),   rpe=6,   pct=60),
    2: dict(big=(8, 12),  small=(10, 12), core=(8, 12),  explosive=(8, 10), sets=[3, 3, 4, 2], tempo=('2/0/2', '2/0/2', '2/0/2', None), rest=(60, 60, 45, 60),   rpe=7,   pct=72),
    3: dict(big=(8, 10),  small=(10, 12), core=(8, 12),  explosive=(8, 10), sets=[3, 4, 4, 3], tempo=('2/0/2', '2/0/2', '2/0/2', None), rest=(60, 60, 45, 60),   rpe=7.5, pct=78),
    4: dict(big=(3, 5),   small=(8, 10),  core=(8, 12),  explosive=(5, 8),  sets=[4, 5, 5, 3], tempo=('X/X/X', '2/0/2', '2/0/2', 'X/X/X'), rest=(180, 90, 45, 90), rpe=8, pct=87),
    5: dict(big=(3, 5),   small=(8, 10),  core=(8, 12),  explosive=(8, 10), sets=[3, 4, 4, 3], tempo=('X/X/X', '2/0/2', 'X/X/X', 'X/X/X'), rest=(90, 60, 45, 90), rpe=8, pct=85),
}
KI = {'big': 0, 'small': 1, 'core': 2, 'explosive': 3}

def clean_notes(n):
    """Numbers of reps in a note would contradict the new target: keep "per kant" without the number."""
    n = n or ''
    n = re.sub(r'\b\d+(\s*[-–à]\s*\d+)?\s+per\s+(kant|been|arm|richting)', r'per \2', n)
    n = re.sub(r'(^|\.\s+)per (kant|been|arm|richting)', lambda m: m.group(1) + 'Per ' + m.group(2), n)
    n = re.sub(r'\s*Laat \d( à \d)? herhaling(en)? in reserve[^.]*\.', '', n).strip()
    return n

def item_target(it, phase, bw, last, wkind):
    """New fields for one exercise in `phase`, block week `bw` (0-3); None when the exercise stays as it is."""
    if wkind != 'strength' or it['reps_min'] is None or it['distance_m'] is not None: return None
    k = kind(it['exercise_name'])
    if not k: return None
    r = RULES[phase]
    deload = bw == 3 and not last
    sets = r['sets'][2 if (bw == 3 and last) else bw]
    if k == 'core': sets = min(sets, 3)
    if phase == 5 and k == 'big': sets = min(sets, 4)
    lo, hi = r[k]
    rest, tempo = r['rest'][KI[k]], r['tempo'][KI[k]]
    if phase >= 4 and k == 'big' and (not MAIN.search(it['exercise_name']) or NOT_MAIN.search(it['exercise_name'])): lo, hi, sets, rest, tempo = 6, 8, min(sets, 3), 90, '2/0/2'
    if phase >= 4 and k == 'small': sets = min(sets, 3)
    if OWN_REPS.search(it['exercise_name']): lo, hi = it['reps_min'], it['reps_max'] or it['reps_min']
    rpe = r['rpe'] + (0, 0.5, 1, -1.5)[bw] if not (bw == 3 and last) else r['rpe'] + 1
    if k in ('core', 'explosive'): rpe = None
    if k == 'small' and rpe: rpe = min(rpe, 8)   # effort reads by quality here, not by reps in reserve
    out = dict(sets=sets, reps_min=lo, reps_max=hi, rest_s=rest, tempo=tempo,
               rpe=None if rpe is None else min(9, rpe), notes=clean_notes(it['notes']))
    if deload and out['rpe']: out['rpe'] = max(5, out['rpe'])
    if it['load_pct_1rm'] is not None: out['load_pct_1rm'] = (r['pct'] - (10 if deload else 0)) if k != 'explosive' else 35
    return out

# ---- build --------------------------------------------------------------------------------------------------------
PH_NL = {1: 'stabilisatie', 2: 'kracht-uithouding', 3: 'hypertrofie', 4: 'maximale kracht', 5: 'explosieve kracht'}

def describe(seq):
    parts = []
    for i, ph in enumerate(seq):
        same_before = i and seq[i - 1] == ph
        parts.append(f"week {i * 4 + 1}–{i * 4 + 4} fase {ph} ({PH_NL[ph]}{', zwaarder' if same_before else ''})")
    return 'Opbouw in fases (OPT-model): ' + ', '.join(parts) + '. Elke fase duurt 4 weken; de laatste week van een fase is lichter als er nog een fase volgt.'

def q(v):
    if v is None: return 'null'
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"

upd_items, upd_workouts, new_workouts, new_items, upd_plans, report = [], [], [], [], [], []
for p in P:
    ws = p['workouts'] or []
    old = max(w['week'] or 0 for w in ws)
    n = length(old)
    seq = sequence(p, n)
    phase_of = lambda wk: seq[(wk - 1) // 4]
    changed = 0
    # existing weeks
    for w in ws:
        wk = w['week']
        if not wk: continue
        ph, bw = phase_of(wk), (wk - 1) % 4
        last = (wk - 1) // 4 == len(seq) - 1
        upd_workouts.append((w['id'], ph))
        for it in w['items'] or []:
            t = item_target(it, ph, bw, last, w['kind'])
            if t: upd_items.append((it['id'], t)); changed += 1
    # extra weeks: a copy of the week four weeks earlier, with the targets of their own phase
    for wk in range(old + 1, n + 1):
        src = wk - 4
        while src > old: src -= 4
        ph, bw = phase_of(wk), (wk - 1) % 4
        last = (wk - 1) // 4 == len(seq) - 1
        for w in [x for x in ws if x['week'] == src]:
            nid = str(uuid.uuid4())
            new_workouts.append(dict(id=nid, owner_id=w['owner_id'], company_id=w['company_id'], plan_id=p['id'], week=wk, day=w['day'], position=w['position'],
                                     title=w['title'], kind=w['kind'], notes=w['notes'] or '', est_minutes=w['est_minutes'], phase=ph))
            for it in w['items'] or []:
                t = item_target(it, ph, bw, last, w['kind']) or {}
                row = {k: it[k] for k in ('position', 'exercise_id', 'exercise_name', 'group_label', 'sets', 'reps_min', 'reps_max', 'load_kg', 'load_pct_1rm', 'rpe', 'rest_s', 'duration_s', 'distance_m', 'pace_s_per_km', 'notes')}
                row['tempo'] = None
                row.update(t); row['plan_workout_id'] = nid
                new_items.append(row)
    if not changed:   # no strength exercises to build up: only the length, no phases
        upd_workouts[:] = [x for x in upd_workouts if x[0] not in {w['id'] for w in ws}]
        for w in new_workouts:
            if w['plan_id'] == p['id']: w['phase'] = None
    desc = p['description'] or ''
    desc = re.sub(rf'\b{old} weken\b', f'{n} weken', desc)
    desc = re.sub(r'\s*Opbouw in fases \(OPT-model\):.*$', '', desc, flags=re.S).rstrip()
    if changed:   # sentences about the old build-up no longer hold
        for pat in [r'Week \d+ en \d+ zijn lichter\.', r'Elke 4de week is lichter\.', r'De hoofdoefeningen (worden|gaan)[^.]*\.',
                    r'Meer herhalingen \(8 tot 15\)[^.]*\.', r'De eerste ronde van de week is zwaarder[^.]*\.', r'Zware dagen en lichte dagen wisselen elkaar af\.']:
            desc = re.sub(r'\s*' + pat, '', desc)
        desc = re.sub(r'\s*Week (\d+) tot (\d+):[^.]*\.', lambda m: m.group(0) if (int(m.group(1)) - 1) % 4 == 0 and int(m.group(2)) % 4 == 0 else '', desc)
        desc = (desc.strip() + '\n\n' if desc.strip() else '') + describe(seq)
    upd_plans.append((p['id'], n, desc))
    report.append((p['title'], old, n, seq, changed))

out = ['-- Generated by supabase/seed/phases_rework.py from backup_phases_2026-12-16.json. Updates and inserts only.', 'begin;']
for pid, n, desc in upd_plans:
    out.append(f"update public.plans set duration_weeks = {n}, description = {q(desc)} where id = {q(pid)};")
out.append('update public.plan_workouts w set phase = v.phase from (values ' + ', '.join(f"({q(i)}::uuid, {ph})" for i, ph in upd_workouts) + ') v(id, phase) where w.id = v.id;')
for i in range(0, len(upd_items), 800):
    chunk = upd_items[i:i + 800]
    vals = ', '.join(f"({q(iid)}::uuid, {t['sets']}, {t['reps_min']}, {t['reps_max']}, {q(t['rpe'])}::numeric, {t['rest_s']}, {q(t['tempo'])}::text, {q(t['notes'])}::text, {q(t.get('load_pct_1rm'))}::numeric, {'true' if 'load_pct_1rm' in t else 'false'})" for iid, t in chunk)
    out.append('update public.plan_items i set sets = v.sets, reps_min = v.rmin, reps_max = v.rmax, rpe = v.rpe, rest_s = v.rest, tempo = v.tempo, notes = v.notes, '
               'load_pct_1rm = case when v.has_pct then v.pct else i.load_pct_1rm end from (values ' + vals + ') v(id, sets, rmin, rmax, rpe, rest, tempo, notes, pct, has_pct) where i.id = v.id;')
for w in new_workouts:
    out.append("insert into public.plan_workouts (id, owner_id, company_id, plan_id, week, day, position, title, kind, notes, est_minutes, phase) values ("
               + ', '.join([q(w['id']), q(w['owner_id']), q(w['company_id']), q(w['plan_id']), q(w['week']), q(w['day']), q(w['position']), q(w['title']), q(w['kind']) + '::public.workout_kind', q(w['notes']), q(w['est_minutes']), q(w['phase'])]) + ');')
cols = ['plan_workout_id', 'position', 'exercise_id', 'exercise_name', 'group_label', 'sets', 'reps_min', 'reps_max', 'load_kg', 'load_pct_1rm', 'rpe', 'rest_s', 'duration_s', 'distance_m', 'pace_s_per_km', 'notes', 'tempo']
for i in range(0, len(new_items), 400):
    out.append(f"insert into public.plan_items ({', '.join(cols)}) values " + ', '.join('(' + ', '.join(q(r[c]) for c in cols) + ')' for r in new_items[i:i + 400]) + ';')
out.append('commit;')
open('supabase/seed/phases_rework.sql', 'w').write('\n'.join(out) + '\n')
for r in report: print(f"{r[0]}: {r[1]} → {r[2]} weken, fases {r[3]}, {r[4]} oefeningen aangepast")
print('workouts', len(upd_workouts), 'items', len(upd_items), 'new workouts', len(new_workouts), 'new items', len(new_items))
