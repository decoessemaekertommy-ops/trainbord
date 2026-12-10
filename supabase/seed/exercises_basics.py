"""Basic exercises the library was missing (push-ups, plank, dead bug, goblet squat, ...) with Dutch how-to steps,
and a checked list that links the names used in programs to library exercises ("Back squat" -> "Squat met langhalter").
No guessing by similarity: a wrong explanation is worse than none.
Run:  python3 exercises_basics.py  ->  exercises_basics.sql
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))

# name, english, slug, category, modality, tracking, equipment, primary, secondary, steps
NEW = [
 ('Push-ups', 'Push-ups', 'push-ups', 'upper', 'strength', 'weight_reps', [], ['chest'], ['triceps', 'shoulders', 'abs'], [
   'Handen iets breder dan je schouders op de grond, vingers naar voren. Strek je benen: je lichaam is één rechte lijn van hoofd tot hielen.',
   'Span je buik en billen aan. Zak gecontroleerd tot je borst net boven de grond is; ellebogen schuin naar achter (ongeveer 45 graden), niet wijd open.',
   'Duw jezelf krachtig terug omhoog tot je armen gestrekt zijn, zonder dat je heupen zakken of omhoog gaan.',
   'Te zwaar? Doe ze met je knieën op de grond of met je handen op een bank.']),
 ('Plank', 'Plank', 'plank', 'core', 'strength', 'time', [], ['abs'], ['shoulders', 'glutes'], [
   'Steun op je onderarmen, ellebogen onder je schouders. Strek je benen en steun op je tenen.',
   'Maak één rechte lijn van hoofd tot hielen: buik in, billen aangespannen, heupen niet laten zakken.',
   'Adem rustig door en houd de houding de afgesproken tijd vast. Stop als je onderrug gaat doorzakken.']),
 ('Zijplank', 'Side plank', 'side-plank', 'core', 'strength', 'time', [], ['obliques'], ['abs', 'shoulders', 'glutes'], [
   'Lig op je zij en steun op je onderarm, elleboog recht onder je schouder. Voeten op elkaar.',
   'Duw je heup omhoog tot je lichaam één rechte lijn is van hoofd tot voeten.',
   'Houd vast zonder dat je heup zakt of naar achter draait. Wissel daarna van kant.',
   'Te zwaar? Zet je onderste knie op de grond.']),
 ('Dead bug', 'Dead bug', 'dead-bug', 'core', 'strength', 'weight_reps', [], ['abs'], ['obliques'], [
   'Lig op je rug, armen recht omhoog, knieën gebogen boven je heupen (90 graden).',
   'Druk je onderrug tegen de grond en houd die daar de hele oefening.',
   'Strek tegelijk één arm naar achter en het andere been naar voren, tot net boven de grond. Rustig uitademen.',
   'Kom terug en wissel van kant. Komt je onderrug los van de grond, beweeg dan minder ver.']),
 ('Bird dog', 'Bird dog', 'bird-dog', 'core', 'strength', 'weight_reps', [], ['lowerback'], ['glutes', 'abs', 'shoulders'], [
   'Zit op handen en knieën: handen onder je schouders, knieën onder je heupen, rug recht.',
   'Strek tegelijk één arm naar voren en het andere been naar achter, tot ze in lijn zijn met je romp.',
   'Houd even vast zonder je heup te draaien of je rug hol te maken. Kom gecontroleerd terug en wissel.']),
 ('Goblet squat', 'Goblet squat', 'goblet-squat', 'lower', 'strength', 'weight_reps', ['kb|db'], ['quads'], ['glutes', 'abs'], [
   'Houd een kettlebell of dumbbell met beide handen tegen je borst. Voeten op schouderbreedte, tenen licht naar buiten.',
   'Zak door je knieën en heupen alsof je gaat zitten. Borst omhoog, knieën in de richting van je tenen.',
   'Ga zo diep als je met een rechte rug kunt (ellebogen tussen je knieën), en duw je dan via je hele voet terug omhoog.']),
 ('Kettlebell swings', 'Kettlebell swing', 'kettlebell-swings', 'full_body', 'strength', 'weight_reps', ['kb'], ['glutes'], ['hamstrings', 'lowerback', 'shoulders'], [
   'Voeten iets breder dan je heupen, kettlebell vóór je. Duw je heupen naar achter en neem de bel met twee handen.',
   'Zwaai de bel tussen je benen naar achter (heupen naar achter, rug recht, knieën licht gebogen).',
   'Strek explosief je heupen: de bel zwaait door de kracht van je heupen tot borsthoogte. Je armen tillen niet, ze sturen alleen.',
   'Laat de bel terugvallen en vang de beweging op met je heupen. Billen aanspannen bovenaan.']),
 ('Farmers carry', "Farmer's walk", 'farmers-carry', 'full_body', 'strength', 'time', ['kb|db'], ['forearms'], ['traps', 'abs', 'glutes'], [
   'Neem een zware dumbbell of kettlebell in elke hand, armen langs je lichaam.',
   'Sta rechtop: schouders naar beneden en naar achter, buik aangespannen.',
   'Wandel met korte, snelle passen de afgesproken afstand zonder te leunen. Zet de gewichten gecontroleerd neer.']),
 ('Wall balls', 'Wall ball', 'wall-balls', 'full_body', 'strength', 'weight_reps', ['mb'], ['quads'], ['glutes', 'shoulders'], [
   'Sta op een armlengte van de muur, medicijnbal tegen je borst, voeten op schouderbreedte.',
   'Zak in een squat tot net onder parallel, borst omhoog.',
   'Kom explosief omhoog en gooi de bal in één beweging tegen het doel op de muur (ongeveer 3 meter).',
   'Vang de bal en zak meteen door in de volgende squat.']),
 ('Burpees', 'Burpee', 'burpees', 'full_body', 'cardio', 'weight_reps', [], ['quads'], ['chest', 'shoulders', 'abs'], [
   'Sta rechtop. Zak door je knieën en zet je handen op de grond.',
   'Spring of stap met je voeten naar achter tot plankhouding en laat je borst naar de grond zakken.',
   'Duw jezelf omhoog, spring of stap met je voeten terug naar je handen.',
   'Kom omhoog en spring met je armen boven je hoofd. Land zacht.']),
 ('Burpee broad jumps', 'Burpee broad jump', 'burpee-broad-jumps', 'full_body', 'cardio', 'weight_reps', [], ['quads'], ['glutes', 'chest', 'shoulders'], [
   'Doe een burpee: handen op de grond, voeten naar achter, borst naar de grond.',
   'Kom terug op je voeten in een halve squat.',
   'Spring met beide voeten zo ver mogelijk naar voren en land zacht en stabiel. Meteen de volgende burpee.']),
 ('Hanging knee raises', 'Hanging knee raise', 'hanging-knee-raises', 'core', 'strength', 'weight_reps', ['rekstok|ringen|trx|wandrek'], ['abs'], ['obliques', 'forearms'], [
   'Hang aan een stang met gestrekte armen, handen op schouderbreedte. Schouders licht naar beneden getrokken, niet slap hangen.',
   'Span je buik aan en trek je knieën rustig omhoog tot minstens heuphoogte. Kantel je bekken een beetje naar voren alsof je je billen oprolt.',
   'Laat je benen gecontroleerd zakken zonder te zwaaien. Begin je te slingeren, wacht dan even tot je stilhangt.',
   'Te zwaar? Doe ze in een dipstation of liggend op een bank.']),
 ('Lateral lunges', 'Lateral lunge', 'lateral-lunges', 'lower', 'strength', 'weight_reps', [], ['adductors'], ['quads', 'glutes'], [
   'Sta rechtop met je voeten samen, handen voor je borst (of een gewicht tegen je borst).',
   'Zet een grote stap opzij. Buig de knie van het stapbeen en duw je heup naar achter; het andere been blijft gestrekt, beide voeten plat op de grond.',
   'Houd je borst omhoog en je knie in de richting van je tenen. Zak zo diep als je met een rechte rug kunt.',
   'Duw je krachtig terug naar de start via je hiel en wissel van kant.']),
 ('Wall slides', 'Wall slide', 'wall-slides', 'upper', 'mobility', 'weight_reps', [], ['shoulders'], ['traps', 'back'], [
   'Sta met je rug tegen een muur, voeten een klein stukje van de muur. Hoofd, bovenrug en billen raken de muur.',
   'Leg je armen in een W tegen de muur: ellebogen op schouderhoogte gebogen, handruggen en ellebogen zo goed mogelijk tegen de muur.',
   'Schuif je armen langzaam omhoog tot een Y, zonder dat je onderrug hol wordt of je armen loskomen van de muur.',
   'Trek je ellebogen terug naar beneden alsof je ze in je achterzakken steekt. Rustig tempo.']),
 ('Hollow rocks', 'Hollow rock', 'hollow-rocks', 'core', 'strength', 'weight_reps', [], ['abs'], ['obliques'], [
   'Lig op je rug, armen gestrekt boven je hoofd, benen gestrekt. Druk je onderrug stevig tegen de grond.',
   'Til je schouders, armen en benen een paar centimeter op: je lichaam vormt een licht gebogen banaan (de hollow hold).',
   'Wieg in die vaste houding heen en weer van je bovenrug naar je onderrug, zonder dat je lichaam van vorm verandert.',
   'Lukt het niet met een platte onderrug? Buig je knieën of houd je armen naast je lichaam.']),
 ('Nordic hamstring curls', 'Nordic hamstring curl', 'nordic-hamstring-curls', 'lower', 'strength', 'weight_reps', [], ['hamstrings'], ['glutes'], [
   'Kniel op een mat en laat iemand je enkels vastzetten (of haak ze onder een stevige bank).',
   'Houd je lichaam recht van knieën tot hoofd en laat je zo traag mogelijk naar voren zakken.',
   'Vang jezelf op met je handen als je niet meer kunt afremmen, en duw je licht terug omhoog.',
   'Begin met weinig herhalingen: deze oefening is zwaar, maar beschermt goed tegen hamstringblessures.']),
 ('Bulgarian split squat', 'Bulgarian split squat', 'bulgarian-split-squat', 'lower', 'strength', 'weight_reps', ['bank|box'], ['quads'], ['glutes', 'hamstrings'], [
   'Sta een grote stap vóór een bank en leg de wreef van je achterste voet op de bank.',
   'Zak recht naar beneden tot je achterste knie bijna de grond raakt. Je voorste knie blijft boven je voet.',
   'Duw je via je voorste hiel terug omhoog. Doe alle herhalingen en wissel dan van been.',
   'Met gewicht: houd een dumbbell in elke hand.']),
 ('Copenhagen plank', 'Copenhagen plank', 'copenhagen-plank', 'core', 'strength', 'time', ['bank|box'], ['adductors'], ['obliques', 'abs'], [
   'Lig op je zij naast een bank. Leg je bovenste been (enkel of knie) op de bank, steun op je onderarm.',
   'Duw je heup omhoog tot je lichaam één rechte lijn is. Je onderste been hangt vrij of tikt de grond licht aan.',
   'Houd vast en wissel van kant. Te zwaar? Leg je knie op de bank in plaats van je enkel.']),
 ('Hollow hold', 'Hollow body hold', 'hollow-hold', 'core', 'strength', 'time', [], ['abs'], [], [
   'Lig op je rug en druk je onderrug tegen de grond.',
   'Til je schouders en benen een beetje op, armen gestrekt naast je hoofd. Je lichaam vormt een licht bootje.',
   'Houd vast zonder dat je onderrug loskomt. Te zwaar? Buig je knieën of houd je armen naast je lichaam.']),
 ('Mountain climbers', 'Mountain climber', 'mountain-climbers', 'full_body', 'cardio', 'time', [], ['abs'], ['shoulders', 'quads'], [
   'Begin in plankhouding met gestrekte armen, handen onder je schouders.',
   'Trek afwisselend snel je knieën naar je borst.',
   'Houd je heupen laag en je schouders boven je handen.']),
 ('Pogo jumps', 'Pogo jumps', 'pogo-jumps', 'lower', 'cardio', 'weight_reps', [], ['calves'], ['quads'], [
   'Sta rechtop, voeten op heupbreedte, knieën bijna gestrekt.',
   'Spring kort en snel op je voorvoeten, zoals een veer. Je hielen raken de grond niet.',
   'Houd het grondcontact zo kort mogelijk en land telkens stil en zacht.']),
 ('Box jumps', 'Box jump', 'box-jumps', 'lower', 'cardio', 'weight_reps', ['box'], ['quads'], ['glutes', 'calves'], [
   'Sta op een halve meter van een stevige box, voeten op heupbreedte.',
   'Zwaai je armen naar achter, zak in een kwartsquat en spring explosief op de box.',
   'Land zacht met beide voeten, knieën boven je tenen, en sta volledig rechtop.',
   'Stap van de box af (niet springen) om je achillespezen te sparen.']),
 ('Squat jumps', 'Jump squat', 'squat-jumps', 'lower', 'cardio', 'weight_reps', [], ['quads'], ['glutes', 'calves'], [
   'Voeten op schouderbreedte. Zak in een squat, borst omhoog.',
   'Spring explosief zo hoog mogelijk, armen mee omhoog.',
   'Land zacht op je voorvoeten en zak meteen door in de volgende squat.']),
 ('Skater jumps', 'Skater jump', 'skater-jumps', 'lower', 'cardio', 'weight_reps', [], ['glutes'], ['quads', 'adductors'], [
   'Sta op één been, licht door de knie.',
   'Spring zijwaarts naar je andere been, zoals een schaatser, en zwaai je armen mee.',
   'Land stabiel op één been, houd even vast, en spring terug.']),
 ('Bounds', 'Bounds', 'bounds', 'lower', 'cardio', 'weight_reps', [], ['glutes'], ['quads', 'calves', 'hamstrings'], [
   'Neem een korte aanloop.',
   'Maak grote, verende sprongpassen van het ene been op het andere, zo ver mogelijk per pas.',
   'Trek je voorste knie hoog en zwaai je armen krachtig mee. Land actief onder je lichaam.']),
 ('Sled push', 'Sled push', 'sled-push', 'full_body', 'strength', 'time', ['slee'], ['quads'], ['glutes', 'calves', 'shoulders'], [
   'Neem de palen van de slee vast met gestrekte of licht gebogen armen.',
   'Leun naar voren met een rechte rug, heupen laag.',
   'Duw de slee met korte, krachtige passen vooruit, telkens via je voorvoet. Kijk een paar meter voor je.']),
 ('Sled pull', 'Sled pull', 'sled-pull', 'full_body', 'strength', 'time', ['slee'], ['back'], ['biceps', 'forearms', 'glutes'], [
   'Sta met het gezicht naar de slee, het touw gestrekt voor je. Zak licht door je knieën.',
   'Trek het touw hand over hand naar je toe, met je benen en rug als basis.',
   'Blijf laag zitten en leg het touw naast je neer zodat je er niet over struikelt.']),
 ('Tibialis raises', 'Tibialis raise', 'tibialis-raises', 'lower', 'strength', 'weight_reps', [], ['calves'], [], [
   'Leun met je rug tegen een muur, voeten een halve meter van de muur.',
   'Trek je tenen zo ver mogelijk omhoog naar je schenen, hielen blijven op de grond.',
   'Zak gecontroleerd terug. Versterkt de spieren aan de voorkant van je scheen.']),
 ('Glute bridge', 'Glute bridge', 'glute-bridge', 'lower', 'strength', 'weight_reps', [], ['glutes'], ['hamstrings'], [
   'Lig op je rug, knieën gebogen, voeten plat op heupbreedte.',
   'Duw via je hielen je heupen omhoog tot je lichaam een rechte lijn is van knieën tot schouders.',
   'Span bovenaan je billen aan, houd even vast en zak gecontroleerd terug.']),
 ('Kuitheffen', 'Calf raise', 'calf-raise', 'lower', 'strength', 'weight_reps', [], ['calves'], [], [
   'Sta met je voorvoeten op de rand van een trede of verhoging, hielen vrij.',
   'Kom zo hoog mogelijk op je tenen, houd even vast.',
   'Zak traag tot onder de rand voor een goede rek. Zwaarder: op één been of met een dumbbell.']),
 ('Superman', 'Superman', 'superman', 'core', 'strength', 'weight_reps', [], ['lowerback'], ['glutes', 'shoulders'], [
   'Lig op je buik, armen gestrekt boven je hoofd.',
   'Til tegelijk je armen, borst en benen een beetje van de grond. Kijk naar de grond.',
   'Houd even vast en zak gecontroleerd terug.']),
 ('Jumping jacks', 'Jumping jacks', 'jumping-jacks', 'full_body', 'cardio', 'time', [], ['cardio'], ['calves', 'shoulders'], [
   'Sta rechtop met je voeten samen en armen langs je lichaam.',
   'Spring met je voeten uit elkaar en zwaai tegelijk je armen boven je hoofd.',
   'Spring terug naar de beginhouding. Licht en ritmisch op je voorvoeten.']),
 ('Battle ropes', 'Battle ropes', 'battle-ropes', 'upper', 'cardio', 'time', [], ['shoulders'], ['forearms', 'abs'], [
   'Neem een uiteinde van het touw in elke hand. Sta in een halve squat, rug recht.',
   'Maak afwisselend met links en rechts snelle golven in het touw, vanuit je schouders.',
   'Blijf laag staan en houd het tempo de afgesproken tijd vol.']),
 ('A-skips', 'A-skips', 'a-skips', 'lower', 'cardio', 'time', [], ['quads'], ['calves', 'hamstrings'], [
   'Huppel op je voorvoeten en trek telkens één knie hoog tot heuphoogte.',
   'Zet je voet actief neer onder je heup, niet voor je lichaam.',
   'Armen bewegen mee zoals bij het lopen. Kort grondcontact, rechte romp.']),
]

# names used in programs (after cleaning: lower case, no times or distances, the first of "x of y") -> library name
ALIASES = {
 'back squat': 'Squat met langhalter', 'pause squat': 'Squat met langhalter', 'bench press': 'Bench press met langhalter',
 'bench press met pauze op de borst': 'Bench press met langhalter', 'face pulls': 'Face pull', 'lat pulldown': 'Lat pulldown met brede greep',
 'pallof press': 'Horizontale pallof press met band', 'pallof press met elastiek': 'Horizontale pallof press met band',
 'seated cable row': 'Zittend roeien aan de kabel', 'overhead press': 'Staande military press', 'hip thrust': 'Hip thrust met langhalter',
 'deadlift': 'Deadlift met langhalter', 'lateral raises': 'Zijwaarts heffen', 'cable lateral raises': 'Zijwaarts heffen aan de kabel',
 'barbell row': 'Voorovergebogen roeien met langhalter', 'leg curl': 'Liggende leg curls', 'chest-supported row': 'Roeien met dumbbells op een schuine bank',
 'hammer curls': 'Hammer curl met dumbbells', 'walking lunges': 'Wandelende lunge', 'walking lunges met sandbag': 'Wandelende lunge',
 'walking lunges met dumbbells': 'Lunges met dumbbells', 'dumbbell row met één arm': 'Roeien met één dumbbell',
 'shoulder press met dumbbells': 'Zittende shoulder press met dumbbells', 'dumbbell shoulder press': 'Zittende shoulder press met dumbbells',
 'front squat': 'Front squat met langhalter', 'dips': 'Dips aan de brug', 'incline bench press': 'Incline bench press met langhalter',
 'step-ups': 'Step-up met dumbbells', 'step-ups met dumbbells': 'Step-up met dumbbells', 'box step-ups': 'Step-up met dumbbells',
 'cat-camel': 'Kattenrug (cat stretch)', 'bench press met smalle greep': 'Bench press met langhalter, smalle greep',
 'close-grip bench press': 'Bench press met langhalter, smalle greep', 'leg extension': 'Leg extensions', 'rear delt flyes': 'Rear fly met dumbbells',
 'rear delt fly': 'Rear fly met dumbbells', 'medicijnbal slam': 'Medicijnbal slam boven het hoofd', 'elastiek: externe rotatie': 'Externe rotatie met weerstandsband',
 'back extensions': 'Hyperextensions (rugstrekkers)', 'cable fly': 'Fly aan de kabel op middenhoogte', 'cable flyes': 'Fly aan de kabel op middenhoogte',
 'incline dumbbell curl': 'Incline biceps curl met dumbbells', 'single-leg deadlift': 'Deadlift op één been met dumbbell',
 'roemeense deadlift op één been': 'Deadlift op één been met dumbbell', 'chin-ups': 'Chin-up', 'band pull-aparts': 'Band pull-apart',
 'lateral bounds': 'Zijwaartse sprong', 'hang power clean': 'Hang clean', 'skierg': 'SkiErg (ergometer)',
 'single-leg calf raise': 'Kuitheffen op één been op de grond', 'kuitheffen op één been': 'Kuitheffen op één been op de grond',
 'single-leg glute bridge': 'Glute bridge op één been',
 # to the new basics
 'push-ups': 'Push-ups', 'pompen': 'Push-ups', 'opdrukken': 'Push-ups', 'plank': 'Plank', 'side plank': 'Zijplank', 'dead bug': 'Dead bug',
 'bird dog': 'Bird dog', 'goblet squat': 'Goblet squat', 'kettlebell swings': 'Kettlebell swings', 'kettlebell swing': 'Kettlebell swings',
 'farmers carry': 'Farmers carry', "farmer's walk": 'Farmers carry', 'wall balls': 'Wall balls', 'burpees': 'Burpees', 'burpee broad jumps': 'Burpee broad jumps',
 'nordic hamstring curls': 'Nordic hamstring curls', 'bulgarian split squat': 'Bulgarian split squat', 'copenhagen plank': 'Copenhagen plank',
 'hollow hold': 'Hollow hold', 'mountain climbers': 'Mountain climbers', 'pogo jumps': 'Pogo jumps', 'box jumps': 'Box jumps', 'squat jumps': 'Squat jumps',
 'skater jumps': 'Skater jumps', 'bounds': 'Bounds', 'sled push': 'Sled push', 'sled pull': 'Sled pull', 'tibialis raises tegen de muur': 'Tibialis raises',
 'tibialis raises': 'Tibialis raises', 'glute bridge': 'Glute bridge', 'calf raise': 'Kuitheffen', 'staande calf raise': 'Kuitheffen', 'superman': 'Superman',
 'hanging knee raises': 'Hanging knee raises', 'hangend knieheffen': 'Hanging knee raises', 'lateral lunges': 'Lateral lunges', 'zijwaartse lunge': 'Lateral lunges',
 'wall slides': 'Wall slides', 'schouders: wall slides': 'Wall slides', 'hollow rocks': 'Hollow rocks', 'core: hollow rocks': 'Hollow rocks',
 'russian twists': 'Russian twist', 'machine chest press': 'Chest press machine', 'seated row': 'Seated row machine',
 'jumping jacks': 'Jumping jacks', 'battle ropes': 'Battle ropes', 'a-skips': 'A-skips',
}

def q(s): return "'" + s.replace("'", "''") + "'"
def arr(xs): return "array[" + ", ".join(q(x) for x in xs) + "]::text[]" if xs else "'{}'::text[]"

if __name__ == '__main__':
    out = ['-- basics: added once, by slug; an existing one is left as it is']
    for (n, en, slug, cat, mod, trk, eq, pm, sm, steps) in NEW:
        assert re.fullmatch(r'[a-z0-9-]{1,120}', slug)
        out.append(f"insert into public.exercises (owner_id, slug, name, names, category, modality, tracking, equipment, primary_muscles, secondary_muscles, instructions) "
                   f"select null, {q(slug)}, {q(n)}, {q(json.dumps({'en': en}))}::jsonb, {q(cat)}, {q(mod)}, {q(trk)}::public.tracking_type, {arr(eq)}, {arr(pm)}, {arr(sm)}, "
                   f"{q(json.dumps({'nl': steps}, ensure_ascii=False))}::jsonb "
                   f"where not exists (select 1 from public.exercises where owner_id is null and (slug = {q(slug)} or lower(name) = lower({q(n)})));")
    names = {n for n, *_ in NEW}
    out.append('-- the checked links; a target that is not in the library is skipped (and reported by the check below)')
    for k, target in sorted(ALIASES.items()):
        assert k == k.lower().strip(), k
        out.append(f"insert into public.exercise_aliases (alias, exercise_id) select {q(k)}, id from public.exercises "
                   f"where owner_id is null and name = {q(target)} order by created_at limit 1 on conflict (alias) do update set exercise_id = excluded.exercise_id;")
    out.append("select a.k as missing_alias from (values " + ", ".join(f"({q(k)})" for k in sorted(ALIASES)) + ") a(k) "
               "where not exists (select 1 from public.exercise_aliases x where x.alias = a.k);")
    open(os.path.join(HERE, 'exercises_basics.sql'), 'w').write('\n'.join(out) + '\n')
    print(len(NEW), 'exercises,', len(ALIASES), 'aliases')
