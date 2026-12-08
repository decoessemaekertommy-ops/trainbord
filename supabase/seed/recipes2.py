"""More healthy recipes for the Nutrition section -> supabase/seed/recipes_more.sql.
Same format as recipes.py: each ingredient is (label as shown, NEVO food name or None, amount for the whole recipe in g/ml).
Names are checked against the NEVO list before any SQL is written (python3 recipes2.py /path/to/nevo-names.txt).
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'recipes.py')).read().split("# ---------------------------------------------------------------- breakfast")[0])
R = []
SPICE = lambda label: (label, None, None)
OIL = 'Olie olijf-'

# ---------------------------------------------------------------- breakfast
rec('chia-pudding-mango', 'Chiapudding met kokos en mango', 'breakfast', 5, 1, ['vegan', 'vegetarian', 'meal_prep'],
    'Romige pudding die vanzelf opstijft in de koelkast. Veel vezels en omega-3 uit de chiazaadjes.',
    [('30 g chiazaad', 'Chiazaad gedroogd', 30), ('200 ml sojadrink zonder suiker', 'Drink soja- z suiker verrijkt m calcium en vitamines', 200),
     ('1 tl honing of ahornsiroop', 'Honing', 5), ('1/2 mango', 'Mango', 120), ('10 g geraspte kokos', 'Kokos geraspt gedroogd', 10)],
    ['Roer het chiazaad door de sojadrink met de honing.', 'Roer na 5 minuten nog eens goed, zodat er geen klontjes blijven.',
     'Zet minstens 3 uur of een nacht in de koelkast.', 'Werk af met blokjes mango en de geraspte kokos.'],
    'Wil je meer eiwit? Schep er 100 g magere kwark of skyr onder.')

rec('volkoren-toast-ei-avocado', 'Volkoren toast met avocado en gepocheerd ei', 'breakfast', 12, 1, ['vegetarian', 'quick', 'high_protein'],
    'Een stevig ontbijt met gezonde vetten, eiwit en vezels.',
    [('2 sneden volkoren brood', 'Tarwebrood volkoren grof', 70), ('1/2 avocado', 'Avocado', 80), ('2 eieren', 'Ei kippen- rauw gem', 100),
     ('Scheutje citroensap', 'Sap citroen- vers', 5), ('60 g kerstomaatjes', 'Tomaat kers- rauw', 60), SPICE('Chilivlokken, peper en zout')],
    ['Breng een pannetje water aan de kook en zet het vuur lager tot het net niet meer borrelt.',
     'Breek de eieren een voor een in een kopje en laat ze in het water glijden. Pocheer 3 minuten.',
     'Rooster ondertussen het brood en prak de avocado met citroensap, peper en zout.',
     'Besmeer het brood met de avocado, leg de eieren erop en werk af met de tomaatjes en chilivlokken.'])

rec('havermout-appel-kaneel', 'Warme havermout met appel en kaneel', 'breakfast', 10, 1, ['vegetarian', 'quick'],
    'Verwarmend ontbijt dat lang verzadigt, met noten voor wat extra crunch.',
    [('50 g havervlokken', 'Vlokken haver-', 50), ('250 ml halfvolle melk', 'Melk halfvolle', 250), ('1 appel', 'Appel m schil gem', 150),
     ('15 g walnoten', 'Noten wal- ongezouten', 15), ('Snuf kaneel', 'Kaneel', 1), ('1 tl honing', 'Honing', 5)],
    ['Breng de melk met de havervlokken aan de kook en laat 4 à 5 minuten zacht koken. Roer af en toe.',
     'Rasp de helft van de appel erdoor, snij de rest in blokjes.',
     'Schep in een kom en werk af met de appelblokjes, de gehakte walnoten, kaneel en honing.'],
    'Plantaardig? Neem havermelk of sojadrink en ahornsiroop in plaats van honing.')

rec('shakshuka', 'Shakshuka met kikkererwten', 'breakfast', 25, 2, ['vegetarian', 'high_protein'],
    'Eieren gegaard in een pittige tomatensaus. Lekker als weekendontbijt of als snelle avondmaaltijd.',
    [('1 ui', 'Ui rauw', 120), ('1 rode paprika', 'Paprika rode rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 8), ('1 el olijfolie', OIL, 10),
     ('1 blik tomatenblokjes', 'Tomaat in blik', 400), ('120 g kikkererwten uit blik (uitgelekt)', 'Erwten kikker- blik/glas', 120), ('4 eieren', 'Ei kippen- rauw gem', 200),
     ('30 g feta', 'Kaas Feta', 30), ('2 sneden volkoren brood', 'Tarwebrood volkoren grof', 70), SPICE('Komijn, paprikapoeder, peper en zout')],
    ['Fruit de ui, paprika en knoflook 5 minuten in de olie.', 'Voeg de kruiden, tomaten en kikkererwten toe en laat 10 minuten pruttelen.',
     'Maak 4 kuiltjes in de saus, breek er de eieren in en leg een deksel op de pan. Laat 5 à 7 minuten garen tot het wit gestold is.',
     'Verkruimel de feta erover en serveer met het brood.'])

rec('smoothie-bowl-bessen', 'Smoothie bowl met bosvruchten en skyr', 'breakfast', 7, 1, ['high_protein', 'vegetarian', 'quick', 'recovery'],
    'Fris, dik en vol eiwit. Ideaal na een ochtendtraining.',
    [('150 g diepvries bosvruchten', 'Bessen bos-', 150), ('1 banaan', 'Banaan', 100), ('150 g skyr naturel', 'Skyr naturel magere', 150),
     ('50 ml halfvolle melk', 'Melk halfvolle', 50), ('20 g havervlokken', 'Vlokken haver-', 20), ('10 g pompoenpitten', 'Pompoenpitten', 10)],
    ['Mix de bosvruchten, de helft van de banaan, de skyr en de melk dik en glad in een blender.',
     'Schep in een kom.', 'Werk af met de rest van de banaan in schijfjes, de havervlokken en de pompoenpitten.'],
    'Te dik om te mixen? Voeg telkens een klein scheutje melk toe.')

rec('ontbijtwrap-ei-spinazie', 'Ontbijtwrap met roerei, spinazie en kaas', 'breakfast', 10, 1, ['high_protein', 'vegetarian', 'quick'],
    'Om mee te nemen: in folie gerold blijft hij een uur warm.',
    [('1 volkoren wrap', 'Wrap/tortilla obv tarwe volkoren', 60), ('2 eieren', 'Ei kippen- rauw gem', 100), ('50 g verse spinazie', 'Spinazie rauw', 50),
     ('20 g geraspte kaas 30+', 'Kaas 30+ belegen', 20), ('1 tl olijfolie', OIL, 5), SPICE('Peper en zout')],
    ['Laat de spinazie in de olie slinken.', 'Klop de eieren los met peper en zout en roer ze bij de spinazie tot een zacht roerei.',
     'Warm de wrap kort op in een droge pan.', 'Leg het roerei en de kaas op de wrap en rol hem op.'])

rec('kwark-granola-fruit', 'Kwarkbowl met zelfgemaakte granola', 'breakfast', 25, 4, ['high_protein', 'vegetarian', 'meal_prep'],
    'Zelf granola maken is simpel en bevat veel minder suiker dan uit de winkel. Genoeg voor 4 ontbijten.',
    [('120 g havervlokken', 'Vlokken haver-', 120), ('40 g amandelen', 'Noten amandelen z vliesje ongezouten', 40), ('20 g pompoenpitten', 'Pompoenpitten', 20),
     ('2 el honing', 'Honing', 30), ('1 el kokosolie', 'Olie kokos-', 10), ('1 kg magere kwark', 'Kwark magere', 1000), ('300 g aardbeien', 'Aardbeien', 300), ('Snuf kaneel', 'Kaneel', 2)],
    ['Verwarm de oven voor op 160 °C.', 'Smelt de kokosolie met de honing en meng met de havervlokken, gehakte amandelen, pompoenpitten en kaneel.',
     'Verspreid op een bakplaat met bakpapier en bak 15 à 18 minuten. Schep halverwege om. Laat afkoelen: dan wordt hij knapperig.',
     'Schep per ontbijt 250 g kwark in een kom met een kwart van de granola en de aardbeien.'],
    'De granola blijft 2 weken goed in een afgesloten pot.')

rec('roggebrood-huttenkase', 'Roggebrood met hüttenkäse, radijs en komkommer', 'breakfast', 5, 1, ['high_protein', 'vegetarian', 'quick'],
    'Fris en hartig, met veel vezels uit het roggebrood.',
    [('2 sneden roggebrood', 'Roggebrood volkoren', 80), ('150 g hüttenkäse', 'Kaas huttenkase', 150), ('80 g komkommer', 'Komkommer m schil rauw', 80),
     ('Handvol bieslook', 'Bieslook vers', 3), SPICE('Zwarte peper')],
    ['Besmeer het roggebrood dik met de hüttenkäse.', 'Leg er dunne plakjes komkommer op.', 'Werk af met fijngesneden bieslook en zwarte peper.'])

# ---------------------------------------------------------------- lunch
rec('griekse-salade-kip', 'Griekse salade met gegrilde kip', 'lunch', 20, 2, ['high_protein', 'quick'],
    'Knapperige groenten, feta en kip: fris en verzadigend.',
    [('250 g kipfilet', 'Kipfilet rauw', 250), ('1 romaine sla', 'Sla romaine rauw', 150), ('200 g tomaten', 'Tomaat rauw gem', 200),
     ('1/2 komkommer', 'Komkommer m schil rauw', 150), ('1/2 rode ui', 'Ui rode rauw', 50), ('50 g feta', 'Kaas Feta', 50),
     ('2 el olijfolie', OIL, 20), ('1 el citroensap', 'Sap citroen- vers', 15), ('2 sneden volkoren brood', 'Tarwebrood volkoren grof', 70), SPICE('Oregano, peper en zout')],
    ['Kruid de kip met oregano, peper en zout en gril of bak hem in 1 tl olie 5 à 6 minuten per kant. Snij in reepjes.',
     'Snij de sla, tomaten, komkommer en ui.', 'Meng de rest van de olie met het citroensap en giet over de salade.',
     'Verdeel over 2 borden, leg de kip erop en verkruimel de feta erover. Serveer met het brood.'])

rec('falafelbowl', 'Bowl met gebakken kikkererwten, bulgur en tahin', 'lunch', 25, 2, ['vegan', 'vegetarian', 'meal_prep'],
    'Krokante kruidige kikkererwten met bulgur en een romige tahinsaus. Volledig plantaardig.',
    [('100 g bulgur (droog)', 'Tarwe gebroken bulgur rauw', 100), ('240 g kikkererwten uit blik (uitgelekt)', 'Erwten kikker- blik/glas', 240),
     ('1 el olijfolie', OIL, 10), ('150 g kerstomaatjes', 'Tomaat kers- rauw', 150), ('1/2 komkommer', 'Komkommer m schil rauw', 150),
     ('50 g rode kool', 'Kool rode rauw', 50), ('2 el tahin', 'Pasta sesam- tahin m toegevoegd zout', 30), ('1 el citroensap', 'Sap citroen- vers', 15),
     SPICE('Komijn, paprikapoeder, peper en zout')],
    ['Giet kokend water over de bulgur (1 deel bulgur, 2 delen water) en laat 10 minuten wellen met een deksel.',
     'Dep de kikkererwten droog en bak ze 8 à 10 minuten krokant in de olie met komijn, paprikapoeder en zout.',
     'Snij de tomaatjes, komkommer en rode kool.',
     'Roer de tahin los met het citroensap en 3 el water tot een gladde saus.',
     'Verdeel de bulgur, groenten en kikkererwten over 2 kommen en giet de saus erover.'])

rec('pompoensoep-linzen', 'Pompoensoep met rode linzen', 'lunch', 35, 4, ['vegan', 'vegetarian', 'meal_prep'],
    'Fluweelzachte herfstsoep, met linzen voor extra eiwit en vezels.',
    [('800 g pompoen (geschild)', 'Pompoen rauw', 800), ('1 ui', 'Ui rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 8),
     ('150 g rode linzen (droog)', 'Linzen rode gekookt', 360), ('1 l groentebouillon', 'Bouillon v blokje bereid', 1000), ('100 ml kokosmelk', 'Kokosmelk', 100),
     ('1 el olijfolie', OIL, 10), ('Stukje gember', 'Gemberwortel', 10), SPICE('Kerriepoeder, peper en zout')],
    ['Snij de pompoen in blokjes en snipper de ui, knoflook en gember.', 'Fruit de ui, knoflook en gember 3 minuten in de olie met de kerriepoeder.',
     'Voeg de pompoen, de gespoelde linzen en de bouillon toe en laat 20 minuten zacht koken.',
     'Mix glad, roer de kokosmelk erdoor en breng op smaak met peper en zout.'],
    'Vries porties in: de soep blijft 3 maanden goed.')

rec('wrap-kalkoen-hummus', 'Volkoren wrap met kalkoen, hummus en rauwkost', 'lunch', 7, 1, ['high_protein', 'quick'],
    'Snel klaar en makkelijk mee te nemen.',
    [('1 volkoren wrap', 'Wrap/tortilla obv tarwe volkoren', 60), ('30 g hummus', 'Hummus naturel', 30), ('80 g kalkoenfilet (vleeswaar)', 'Kalkoenfilet (vleeswaar)', 80),
     ('1 wortel', 'Wortel rauw gem', 80), ('Handvol rucola', 'Sla rucola rauw', 20), ('40 g komkommer', 'Komkommer m schil rauw', 40)],
    ['Besmeer de wrap met de hummus.', 'Rasp de wortel grof en snij de komkommer in reepjes.',
     'Beleg met de kalkoen, rucola, wortel en komkommer en rol strak op.'])

rec('quinoasalade-zalm', 'Quinoasalade met gerookte zalm en asperges', 'lunch', 20, 2, ['high_protein'],
    'Een feestelijke lunch met omega-3 uit de zalm.',
    [('120 g quinoa (droog)', 'Quinoa rauw', 120), ('150 g gerookte zalm', 'Zalm gerookt', 150), ('200 g groene asperges', 'Asperge groene rauw', 200),
     ('1/2 avocado', 'Avocado', 80), ('40 g rucola', 'Sla rucola rauw', 40), ('1 el olijfolie', OIL, 10), ('1 el citroensap', 'Sap citroen- vers', 15), SPICE('Dille, peper en zout')],
    ['Kook de quinoa 12 à 15 minuten en laat uitlekken.', 'Kook of gril de asperges 4 à 5 minuten beetgaar en snij ze in stukken.',
     'Meng de olie, het citroensap, dille, peper en zout.', 'Meng de quinoa met de rucola, asperges en avocado en leg de zalm erop. Giet de dressing erover.'])

rec('erwtensoep-licht', 'Doperwtensoep met munt en kip', 'lunch', 20, 3, ['quick', 'meal_prep'],
    'Lichte, groene soep die in 20 minuten klaar is, met diepvrieserwten.',
    [('600 g diepvries doperwten', 'Doperwten diepvries gekookt', 600), ('1 ui', 'Ui rauw', 120), ('1 l groentebouillon', 'Bouillon v blokje bereid', 1000),
     ('Handvol verse munt', 'Munt vers', 5), ('1 el olijfolie', OIL, 10), ('100 g magere Griekse yoghurt', 'Yoghurt Griekse magere', 100),
     ('90 g kipfilet (vleeswaar) in reepjes', 'Kipfilet (vleeswaar)', 90), SPICE('Peper en zout')],
    ['Fruit de ui 3 minuten in de olie.', 'Voeg de erwten en de bouillon toe en kook 8 minuten.',
     'Voeg de munt toe en mix glad. Breng op smaak met peper en zout.', 'Serveer met een lepel yoghurt en de reepjes kip.'])

rec('linzensalade-feta', 'Linzensalade met geroosterde groenten en feta', 'lunch', 35, 3, ['vegetarian', 'meal_prep'],
    'Blijft dagen goed in de koelkast: ideaal om mee te nemen.',
    [('250 g groene linzen (gekookt)', 'Linzen groene en bruine gekookt', 250), ('1 courgette', 'Courgette rauw', 250), ('1 rode paprika', 'Paprika rode rauw', 150),
     ('1 rode ui', 'Ui rode rauw', 100), ('1 el olijfolie', OIL, 15), ('75 g feta', 'Kaas Feta', 75), ('60 g rucola', 'Sla rucola rauw', 60),
     ('1 el balsamicoazijn', 'Azijn balsamico', 15), SPICE('Tijm, peper en zout')],
    ['Verwarm de oven voor op 200 °C.', 'Snij de courgette, paprika en ui in stukken, meng met de olie, tijm, peper en zout en rooster 25 minuten.',
     'Meng de linzen met de geroosterde groenten en de balsamicoazijn.', 'Schep de rucola erdoor en verkruimel de feta erover.'])

rec('tofu-noedelsoep', 'Aziatische noedelsoep met tofu en paksoi', 'lunch', 20, 2, ['vegan', 'vegetarian', 'quick'],
    'Geurige bouillon met gember, volkoren noedels en veel groenten.',
    [('200 g tofu', 'Tofu onbereid', 200), ('100 g volkoren noedels of spaghetti (droog)', 'Pasta volkoren rauw', 100), ('2 paksoi', 'Paksoi rauw', 250),
     ('100 g champignons', 'Champignon rauw', 100), ('1 l groentebouillon', 'Bouillon v blokje bereid', 1000), ('2 el sojasaus', 'Ketjap zout', 20),
     ('Stukje gember', 'Gemberwortel', 10), ('1 teentje knoflook', 'Knoflook rauw', 4), ('1 tl sesamolie', 'Olie sesam-', 5), SPICE('Chilivlokken')],
    ['Breng de bouillon aan de kook met de geraspte gember, knoflook en sojasaus.', 'Snij de tofu in blokjes en bak ze krokant in de sesamolie.',
     'Kook de noedels mee in de bouillon volgens de verpakking. Voeg de laatste 3 minuten de champignons en de paksoi toe.',
     'Schep in kommen, leg de tofu erop en werk af met chilivlokken.'])

# ---------------------------------------------------------------- dinner
rec('kip-zoete-aardappel-traybake', 'Ovenschotel met kip, zoete aardappel en broccoli', 'dinner', 40, 2, ['high_protein', 'meal_prep'],
    'Alles op één bakplaat: weinig afwas, veel eiwit en groenten.',
    [('300 g kipfilet', 'Kipfilet rauw', 300), ('400 g zoete aardappel', 'Aardappel zoete rauw', 400), ('300 g broccoli', 'Broccoli rauw', 300),
     ('1 rode ui', 'Ui rode rauw', 100), ('1,5 el olijfolie', OIL, 15), SPICE('Paprikapoeder, knoflookpoeder, peper en zout')],
    ['Verwarm de oven voor op 200 °C.', 'Snij de zoete aardappel in blokjes en de ui in partjes. Meng met 1 el olie en de kruiden en bak 15 minuten.',
     'Snij de kip in blokjes, meng met de rest van de olie en de kruiden. Voeg samen met de broccoliroosjes toe.',
     'Bak nog 15 à 18 minuten tot de kip gaar is.'],
    'Verdeel in bakjes: 3 dagen goed in de koelkast.')

rec('kipgehaktballetjes-couscous', 'Kipgehaktballetjes in tomatensaus met volkoren couscous', 'dinner', 35, 3, ['high_protein', 'meal_prep'],
    'Mager gehakt met kruiden, in een saus vol groenten.',
    [('400 g kippengehakt', 'Gehakt kippen- rauw', 400), ('1 ei', 'Ei kippen- rauw gem', 50), ('1 ui', 'Ui rauw', 120), ('1 courgette', 'Courgette rauw', 250),
     ('1 blik tomatenblokjes', 'Tomaat in blik', 400), ('180 g volkoren couscous (droog)', 'Couscous volkoren rauw', 180), ('1 el olijfolie', OIL, 10),
     ('Handvol peterselie', 'Peterselie vers', 10), SPICE('Komijn, kaneel, paprikapoeder, peper en zout')],
    ['Meng het gehakt met het ei, de helft van de fijngesneden peterselie, komijn, peper en zout. Draai er 15 balletjes van.',
     'Bak de balletjes rondom bruin in de olie en neem ze uit de pan.', 'Fruit de ui en de blokjes courgette 5 minuten. Voeg de tomaten en een snuf kaneel toe.',
     'Leg de balletjes terug in de saus en laat 12 minuten pruttelen met een deksel.',
     'Giet kokend water over de couscous (evenveel als couscous), laat 5 minuten wellen en maak los met een vork. Werk af met de rest van de peterselie.'])

rec('vegan-chili-zoete-aardappel', 'Chili met zwarte bonen en zoete aardappel', 'dinner', 40, 4, ['vegan', 'vegetarian', 'meal_prep'],
    'Een volle, licht pittige pot met bonen, zoete aardappel en rijst. Plantaardig en eiwitrijk.',
    [('1 ui', 'Ui rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 8), ('1 el olijfolie', OIL, 10), ('500 g zoete aardappel', 'Aardappel zoete rauw', 500),
     ('2 blikken zwarte bonen (uitgelekt)', 'Bonen zwarte blik/glas', 480), ('1 blik tomatenblokjes', 'Tomaat in blik', 400), ('140 g maïs', 'Mais blik/glas', 140),
     ('200 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 200), ('1 limoen', 'Limoen', 60), SPICE('Komijn, chilipoeder, paprikapoeder, peper en zout')],
    ['Fruit de ui en knoflook 3 minuten in de olie met de kruiden.', 'Voeg de zoete aardappel in kleine blokjes, de tomaten en 200 ml water toe en laat 15 minuten zacht koken.',
     'Voeg de bonen en de maïs toe en laat nog 10 minuten pruttelen.', 'Kook ondertussen de rijst.', 'Serveer met de rijst en een partje limoen.'])

rec('zalm-pesto-pasta', 'Volkoren pasta met zalm, spinazie en pesto', 'dinner', 20, 2, ['high_protein', 'quick'],
    'Snel, groen en vol omega-3.',
    [('160 g volkoren pasta (droog)', 'Pasta volkoren rauw', 160), ('250 g zalmfilet', 'Zalm kweek- rauw', 250), ('150 g verse spinazie', 'Spinazie rauw', 150),
     ('150 g kerstomaatjes', 'Tomaat kers- rauw', 150), ('2 el groene pesto', 'Pesto groene', 30), ('1 tl olijfolie', OIL, 5), SPICE('Peper en zout')],
    ['Kook de pasta beetgaar.', 'Bak de zalm 3 à 4 minuten per kant in de olie en maak in stukken.',
     'Halveer de tomaatjes en laat ze samen met de spinazie 2 minuten slinken in de pan.',
     'Meng de pasta met de pesto, de groenten en de zalm. Breng op smaak met peper.'])

rec('wokschotel-tempeh', 'Wokschotel met tempeh, broccoli en pindasaus', 'dinner', 25, 2, ['vegan', 'vegetarian'],
    'Tempeh is gefermenteerde soja: veel eiwit en een nootachtige smaak.',
    [('200 g tempeh', 'Tempeh onbereid', 200), ('300 g broccoli', 'Broccoli rauw', 300), ('1 rode paprika', 'Paprika rode rauw', 150), ('100 g tauge', 'Tauge rauw', 100),
     ('140 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 140), ('2 el pindakaas (100% pinda)', "Pindakaas 100% pinda's ongezouten", 30), ('2 el sojasaus', 'Ketjap zout', 20),
     ('1 tl wokolie', 'Olie wok-', 10), ('1 limoen', 'Limoen', 60), SPICE('Gember, knoflook en chili')],
    ['Kook de rijst.', 'Snij de tempeh in reepjes en bak ze goudbruin in de olie.', 'Wok de broccoli en paprika 5 minuten mee met gember, knoflook en chili.',
     'Roer de pindakaas los met de sojasaus, het sap van de limoen en 4 el warm water.', 'Voeg de tauge en de saus toe, roer 1 minuut om en serveer met de rijst.'])

rec('kabeljauw-ovenaardappel', 'Kabeljauw met krieltjes uit de oven en sperziebonen', 'dinner', 35, 2, ['high_protein'],
    'Een klassiek, licht bord met magere vis.',
    [('300 g kabeljauwfilet', 'Kabeljauw rauw', 300), ('400 g krieltjes', 'Aardappelen nieuwe rauw', 400), ('300 g sperziebonen', 'Bonen sperzie- rauw', 300),
     ('1,5 el olijfolie', OIL, 15), ('1 citroen', 'Citroen', 80), SPICE('Rozemarijn, peper en zout')],
    ['Verwarm de oven voor op 210 °C.', 'Halveer de krieltjes, meng met 1 el olie, rozemarijn, peper en zout en rooster 25 minuten.',
     'Leg de laatste 12 minuten de vis met plakjes citroen en de rest van de olie mee op de plaat.',
     'Kook ondertussen de sperziebonen 6 à 8 minuten.'])

rec('bloemkoolcurry', 'Bloemkoolcurry met kikkererwten en spinazie', 'dinner', 30, 3, ['vegan', 'vegetarian', 'meal_prep'],
    'Romige curry met kokosmelk. Lekker met rijst of naan.',
    [('1 bloemkool', 'Kool bloem- rauw', 600), ('1 ui', 'Ui rauw', 150), ('2 teentjes knoflook', 'Knoflook rauw', 8), ('Stukje gember', 'Gemberwortel', 10),
     ('240 g kikkererwten uit blik (uitgelekt)', 'Erwten kikker- blik/glas', 240), ('200 ml lichte kokosmelk', 'Kokosmelk', 200), ('1 blik tomatenblokjes', 'Tomaat in blik', 400),
     ('100 g verse spinazie', 'Spinazie rauw', 100), ('180 g zilvervliesrijst (droog)', 'Rijst zilvervlies- rauw', 180), ('1 el olijfolie', OIL, 10),
     SPICE('Kerriepoeder, komijn, kurkuma en zout')],
    ['Kook de rijst.', 'Fruit de ui, knoflook en gember met de kruiden 3 minuten in de olie.',
     'Voeg de bloemkoolroosjes, tomaten en kokosmelk toe en laat 15 minuten zacht koken met een deksel.',
     'Roer de kikkererwten en de spinazie erdoor en verwarm nog 3 minuten. Serveer met de rijst.'])

rec('biefstuk-groenten', 'Biefstuk met geroosterde groenten en gepofte zoete aardappel', 'dinner', 45, 2, ['high_protein', 'recovery'],
    'Mager rundvlees met veel ijzer, goed na een zware trainingsdag.',
    [('2 runderbiefstukken', 'Runderbiefstuk rauw', 260), ('2 zoete aardappelen', 'Aardappel zoete rauw', 400), ('1 courgette', 'Courgette rauw', 250),
     ('250 g champignons', 'Champignon rauw', 250), ('1 el olijfolie', OIL, 15), SPICE('Rozemarijn, peper en zout')],
    ['Verwarm de oven voor op 200 °C. Prik gaatjes in de zoete aardappelen en bak ze 40 minuten.',
     'Rooster de courgette en champignons de laatste 20 minuten mee met de helft van de olie, rozemarijn, peper en zout.',
     'Bak de biefstukken in de rest van de olie in een hete pan 2 à 3 minuten per kant. Laat 3 minuten rusten onder folie.',
     'Snij de aardappelen open en serveer met de groenten en de biefstuk.'])

rec('ovenomelet-groenten', 'Frittata met groenten en geitenkaas', 'dinner', 30, 3, ['vegetarian', 'high_protein', 'meal_prep'],
    'Lekker warm en koud. Neem de restjes mee als lunch.',
    [('8 eieren', 'Ei kippen- rauw gem', 400), ('1 courgette', 'Courgette rauw', 250), ('1 rode paprika', 'Paprika rode rauw', 150), ('100 g verse spinazie', 'Spinazie rauw', 100),
     ('60 g verse geitenkaas', 'Kaas geiten- verse', 60), ('1 el olijfolie', OIL, 10), ('3 sneden volkoren brood', 'Tarwebrood volkoren grof', 105), SPICE('Peper en zout')],
    ['Verwarm de oven voor op 190 °C.', 'Bak de courgette en paprika in blokjes 5 minuten in een ovenvaste pan. Laat de spinazie meeslinken.',
     'Klop de eieren los met peper en zout en giet over de groenten. Verkruimel de geitenkaas erover.',
     'Bak 15 à 18 minuten in de oven tot het midden gestold is. Serveer met het brood.'])

rec('garnalen-courgetti', 'Garnalen met courgetti en tomaat', 'dinner', 20, 2, ['high_protein', 'quick'],
    'Courgette in slierten in plaats van pasta: licht, met een volkoren pasta-optie erbij.',
    [('250 g gepelde garnalen', 'Garnalen roze gekookt', 250), ('2 courgettes', 'Courgette rauw', 500), ('250 g kerstomaatjes', 'Tomaat kers- rauw', 250),
     ('2 teentjes knoflook', 'Knoflook rauw', 8), ('1 el olijfolie', OIL, 10), ('100 g volkoren pasta (droog)', 'Pasta volkoren rauw', 100),
     ('20 g Parmezaanse kaas', 'Kaas Parmezaanse', 20), SPICE('Chilivlokken, peper en zout')],
    ['Kook de pasta beetgaar.', 'Draai of snij de courgettes in lange slierten.', 'Bak de knoflook en de gehalveerde tomaatjes 3 minuten in de olie met chilivlokken.',
     'Voeg de garnalen en de courgetti toe en bak 2 à 3 minuten tot alles warm is.', 'Meng met de pasta en werk af met de Parmezaanse kaas.'])

# ---------------------------------------------------------------- snacks
rec('energieballetjes', 'Energieballetjes met dadels en havermout', 'snack', 15, 12, ['vegan', 'vegetarian', 'meal_prep'],
    'Zoete hapjes zonder toegevoegde suiker. Goed voor onderweg of vlak voor een training.',
    [('150 g ontpitte dadels', 'Dadels gedroogd', 150), ('80 g havervlokken', 'Vlokken haver-', 80), ('50 g amandelen', 'Noten amandelen z vliesje ongezouten', 50),
     ('2 el pindakaas (100% pinda)', "Pindakaas 100% pinda's ongezouten", 30), ('1 el cacaopoeder', 'Cacaopoeder', 8), ('1 el kokos', 'Kokos geraspt gedroogd', 8)],
    ['Week de dadels 10 minuten in warm water als ze hard zijn en laat uitlekken.', 'Maal alles behalve de kokos fijn in een keukenmachine tot een plakkerige massa.',
     'Draai er 12 balletjes van en rol ze door de kokos.', 'Bewaar in de koelkast.'],
    'Ze blijven 1 week goed in de koelkast en 2 maanden in de diepvries.')

rec('edamame-zeezout', 'Edamame met zeezout en limoen', 'snack', 8, 2, ['vegan', 'vegetarian', 'quick', 'high_protein'],
    'Plantaardig eiwit om uit het vuistje te eten.',
    [('300 g edamame in de peul (diepvries)', 'Bonen soja- gekookt', 200), ('1/2 limoen', 'Limoen', 30), SPICE('Grof zeezout en chilivlokken')],
    ['Kook de edamame 4 à 5 minuten in water met zout.', 'Laat uitlekken en bestrooi met zeezout, chilivlokken en limoensap.', 'Eet de boontjes uit de peul.'])

rec('appel-pindakaas', 'Appelschijven met pindakaas en granola', 'snack', 3, 1, ['vegetarian', 'quick'],
    'Knapperig, zoet en zout: klaar in 3 minuten.',
    [('1 appel', 'Appel m schil gem', 150), ('1 el pindakaas (100% pinda)', "Pindakaas 100% pinda's ongezouten", 15), ('10 g havervlokken', 'Vlokken haver-', 10), ('Snuf kaneel', 'Kaneel', 1)],
    ['Snij de appel in ronde schijven en steek het klokhuis eruit.', 'Besmeer met de pindakaas.', 'Strooi de havervlokken en kaneel erover.'])

rec('chocolade-eiwitpudding', 'Chocolade-eiwitpudding van kwark', 'snack', 3, 1, ['high_protein', 'vegetarian', 'quick', 'recovery'],
    'Smaakt als chocoladepudding, met 30 g eiwit. Ook goed voor het slapengaan.',
    [('250 g magere kwark', 'Kwark magere', 250), ('1 el cacaopoeder', 'Cacaopoeder', 8), ('1 tl honing', 'Honing', 7), ('50 g frambozen', 'Frambozen', 50)],
    ['Roer de cacaopoeder en de honing door de kwark tot hij egaal bruin is.', 'Werk af met de frambozen.'])

rec('notenmix-fruit', 'Notenmix met gedroogd fruit', 'snack', 2, 4, ['vegan', 'vegetarian', 'quick'],
    'Een handje per dag: gezonde vetten en snelle energie voor lange trainingen.',
    [('40 g amandelen', 'Noten amandelen z vliesje ongezouten', 40), ('40 g walnoten', 'Noten wal- ongezouten', 40), ('30 g cashewnoten', 'Noten cashew- ongezouten', 30),
     ('30 g pompoenpitten', 'Pompoenpitten', 30), ('40 g rozijnen', 'Rozijnen gedroogd', 40)],
    ['Meng alles in een pot of bakje.', 'Verdeel in 4 porties van ongeveer 45 g.'],
    'Neem een portie mee voor een lange fietstocht of een wedstrijddag.')

rec('rauwkost-tzatziki', 'Rauwkost met tzatziki', 'snack', 10, 2, ['vegetarian', 'quick'],
    'Fris en licht, met Griekse yoghurt als dip.',
    [('200 g magere Griekse yoghurt', 'Yoghurt Griekse magere', 200), ('1/2 komkommer', 'Komkommer m schil rauw', 150), ('1 teentje knoflook', 'Knoflook rauw', 4),
     ('2 wortels', 'Wortel rauw gem', 200), ('1 rode paprika', 'Paprika rode rauw', 150), ('Handvol munt of dille', 'Munt vers', 3), SPICE('Peper en zout')],
    ['Rasp de helft van de komkommer, knijp het vocht eruit en meng met de yoghurt, geperste knoflook, fijngesneden munt, peper en zout.',
     'Snij de wortels, paprika en de rest van de komkommer in staafjes.', 'Dip de groenten in de tzatziki.'])

if __name__ == '__main__':
    names = set(open(sys.argv[1]).read().split('\n')) if len(sys.argv) > 1 else None
    missing = [(r['id'], f) for r in R for (_, f, _) in r['ing'] if f and names is not None and f not in names]
    if missing:
        print('NOT IN NEVO:', missing); sys.exit(1)
    assert all(t in ('high_protein', 'vegetarian', 'vegan', 'quick', 'meal_prep', 'recovery') for r in R for t in r['tags'])
    assert len({r['id'] for r in R}) == len(R)
    out = ['-- generated by recipes2.py: more healthy recipes (positions from 100 on, after recipes.sql)']
    for n, r in enumerate(R):
        tags = 'array[' + ','.join(q(t) for t in r['tags']) + ']::text[]'
        steps = 'array[' + ','.join(q(s) for s in r['steps']) + ']::text[]'
        out.append(f"insert into public.recipes (id, title, meal, minutes, servings, tags, intro, steps, tip, position) values ({q(r['id'])}, {q(r['title'])}, {q(r['meal'])}, {r['minutes']}, {r['servings']}, {tags}, {q(r['intro'])}, {steps}, {q(r['tip'])}, {100 + n}) on conflict (id) do update set title = excluded.title, meal = excluded.meal, minutes = excluded.minutes, servings = excluded.servings, tags = excluded.tags, intro = excluded.intro, steps = excluded.steps, tip = excluded.tip, position = excluded.position;")
        out.append(f"delete from public.recipe_ingredients where recipe_id = {q(r['id'])};")
        for i, (label, food, amount) in enumerate(r['ing']):
            fid = f"(select id from public.foods where created_by is null and name = {q(food)} order by source limit 1)" if food else 'null'
            out.append(f"insert into public.recipe_ingredients (recipe_id, position, label, food_id, amount) values ({q(r['id'])}, {i}, {q(label)}, {fid}, {q(amount)});")
    open(os.path.join(HERE, 'recipes_more.sql'), 'w').write('\n'.join(out) + '\n')
    from collections import Counter
    print(len(R), 'recipes', dict(Counter(r['meal'] for r in R)))
