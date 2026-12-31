// An easier and a harder version for every exercise (regression and progression), by the kind of movement in its name.
// Exercises with their own hand-written versions (generator.json: e and h) keep those; everything else, also the names in
// programs and a coach's own exercises, goes through the rules below. The first rule that fits the name counts.
// The texts are Dutch, like all exercise texts; the translations are in exercises-<lang>.json.
type Choice = string | [text: string, need: boolean, when: RegExp];   // need: only when the name fits; otherwise: only when it does not
type Rule = [RegExp, Choice | Choice[], Choice | Choice[]];
export type Steps = { easier: string; harder: string };

/** Not an exercise you make easier or harder: warm-up, cool-down, rest. */
const NONE = /^(opwarm|dynamische opwarming|warm[- ]?up|cool|lichte cooldown|inlopen|uitlopen|loslopen|inzwemmen|uitzwemmen|infietsen|uitfietsen|inrijden|uitrijden|rust\b|rustdag|rustig(?!.*(hometrainer|duurloop|duurwerk|cardio))|pauze|test\b|wedstrijd|savasana)|simulatie/;

const RULES: Rule[] = [
  // core exercises (and one lunge) that the wider rules below would describe wrongly
  [/knieën intrekken op een (fitbal|swissball)/, 'Alleen de plank met je schenen op de bal', 'Heupen hoog intrekken met gestrekte benen'],
  [/reverse crunch aan de trx/, 'Alleen de plank met je voeten in de TRX', 'Benen gestrekt en heupen hoog'],
  [/omgekeerde plank/, 'Omgekeerde plank zonder het been te heffen', 'Been 2 s bovenaan houden'],
  [/zijbrug met heupabductie/, 'Gewone zijplank, of op de knieën', 'Bovenste been 3 s hoog houden'],
  [/fietscrunch|elleboog naar knie/, 'Eén voet op de grond, en één kant per keer', 'Benen lager strekken, en 2 s aanspannen per kant'],
  [/hielen tikken/, 'Schouders lager houden, en kleinere tikken', 'Voeten verder weg zetten, en trager tikken'],
  [/zijwaarts buigen met dumbbell/, 'Lichter, met een kleinere beweging', 'Zwaarder, en 3 s zakken'],
  [/houthakker aan de kabel|^staande lift aan de kabel/, 'Lichter, op beide knieën', 'In uitvalspas, of 3 s terug'],
  [/lateral lunge/, 'Kleinere stap opzij, en minder diep zakken', 'Met een dumbbell voor de borst, of 2 s stil onderaan'],
  [/circuit|finisher|small-sided|^(amrap|emom|tabata|hiit|\d+ rondes|\d+ rounds|for time|metcon|hyrox)/, 'Minder rondes, of na elke ronde 30 s extra rust', 'Eén ronde meer, of dezelfde rondes sneller'],
  [/foamroll|foam roll|op de foamroller/, 'Meer steunen op handen en voeten, zodat er minder druk is', 'Meer gewicht op de rol, en 30 s stilhouden op een stijve plek'],
  [/stretch|\brek(ken)?\b|yoga|spreidzit|spreidhouding|childs?.?s? pose|kindhouding|^(?!.*push-?up).*(cobra|sfinx|sphinx)|enkel op de knie|knie(ën)? naar de borst|knie over het lichaam|liggende cross-over|naar het plafond|tenen aantikken|staand tenen|spagaat|figuur 4|forward fold|voorwaartse buiging|duif|duiven|pigeon|\bhond\b|downward|krijger|warrior|zonnegroet|happy baby|adelaar|borst openen|groiners/, 'Minder ver gaan, en steunen op een stoel, band of kussen', '45 tot 60 s vasthouden en bij elke uitademing iets verder gaan'],
  [/^(jab|cross$|lead |rear (hook|uppercut)|uppercut|linkse hoek|rechtse|shadow|heavy bag|pad work|speed punch|boxing (stance|footwork)|slip|roll \(duck|stoot tegen|bob and weave(?! squat))|boks(?!.*jump)/, 'Trager en zonder kracht, eerst de techniek', 'Sneller, in langere combinaties, met verplaatsen ertussen'],
  [/tibialis|tenen heffen/, 'Voeten dichter bij de muur', 'Voeten verder van de muur, of 3 s zakken'],
  [/^(?=.*(calf|kuit|hiel(en)?heffen|tenenstand))(?=.*(single|één been|één voet))/, 'Met twee benen, met een hand tegen de muur', 'Op een trede, met een dumbbell in de hand'],
  [/^(?!.*shrug).*(calf|kuit)|voetboog|hiel(en)?heffen|tenenstand|op de tenen/, 'Lichter of zonder gewicht, met steun van je handen', 'Bovenaan 2 s vasthouden, en 3 s zakken'],
  [/nekweerstand|nekoefening/, 'Zonder gewicht, zacht tegenduwen met je hand', '5 s vasthouden, daarna iets meer weerstand'],
  [/planche|\blever\b|human flag|skin the cat/, 'Met opgetrokken knieën, of met een hulpband', 'Benen verder strekken, of langer vasthouden'],
  [/handstand(?!.*push)|muurhouding/, 'Met de voeten op een bank, heupen boven de schouders', 'Langer vasthouden, of met minder steun van de muur'],
  [/windmill/, 'Zonder gewicht, met de hand langs het been', 'Trager, of met het gewicht boven het hoofd'],
  [/(muur|wand|tegen de muur).*push-?up|push-?up.*(muur|wand)/, 'Dichter bij de muur staan', 'Handen op een tafel of bank'],
  [/scapula push|push-?up plus|push-?up.*schouderbladen/, 'Op handen en knieën, of tegen de muur', 'Met de voeten op een bank, of 3 s stilhouden bovenaan'],
  [/handstand.*push|push-?up.*brede handstand$/, 'Pike push-up met de voeten op een bank', 'Handen op blokken, zodat je dieper zakt'],
  [/pike push/, 'Handen op een bank, of dumbbell shoulder press', 'Voeten op een bank, of 3 s zakken'],
  [/push-?up.*(met één arm$|één hand)|one-?arm push|eenarmige push/, 'Met de hand op een bank, of archer push-up', 'Voeten dichter bij elkaar, of 3 s zakken'],
  [/push-?up.*(knie)/, 'Handen op een bank of tegen de muur', 'Gewone push-up met gestrekte benen, eerst enkel het zakken'],
  [/incline.*push-?up|push-?up.*(op een (bank|box|verhoog)$|verhoogde handen|handen (hoger|op))/, 'Handen hoger, op een tafel of tegen de muur', 'Handen lager, daarna op de grond'],
  [/(archer|plyo|klap|drop|spiderman|superman|hindoe|klok|diepe|decline|cobra|trx|fitbal|swissball|bosu|medicijnbal|kettlebells|zijplank|aantikken|heffen|trappen|voeten).*push-?up|push-?up.*(archer|spiderman|cobra|trx|fitbal|swissball|bosu|medicijnbal|zijplank|aantikken|heffen|trappen|voeten|gewicht|smalle|diamond)|diamond push|push-?ups met gewicht/, 'Gewone push-up, of met de handen op een bank', '3 s zakken en onderaan 1 s stilhouden'],
  [/push-?ups?/, 'Handen op een bank, of op de knieën', 'Voeten op een bank, of 3 s zakken'],
  [/(side plank|zijplank|zijbrug).*(knie)/, 'Korter vasthouden, met de bovenste hand op de grond', 'Met gestrekte benen'],
  [/side plank|zijplank|zijbrug|suitcase hold/, 'Op de knieën, of met de rug tegen de muur', 'Bovenste been heffen, of traag draaien met de romp'],
  [/burpee/, 'Zonder sprong, en stap met de voeten naar achter', 'Met een tuck jump, of met een push-up onderaan'],
  [/sprawl/, 'Stap met de voeten naar achter en terug', 'Sneller, met een sprong op het einde'],
  [/jumping jack|star jump/, 'Uitstappen in plaats van springen', 'Sneller, of als star jump met armen en benen wijd'],
  [/touwtje|springtouw|jump rope|skipping rope|snel skippen|double under/, 'Zonder touw, of met een tussensprong', 'Op één been, of double unders'],
  [/^(vliegende |weerstands)?sprint \d|^versnellingsloop/, 'Loop op 80 % en bouw rustig op', 'Iets langere afstand, met evenveel rust per 10 m'],
  [/depth|drop jump|landing/, 'Lagere box, en na de landing 2 s stilstaan', 'Iets hogere box, en zo kort mogelijk op de grond'],
  [/box jump|sprong op de (bank|kast)|kastsprong/, 'Lagere box, of opstappen in plaats van springen', 'Hogere box, of vertrekken vanuit zit'],
  [/jump squat|squat jump|plyo squat|snelle squat|jump lunge|lunge jump|lunge met sprong|split jump|schaarsprong/, 'Zonder sprong, snel omhoog tot op de tenen', [['Hoger springen, of met lichte dumbbells', false, /gewicht|dumbbell|langhalter/], 'Na elke landing meteen terug omhoog']],
  [/jumps?\b|sprong|\bhops?\b|\bbounds?\b|springen|verspring|hinkel|pogo|raket|a-skip|b-skip|skippings?|box skip|skater/, 'Lager en trager, en elke landing 2 s stilstaan', 'Verder of hoger, met zo weinig mogelijk tijd op de grond'],
  [/wall balls?/, 'Lichtere bal, en minder diep zakken', 'Zwaardere bal, of een hoger doel'],
  [/slam|\bthrow|worp|gooi|borstpass|medicijnbal.*(pass|rotatie)|voorhamer|\bbal tegen|schepworp/, 'Lichtere bal, en trager uitvoeren', 'Verder of sneller gooien, daarna een zwaardere bal'],
  [/swing|sumo high pull/, 'Eerst kettlebell deadlift, daarna kleine swings', 'Met één arm, of zwaarder met dezelfde snelheid'],
  [/get-?up/, 'In delen oefenen, eerst zonder gewicht', 'Trager, met 2 s pauze in elke houding'],
  [/thruster/, 'Lichter, of eerst goblet squat en press apart', 'Zonder rust tussen de herhalingen, of 2 s pauze onderaan'],
  [/^(?=.*(snatch|clean|jerk|high pull|heaving))(?!.*(cleangreep|clean deadlift|snatch deadlift|front squat|pull-up|dip squat))/, [['Eerst traag in delen, met een stok of lege stang', false, /kettlebell|dumbbell/], 'Lichter, en eerst als deadlift en high pull'], [['Vanaf de grond starten, in één vloeiende beweging', false, /^(power )?(clean|snatch)|jerk|dead clean|press/], 'Met 2 s pauze voor je versnelt, of iets zwaarder']],
  [/hip dips/, 'Kleinere beweging, met de knieën op de grond', 'Bovenste been geheven, of trager'],
  [/scapula (pull|dip)/, 'Met de voeten licht op de grond', 'Bovenaan 3 s vasthouden, daarna de volledige beweging'],
  [/(dips?\b|borstdip)(?!.*brug).*(hulp|toestel|machine|bank)|bank ?dips?|(machine|toestel).*dips?|bench dip/, 'Meer hulp, of de voeten dichter bij je lichaam', 'Minder hulp, of de benen gestrekt'],
  [/(\b|triceps|elleboog|borst)dips?\b(?!.*squat)|dipstoestel|body-up/, 'Met een hulpband, of tussen twee banken met de voeten op de grond', [['Met extra gewicht, of 3 s zakken', false, /gewicht/], '3 s zakken en onderaan 1 s stilhouden']],
  [/muscle-?up/, 'Hoge pull-up en dip apart, met een hulpband', 'Trager en zonder zwaai'],
  [/(pull-?ups?|chin-?ups?|optrekken).*(hulp|assist|band|negatie|sprong)|assisted pull|negatieve pull/, 'Meer hulp, of met de voeten op de grond', 'Minder hulp, daarna een herhaling zonder hulp'],
  [/pull-?ups?\b|chin-?ups?\b|optrek|klimtouw|touwklimmen|\bchins?\b/, 'Met een hulpband, of springen en 5 s zakken', [['Met extra gewicht, of bovenaan 2 s stilhouden', false, /gewicht/], 'Bovenaan 2 s stilhouden en 3 s zakken']],
  [/pull-?downs?|lat pull|straight-arm|pushdown met gestrekte armen|neertrekken|(trekken|roeien).*van boven/, 'Lichter, en eerst de schouders laag trekken', 'Onderaan 2 s vasthouden, en 3 s terug'],
  [/rear delt|reverse fly|face pull|pull-?apart|^(?!been).*achterwaarts heffen|achterwaarts schouder|back flyes|[ytw]-raise|y-t-w|^t-raise|hoge reverse|voorovergebogen zijwaarts|voorovergebogen rear|roeien.*naar de nek|batwing/, [['Lichtere band, of de handen verder uit elkaar', true, /band/], ['Lichter, of met de borst gesteund op een schuine bank', false, /kabel|machine|toestel|bank|face pull/], 'Lichter, met een kleinere beweging'], 'Op het einde 2 s vasthouden, en 3 s terug'],
  [/upright row/, 'Lichter, en niet hoger dan de borst', '3 s zakken, of 1 s stilhouden bovenaan'],
  [/inverted row|trx.*(row|roei)|(row|roei).*trx|australian|ring row|roeien.*lichaamsgewicht/, 'Meer rechtop staan, of de knieën buigen', 'Lichaam vlakker, of de voeten op een bank'],
  [/renegade/, 'Op de knieën, of met de voeten breder', 'Voeten dichter bij elkaar, zonder dat de heupen draaien'],
  [/^(roeien( \(.*| \d.*|:.*|,.*)?$|rowing|roei-?erg|roeier|roeimachine|row erg|skierg|crosstrainer|trappenklimmer|trappenmachine|stairmaster|assault|air ?bike|airbike|echo ?bike)|\b(roeier|roei-?erg|skierg|crosstrainer|stairmaster|airbike)/, 'Lage weerstand en korter, aan praattempo', 'Iets langer, of met stukken van 1 min sneller'],
  [/(one-arm|single-arm|één arm|één dumbbell|eenarmig|dumbbell|kettlebell).*(\brow\b|roei)|(\brows?\b|roei).*(één arm|één dumbbell|dumbbell|kettlebell)/, 'Lichter, met hand en knie gesteund op een bank', 'Bovenaan 2 s vasthouden, en 3 s zakken'],
  [/^(?=.*(\brows?\b|roei))(?=.*(kabel|cable|machine|toestel|zittend|seated|supported|leverage|liggend|band|smith|elastiek))/, 'Lichter, en eerst de schouders naar achter trekken', [['Op het einde 2 s vasthouden, of één arm per keer', false, /één arm/], 'Op het einde 2 s vasthouden, en 3 s terug']],
  [/\brows?\b|roei|pendlay|t-bar/, [['Met de borst gesteund op een schuine bank, of aan de kabel', false, /schuine bank/], 'Lichter, en eerst de schouders naar achter trekken'], '1 s stilhouden tegen de buik, en 3 s zakken'],
  [/shrug|schouders (heffen|ophalen)/, 'Lichter, met een korte pauze bovenaan', 'Bovenaan 3 s vasthouden'],
  [/externe (schouder)?rotatie|interne (schouder)?rotatie|externe schouder|interne schouder|cuban|w-press|full can/, 'Zonder gewicht of met een lichte band', '3 s traag terug, daarna een iets zwaardere weerstand'],
  [/wall slide|armcirkels$|schoudercirkels|elleboogcirkels|polscirkels|schouderoefening|schouder cars|shoulder cars|schouderstretch|ellebogen naar achter|armdrill/, 'Kleinere beweging, en trager', 'Groter bereik, met een lichte band of klein gewicht'],
  [/lateral raise|^(?!been).*(zijwaarts|voorwaarts) heffen|zijwaarts naar voorwaarts|front raise|voorwaarts-zijwaarts|scaption|schouderheffen|schouder voorwaarts|dumbbell raise|afwisselend heffen|heffen met (één )?dumbbells?|around the world|iron cross|kruishouding|armcirkel met|gestrekt heffen|power partials|zittend zijwaarts/, 'Lichter, met licht gebogen ellebogen', '1 s stilhouden op schouderhoogte, en 3 s zakken'],
  [/pallof/, 'Dichter bij het aanhechtingspunt staan, of een lichtere band', 'Verder weg staan, en de armen 3 s gestrekt houden'],
  [/^(?!.*(sit-?up|crunch|stretch|pull|triceps|rugstrek|curl)).*achter (de nek|het hoofd)/, 'Met de stang voor het hoofd, of met dumbbells', '3 s zakken, enkel zolang je schouders vrij bewegen'],
  [/push press|push-press/, 'Lichter, en eerst de press zonder benen', 'Snel omhoog en 3 s zakken'],
  [/(shoulder|overhead|military|arnold|landmine|kettlebell|para|wip-?|scott|bent|anti-gravity|circus|log) ?(press|bell|lift)|schouderpress|jammer|zijwaartse press|bradford|stalder|^(?!.*(chest|curl|french|triceps)).*(staande.* press|^zittende (afwisselende )?press)|shoulder press|military press|overhead press|dragen boven het hoofd|press (boven|overhead)|rack delivery/, [['Lichter, met dumbbells of op het toestel', false, /dumbbell|machine|toestel|smith|kettlebell|band|kabel|arnold/], ['Lichter, zittend met steun voor de rug', false, /zittend|machine|toestel/], 'Lichter, en eerst een kleinere beweging'], [['Staand, of één arm per keer', false, /staand|één|afwissel|smith|langhalter|overhead press$|military press$/], '3 s zakken, met 1 s pauze onderaan']],
  [/fly\b|flyes?\b|cross-?overs?|butterfly|pec deck|breeding|samenknijpen|svend|around the worlds/, 'Lichter, met de ellebogen iets meer gebogen', '2 s samenknijpen, en 3 s openen'],
  [/pull-?over/, 'Lichter, en minder ver achter het hoofd', '3 s zakken, met 1 s pauze in de rek'],
  [/(close-?grip|smalle greep).*(bench|press)|(bench|press).*smalle/, 'Lichter, of met dumbbells en neutrale greep', '1 s stilhouden op de borst, en 3 s zakken'],
  [/^(?=.*(press\b|duwen|drukken))(?=.*(chest|borst|bench|floor|incline|decline|hammer|liggend|chain|nek-press|fitbal|swissball))(?=.*(machine|toestel|kabel|cable|smith|leverage|band))(?!.*(triceps|leg press|beenpers))/, 'Lichter, met een kleinere beweging', [['3 s terug, of één arm per keer', false, /één|smith/], '1 s stilhouden bij de borst, en 3 s terug']],
  [/^(?=.*press\b)(?=.*(dumbbell|kettlebell|hammer|neutrale))(?=.*(bench|floor|chest|incline|decline|liggend|fitbal|swissball|bank|hammer|omgekeerde|handpalmen))(?!.*(triceps|sit-up|french))/, [['Lichter, liggend op de grond (floor press)', false, /floor/], 'Lichter, met een korte pauze op de grond'], [['3 s zakken, of één arm per keer', false, /één|afwissel/], '3 s zakken, met 1 s pauze onderaan']],
  [/bench press|floor press|incline press|decline press|chest press|nek-press|board press|chain press|pin press|drop push|press in de smith|duwen en trekken|voorwaarts slepen met press/, 'Met lichtere dumbbells, of op het toestel', '2 s pauze op de borst, of 3 s zakken'],
  [/nordic|glute-ham|omgekeerde leg curl|reverse leg curl/, 'Met een hulpband, en zakken tot waar je controle hebt', '5 s zakken, en zonder handen terug omhoog'],
  [/(leg|hamstring) ?curls?.*(fitbal|swissball|slider|platform|trx|één been)|hamstring slides|glijden op één been|slider.*(leg curl|hamstring)/, 'Enkel traag uitstrekken, en de heupen tussendoor laten zakken', [['Met één been, of 4 s uitstrekken', false, /één been/], '4 s uitstrekken, met de heupen hoog']],
  [/(leg|hamstring) ?curls?|leg extensions?|uittrappen/, 'Lichter, met een kleinere beweging', 'Op het einde 1 s vasthouden, en 3 s terug'],
  [/^(?!.*(triceps|extension)).*(pronatie|supinatie)|pols|vinger|halterschijf knijp|(?<!samen)knijpen|handknijp|plate pinch|dead hang|hangen aan|rotatie met één dumbbell/, 'Lichter of korter, met de onderarm gesteund', 'Langer vasthouden, of 3 s terug'],
  [/triceps|concentratie-extension|^(liggende|staande|zittende).*extension|^extension met|jm press|pushdown|press-?down|skull|french press|tate press|kickbacks?(?=.*(dumbbell|triceps))/, 'Lichter, met de ellebogen stil', '1 s volledig strekken, en 3 s terug'],
  [/curls?\b(?!-up)(?!.*(onderrug|lunge|squat|step))|\bcurls?\b(?=.*(biceps|hammer|preacher|barbell|dumbbell))|curl\b.*(dumbbell|langhalter|kabel|band)/, [['Lichter, met je rug tegen de muur', false, /zittend|liggend|bank|machine|toestel|preacher|concentratie|spider|incline/], 'Lichter, met een kleinere beweging'], '3 s zakken, met 1 s pauze halverwege'],
  [/good ?morning|heupscharnier|hip hinge|heupbuiging met/, 'Zonder gewicht, met een stok langs de rug', '3 s zakken, met 1 s pauze onderaan'],
  [/^(?=.*(deadlift|\brdl\b))(?=.*(één been|single|op 1 been))/, 'Achterste voet licht op de grond, of steun aan de muur', [['Zonder steun, 3 s zakken', true, /steun/], 'Met gewicht in de andere hand, of 3 s zakken']],
  [/roemeense|romanian|\brdl\b|stiff-?leg|gestrekte benen.*(band|smith|deadlift)|deadlift met gestrekte/, 'Lichter, zakken tot net onder de knie', '3 s zakken, daarna op één been'],
  [/rack pull|deadlift.*(blokken|pinnen)/, 'Lichter, met de stang iets hoger', 'Stang lager, daarna vanaf de grond'],
  [/deadlift|clean pull|snatch pull|atlas|vat opladen|band omkantelen|tire flip|sandbag opladen/, [['Lichter, vanaf blokken of met een kettlebell', false, /kettlebell|dumbbell|kabel|toestel|sandbag|omkantelen|atlas|vat/], 'Lichter, vanaf een verhoging'], '2 s pauze onder de knie, of 3 s zakken'],
  [/pull-?through/, 'Lichter, met een kleine beweging uit de heup', 'Bovenaan 2 s de billen aanspannen, en 3 s terug'],
  [/^(?=.*(hip thrust|bridge|heupbrug|\bbrug\b|heupstrekking|heupheffen|liggend heffen met langhalter))(?=.*(één been|single|gestrekt been|dalende))/, 'Met twee benen omhoog, met één been zakken', 'Schouders op een bank, of een gewicht op de heup'],
  [/hip thrusts?|liggend heffen met langhalter/, 'Glute bridge op de grond, zonder gewicht', 'Bovenaan 2 s vasthouden, of met één been'],
  [/frog pump|bridge|heupbrug|(schouder|^)brug|omgekeerde plank|achterwaartse brug|heupstrekking/, 'Kleinere beweging, met de hielen dichter bij de billen', 'Met één been, of een gewicht op de heup'],
  [/copenhagen/, 'Knie op de bank in plaats van de voet', 'Onderste been mee omhoog, of langer vasthouden'],
  [/monster walk|band ?walk|side ?walk|zijwaarts.*band.*(lopen|stappen)|laterale bandwalk|zijwaartse stappen/, 'Band boven de knieën, met kleine stappen', 'Band rond de enkels, en dieper zitten'],
  [/clamshell/, 'Zonder band', 'Zwaardere band, of met de voeten van de grond'],
  [/abduct|adduct|adductor|fire hydrant|donkey|glute kickback|kickback|heupcirkels|^been (achterwaarts |voorwaarts |zijwaarts )?heffen$|staande heup|interne heuprotatie|been heffen$/, 'Lichtere of geen weerstand, met een kleinere beweging', 'Op het einde 2 s vasthouden, daarna meer weerstand'],
  [/wall ?sit|muurzit|muurzitten|zit-squat/, 'Minder diep zitten', 'Langer, met een gewicht, of één been strekken'],
  [/pistol|shrimp|^(?!.*split).*squat.*op één been|^squat op één|skater squat/, 'Naar een bank, of met steun aan een TRX', 'Dieper, met een gewicht voor de borst'],
  [/^(?!step).*(bulgar|split squats?)/, 'Lichter, met een hand tegen de muur', '3 s zakken, of de voorste voet op een verhoog'],
  [/cossack|curtsy/, 'Minder diep, met steun van je handen', 'Dieper, met een gewicht voor de borst'],
  [/step-?(up|down)s?|barbell step|power stairs|opstappen/, 'Lagere trede, met een hand tegen de muur', 'Hogere trede, of 3 s zakken'],
  [/lunges?\b|uitvalspas/, 'Kortere stap naar achter, met steun van je handen', [['Met dumbbells, of 1 s stil net boven de grond', false, /dumbbell|langhalter|sandbag|kettlebell|gewicht|smith/], '3 s zakken, en 1 s stil net boven de grond']],
  [/leg press|beenpers|hack squat|liggende squat/, 'Lichter, en minder diep zakken', [['3 s zakken met 1 s pauze, of één been per keer', false, /één|afwissel|hack|squat/], '3 s zakken, met 1 s pauze onderaan']],
  [/overhead squat|squat.*reiken/, 'Met een stok, en de hielen op een verhoog', 'Onderaan 2 s stilhouden'],
  [/squat.*(bank|box|stoel)|(box|bank|stoel) ?squat|opstaan uit een stoel/, 'Hogere bank of stoel, met de handen als steun', 'Lagere bank, daarna zonder bank'],
  [/squat met lichaamsgewicht|kniebuiging|bodyweight squat|air squat|^squats?$|squat met steun|diepe squat met steun|bob and weave squat/, 'Naar een bank of stoel, met steun van je handen', 'Met een gewicht voor de borst (goblet), of 3 s zakken'],
  [/goblet/, 'Lichter of zonder gewicht, naar een bank', 'Onderaan 2 s stilhouden, daarna front squat met stang'],
  [/front squat|frankenstein/, 'Goblet squat, met een gewicht voor de borst', 'Onderaan 2 s stilhouden, of 3 s zakken'],
  [/sissy/, 'Met steun van je handen, en minder diep', 'Zonder steun, of 3 s zakken'],
  [/squats?\b/, [['Goblet squat, of naar een bank', false, /dumbbell|band|smith|kettlebell/], 'Lichter, en minder diep zakken'], 'Onderaan 2 s stilhouden, of 3 s zakken'],
  [/dead ?bug|heel taps?/, 'Enkel de benen, met één hiel op de grond', 'Trager, met een gewicht in je handen'],
  [/bird ?dog/, 'Enkel een been of enkel een arm strekken', '5 s vasthouden, of elleboog en knie naar elkaar'],
  [/superman|sprinkhaan|back extension|hyperextension|rugstrek|onderrug/, 'Kleinere beweging, met de handen naast het lichaam', 'Bovenaan 3 s vasthouden, daarna met een licht gewicht'],
  [/plank.*knie(?!.*naar)|plank op de knie/, 'Met de onderarmen op een bank', 'Met gestrekte benen'],
  [/mountain climber|slider.*climber/, 'Traag, met de handen op een bank', 'Sneller, of met de knie naar de andere elleboog'],
  [/plank|body ?saw|shoulder taps?|schouder aantikken|maltese|iso.*romp/, 'Op de knieën, of met de handen op een bank', 'Langer, of om beurten een arm of been heffen'],
  [/roll-?out|ab (wheel|roller)|fallout/, 'Op de knieën, tot halverwege of tot tegen een muur', 'Verder uitrollen, met 2 s pauze'],
  [/hang(end|ing).*(knie|knee)|(knie|knee).*(hang|captain|aan de brug)|toes to bar|hang(end|ing)|captain|aan de brug/, 'Knieën gebogen en minder hoog, of liggend op de grond', 'Benen strekken, en 3 s zakken'],
  [/hollow|v-?zit|v-?up|l-?zit|l-?sit|jackknife|tuck|dragon|hanging pike/, 'Met gebogen knieën, of één been per keer', 'Armen en benen gestrekt, en langer vasthouden'],
  [/been(tjes)? heffen|benen (en heupen )?heffen|leg raise|benen intrekken|knieën intrekken|heupheffen|billen omhoog|reverse crunch|schaarbeweging|flutter|lying leg|bekken kantelen|heupen heffen/, 'Knieën gebogen, met de onderrug tegen de grond', 'Benen gestrekt, en 3 s zakken'],
  [/russian|twist|houthakker|wood ?chop|chop\b|rotatie|\blift aan de kabel|draai|judo flip|spell caster|landmine 180|obliques|zijwaartse crunch|zijwaartse buiging|side bend|schuine crunch|elleboog naar knie|fietscrunch|bicycle|hielen tikken|ruitenwissers|zijwaarts buigen|londense|car drivers|kettlebell (achtjes|tussen|piraten)/, 'Zonder gewicht, met een kleinere draai', 'Trager, met een gewicht of verder draaien'],
  [/crunch|sit-?up|curl-?up|otis|bottoms up|buikspier|bekken/, [['Kleinere beweging, met de handen op de dijen', false, /kabel|cable|touw|band|press|langhalter|toestel|machine/], 'Lichter, met een kleinere beweging'], [['3 s zakken, daarna met een gewicht', false, /gewicht|kabel|toestel/], 'Op het einde 2 s aanspannen, en 3 s terug']],
  [/vacuum|buik intrekken|ademhaling|breathing|bracing/, 'Liggend, met gebogen knieën', 'Op handen en knieën, daarna staand'],
  [/bear crawl|crab|inchworm|kruip|krabben|animal/, 'Kortere afstand, met kleine stappen', 'Verder, of trager met de knieën laag'],
  [/carry|farmer|suitcase|yoke|waiter|dragen|conan/, 'Lichter, en een kortere afstand', [['Verder, of het gewicht in één hand', false, /suitcase|één|yoke/], 'Verder, daarna zwaarder']],
  [/sled|\bslee\b|prowler|slepen|harnas/, 'Minder gewicht, en een kortere afstand', 'Meer gewicht, of dezelfde afstand sneller'],
  [/battle ?rope|touw(en)? golven|rope wave/, 'Kleinere golven, met kortere stukken', 'Grotere golven, of vanuit een squat'],
  [/hielen- en tenen|balans|balance|bosu|op één been staan|tandem/, 'Met een vinger tegen de muur', 'Ogen dicht, of op een zachte ondergrond'],
  [/mobil|\bcars\b|knie naar de muur|knee-to-wall|thread the needle|open book|cat-camel|kat-?(koe|en)|kattenrug|cat-?cow|open boek|thorac|world.?s greatest|heupcirkel|enkel|cirkels|rock-back|90\/90|psoas|heupbuig|march|halsrotatie|kin (intrekken|naar)|chin tuck|slinger|leg swing/, 'Kleinere beweging, en trager', 'Groter bereik, met 3 s pauze op het einde'],
  [/m aan één stuk|zwem|crawl|schoolslag|rugslag|vlinderslag|pull ?buoy|plankje|techniek.*water|catch-up|drill.*(arm|slag)/, 'Kortere stukken met meer rust, of met zwemvliezen', 'Eén herhaling meer, of minder rust'],
  [/fiets|spinning|cadans|sweet ?spot|ftp|rijden|\w*rit\b|cyclo|granfondo/, 'Lichtere weerstand en korter, aan praattempo', 'Iets langer, of met stukken van 3 min steviger'],
  [/hakken-billen|snelle voeten|carioca|ladder|shuttle|spiegel|reactie|skistap|shuffle|heen-en-weer|klauwreeks|knieheffen|starttechniek|terugduwen/, 'Trager, eerst de juiste passen', 'Sneller, of van richting veranderen op een teken'],
  [/wandel/, 'Korter en vlak', 'Sneller, langer of bergop'],
  [/interval|\d+ ?[x×] ?\d|sprint|versnelling|strides|heuvel|tempo|drempel|threshold|vo2|race ?pace|fartlek/, 'Eén herhaling minder, met meer rust', 'Eén herhaling meer aan hetzelfde tempo'],
  [/loop\b|lopen|loopband|joggen|\brun\b|running|lsd|\bkm\b|duurloop|duurwerk|rustig cardio|trail/, 'Trager of korter, en wandel een stukje tussendoor', 'Iets langer, aan hetzelfde rustige tempo'],
  [/onverhard|min rustig|min vlot|halve afstand|\d+ min\b.*(zone|z[1-5])/, 'Korter, aan praattempo', 'Iets langer, aan hetzelfde tempo'],
];
/** For a strength exercise that no rule knows. */
const REST: Steps = { easier: 'Kleinere beweging, met minder gewicht of weerstand', harder: 'Trager, daarna iets meer gewicht of weerstand' };

function choose(c: Choice | Choice[], name: string): string {
  const list = (Array.isArray(c) && typeof c[1] !== 'boolean' ? c : [c]) as Choice[];
  for (const x of list) if (typeof x === 'string' || x[2].test(name) === x[1]) return typeof x === 'string' ? x : x[0];
  return typeof list[0] === 'string' ? list[0] : list[0][0];
}

/** The easier and harder version of an exercise. `own`: the hand-written ones, when it has them. Null for warm-up, cool-down and rest. */
export function easierHarder(exercise: string, own?: { e?: string | null; h?: string | null } | null): Steps | null {
  const r = byRule(exercise);
  if (!own?.e || !own.h) return r;
  // "Lichter gewicht" alone says little: then the rule, which names another version or another tempo
  const thin = (s: string) => /^(lichter|zwaarder|lichtere|zwaardere)( gewicht| gewichten)?$/i.test(s.trim());
  return { easier: r && thin(own.e) ? r.easier : own.e, harder: r && thin(own.h) ? r.harder : own.h };
}
function byRule(exercise: string): Steps | null {
  const name = exercise.trim().toLowerCase();
  if (!name || NONE.test(name)) return null;
  // "Back squat of goblet squat": the first one counts
  for (const n of name.includes(' of ') ? [name.split(' of ')[0], name] : [name]) {
    const rule = RULES.find(([r]) => r.test(n));
    if (rule) return { easier: choose(rule[1], n), harder: choose(rule[2], n) };
  }
  return REST;
}
/** Whether a rule knows this kind of exercise (for the tests). */
export const known = (exercise: string) => { const n = exercise.trim().toLowerCase(); return NONE.test(n) || RULES.some(([r]) => r.test(n)); };
/** Every text the rules can give, for the translations. */
export const allSteps = () => [...new Set([REST.easier, REST.harder, ...RULES.flatMap(([, a, b]) => [a, b].flatMap((c) => ((Array.isArray(c) && typeof c[1] !== 'boolean' ? c : [c]) as Choice[]).map((x) => (typeof x === 'string' ? x : x[0]))))])];
