# Boxing (boxfit) for the catalogue: exercises for the library and ready-made programs. Writes
# supabase/seed/exercises_boxing.sql and supabase/seed/programs_boxing.sql. Run again after changing the lists.
import json
OWNER = '956d1b48-5544-4e86-8602-9c85cc2de5b5'   # the platform's catalogue owner (same as the other public programs)
q = lambda s: "'" + str(s).replace("'", "''") + "'"
J = lambda o: q(json.dumps(o, ensure_ascii=False)) + '::jsonb'
A = lambda l: "array[" + ", ".join(q(x) for x in l) + "]::text[]" if l else "'{}'::text[]"

# slug, name, category, modality, equipment, primary, secondary, unilateral, steps (nl)
EX = [
 ('boxing-stance', 'Boxing stance', 'full_body', 'conditioning', [], ['calves'], ['quads', 'abs'], False, ['Rechtshandig: linkervoet voor, rechtervoet een halve stap naar achter en opzij, op schouderbreedte.', 'Knieën licht gebogen, gewicht op de voorvoeten, verdeeld over beide benen.', 'Handen hoog naast je kin, ellebogen tegen je ribben, kin laag.']),
 ('boxing-footwork', 'Boxing footwork', 'cardio', 'cardio', [], ['calves'], ['quads', 'cardio'], False, ['Sta in je stance. Stap vooruit met de voorste voet en schuif de achterste mee.', 'Achteruit: eerst de achterste voet, dan de voorste. Opzij: de voet aan die kant eerst.', 'Kleine pasjes, voeten kruisen nooit, handen blijven hoog.']),
 ('jab', 'Jab', 'upper', 'conditioning', ['bokshand'], ['shoulders'], ['triceps', 'chest'], True, ['Vanuit je stance stoot je de voorste hand recht vooruit op kinhoogte.', 'Draai je vuist op het einde zodat je knokkels plat raken. Strek niet helemaal.', 'Trek de hand meteen terug naar je kin. De andere hand blijft aan je gezicht.']),
 ('cross', 'Cross', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'chest'], ['triceps', 'obliques'], True, ['Stoot de achterste hand recht vooruit, langs dezelfde lijn als de jab.', 'Draai op de bal van je achterste voet en draai je heup en schouder mee.', 'Hand meteen terug naar de kin, kin laag achter de schouder.']),
 ('lead-hook', 'Lead hook', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'obliques'], ['chest', 'biceps'], True, ['Breng de voorste arm in een hoek van 90 graden, elleboog op schouderhoogte.', 'Draai op de voorste voet en draai je romp: de vuist zwaait horizontaal naar binnen.', 'Kort en compact, niet uithalen. Hand terug naar je gezicht.']),
 ('rear-hook', 'Rear hook', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'obliques'], ['chest'], True, ['Zelfde beweging als de voorste hoek, met de achterste hand.', 'De draai komt uit de achterste voet en de heup.', 'Voorste hand blijft hoog aan je gezicht.']),
 ('lead-uppercut', 'Lead uppercut', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'biceps'], ['quads', 'obliques'], True, ['Zak licht door de knieën, voorste hand iets lager, handpalm naar je toe.', 'Duw je af met de benen en stoot de vuist kort omhoog naar kinhoogte.', 'Niet ver uithalen: de kracht komt uit je benen en heup.']),
 ('rear-uppercut', 'Rear uppercut', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'biceps'], ['quads', 'obliques'], True, ['Zak licht door de knieën, achterste hand iets lager, handpalm naar je toe.', 'Draai op de achterste voet en stoot de vuist kort omhoog.', 'Voorste hand blijft aan je gezicht.']),
 ('jab-cross', 'Jab-cross (1-2)', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'chest'], ['triceps', 'obliques'], False, ['Jab met de voorste hand, meteen gevolgd door een cross met de achterste.', 'Elke hand gaat terug naar je kin voor de volgende vertrekt.', 'Adem uit bij elke stoot.']),
 ('jab-cross-hook', 'Jab-cross-hook (1-2-3)', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'obliques'], ['chest', 'triceps'], False, ['Jab, cross en dan een voorste hoek.', 'Na de cross staat je gewicht naar voren: gebruik dat om in de hoek te draaien.', 'Na de combinatie meteen terug in je stance.']),
 ('jab-cross-hook-cross', 'Jab-cross-hook-cross (1-2-3-2)', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'obliques'], ['chest', 'triceps'], False, ['Jab, cross, voorste hoek en nog een cross.', 'Draai vloeiend van de ene stoot in de andere, voeten blijven onder je.', 'Rustig beginnen, pas sneller als de techniek zit.']),
 ('uppercut-combo', 'Uppercut combination (5-6-2)', 'upper', 'conditioning', ['bokshand'], ['shoulders', 'biceps'], ['quads', 'obliques'], False, ['Voorste uppercut, achterste uppercut, dan een cross.', 'Blijf iets door de knieën bij de uppercuts, kom omhoog voor de cross.', 'Hou je handen kort bij je lichaam.']),
 ('body-jab', 'Jab to the body', 'full_body', 'conditioning', ['bokshand'], ['shoulders', 'quads'], ['abs'], False, ['Zak door je knieën tot je vuist op buikhoogte uitkomt. Buig niet voorover.', 'Stoot de jab recht vooruit naar het lichaam.', 'Kom terug omhoog in je stance, andere hand aan je gezicht.']),
 ('slip', 'Slip', 'full_body', 'conditioning', [], ['obliques', 'quads'], ['calves'], False, ['Draai je romp licht en breng je hoofd net naast de denkbeeldige stoot, links of rechts.', 'Buig door je knieën, niet vanuit de rug. Ogen blijven naar voren.', 'Kom meteen terug in je stance, klaar om terug te stoten.']),
 ('roll', 'Roll (duck under)', 'full_body', 'conditioning', [], ['quads', 'glutes'], ['obliques'], False, ['Buig door je knieën en beweeg je hoofd in een U-vorm onder een denkbeeldige hoek door.', 'Rug recht, handen hoog, ogen naar voren.', 'Kom aan de andere kant omhoog en stoot terug.']),
 ('shadowboxing', 'Shadowboxing', 'cardio', 'cardio', [], ['shoulders', 'cardio'], ['calves', 'obliques'], False, ['Boks in de lucht: stoten, ontwijken en bewegen zonder tegenstander.', 'Strek je armen niet volledig, zo spaar je je ellebogen.', 'Wissel combinaties van 2 tot 4 stoten af met voetenwerk.']),
 ('heavy-bag-rounds', 'Heavy bag rounds', 'full_body', 'conditioning', ['bokszak', 'bokshand'], ['shoulders', 'chest'], ['obliques', 'cardio', 'triceps'], False, ['Sta op een armlengte van de zak in je stance.', 'Stoot combinaties en beweeg rond de zak; duw de zak niet weg maar raak hem kort.', 'Werk in rondes (2 à 3 minuten) met een minuut rust.']),
 ('pad-work', 'Pad work (focus mitts)', 'full_body', 'conditioning', ['pads', 'bokshand'], ['shoulders', 'chest'], ['obliques', 'cardio'], False, ['De houder draagt de pads en zegt of toont de combinatie; de bokser draagt handschoenen.', 'De houder geeft licht tegendruk en houdt de pads op de juiste hoogte, nooit naar het gezicht van de bokser.', 'Wissel na elke ronde van rol. Geen sparren: er wordt nooit naar de houder gestoten.']),
 ('jump-rope', 'Jump rope', 'cardio', 'cardio', ['touw'], ['calves', 'cardio'], ['shoulders'], False, ['Ellebogen dicht bij je lichaam, draai het touw vanuit je polsen.', 'Spring laag op je voorvoeten, net hoog genoeg voor het touw.', 'Afwisselen: twee voeten, om beurten, boksershuppel.']),
 ('sprawl', 'Sprawl', 'full_body', 'cardio', [], ['quads', 'abs'], ['chest', 'shoulders'], False, ['Vanuit je stance: handen op de grond en benen snel naar achter, heupen laag naar de grond.', 'Meteen terug met de voeten naar voren en omhoog in je stance.', 'Rug recht, niet doorzakken in de onderrug.']),
 ('plank-punches', 'Plank punches', 'core', 'conditioning', [], ['abs', 'shoulders'], ['obliques'], True, ['Hoge plank, voeten iets breder dan je heupen.', 'Stoot om beurten een hand recht vooruit, zonder je heupen te laten draaien.', 'Buik aangespannen, rustig ademen.']),
 ('standing-twist-punches', 'Standing twist punches', 'core', 'conditioning', [], ['obliques', 'shoulders'], ['abs'], False, ['Sta met de voeten op schouderbreedte, knieën licht gebogen.', 'Stoot om beurten schuin over je lichaam en draai vanuit je romp en voeten.', 'Snel en licht, handen terug naar je gezicht.']),
 ('bob-and-weave-squat', 'Bob and weave squats', 'lower', 'conditioning', [], ['quads', 'glutes'], ['obliques'], False, ['Sta in je stance, handen hoog.', 'Zak door de knieën en beweeg in een U-vorm naar links, kom omhoog; dan naar rechts.', 'Rug recht, ogen naar voren.']),
 ('speed-punches', 'Speed punches', 'upper', 'cardio', [], ['shoulders', 'cardio'], ['triceps'], False, ['Sta in je stance en stoot snelle, korte rechte stoten om beurten.', 'Licht en snel, niet volledig strekken.', 'Hou het tempo een vaste tijd vol, dan rust.']),
 ('medicine-ball-rotational-throw', 'Rotational medicine ball throw', 'core', 'conditioning', ['mb'], ['obliques', 'abs'], ['shoulders', 'glutes'], True, ['Sta zijwaarts naast een muur met een medicijnbal op heuphoogte.', 'Draai van je achterste voet en heup en gooi de bal krachtig tegen de muur.', 'Vang en herhaal; daarna de andere kant. De draai uit je benen is dezelfde als bij een hoek.']),
]

# programs: (title, description, level, sessions per week, weeks, sessions [(title, minutes, items[(name, sets, seconds, rest, notes)])])
def rounds(n, sec, rest, name, note): return (name, n, sec, rest, note)
WARM = ('Opwarming 10 min', None, 600, None, 'Springtouw of huppen, armcirkels, stance en voetenwerk, licht schaduwboksen.')
COOL = ('Cooldown 8 min', None, 480, None, 'Rustig uitbewegen, dan borst, schouders, heupen en kuiten stretchen.')
SAFE = 'Boksfit zonder sparren: stoot alleen op pads, een bokszak of in de lucht, nooit op elkaar.'
def beginner_week(w):
    r = 2 if w <= 2 else 3; sec = 120; light = w == 4
    rr = 2 if light else r
    a = [WARM, ('Boxing stance', None, 120, None, 'Stance en handen hoog, in de spiegel controleren.'),
         rounds(rr, sec, 60, 'Shadowboxing', '1-2 en bewegen. Strek je armen niet volledig.'),
         rounds(rr + 1, sec, 60, 'Heavy bag rounds', 'Jab-cross (1-2) en dubbele jab. Of op de pads met een partner.'),
         ('Sprawl', 3, 30, 30, '30 s werken, 30 s rust.'), ('Plank punches', 3, 30, 30, 'Heupen stil.'),
         rounds(rr, sec, 60, 'Jab-cross-hook (1-2-3)', 'Op de zak of de pads.'), ('Jump rope', 3, 60, 30, 'Of ter plaatse huppen.'), COOL]
    b = [WARM, ('Boxing footwork', None, 180, None, 'Vooruit, achteruit, opzij; voeten nooit kruisen.'),
         rounds(rr + 1, sec, 60, 'Pad work (focus mitts)', 'Partner houdt de pads: 1-2, 1-1-2, 1-2-3. Wissel elke ronde.'),
         ('Bob and weave squats', 3, 40, 20, 'Rustig, rug recht.'), ('Standing twist punches', 3, 40, 20, ''),
         rounds(rr, sec, 60, 'Heavy bag rounds', 'Combinaties naar keuze, 2 tot 3 stoten.'), ('Speed punches', 4, 20, 40, 'Zo snel als je kan, 20 s.'), COOL]
    return [('Boksfit A: techniek', 60, a), ('Boksfit B: pads en conditie', 60, b)]
def cond_week(w):
    light = w in (4, 8); n = 3 if light else 4 + (w > 4)
    sec = 150 if w <= 4 else 180
    a = [WARM, rounds(n, sec, 60, 'Heavy bag rounds', 'Ronde 1–2: rechte stoten; ronde 3+: met hoeken en uppercuts.'),
         ('Sprawl', 4, 30, 15, ''), ('Plank punches', 4, 30, 15, ''), ('Jump rope', 4, 60, 30, ''),
         rounds(2, sec, 60, 'Speed punches', '30 s snel, 30 s rustig, de hele ronde.'), COOL]
    b = [WARM, rounds(n, sec, 60, 'Pad work (focus mitts)', 'Combinaties die de houder roept; wissel elke ronde.'),
         ('Bob and weave squats', 4, 40, 20, ''), ('Rotational medicine ball throw', 3, 30, 30, 'Per kant. Zonder bal: standing twist punches.'),
         rounds(2, sec, 60, 'Shadowboxing', 'Met ontwijken (slip) na elke combinatie.'), COOL]
    c = [WARM, rounds(n + 1, 120, 45, 'Heavy bag rounds', 'Power-rondes: 10 s alles, 10 s rustig.'),
         ('Burpees', 4, 30, 30, ''), ('Standing twist punches', 4, 30, 15, ''), ('Jump rope', 3, 90, 30, 'Boksershuppel.'), COOL]
    return [('Boksconditie A: bokszak', 60, a), ('Boksconditie B: pads', 60, b), ('Boksconditie C: power en conditie', 60, c)]
def strength_week(w):
    light = w in (4, 8); sets = 3 if light else 4
    box = cond_week(w)[:2]
    k1 = [('Opwarming 10 min', None, 600, None, 'Springtouw, mobiliteit van heupen en schouders, 2 lichte opwarmingssets.'),
          ('Back squat', sets, None, 120, '5–6 herhalingen, zwaar maar met 2 herhalingen over.'),
          ('Dumbbell bench press', sets, None, 90, '8 herhalingen.'), ('One-arm dumbbell row', sets, None, 60, '10 per kant.'),
          ('Rotational medicine ball throw', 3, 30, 45, 'Per kant: kracht uit de heup, zoals een hoek.'), ('Plank punches', 3, 40, 20, ''),
          ('Cooldown 8 min', None, 480, None, 'Heupen, borst en schouders stretchen.')]
    k2 = [('Opwarming 10 min', None, 600, None, 'Springtouw, mobiliteit, 2 lichte opwarmingssets.'),
          ('Romanian deadlift', sets, None, 120, '8 herhalingen.'), ('Push press', sets, None, 90, '5 herhalingen, explosief uit de benen.'),
          ('Pull-ups', sets, None, 90, 'Zoveel als goed lukt, of lat pulldown 8–10.'), ('Walking lunges', 3, None, 60, '10 per been.'),
          ('Sprawl', 3, 30, 30, ''), ('Cooldown 8 min', None, 480, None, 'Hamstrings, heupen en schouders stretchen.')]
    def withreps(items): return [(n, s, t, r, ('8 herhalingen. ' if t is None and 'herhalingen' not in no else '') + no) if False else (n, s, t, r, no) for (n, s, t, r, no) in items]
    return [('Boksen A: bokszak', 60, box[0][2]), ('Kracht A', 60, withreps(k1)), ('Boksen B: pads', 60, box[1][2]), ('Kracht B', 60, withreps(k2))]

PROGRAMS = [
 ('Boksfit voor beginners (2× per week)', 'Leren boksen en fitter worden in 6 weken, 2 keer per week een uur. Je leert de stance, het voetenwerk en de basisstoten (jab, cross, hoek) op de bokszak of de pads, met korte conditieblokken. Rondes van 2 minuten met een minuut rust. ' + SAFE, 1, 2, 6, beginner_week, [1, 4]),
 ('Boksconditie (3× per week)', 'Je conditie en snelheid opbouwen met boksrondes in 8 weken, 3 keer per week een uur: bokszak, pads en power-rondes met conditietraining ertussen. Rondes van 2:30, vanaf week 5 3:00. Week 4 en 8 zijn lichter. Voor wie de basisstoten kent. ' + SAFE, 2, 3, 8, cond_week, [1, 3, 5]),
 ('Boksen + kracht (4× per week)', 'Twee bokstrainingen en twee krachttrainingen per week, 8 weken: sterker, explosiever en fitter. De krachttraining werkt aan benen, heupdraai en schouders, waar je stoten hun kracht halen. Week 4 en 8 zijn lichter. ' + SAFE, 3, 4, 8, strength_week, [1, 2, 4, 5]),
]

def dur(items):
    """Minutes, the way the catalogue counts them: work, rests between sets, a set of reps ~45 s, 30 s to change."""
    t = 0
    for n, sets, sec, rest, no in items:
        k = sets or 1
        t += k * (sec or 45) + max(0, k - 1) * (rest or 0) + 30
    return t / 60

def to_hour(items, light):
    """About 60 minutes (a lighter week stays shorter): more rounds on the main boxing work, or a shadowboxing finisher."""
    items = list(items)
    target = 48 if light else 57
    guard = 0
    while dur(items) < target and guard < 12:
        guard += 1
        main = [i for i, x in enumerate(items) if x[2] and x[2] >= 120 and x[1]]
        if main:
            i = max(main, key=lambda j: items[j][1] * items[j][2])
            n, sets, sec, rest, no = items[i]
            if sets < 8: items[i] = (n, sets + 1, sec, rest, no); continue
        k = next((i for i, x in enumerate(items) if x[0].startswith('Shadowboxing finisher')), None)
        if k is None: items.insert(len(items) - 1, ('Shadowboxing finisher', 1, 120, 60, 'Losse combinaties en voetenwerk, tempo hoog.'))
        else:
            n, sets, sec, rest, no = items[k]; items[k] = (n, sets + 1, sec, rest, no)
    return items

out = ['-- Boxing exercises for the library (boxfit: pads, bag, shadow; no sparring). Generated by scripts/boxing_seed.py.', 'begin;']
for slug, name, cat, mod, eq, pm, sm, uni, steps in EX:
    out.append(f"insert into public.exercises (owner_id, slug, name, names, category, modality, equipment, primary_muscles, secondary_muscles, tracking, is_unilateral, instructions) values (null, {q(slug)}, {q(name)}, {J({'en': name})}, {q(cat)}, {q(mod)}, {A(eq)}, {A(pm)}, {A(sm)}, 'time', {str(uni).lower()}, {J({'nl': steps})}) on conflict (slug) where owner_id is null do nothing;")
out.append('commit;')
open('supabase/seed/exercises_boxing.sql', 'w').write('\n'.join(out) + '\n')

out = ['-- Boxing programs for the catalogue (goal boxing). Generated by scripts/boxing_seed.py.', 'begin;', 'do $$ declare pid uuid; wid uuid; begin']
for title, desc, level, per, weeks, fn, days in PROGRAMS:
    out.append(f"  if exists (select 1 from public.plans where owner_id = {q(OWNER)} and title = {q(title)}) then raise notice 'skip %', {q(title)}; else")
    out.append(f"  insert into public.plans (owner_id, title, description, kind, duration_weeks, goal, level, is_public, sessions_per_week) values ({q(OWNER)}, {q(title)}, {q(desc)}, 'conditioning', {weeks}, 'boxing', {level}, true, {per}) returning id into pid;")
    for w in range(1, weeks + 1):
        for i, (st, mins, items) in enumerate(fn(w)):
            light = (w in (4, 8) and weeks == 8) or (w == 4 and weeks == 6)
            items = to_hour(items, light)
            mins = round(dur(items))
            note = f'Week {w}' + (': lichtere week, minder rondes.' if (w in (4, 8) and weeks == 8) or (w == 4 and weeks == 6) else '.')
            out.append(f"  insert into public.plan_workouts (owner_id, plan_id, week, day, position, title, kind, est_minutes, notes) values ({q(OWNER)}, pid, {w}, {days[i]}, {i}, {q(st)}, {q('strength' if st.startswith('Kracht') else 'conditioning')}, {mins}, {q(note)}) returning id into wid;")
            for p, (n, sets, sec, rest, notes) in enumerate(items):
                reps = 'null'
                if sec is None and sets:   # strength sets: reps from the note
                    import re
                    m = re.search(r'(\d+)(?:[–-](\d+))? herhalingen', notes) or re.search(r'(\d+) per', notes)
                    reps = m.group(1) if m else '8'
                out.append(f"  insert into public.plan_items (plan_workout_id, position, exercise_name, sets, reps_min, reps_max, duration_s, rest_s, notes) values (wid, {p}, {q(n)}, {sets if sets else 'null'}, {reps}, {reps}, {sec if sec else 'null'}, {rest if rest else 'null'}, {q(notes)});")
    out.append('  end if;')
out.append('end $$;'); out.append('commit;')
open('supabase/seed/programs_boxing.sql', 'w').write('\n'.join(out) + '\n')
print(len(EX), 'exercises')
