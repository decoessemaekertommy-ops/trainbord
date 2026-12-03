"""Recipes for the Nutrition section -> supabase/seed/recipes.sql.
Each ingredient: (label as shown, NEVO food name or None, amount for the whole recipe in g/ml).
The food is looked up by its exact NEVO name; the SQL stops if a name is not found.
"""

def q(v):
    if v is None: return 'null'
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"

R = []
def rec(id, title, meal, minutes, servings, tags, intro, ingredients, steps, tip=''):
    R.append(dict(id=id, title=title, meal=meal, minutes=minutes, servings=servings, tags=tags, intro=intro, ing=ingredients, steps=steps, tip=tip))

OIL = 'Olie olijf-'
SALT = ('Peper en zout', None, None)

# ---------------------------------------------------------------- breakfast
rec('overnight-oats-skyr', 'Overnight oats met skyr en blauwe bessen', 'breakfast', 5, 1, ['high_protein', 'vegetarian', 'quick', 'meal_prep'],
    "Klaar in de koelkast als je opstaat. Veel eiwit door de skyr, trage koolhydraten uit de haver.",
    [('50 g havervlokken', 'Vlokken haver-', 50), ('150 g skyr naturel', 'Skyr naturel magere', 150), ('100 ml halfvolle melk', 'Melk halfvolle', 100),
     ('10 g chiazaad', 'Chiazaad gedroogd', 10), ('80 g blauwe bessen', 'Bessen blauwe', 80), ('1 tl honing', 'Honing', 5)],
    ['Meng de havervlokken, het chiazaad, de skyr en de melk in een pot of bakje.',
     'Dek af en zet minstens 4 uur of een nacht in de koelkast.',
     "Roer 's ochtends goed door. Te dik? Doe er een scheutje melk bij.",
     'Werk af met de blauwe bessen en de honing.'],
    'Maak er op zondag 3 tegelijk: ze blijven 3 dagen goed in de koelkast.')

rec('eiwitpannenkoeken-banaan', 'Eiwitpannenkoekjes met banaan', 'breakfast', 15, 1, ['high_protein', 'vegetarian'],
    'Pannenkoekjes zonder bloem: havervlokken, eieren en kwark. Lekker na een ochtendtraining.',
    [('40 g havervlokken', 'Vlokken haver-', 40), ('2 eieren', 'Ei kippen- rauw gem', 100), ('100 g magere kwark', 'Kwark magere', 100),
     ('1 banaan', 'Banaan', 100), ('Snuf kaneel', 'Kaneel', 1), ('Beetje olie om te bakken', OIL, 3)],
    ['Mix de havervlokken, eieren, kwark, de helft van de banaan en de kaneel glad met een staafmixer.',
     'Verhit een pan met een beetje olie op middelhoog vuur.',
     'Schep er telkens 2 eetlepels beslag in. Bak tot er belletjes komen (1 à 2 min), draai om en bak nog 1 minuut.',
     'Serveer met de rest van de banaan in schijfjes.'],
    'Het beslag is te dun? Laat het 5 minuten rusten, de haver zuigt het vocht op.')

rec('omelet-spinazie-feta', 'Omelet met spinazie en feta', 'breakfast', 10, 1, ['high_protein', 'vegetarian', 'quick'],
    'Drie eieren, een handvol spinazie en wat feta, met volkoren brood ernaast.',
    [('3 eieren', 'Ei kippen- rauw gem', 150), ('60 g verse spinazie', 'Spinazie rauw', 60), ('25 g feta', 'Kaas Feta', 25),
     ('80 g kerstomaatjes', 'Tomaat kers- rauw', 80), ('2 sneden volkoren brood', 'Tarwebrood volkoren grof', 70), ('1 tl olijfolie', OIL, 5), SALT],
    ['Klop de eieren los met peper en een snuf zout.',
     'Verhit de olie in een pan en laat de spinazie 1 minuut slinken.',
     'Giet de eieren erover, verkruimel de feta erop en laat op laag vuur 3 à 4 minuten stollen.',
     'Vouw dicht en serveer met de kerstomaatjes en het brood.'])

rec('griekse-yoghurt-bowl', 'Griekse yoghurt met rood fruit en walnoten', 'breakfast', 5, 1, ['high_protein', 'vegetarian', 'quick'],
    'Snel, fris en vol eiwit. Ook goed als tussendoortje.',
    [('200 g magere Griekse yoghurt', 'Yoghurt Griekse magere', 200), ('100 g aardbeien', 'Aardbeien', 100), ('50 g frambozen', 'Frambozen', 50),
     ('20 g havervlokken', 'Vlokken haver-', 20), ('15 g walnoten', 'Noten wal- ongezouten', 15), ('1 tl honing', 'Honing', 5)],
    ['Schep de yoghurt in een kom.', 'Snij de aardbeien in stukjes en leg ze met de frambozen op de yoghurt.',
     'Strooi de havervlokken en de gehakte walnoten erover en werk af met de honing.'])

# ---------------------------------------------------------------- lunch
rec('kip-quinoa-bowl', 'Kip-quinoa bowl met avocado en kikkererwten', 'lunch', 25, 2, ['high_protein', 'meal_prep'],
    'Een volle lunchbowl om mee te nemen: eiwit uit kip en kikkererwten, gezonde vetten uit avocado.',
    [('250 g kipfilet', 'Kipfilet rauw', 250), ('120 g quinoa (droog)', 'Quinoa rauw', 120), ('120 g kikkererwten uit blik (uitgelekt)', 'Erwten kikker- blik/glas', 120),
     ('1/2 avocado', 'Avocado', 100), ('150 g kerstomaatjes', 'Tomaat kers- rauw', 150), ('1/2 komkommer', 'Komkommer m schil rauw', 150),
     ('40 g rucola', 'Sla rucola rauw', 40), ('2 tl olijfolie', OIL, 10), ('1 el citroensap', 'Sap citroen- vers', 15), SALT],
    ['Kook de quinoa 12 à 15 minuten in ruim water en giet af.',
     'Kruid de kipfilet met peper en zout en bak hem in de helft van de olie 5 à 6 minuten per kant gaar. Snij in reepjes.',
     'Snij de tomaatjes, komkommer en avocado.',
     'Verdeel de rucola, quinoa, kikkererwten, groenten en kip over 2 kommen.',
     'Meng de rest van de olie met het citroensap, peper en zout en giet over de bowls.'],
    'Neem je hem mee? Doe de avocado en de dressing er pas bij op het moment dat je eet.')

rec('tonijnwrap', 'Volkoren wrap met tonijn en maïs', 'lunch', 10, 1, ['high_protein', 'quick'],
    'Klaar in 10 minuten, met tonijn uit blik en Griekse yoghurt in plaats van mayonaise.',
    [('1 volkoren wrap', 'Wrap/tortilla obv tarwe volkoren', 60), ('1 blikje tonijn in water (uitgelekt)', 'Tonijn in water blik', 100),
     ('40 g magere Griekse yoghurt', 'Yoghurt Griekse magere', 40), ('40 g maïs', 'Mais blik/glas', 40), ('1/2 rode paprika', 'Paprika rode rauw', 60),
     ('Handvol ijsbergsla', 'Sla ijsberg- rauw', 30), ('Scheutje citroensap', 'Sap citroen- vers', 5), SALT],
    ['Meng de tonijn met de yoghurt, de maïs, het citroensap, peper en zout.',
     'Snij de paprika in reepjes.',
     'Beleg de wrap met sla, paprika en de tonijnsalade en rol hem strak op.'])

rec('linzensoep', 'Rode linzensoep met wortel', 'lunch', 35, 4, ['vegan', 'vegetarian', 'meal_prep'],
    'Een vullende, plantaardige soep. Rode linzen koken snel en maken de soep vanzelf romig.',
    [('250 g rode linzen (droog)', 'Linzen rode gekookt', 600), ('1 ui', 'Ui rauw', 150), ('3 wortels', 'Wortel rauw gem', 300),
     ('2 teentjes knoflook', 'Knoflook rauw', 10), ('1 el olijfolie', OIL, 15), ('1 blik tomatenblokjes', 'Tomaat in blik', 400),
     ('1 l groentebouillon', 'Bouillon v blokje bereid', 1000), ('1 tl kerriepoeder', 'Kerrie djawa', 5), ('1 el citroensap', 'Sap citroen- vers', 15), SALT],
    ['Snipper de ui en de knoflook, snij de wortels in blokjes.',
     'Fruit de ui en de knoflook 3 minuten in de olie. Voeg de wortel en de kerrie toe en bak 2 minuten mee.',
     'Spoel de linzen en doe ze met de tomatenblokjes en de bouillon in de pot.',
     'Laat 20 minuten zachtjes koken tot de linzen uit elkaar vallen.',
     'Mix de soep grof of glad en breng op smaak met citroensap, peper en zout.'],
    'Wil je meer eiwit? Serveer met een lepel Griekse yoghurt of een gekookt ei.')

rec('zalm-poke-bowl', 'Poké bowl met zalm en edamame', 'lunch', 25, 2, ['high_protein'],
    'Rijst, zalm, edamame en knapperige groenten met een frisse sojadressing.',
    [('140 g rijst (droog)', 'Rijst witte rauw', 140), ('250 g zalm', 'Zalm kweek- rauw', 250), ('120 g edamame (gepeld)', 'Bonen soja- gekookt', 120),
     ('1/2 komkommer', 'Komkommer m schil rauw', 150), ('1 wortel', 'Wortel rauw gem', 100), ('1/2 avocado', 'Avocado', 80),
     ('2 el sojasaus', 'Saus soja-', 30), ('Sap van 1/2 limoen', 'Limoen', 20), ('2 tl sesamzaad', 'Sesamzaad z schil', 10)],
    ['Kook de rijst volgens de verpakking en laat afkoelen tot lauw.',
     'Gebruik zalm van sushikwaliteit en snij hem in blokjes, of bak de zalm 3 minuten per kant en verdeel hem in stukken.',
     'Kook de edamame 3 minuten. Snij de komkommer en de avocado, rasp of snij de wortel in dunne reepjes.',
     'Meng de sojasaus met het limoensap.',
     'Verdeel de rijst over 2 kommen, leg alles erop, giet de dressing erover en bestrooi met sesamzaad.'])

# ---------------------------------------------------------------- dinner
rec('kip-teriyaki', 'Kip teriyaki met zilvervliesrijst en broccoli', 'dinner', 25, 2, ['high_protein', 'meal_prep'],
    'Een zelfgemaakte teriyakisaus met minder suiker dan uit de fles.',
    [('300 g kipfilet', 'Kipfilet rauw', 300), ('140 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 140), ('300 g broccoli', 'Broccoli rauw', 300),
     ('2 el sojasaus', 'Saus soja-', 30), ('1 el honing', 'Honing', 15), ('1 teentje knoflook', 'Knoflook rauw', 6), ('2 cm gember', 'Gemberwortel', 10),
     ('2 tl olijfolie', OIL, 10), ('1 tl sesamzaad', 'Sesamzaad z schil', 6)],
    ['Kook de rijst volgens de verpakking.',
     'Meng de sojasaus, honing, geraspte gember en geperste knoflook met 2 eetlepels water.',
     'Snij de kip in blokjes en bak ze in de olie 6 à 8 minuten goudbruin en gaar.',
     'Kook of stoom de broccoli 4 minuten.',
     'Giet de saus bij de kip en laat 1 à 2 minuten inkoken tot ze glanst. Serveer met de rijst en de broccoli, bestrooid met sesamzaad.'])

rec('bolognese-volkoren', 'Volkoren pasta bolognese met extra groenten', 'dinner', 35, 4, ['high_protein', 'meal_prep'],
    'Een klassieker met mager gehakt en veel groenten in de saus. Ideaal om op voorhand te maken.',
    [('320 g volkoren pasta (droog)', 'Pasta volkoren rauw', 320), ('500 g mager rundergehakt', 'Gehakt mager runder- rauw', 500), ('1 ui', 'Ui rauw', 150),
     ('2 teentjes knoflook', 'Knoflook rauw', 10), ('2 wortels', 'Wortel rauw gem', 200), ('1 courgette', 'Courgette rauw', 300),
     ('2 blikken tomatenblokjes', 'Tomaat in blik', 800), ('2 tl olijfolie', OIL, 10), ('30 g Parmezaanse kaas', 'Kaas Parmezaanse', 30),
     ('Gedroogde Italiaanse kruiden', None, None), SALT],
    ['Snipper de ui en de knoflook. Rasp of snij de wortel en de courgette heel fijn.',
     'Bak het gehakt rul in de olie. Voeg de ui en de knoflook toe en bak 3 minuten mee.',
     'Doe de wortel en de courgette erbij en bak 5 minuten.',
     'Voeg de tomatenblokjes en de kruiden toe en laat 15 à 20 minuten zachtjes pruttelen. Breng op smaak.',
     'Kook intussen de pasta beetgaar. Serveer met de saus en wat Parmezaanse kaas.'],
    'De saus kan 4 dagen in de koelkast of 3 maanden in de diepvries.')

rec('zalm-zoete-aardappel', 'Zalm uit de oven met zoete aardappel en boontjes', 'dinner', 35, 2, ['high_protein'],
    'Alles op één bakplaat: weinig afwas, veel omega-3.',
    [('2 zalmfilets (250 g)', 'Zalm kweek- rauw', 250), ('500 g zoete aardappel', 'Aardappel zoete rauw', 500), ('300 g sperziebonen', 'Bonen sperzie- rauw', 300),
     ('1 el olijfolie', OIL, 15), ('1 tl paprikapoeder', 'Paprikapoeder', 3), ('1/2 citroen', 'Citroen', 50), SALT],
    ['Verwarm de oven voor op 200 °C.',
     'Snij de zoete aardappel in blokjes, meng met de helft van de olie, het paprikapoeder, peper en zout en bak 15 minuten op een bakplaat.',
     'Meng de sperziebonen met de rest van de olie en leg ze samen met de zalm bij de aardappel.',
     'Leg schijfjes citroen op de zalm en bak alles nog 12 à 15 minuten, tot de zalm net gaar is.'])

rec('chili-sin-carne', 'Chili sin carne met bonen en rijst', 'dinner', 40, 4, ['vegetarian', 'meal_prep'],
    'Een pittige, vegetarische chili vol vezels. Met yoghurt erop voor extra eiwit.',
    [('2 blikken rode kidneybonen (uitgelekt)', 'Bonen kidney- rode blik/glas', 500), ('150 g maïs', 'Mais blik/glas', 150), ('2 rode paprika\'s', 'Paprika rode rauw', 300),
     ('1 ui', 'Ui rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 10), ('2 blikken tomatenblokjes', 'Tomaat in blik', 800),
     ('280 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 280), ('1 el olijfolie', OIL, 15), ('2 tl paprikapoeder', 'Paprikapoeder', 6),
     ('200 g magere Griekse yoghurt', 'Yoghurt Griekse magere', 200), ('Komijn en chilipoeder naar smaak', None, None), SALT],
    ['Kook de rijst volgens de verpakking.',
     'Snipper de ui en de knoflook, snij de paprika in blokjes.',
     'Fruit de ui en de knoflook 3 minuten in de olie, voeg de paprika en de kruiden toe en bak 3 minuten mee.',
     'Voeg de tomatenblokjes, de bonen en de maïs toe en laat 20 minuten zachtjes koken.',
     'Serveer met de rijst en een lepel Griekse yoghurt.'])

rec('kalkoen-roerbak', 'Roerbak met kalkoen, groenten en volkoren noedels', 'dinner', 20, 2, ['high_protein', 'quick'],
    'Snel en mager: kalkoen heeft veel eiwit en bijna geen vet.',
    [('300 g kalkoenfilet', 'Kalkoenfilet rauw', 300), ('140 g volkoren noedels of spaghetti (droog)', 'Pasta volkoren rauw', 140), ('1 rode paprika', 'Paprika rode rauw', 200),
     ('200 g broccoli', 'Broccoli rauw', 200), ('150 g champignons', 'Champignon rauw', 150), ('2 el sojasaus', 'Saus soja-', 30),
     ('1 teentje knoflook', 'Knoflook rauw', 6), ('2 cm gember', 'Gemberwortel', 10), ('2 tl olijfolie', OIL, 10)],
    ['Kook de noedels volgens de verpakking en giet af.',
     'Snij de kalkoen in reepjes en de groenten in stukjes.',
     'Bak de kalkoen in een hete wok of pan 4 minuten in de olie en haal eruit.',
     'Roerbak de groenten met de knoflook en de gember 4 minuten, ze blijven knapperig.',
     'Doe de kalkoen en de noedels terug in de pan, voeg de sojasaus toe en schep alles 1 minuut om.'])

rec('tofu-curry', 'Tofu-curry met kikkererwten en spinazie', 'dinner', 30, 3, ['vegan', 'vegetarian', 'high_protein'],
    'Een plantaardige curry met tofu en kikkererwten: ook zonder vlees genoeg eiwit.',
    [('400 g tofu', 'Tofu onbereid', 400), ('240 g kikkererwten uit blik (uitgelekt)', 'Erwten kikker- blik/glas', 240), ('200 g verse spinazie', 'Spinazie rauw', 200),
     ('1 ui', 'Ui rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 10), ('2 cm gember', 'Gemberwortel', 10), ('2 tl kerriepoeder', 'Kerrie djawa', 10),
     ('200 ml kokosmelk', 'Kokosmelk', 200), ('1 blik tomatenblokjes', 'Tomaat in blik', 400), ('210 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 210),
     ('2 tl olijfolie', OIL, 10), SALT],
    ['Kook de rijst volgens de verpakking.',
     'Dep de tofu droog, snij in blokjes en bak hem in de helft van de olie rondom goudbruin. Haal uit de pan.',
     'Fruit de ui, knoflook en gember 3 minuten in de rest van de olie. Voeg de kerrie toe en bak 1 minuut.',
     'Voeg de tomatenblokjes, de kokosmelk en de kikkererwten toe en laat 10 minuten zachtjes koken.',
     'Roer de spinazie en de tofu erdoor tot de spinazie geslonken is. Serveer met de rijst.'])

rec('kabeljauw-oven', 'Kabeljauw met tomaat, courgette en pesto', 'dinner', 30, 2, ['high_protein'],
    'Witte vis is erg mager en zit vol eiwit. Met krieltjes en groenten uit de oven.',
    [('2 kabeljauwfilets (300 g)', 'Kabeljauw rauw', 300), ('400 g krieltjes met schil', 'Aardappelen m schil gekookt gem', 400), ('250 g kerstomaatjes', 'Tomaat kers- rauw', 250),
     ('1 courgette', 'Courgette rauw', 250), ('1 el groene pesto', 'Pesto groene', 20), ('1 el olijfolie', OIL, 15), ('1/2 citroen', 'Citroen', 50), SALT],
    ['Verwarm de oven voor op 200 °C. Kook de krieltjes 10 minuten voor.',
     'Snij de courgette in halve maantjes. Meng met de tomaatjes, de krieltjes, de olie, peper en zout in een ovenschaal.',
     'Bak 15 minuten in de oven.',
     'Leg de vis erbovenop, smeer er de pesto over en bak nog 10 à 12 minuten. Serveer met een partje citroen.'])

# ---------------------------------------------------------------- snacks
rec('kwark-pindakaas-banaan', 'Kwark met banaan en pindakaas', 'snack', 3, 1, ['high_protein', 'vegetarian', 'quick', 'recovery'],
    'Het snelste eiwitrijke tussendoortje, ook goed voor het slapengaan.',
    [('250 g magere kwark', 'Kwark magere', 250), ('1 banaan', 'Banaan', 100), ('1 el pindakaas (100% pinda)', "Pindakaas 100% pinda's ongezouten", 15), ('Snuf kaneel', 'Kaneel', 1)],
    ['Schep de kwark in een kom.', 'Snij de banaan in schijfjes en leg ze erop.', 'Werk af met de pindakaas en de kaneel.'])

rec('huttenkase-rijstwafels', "Rijstwafels met hüttenkäse en tomaat", 'snack', 5, 1, ['high_protein', 'vegetarian', 'quick'],
    'Knapperig, hartig en licht.',
    [('4 rijstwafels', 'Wafel rijst- naturel z zout', 30), ('150 g hüttenkäse', 'Kaas huttenkase', 150), ('80 g kerstomaatjes', 'Tomaat kers- rauw', 80),
     ('50 g komkommer', 'Komkommer m schil rauw', 50), ('Zwarte peper', None, None)],
    ['Besmeer de rijstwafels met de hüttenkäse.', 'Leg er schijfjes tomaat en komkommer op.', 'Werk af met versgemalen zwarte peper.'])

rec('herstelsmoothie', 'Herstelsmoothie na de training', 'snack', 5, 1, ['high_protein', 'vegetarian', 'quick', 'recovery'],
    'Eiwit en koolhydraten in één glas, binnen het uur na je training.',
    [('250 ml halfvolle melk', 'Melk halfvolle', 250), ('150 g skyr naturel', 'Skyr naturel magere', 150), ('1 banaan', 'Banaan', 100),
     ('30 g havervlokken', 'Vlokken haver-', 30), ('50 g blauwe bessen', 'Bessen blauwe', 50), ('2 tl pindakaas (100% pinda)', "Pindakaas 100% pinda's ongezouten", 10)],
    ['Doe alles in een blender.', 'Mix 30 à 60 seconden tot het glad is.', 'Te dik? Voeg een scheutje melk of water toe.'],
    'Gebruik een bevroren banaan: dan wordt de smoothie lekker koud en romig.')

rec('eieren-hummus', 'Gekookte eieren met hummus en rauwkost', 'snack', 12, 1, ['vegetarian', 'quick'],
    'Een hartig tussendoortje om mee te nemen naar school of werk.',
    [('2 eieren', 'Ei kippen- gekookt gem', 100), ('40 g hummus', 'Hummus naturel', 40), ('1 wortel', 'Wortel rauw gem', 100),
     ('1/2 rode paprika', 'Paprika rode rauw', 80), ('1/4 komkommer', 'Komkommer m schil rauw', 80), ('Snuf zout en peper', None, None)],
    ['Kook de eieren 8 minuten, laat schrikken in koud water en pel ze.',
     'Snij de wortel, paprika en komkommer in staafjes.',
     'Serveer de eieren in helften met een snuf zout en peper, en de groenten met de hummus om in te dippen.'])

if __name__ == '__main__':
    out = ['-- generated by recipes.py (runs as one statement block; a NEVO name that is not found fails the check constraint)']
    for n, r in enumerate(R):
        tags = 'array[' + ','.join(q(t) for t in r['tags']) + ']::text[]'
        steps = 'array[' + ','.join(q(s) for s in r['steps']) + ']::text[]'
        out.append(f"insert into public.recipes (id, title, meal, minutes, servings, tags, intro, steps, tip, position) values ({q(r['id'])}, {q(r['title'])}, {q(r['meal'])}, {r['minutes']}, {r['servings']}, {tags}, {q(r['intro'])}, {steps}, {q(r['tip'])}, {n}) on conflict (id) do update set title = excluded.title, meal = excluded.meal, minutes = excluded.minutes, servings = excluded.servings, tags = excluded.tags, intro = excluded.intro, steps = excluded.steps, tip = excluded.tip, position = excluded.position;")
        out.append(f"delete from public.recipe_ingredients where recipe_id = {q(r['id'])};")
        for i, (label, food, amount) in enumerate(r['ing']):
            fid = f"(select id from public.foods where created_by is null and name = {q(food)} order by source limit 1)" if food else 'null'
            out.append(f"insert into public.recipe_ingredients (recipe_id, position, label, food_id, amount) values ({q(r['id'])}, {i}, {q(label)}, {fid}, {q(amount)});")
    # any NEVO name that did not match leaves food_id null with an amount: the check constraint stops the load
    open('/home/claude/trainbord/supabase/seed/recipes.sql', 'w').write('\n'.join(out) + '\n')
    print(len(R), 'recipes')
