// What Bella knows about training itself: strength, running, cycling, swimming, Hyrox, food around training and recovery.
// General rules of thumb for healthy adults, never a diagnosis. The same format as bella-answers.ts.
export const TRAINING = String.raw`
@repsgoal cas
N Hoeveel herhalingen doe ik voor kracht of spiergroei?
n hoeveel reps; herhalingen voor spiermassa; reps voor sterker worden; hypertrofie; zwaar of licht trainen; 5 of 12 herhalingen; weinig of veel reps
= Kracht: 3 tot 6 zware herhalingen. Spiergroei: 6 tot 12, maar alles tussen 5 en 30 werkt als de set zwaar genoeg is. Uithouding van je spieren: 15 of meer.
= Belangrijk is dat je er op het einde van de set nog maar 1 tot 3 over hebt.
E How many reps for strength or muscle growth?
e how many reps; reps for muscle mass; reps to get stronger; hypertrophy; heavy or light; 5 or 12 reps; low or high reps
= Strength: 3 to 6 heavy reps. Muscle growth: 6 to 12, but anything from 5 to 30 works if the set is hard enough. Muscular endurance: 15 or more.
= What matters is that only 1 to 3 reps are left at the end of the set.
F Combien de répétitions pour la force ou la prise de muscle ?
f combien de reps; répétitions pour la masse musculaire; reps pour devenir plus fort; hypertrophie; lourd ou léger; 5 ou 12 répétitions
= Force : 3 à 6 répétitions lourdes. Prise de muscle : 6 à 12, mais tout de 5 à 30 marche si la série est assez dure. Endurance musculaire : 15 ou plus.
= L'important : qu'il ne te reste que 1 à 3 répétitions à la fin de la série.

@setsweek cas
N Hoeveel sets per spiergroep per week?
n aantal sets; hoeveel sets doe ik; trainingsvolume; hoeveel sets per oefening; volume per week; 3 of 4 sets
= Ongeveer 10 tot 20 zware sets per spiergroep per week geeft de meeste groei. Begin je pas, dan is 6 tot 10 al genoeg.
= Per oefening zijn 2 tot 4 sets gebruikelijk. Herstel je niet meer goed, doe er dan minder.
E How many sets per muscle per week?
e number of sets; how many sets should i do; training volume; sets per exercise; weekly volume; 3 or 4 sets
= About 10 to 20 hard sets per muscle group a week gives the most growth. For a beginner, 6 to 10 is already enough.
= Per exercise, 2 to 4 sets is usual. If you no longer recover well, do fewer.
F Combien de séries par muscle et par semaine ?
f nombre de séries; combien de séries faire; volume d'entraînement; séries par exercice; volume par semaine; 3 ou 4 séries
= Environ 10 à 20 séries dures par groupe musculaire et par semaine donnent le plus de résultats. Pour un débutant, 6 à 10 suffisent déjà.
= Par exercice, 2 à 4 séries sont habituelles. Si tu récupères mal, fais-en moins.

@splitfull cas
N Is full body beter dan een split?
n split of full body; fullbody of split; push pull legs; upper lower; hoe verdeel ik mijn spiergroepen; ppl; bro split; elke spier hoe vaak trainen; spiergroep twee keer per week
= Train elke spier liefst twee keer per week. Bij 2 of 3 dagen past full body het best, bij 4 dagen boven- en onderlichaam, bij 5 of 6 dagen push, pull en legs.
= De verdeling zelf maakt weinig uit zolang het aantal zware sets per week gelijk is.
E Is full body better than a split?
e split or full body; push pull legs; upper lower; how to divide muscle groups; ppl; bro split; how often train each muscle; muscle twice a week
= Train every muscle about twice a week. With 2 or 3 days, full body fits best; with 4 days, upper and lower body; with 5 or 6 days, push, pull and legs.
= The split itself matters little as long as the number of hard sets a week is the same.
F Full body ou split, que choisir ?
f split ou full body; push pull legs; haut bas; comment répartir les muscles; ppl; combien de fois entraîner chaque muscle; muscle deux fois par semaine
= Entraîne chaque muscle environ deux fois par semaine. Avec 2 ou 3 jours, le full body convient le mieux ; avec 4 jours, haut et bas du corps ; avec 5 ou 6 jours, push, pull et legs.
= La répartition compte peu tant que le nombre de séries dures par semaine est le même.

@restlong cas
N Hoeveel minuten rust neem ik tussen zware sets?
n rust tussen sets; hoeveel rust tussen sets; hoelang moet ik rusten; rust bij kracht; rust bij spiergroei; rust tussen squats; 1 of 3 minuten rust; korte of lange rust
= Zware oefeningen zoals squat en deadlift: 2 tot 4 minuten. Spiergroei met gewone oefeningen: 1 tot 2 minuten. Kleine oefeningen en conditie: 30 tot 60 seconden.
= Rust lang genoeg om je volgende set weer goed te doen.
E How many minutes of rest between heavy sets?
e rest between sets; how long should i rest; rest for strength; rest for muscle growth; rest between squats; 1 or 3 minutes rest; short or long rest
= Heavy lifts such as squat and deadlift: 2 to 4 minutes. Muscle growth with normal exercises: 1 to 2 minutes. Small exercises and conditioning: 30 to 60 seconds.
= Rest long enough to do your next set well again.
F Combien de minutes de repos entre les séries lourdes ?
f repos entre les séries; combien de temps se reposer; repos pour la force; repos pour le muscle; repos entre les squats; 1 ou 3 minutes de repos; repos court ou long
= Exercices lourds comme le squat et le soulevé de terre : 2 à 4 minutes. Prise de muscle : 1 à 2 minutes. Petits exercices et cardio : 30 à 60 secondes.
= Repose-toi assez pour bien réussir ta série suivante.

@overload cas
N Hoe word ik sterker? Wat is progressieve overload?
n progressive overload; hoe bouw ik op; hoe word je sterker; steeds zwaarder trainen; elke week meer gewicht
= Vraag stap voor stap iets meer van je lichaam: een herhaling extra, wat meer gewicht of een set meer. Haal je bij alle sets het hoogste aantal herhalingen, verhoog dan 2,5 kg (of 1 tot 2 kg per dumbbell).
= Het hoeft niet elke week. Vooruitgang over een maand telt.
E How do I get stronger? What is progressive overload?
e progressive overload; how do i build up; how to get stronger; keep going heavier; more weight every week
= Ask a little more of your body step by step: one extra rep, some more weight or one more set. When you reach the top of the reps in all sets, add 2.5 kg (or 1 to 2 kg per dumbbell).
= It does not have to be every week. Progress over a month is what counts.
F Comment devenir plus fort ? C'est quoi la surcharge progressive ?
f surcharge progressive; devenir plus fort; toujours plus lourd; plus de poids chaque semaine
= Demande un peu plus à ton corps, étape par étape : une répétition, un peu de poids ou une série de plus. Quand tu atteins le maximum de répétitions à toutes les séries, ajoute 2,5 kg (ou 1 à 2 kg par haltère).
= Pas besoin que ce soit chaque semaine. C'est le progrès sur un mois qui compte.

@plateau cas
N Ik maak geen vooruitgang meer. Wat nu?
n plateau; waarom ga ik niet vooruit; ik ga niet vooruit; ik zit vast; ik word niet sterker; mijn gewicht stijgt niet meer; stagnatie; geen progressie bij bankdrukken
= Kijk eerst naar slaap, eten en rust: daar zit het vaak. Doe daarna een lichtere week en begin opnieuw op ongeveer 90% van je gewicht.
= Helpt dat niet, verander dan iets kleins: andere herhalingen, een set meer of een variant van de oefening.
E I am not making progress any more. What now?
e plateau; i am stuck; i do not get stronger; my weights stopped going up; stagnation; no progress on bench press
= First look at sleep, food and rest: that is often the reason. Then do a lighter week and start again at about 90% of your weight.
= If that does not help, change something small: other reps, one more set or a variation of the exercise.
F Je ne progresse plus. Que faire ?
f plateau; je stagne; aucun progrès; mes charges n'augmentent plus; stagnation; pas de progrès au développé couché
= Regarde d'abord le sommeil, l'alimentation et le repos : c'est souvent là. Fais ensuite une semaine plus légère et reprends à environ 90 % de ta charge.
= Si ça ne suffit pas, change une petite chose : d'autres répétitions, une série de plus ou une variante de l'exercice.

@cardiofirst cas
N Cardio voor of na krachttraining?
n eerst lopen of eerst kracht; cardio en kracht combineren; maakt cardio mijn spieren kapot; verlies ik spieren door cardio; lopen en krachttraining op dezelfde dag
= Doe eerst wat voor jou het belangrijkst is. Wil je sterker worden, dan eerst kracht. Op verschillende dagen, of met 6 uur ertussen, is nog beter.
= Cardio kost je geen spieren zolang je genoeg eet en je benen kan laten herstellen.
E Cardio before or after strength training?
e run first or lift first; combine cardio and strength; does cardio kill gains; do i lose muscle from cardio; running and lifting on the same day
= First do what matters most to you. To get stronger, lift first. On different days, or with 6 hours in between, is even better.
= Cardio does not cost you muscle as long as you eat enough and let your legs recover.
F Cardio avant ou après la musculation ?
f courir ou musculation d'abord; combiner cardio et force; le cardio fait perdre du muscle; course et musculation le même jour
= Fais d'abord ce qui compte le plus pour toi. Pour devenir plus fort, commence par la musculation. Sur des jours différents, ou avec 6 heures d'écart, c'est encore mieux.
= Le cardio ne te fait pas perdre de muscle si tu manges assez et laisses tes jambes récupérer.

@bellyfat cas
N Kan ik enkel buikvet verliezen?
n buikvet weg; vet op mijn buik; plaatselijk afvallen; dikke buik; vet verbranden op de buik; love handles; sixpack krijgen; six pack; buikspieren zichtbaar
= Nee, je kiest niet waar vet verdwijnt. Buikoefeningen maken de spieren sterker, maar het vet erboven verdwijnt door gezond te eten en veel te bewegen.
= Wat helpt: 2 tot 3 keer krachttraining per week, dagelijks stappen, genoeg eiwitten en slaap. Rustig aan werkt langer dan een streng dieet.
E Can I lose only belly fat?
e belly fat; fat on my stomach; spot reduction; big belly; burn belly fat; love handles; get a six pack; visible abs
= No, you do not choose where fat disappears. Core exercises make the muscles stronger, but the fat on top goes by eating well and moving a lot.
= What helps: strength training 2 to 3 times a week, daily steps, enough protein and sleep. Taking it slowly lasts longer than a strict diet.
F Puis-je perdre seulement la graisse du ventre ?
f graisse du ventre; perdre du ventre; perte localisée; gros ventre; brûler la graisse abdominale; poignées d'amour; avoir des abdos visibles
= Non, on ne choisit pas où la graisse disparaît. Les abdos renforcent les muscles, mais la graisse par-dessus part avec une bonne alimentation et beaucoup de mouvement.
= Ce qui aide : 2 à 3 séances de force par semaine, des pas chaque jour, assez de protéines et de sommeil. Y aller doucement tient mieux qu'un régime strict.

@recomp cas
N Kan ik vet verliezen en spieren opbouwen tegelijk?
n afvallen en spieren kweken; recomp; body recomposition; vet omzetten in spier; droog worden; bulken of cutten
= Ja, zeker als je pas begint of na een pauze. Train 2 tot 4 keer per week kracht, eet genoeg eiwitten en eet maar een beetje minder dan je verbruikt.
= Vet wordt nooit spier: het zijn twee dingen die tegelijk veranderen. Volg dus ook je kracht en je maten, niet alleen de weegschaal.
E Can I lose fat and build muscle at the same time?
e lose weight and gain muscle; recomp; body recomposition; turn fat into muscle; bulk or cut; get lean
= Yes, certainly when you are new or come back after a break. Do strength training 2 to 4 times a week, eat enough protein and eat only a little less than you use.
= Fat never becomes muscle: two things change at once. So follow your strength and measurements too, not only the scale.
F Puis-je perdre de la graisse et prendre du muscle en même temps ?
f maigrir et prendre du muscle; recomposition corporelle; transformer la graisse en muscle; prise de masse ou sèche
= Oui, surtout si tu débutes ou reprends après une pause. Fais 2 à 4 séances de force par semaine, mange assez de protéines et juste un peu moins que ta dépense.
= La graisse ne devient jamais du muscle : deux choses changent en même temps. Suis donc aussi ta force et tes mesures, pas seulement la balance.

@results cas
N Wanneer zie ik resultaat van mijn training?
n hoelang duurt het voor ik resultaat zie; hoe snel spieren kweken; wanneer word ik fitter; na hoeveel weken verschil; ik zie geen resultaat
= Je voelt je vaak na 2 tot 3 weken al sterker en fitter. Na 6 tot 8 weken zie je het in je gewichten en je tijden, na 8 tot 12 weken ook aan je lichaam.
= Regelmaat telt het meest: twee trainingen per week die je volhoudt, werken beter dan vijf die je na een maand stopt.
E When will I see results from training?
e how long until i see results; how fast build muscle; when do i get fitter; how many weeks for a difference; i see no results
= You often feel stronger and fitter after 2 to 3 weeks. After 6 to 8 weeks you see it in your weights and times, after 8 to 12 weeks also in your body.
= Regularity counts most: two workouts a week that you keep up work better than five you drop after a month.
F Quand verrai-je des résultats ?
f combien de temps pour voir des résultats; prendre du muscle vite; quand serai-je en forme; après combien de semaines; je ne vois pas de résultats
= Tu te sens souvent plus fort et en meilleure forme après 2 à 3 semaines. Après 6 à 8 semaines, tu le vois dans tes charges et tes temps, après 8 à 12 semaines aussi sur ton corps.
= La régularité compte le plus : deux séances par semaine que tu tiens valent mieux que cinq abandonnées après un mois.

@failure cas
N Moet ik tot falen trainen?
n tot het uiterste gaan; training to failure; tot spierfalen; elke set tot ik niet meer kan; no pain no gain
= Nee, dat hoeft niet. Stop meestal met 1 tot 3 herhalingen over: je groeit bijna evenveel en herstelt veel beter.
= Tot falen gaan kan af en toe in de laatste set van een kleine of veilige oefening. Doe het niet bij een zware squat of deadlift.
E Should I train to failure?
e go all out; training to failure; muscular failure; every set until i cannot; no pain no gain
= No, you do not have to. Mostly stop with 1 to 3 reps left: you grow nearly as much and recover much better.
= Going to failure is fine now and then, in the last set of a small or safe exercise. Do not do it with a heavy squat or deadlift.
F Dois-je m'entraîner jusqu'à l'échec ?
f aller jusqu'au bout; échec musculaire; chaque série jusqu'à l'épuisement; no pain no gain
= Non, ce n'est pas nécessaire. Arrête le plus souvent avec 1 à 3 répétitions en réserve : tu progresses presque autant et tu récupères bien mieux.
= L'échec est possible de temps en temps, à la dernière série d'un petit exercice ou d'un exercice sûr. Pas avec un squat ou un soulevé de terre lourd.

@freeormachine cas
N Zijn losse gewichten beter dan toestellen?
n machines of vrije gewichten; dumbbells of toestel; halters of machine; is een toestel goed voor beginners
= Je spieren groeien van allebei. Losse gewichten trainen ook je evenwicht en coördinatie. Toestellen zijn makkelijk te leren en veilig om alleen zwaar te gaan.
= Een mix werkt goed: begin met een of twee grote oefeningen met losse gewichten en eindig met toestellen.
E Are free weights better than machines?
e machines or free weights; dumbbells or machine; barbell or machine; are machines good for beginners
= Your muscles grow from both. Free weights also train balance and coordination. Machines are easy to learn and safe for going heavy on your own.
= A mix works well: start with one or two big lifts with free weights and finish on machines.
F Les poids libres sont-ils mieux que les machines ?
f machines ou poids libres; haltères ou machine; barre ou machine; machines pour débutants
= Tes muscles se développent avec les deux. Les poids libres travaillent aussi l'équilibre et la coordination. Les machines sont faciles à apprendre et sûres pour charger seul.
= Un mélange marche bien : commence par un ou deux grands exercices avec des poids libres et finis sur les machines.

@breathlift cas
N Hoe adem ik bij krachttraining?
n ademhaling bij tillen; ademen bij squatten; hoe adem ik bij squatten; adem inhouden bij squat; wanneer uitademen; brace; buikdruk; valsalva
= Adem in terwijl je zakt en uit terwijl je duwt of trekt. Dat werkt voor de meeste oefeningen.
= Bij zware sets span je eerst je buik op, alsof iemand je gaat duwen, en adem je pas uit na het zwaarste punt. Heb je een hoge bloeddruk of ben je zwanger, hou je adem dan niet in en vraag raad aan je arts.
E How do I breathe during strength training?
e breathing when lifting; hold my breath in a squat; when to breathe out; bracing; valsalva
= Breathe in as you lower and out as you push or pull. That works for most exercises.
= With heavy sets, first brace your belly as if someone is about to push you, and breathe out after the hardest point. With high blood pressure or when pregnant, do not hold your breath and ask your doctor.
F Comment respirer pendant la musculation ?
f respiration en soulevant; bloquer la respiration au squat; quand expirer; gainage du ventre; valsalva
= Inspire en descendant et expire en poussant ou en tirant. Ça marche pour la plupart des exercices.
= Avec des séries lourdes, contracte d'abord le ventre comme si on allait te pousser, et expire après le point le plus dur. En cas d'hypertension ou de grossesse, ne bloque pas ta respiration et demande conseil à ton médecin.

@liftorder cas
N In welke volgorde doe ik mijn oefeningen?
n volgorde van oefeningen; grote of kleine oefeningen eerst; begin ik met benen; waar begin ik mee; compound en isolatie; samengestelde oefeningen
= Eerst wat techniek of snelheid vraagt, zoals sprongen. Dan de grote oefeningen voor meer spieren tegelijk, zoals squat, bankdrukken en roeien. Daarna de kleine, zoals curls en kuiten.
= Je buikspieren doe je best op het einde: je hebt ze nodig bij de zware oefeningen.
E In which order do I do my exercises?
e order of exercises; big or small exercises first; start with legs; what to start with; compound and isolation
= First what needs technique or speed, such as jumps. Then the big exercises for several muscles at once, such as squat, bench press and rows. After that the small ones, such as curls and calves.
= Best do your abs at the end: you need them for the heavy exercises.
F Dans quel ordre faire mes exercices ?
f ordre des exercices; grands ou petits exercices d'abord; commencer par les jambes; par quoi commencer; exercices polyarticulaires et isolation
= D'abord ce qui demande de la technique ou de la vitesse, comme les sauts. Puis les grands exercices pour plusieurs muscles, comme squat, développé couché et rowing. Ensuite les petits, comme les curls et les mollets.
= Garde les abdos pour la fin : tu en as besoin pour les exercices lourds.

@timeofday cas
N Is het beter om 's ochtends of 's avonds te trainen?
n beste tijdstip om te trainen; ochtend of avond; s morgens trainen; laat trainen slecht voor slaap; wanneer op de dag trainen
= Het beste moment is het moment dat je volhoudt. Veel mensen zijn in de late namiddag iets sterker, maar je went aan elk uur.
= Train je vroeg, warm dan wat langer op. Slaap je slecht na een late training, stop dan met zwaar werk 2 uur voor je gaat slapen.
E Is it better to train in the morning or the evening?
e best time to train; morning or evening; train early; late training bad for sleep; what time of day
= The best time is the one you can keep up. Many people are a bit stronger in the late afternoon, but you get used to any hour.
= If you train early, warm up a bit longer. If you sleep badly after a late workout, stop heavy work 2 hours before bed.
F Vaut-il mieux s'entraîner le matin ou le soir ?
f meilleur moment pour s'entraîner; matin ou soir; s'entraîner tôt; séance tardive et sommeil; à quelle heure
= Le meilleur moment est celui que tu peux tenir. Beaucoup de gens sont un peu plus forts en fin d'après-midi, mais on s'habitue à toute heure.
= Si tu t'entraînes tôt, échauffe-toi un peu plus. Si tu dors mal après une séance tardive, arrête l'effort dur 2 heures avant le coucher.

@beforetraining cas
N Wat eet ik voor een training?
n eten voor het sporten; wat eet ik voor het lopen; nuchter trainen; op een lege maag; wat eten voor het lopen; pre workout maaltijd; hoelang voor training eten; banaan voor training
= Een gewone maaltijd met koolhydraten, 2 tot 3 uur ervoor. Kort ervoor iets kleins dat licht verteert, zoals een banaan of een boterham met confituur.
= Een rustige training tot ongeveer een uur kan ook nuchter als je je goed voelt. Eet wel iets voor lange of zware trainingen.
E What should I have before exercise?
e eat before a workout; food before exercise; fasted training; empty stomach; what to eat before running; pre workout meal; how long before training eat; banana before training
= A normal meal with carbs, 2 to 3 hours before. Shortly before, something small and light, such as a banana or bread with jam.
= An easy workout of up to about an hour is fine on an empty stomach if you feel well. Do eat before long or hard ones.
F Que manger avant le sport ?
f manger avant une séance; que manger avant la séance; s'entraîner à jeun; estomac vide; que manger avant de courir; repas avant la séance; combien de temps avant; banane avant l'entraînement
= Un repas normal avec des glucides, 2 à 3 heures avant. Juste avant, quelque chose de petit et léger, comme une banane ou du pain à la confiture.
= Une séance facile d'une heure maximum est possible à jeun si tu te sens bien. Mange avant les séances longues ou dures.

@aftertraining cas
N Wat eet ik na een training?
n eten na het sporten; herstelmaaltijd; hoe snel eten na training; eiwitten na training; anabolic window; shake na de training
= Een gewone maaltijd met eiwitten en koolhydraten binnen een paar uur is prima. Reken op ongeveer 20 tot 40 gram eiwit: yoghurt met fruit, eieren op brood, of rijst met kip of tofu.
= Haast is alleen nodig als je dezelfde dag nog eens traint.
E What do I eat after a workout?
e food after exercise; recovery meal; how soon eat after training; protein after training; anabolic window; shake after training
= A normal meal with protein and carbs within a few hours is fine. Count on about 20 to 40 grams of protein: yoghurt with fruit, eggs on bread, or rice with chicken or tofu.
= You only need to hurry when you train again the same day.
F Que manger après une séance ?
f manger après le sport; repas de récupération; quand manger après l'entraînement; protéines après la séance; fenêtre anabolique; shake après la séance
= Un repas normal avec des protéines et des glucides dans les heures qui suivent suffit. Compte environ 20 à 40 g de protéines : yaourt et fruits, œufs sur du pain, ou riz avec poulet ou tofu.
= Il ne faut se dépêcher que si tu t'entraînes encore le même jour.

@proteinpowder cas
N Heb ik eiwitpoeder nodig?
n moet ik eiwitshakes drinken; proteïneshake; whey; eiwitshake; is eiwitpoeder gezond; supplementen; proteine poeder; welke supplementen
= Nee. Je kan genoeg eiwitten uit gewoon eten halen: zuivel, eieren, vlees, vis, peulvruchten, tofu. Poeder is alleen handig als dat niet lukt.
= Supplementen maken een klein verschil. Training, eten en slaap doen bijna al het werk.
E Do I need protein powder?
e protein shake; whey; is protein powder healthy; supplements; which supplements
= No. You can get enough protein from normal food: dairy, eggs, meat, fish, beans, tofu. Powder is only handy when that does not work out.
= Supplements make a small difference. Training, food and sleep do almost all the work.
F Ai-je besoin de protéines en poudre ?
f shake protéiné; whey; la protéine en poudre est-elle saine; compléments alimentaires; quels compléments
= Non. Tu peux trouver assez de protéines dans la nourriture normale : produits laitiers, œufs, viande, poisson, légumineuses, tofu. La poudre est juste pratique quand ça ne suffit pas.
= Les compléments font une petite différence. L'entraînement, l'alimentation et le sommeil font presque tout.

@creatine cas
N Werkt creatine?
n creatine nemen; hoeveel creatine per dag; is creatine veilig; creatine monohydraat; creatine laden
= Ja, creatine is een van de weinige supplementen die goed onderzocht zijn. Volwassenen nemen meestal 3 tot 5 gram creatine monohydraat per dag, op een vast moment. Laden hoeft niet.
= Je kan 1 tot 2 kg aankomen door vocht in je spieren. Heb je een nierprobleem, neem je medicatie, ben je zwanger of jonger dan 18, vraag het dan eerst aan je arts.
E Does creatine work?
e take creatine; how much creatine a day; is creatine safe; creatine monohydrate; creatine loading
= Yes, creatine is one of the few supplements that is well researched. Adults usually take 3 to 5 grams of creatine monohydrate a day. Loading is not needed.
= You may gain 1 to 2 kg from water in your muscles. With a kidney problem, medication, a pregnancy or under 18, ask your doctor first.
F La créatine, ça marche ?
f prendre de la créatine; combien de créatine par jour; la créatine est-elle sûre; créatine monohydrate; phase de charge
= Oui, la créatine est l'un des rares compléments bien étudiés. Les adultes prennent en général 3 à 5 g de créatine monohydrate par jour. Pas besoin de phase de charge.
= Tu peux prendre 1 à 2 kg d'eau dans les muscles. Problème aux reins, médicaments, grossesse ou moins de 18 ans ? Demande d'abord à ton médecin.

@coffee cas
N Helpt koffie of cafeïne voor een training?
n cafeine; koffie voor het sporten; pre workout poeder; energydrank voor training; pre-workout
= Cafeïne kan helpen: een of twee koppen koffie, ongeveer 45 minuten voor je begint. Je voelt je wakkerder en houdt het iets langer vol.
= Neem het niet laat op de dag, want je slaapt er slechter van. Een pre-workout poeder doet weinig meer dan koffie.
E Does coffee or caffeine help before a workout?
e caffeine; coffee before exercise; pre workout powder; energy drink before training; pre-workout
= Caffeine can help: one or two cups of coffee, about 45 minutes before you start. You feel more awake and last a bit longer.
= Do not take it late in the day, because you sleep worse. A pre-workout powder does little more than coffee.
F Le café ou la caféine aide-t-il avant une séance ?
f caféine; café avant le sport; pre-workout en poudre; boisson énergisante avant l'entraînement
= La caféine peut aider : une ou deux tasses de café, environ 45 minutes avant. Tu es plus éveillé et tu tiens un peu plus longtemps.
= N'en prends pas tard dans la journée, tu dormirais moins bien. Une poudre pre-workout ne fait guère plus que le café.

@alcohol cas
N Is alcohol slecht voor mijn training?
n drinken na het sporten; bier na training; pintje na het lopen; training na een avond uit; kater en trainen
= Veel alcohol remt je herstel, je spiergroei en je slaap. Een glas af en toe maakt weinig uit.
= Heb je een kater, dan is rust of een wandeling beter dan een zware training. Drink dan vooral water.
E Is alcohol bad for my training?
e drinking after exercise; beer after training; workout after a night out; hangover and training
= A lot of alcohol slows your recovery, muscle growth and sleep. One glass now and then matters little.
= With a hangover, rest or a walk is better than a hard workout. Mostly drink water.
F L'alcool est-il mauvais pour mon entraînement ?
f boire après le sport; bière après l'entraînement; séance après une soirée; gueule de bois et sport
= Beaucoup d'alcool freine la récupération, la prise de muscle et le sommeil. Un verre de temps en temps change peu.
= Avec une gueule de bois, repos ou marche valent mieux qu'une séance dure. Bois surtout de l'eau.

@sleeptrain cas
N Hoeveel slaap heb ik nodig om te herstellen?
n slaap en herstel; hoeveel uur slapen; slaap en spiergroei; weinig geslapen; dutje; sneller herstellen; hoe herstel ik beter
= Volwassenen hebben meestal 7 tot 9 uur nodig, jongeren wat meer. In je slaap herstel je het meest, meer dan met welk supplement ook.
= Een slechte nacht? Train gerust, maar wat lichter. Een vast slaapuur, een koele donkere kamer en geen scherm op het einde helpen.
E How much sleep do I need to recover?
e sleep and recovery; how many hours of sleep; sleep and muscle growth; little sleep; nap; recover faster; how to recover better
= Adults usually need 7 to 9 hours, young people a bit more. Sleep is when you recover most, more than with any supplement.
= One bad night? You can still train, only a bit lighter. A fixed bedtime, a cool dark room and no screen at the end help.
F De combien de sommeil ai-je besoin pour récupérer ?
f sommeil et récupération; combien d'heures dormir; sommeil et muscle; peu dormi; sieste; récupérer plus vite; mieux récupérer
= Un adulte a en général besoin de 7 à 9 heures, un jeune un peu plus. C'est en dormant que tu récupères le plus, plus qu'avec n'importe quel complément.
= Une mauvaise nuit ? Tu peux t'entraîner, mais plus léger. Une heure de coucher fixe, une chambre fraîche et sombre et pas d'écran à la fin aident.

@stretchwhen cas
N Stretch ik voor of na het sporten?
n rekken voor training; stretchen voor het lopen; statisch of dynamisch stretchen; hoelang een stretch vasthouden; moet ik stretchen; helpt stretchen tegen spierpijn; leniger worden
= Ervoor: bewegend, zoals beenzwaaien en uitvalspassen. Lang stilstaand rekken doe je beter erna of op een ander moment.
= Om leniger te worden: 30 tot 60 seconden per stretch, 2 keer, op de meeste dagen van de week. Tegen spierpijn helpt stretchen nauwelijks.
E Do I stretch before or after exercise?
e stretch before training; stretching before running; static or dynamic stretching; how long hold a stretch; do i have to stretch; does stretching help soreness; get more flexible
= Before: moving stretches, such as leg swings and lunges. Long still stretches are better after, or at another time.
= To become more flexible: 30 to 60 seconds per stretch, twice, on most days of the week. Stretching hardly helps against soreness.
F Faut-il s'étirer avant ou après le sport ?
f étirements avant l'entraînement; s'étirer avant de courir; étirements statiques ou dynamiques; combien de temps tenir un étirement; dois-je m'étirer; devenir plus souple
= Avant : des étirements en mouvement, comme des balancements de jambes et des fentes. Les longs étirements immobiles se font mieux après ou à un autre moment.
= Pour gagner en souplesse : 30 à 60 secondes par étirement, 2 fois, presque tous les jours. Contre les courbatures, ça n'aide guère.

@nosoreness cas
N Ik heb geen spierpijn. Was mijn training dan wel goed?
n geen spierpijn na training; train ik hard genoeg; spierpijn nodig voor groei; moet het pijn doen
= Ja. Spierpijn zegt vooral dat iets nieuw was, niet dat het goed werkte. Hoe vaker je iets doet, hoe minder je ervan voelt.
= Kijk liever of je over de weken meer gewicht, meer herhalingen of een betere tijd haalt.
E I have no soreness. Was my workout any good?
e not sore after training; do i train hard enough; soreness needed for growth; does it have to hurt
= Yes. Soreness mostly means something was new, not that it worked well. The more often you do something, the less you feel it.
= Better look at whether you reach more weight, more reps or a better time over the weeks.
F Je n'ai pas de courbatures. Ma séance était-elle bonne ?
f pas de courbatures après la séance; est-ce que je m'entraîne assez dur; courbatures nécessaires; est-ce que ça doit faire mal
= Oui. Les courbatures disent surtout que c'était nouveau, pas que ça a bien marché. Plus tu répètes un exercice, moins tu le sens.
= Regarde plutôt si, au fil des semaines, tu fais plus de poids, plus de répétitions ou un meilleur temps.

@womenbulky cas
N Word ik als vrouw te gespierd van krachttraining?
n krachttraining voor vrouwen; te breed worden; vrouwen en zware gewichten; dikke benen van squats; tonen; strakker worden
= Nee, veel spiermassa komt traag en niet per ongeluk. Vrouwen worden sterk en strakker door gewoon zwaar genoeg te trainen, met dezelfde oefeningen als mannen.
= Krachttraining is ook goed voor je botten. "Tonen" is gewoon wat spier opbouwen en wat vet verliezen.
E Will I get too muscular as a woman?
e strength training for women; get bulky; women and heavy weights; big legs from squats; toning
= No, a lot of muscle comes slowly and never by accident. Women get strong and firm by simply training heavy enough, with the same exercises as men.
= Strength training is good for your bones too. "Toning" is just building some muscle and losing some fat.
F Vais-je devenir trop musclée en tant que femme ?
f musculation pour femmes; devenir trop large; femmes et charges lourdes; grosses cuisses avec les squats; se tonifier
= Non, beaucoup de muscle vient lentement et jamais par accident. Les femmes deviennent fortes et fermes en s'entraînant assez lourd, avec les mêmes exercices que les hommes.
= La musculation est aussi bonne pour les os. « Se tonifier », c'est prendre un peu de muscle et perdre un peu de graisse.

@older cas
N Is krachttraining goed op oudere leeftijd?
n sporten na 50; krachttraining 60 plus; senioren training; ben ik te oud; trainen op 70; ouderen
= Ja, juist dan. Twee keer per week kracht houdt je spieren en botten sterk en helpt tegen vallen. Je kan op elke leeftijd sterker worden.
= Begin licht, neem wat meer tijd om op te warmen en te herstellen, en voeg evenwicht toe. Lang niet gesport of een aandoening? Praat eerst met je arts.
E Is strength training good at an older age?
e exercise after 50; strength training over 60; seniors training; am i too old; training at 70; elderly
= Yes, especially then. Strength twice a week keeps your muscles and bones strong and helps prevent falls. You can get stronger at any age.
= Start light, take more time to warm up and recover, and add balance. Long inactive or a condition? Talk to your doctor first.
F La musculation est-elle bonne en vieillissant ?
f sport après 50 ans; musculation 60 ans; seniors; suis-je trop vieux; s'entraîner à 70 ans; personnes âgées
= Oui, surtout à cet âge. Deux séances de force par semaine gardent muscles et os solides et aident à éviter les chutes. On peut devenir plus fort à tout âge.
= Commence léger, prends plus de temps pour l'échauffement et la récupération, et ajoute de l'équilibre. Longtemps inactif ou une maladie ? Parle d'abord à ton médecin.

@youth cas
N Mogen kinderen en tieners aan krachttraining doen?
n krachttraining voor jongeren; vanaf welke leeftijd fitness; groei en gewichten; mijn zoon wil trainen; tiener gewichten
= Ja, met goede begeleiding is dat veilig. Het stopt de groei niet. Techniek komt eerst: lichaamsgewicht, lichte gewichten en 8 tot 15 nette herhalingen.
= Maximale gewichten testen hoeft niet. Genoeg eten, slapen, plezier en afwisseling tussen sporten zijn belangrijker.
E Can children and teenagers do strength training?
e strength training for youth; from what age gym; growth and weights; my son wants to lift; teenager weights
= Yes, with good guidance it is safe. It does not stop growth. Technique comes first: body weight, light weights and 8 to 15 clean reps.
= Testing maximum weights is not needed. Eating and sleeping enough, fun and variety in sports matter more.
F Les enfants et ados peuvent-ils faire de la musculation ?
f musculation pour les jeunes; à partir de quel âge la salle; croissance et poids; mon fils veut s'entraîner; adolescent haltères
= Oui, bien encadrée, c'est sûr. Ça ne bloque pas la croissance. La technique d'abord : poids du corps, charges légères et 8 à 15 répétitions propres.
= Pas besoin de tester des charges maximales. Bien manger, dormir, s'amuser et varier les sports comptent plus.

@belt cas
N Heb ik een riem, straps of handschoenen nodig?
n gewichthefriem; lifting belt; polsbanden; lifting straps; handschoenen voor fitness; mijn grip is te zwak; knee sleeves; grip verbeteren; eelt op handen
= Niet als je begint. Een riem kan later helpen bij zware squats en deadlifts, maar leer eerst je buik zelf aanspannen.
= Straps zijn handig als je grip eerder op is dan je rug. Train je grip ook: farmers carry, of aan de stang hangen. Magnesium werkt beter dan handschoenen.
E Do I need a belt, straps or gloves?
e lifting belt; wrist wraps; lifting straps; gym gloves; my grip is too weak; knee sleeves; improve grip; calluses
= Not when you start. A belt can help later with heavy squats and deadlifts, but first learn to brace your belly yourself.
= Straps are handy when your grip gives out before your back. Train your grip too: farmers carry, or hanging from a bar. Chalk works better than gloves.
F Ai-je besoin d'une ceinture, de sangles ou de gants ?
f ceinture de musculation; bandes de poignet; sangles de tirage; gants de fitness; ma prise est trop faible; genouillères; améliorer la prise
= Pas au début. Une ceinture peut aider plus tard pour les squats et soulevés lourds, mais apprends d'abord à gainer ton ventre.
= Les sangles sont utiles quand ta prise lâche avant ton dos. Entraîne aussi ta prise : marche du fermier ou suspension à la barre. La magnésie marche mieux que les gants.

@liftshoes cas
N Welke schoenen draag ik bij krachttraining?
n schoenen voor squat; schoenen voor deadlift; op blote voeten trainen; loopschoenen in de gym; gewichthefschoenen
= Een platte, stevige zool staat het best. Loopschoenen zijn zacht en veren mee, dus je staat minder stabiel bij zware squats en deadlifts.
= Kom je moeilijk diep in je squat, dan kan een schoen met een hogere hiel helpen.
E Which shoes do I wear for lifting?
e shoes for squat; shoes for deadlift; train barefoot; running shoes in the gym; weightlifting shoes
= A flat, firm sole stands best. Running shoes are soft and give way, so you are less stable in heavy squats and deadlifts.
= If you find it hard to squat deep, a shoe with a higher heel can help.
F Quelles chaussures pour la musculation ?
f chaussures pour le squat; chaussures pour le soulevé de terre; s'entraîner pieds nus; chaussures de course en salle; chaussures d'haltérophilie
= Une semelle plate et ferme convient le mieux. Les chaussures de course sont molles, donc tu es moins stable avec des squats et soulevés lourds.
= Si tu as du mal à descendre, une chaussure à talon plus haut peut aider.

@foamroll cas
N Helpt een foamroller?
n foam rollen; foamrollen voor of na; massage gun; rollen tegen spierpijn; hoe gebruik ik een foamroller
= Een beetje. Je voelt je even losser en spierpijn kan iets minder worden. Het maakt je niet echt sterker of leniger op lange termijn.
= Rol traag, 1 tot 2 minuten per spier, voor of na je training. Rol niet op je onderrug of rechtstreeks op een gewricht.
E Does a foam roller help?
e foam rolling; foam roll before or after; massage gun; rolling against soreness; how to use a foam roller
= A little. You feel looser for a while and soreness may be a bit less. It does not make you stronger or more flexible in the long run.
= Roll slowly, 1 to 2 minutes per muscle, before or after training. Do not roll your lower back or directly on a joint.
F Le rouleau de massage aide-t-il ?
f foam roller; rouleau avant ou après; pistolet de massage; rouler contre les courbatures; comment utiliser un foam roller
= Un peu. Tu te sens plus détendu un moment et les courbatures peuvent diminuer. Ça ne rend pas plus fort ni plus souple à long terme.
= Roule lentement, 1 à 2 minutes par muscle, avant ou après la séance. Pas sur le bas du dos ni directement sur une articulation.

@cadence cas
N Wat is een goede pasfrequentie bij het lopen?
n cadans; cadence; stappen per minuut lopen; 180 passen; looptechniek; hoe loop ik beter; landen op hiel of voorvoet; pasfrequentie
= De meeste lopers zitten tussen 160 en 180 passen per minuut. Land je ver voor je lichaam, dan helpt 5% meer passen om zachter te lopen.
= Of je op je hiel of voorvoet landt, maakt weinig uit. Loop rechtop, met kleine lichte passen en losse schouders.
E What is a good cadence for running?
e cadence; steps per minute running; 180 steps; running technique; how do i run better; heel or forefoot strike
= Most runners are between 160 and 180 steps a minute. If you land far in front of your body, 5% more steps helps you run softer.
= Whether you land on heel or forefoot matters little. Run upright, with small light steps and loose shoulders.
F Quelle est une bonne cadence en course ?
f cadence; pas par minute; 180 pas; technique de course; mieux courir; attaque talon ou avant-pied
= La plupart des coureurs font 160 à 180 pas par minute. Si ton pied se pose loin devant toi, 5 % de pas en plus aide à courir plus souplement.
= Talon ou avant-pied, ça change peu. Cours droit, avec de petits pas légers et les épaules relâchées.

@runbreath cas
N Ik ben snel buiten adem bij het lopen. Wat doe ik?
n ademhaling bij het lopen; hoe adem ik tijdens het lopen; buiten adem; geen adem meer bij lopen conditie; door neus of mond ademen
= Loop trager: je moet nog volzinnen kunnen zeggen. Bijna iedereen begint te snel. Wissel desnoods lopen en wandelen af.
= Adem rustig door je neus en mond samen, diep in je buik. Heb je een piepende ademhaling of benauwdheid die blijft, ga dan naar je arts.
E I am quickly out of breath when running. What do I do?
e breathing while running; how to breathe when running; out of breath; winded; breathe through nose or mouth
= Run slower: you should still be able to say full sentences. Almost everybody starts too fast. If needed, alternate running and walking.
= Breathe calmly through nose and mouth together, deep into your belly. With wheezing or tightness that stays, see your doctor.
F Je suis vite essoufflé en courant. Que faire ?
f respiration en courant; comment respirer en course; essoufflé; à bout de souffle; respirer par le nez ou la bouche
= Cours plus lentement : tu dois encore pouvoir dire des phrases entières. Presque tout le monde part trop vite. Alterne au besoin course et marche.
= Respire calmement par le nez et la bouche ensemble, dans le ventre. Si ça siffle ou si la gêne reste, va voir ton médecin.

@sidestitch cas
N Wat doe ik tegen steken in mijn zij?
n zijsteek; steken in de zij bij lopen; steek in mijn buik; zijsteken voorkomen
= Vertraag of wandel even, adem diep uit en duw zacht met je hand op de plek. Meestal is het na een paar minuten weg.
= Voorkomen: eet 2 uur vooraf geen zware maaltijd, drink kleine slokjes en begin rustig.
E What do I do about a side stitch?
e side stitch; stitch when running; cramp in my side; prevent stitches
= Slow down or walk for a moment, breathe out deeply and press gently on the spot. It is usually gone in a few minutes.
= To prevent it: no heavy meal in the 2 hours before, drink small sips and start easy.
F Que faire contre un point de côté ?
f point de côté; douleur au côté en courant; éviter les points de côté
= Ralentis ou marche un peu, expire profondément et appuie doucement sur l'endroit. En général, ça passe en quelques minutes.
= Pour l'éviter : pas de repas lourd dans les 2 heures avant, bois par petites gorgées et pars doucement.

@heat cas
N Hoe train ik in de hitte?
n lopen in de hitte; trainen als het warm is; sporten bij 30 graden; zomer trainen; hoeveel drinken bij hitte; lopen in de kou; lopen in de winter; sporten bij vriesweer
= Train vroeg of laat, zoek schaduw, ga 20 tot 30 seconden per km trager en drink regelmatig. Word je duizelig, misselijk of krijg je kippenvel, stop dan, zoek koelte en drink.
= Bij koud weer: laagjes, muts en handschoenen, en een langere opwarming. Pas op voor ijzel.
E How do I train in the heat?
e running in the heat; training when it is hot; exercise at 30 degrees; summer training; how much to drink in heat; running in the cold; winter running; exercise in frost
= Train early or late, look for shade, go 20 to 30 seconds per km slower and drink regularly. If you get dizzy, sick or goosebumps, stop, cool down and drink.
= In the cold: layers, hat and gloves, and a longer warm-up. Watch out for ice.
F Comment s'entraîner quand il fait chaud ?
f courir par forte chaleur; temps chaud; sport à 30 degrés; entraînement en été; combien boire quand il fait chaud; courir dans le froid; courir en hiver
= Entraîne-toi tôt ou tard, cherche l'ombre, cours 20 à 30 secondes par km plus lentement et bois régulièrement. Vertige, nausée ou frissons ? Arrête, rafraîchis-toi et bois.
= Par temps froid : des couches, bonnet et gants, et un échauffement plus long. Attention au verglas.

@runshoes cas
N Welke loopschoenen koop ik?
n loopschoenen kiezen; nieuwe loopschoenen wanneer; hoeveel km gaan loopschoenen mee; carbon schoenen; overpronatie; schoenen versleten
= De schoen die meteen goed zit, met een duimbreedte ruimte voor je tenen. Pas ze in een loopwinkel, op het einde van de dag.
= Vervang ze na ongeveer 600 tot 800 km. Carbonschoenen zijn voor wedstrijden, niet nodig om te beginnen.
E Which running shoes do I buy?
e choose running shoes; when new running shoes; how many km do shoes last; carbon shoes; overpronation; worn shoes
= The shoe that feels right at once, with a thumb of space in front of your toes. Try them in a running shop, at the end of the day.
= Replace them after about 600 to 800 km. Carbon shoes are for races and not needed to start.
F Quelles chaussures de course acheter ?
f choisir des chaussures de course; quand changer de chaussures; combien de km durent les chaussures; chaussures carbone; pronation; chaussures usées
= Celles où tu te sens bien tout de suite, avec la largeur d'un pouce devant les orteils. Essaie-les en magasin spécialisé, en fin de journée.
= Change-les après environ 600 à 800 km. Les chaussures carbone sont pour les courses, pas pour débuter.

@runoften cas
N Hoe vaak per week moet ik lopen?
n aantal keer lopen per week; elke dag lopen; 2 of 3 keer lopen; hoeveel kilometer per week lopen; km per week opbouwen; 10 procent regel
= Begin met 2 tot 3 keer per week, met een rustdag ertussen. Vanaf 3 keer ga je duidelijk vooruit.
= Bouw rustig op: hoogstens 10 tot 15% meer per week en elke vierde week wat minder. Je conditie groeit sneller dan je pezen.
E How often should I run per week?
e number of runs a week; run every day; 2 or 3 runs; how many km a week; build up weekly km; 10 percent rule
= Start with 2 to 3 times a week, with a rest day in between. From 3 times on you clearly improve.
= Build up calmly: at most 10 to 15% more a week, and a bit less every fourth week. Your fitness grows faster than your tendons.
F Combien de fois courir par semaine ?
f nombre de sorties par semaine; courir tous les jours; 2 ou 3 fois courir; combien de km par semaine; augmenter les km; règle des 10 pour cent
= Commence par 2 à 3 fois par semaine, avec un jour de repos entre. À partir de 3 fois, tu progresses nettement.
= Augmente doucement : 10 à 15 % de plus par semaine maximum, et un peu moins une semaine sur quatre. La forme vient plus vite que la solidité des tendons.

@vo2max cas
N Hoe verbeter ik mijn VO2max?
n vo2 max; conditie verbeteren; uithouding verbeteren; hoe krijg ik meer conditie; betere conditie krijgen; vo2max verhogen
= VO2max is hoeveel zuurstof je kan gebruiken. Je verhoogt hem met veel rustige duur en 1 keer per week zware intervallen, zoals 4 tot 5 keer 3 tot 4 minuten hard met even lange rust.
= Begin je pas? Dan is gewoon regelmatig bewegen al genoeg om snel vooruit te gaan.
E How do I improve my VO2max?
e vo2 max; improve fitness; improve endurance; how to get better cardio; raise vo2max
= VO2max is how much oxygen you can use. You raise it with a lot of easy endurance and hard intervals once a week, such as 4 to 5 times 3 to 4 minutes hard with equally long rest.
= Just starting? Then simply moving regularly is enough to improve fast.
F Comment améliorer ma VO2max ?
f vo2 max; améliorer ma condition; améliorer l'endurance; avoir plus de souffle; augmenter la vo2max
= La VO2max est la quantité d'oxygène que tu peux utiliser. Elle monte avec beaucoup d'endurance facile et des intervalles durs une fois par semaine, comme 4 à 5 fois 3 à 4 minutes avec autant de repos.
= Tu débutes ? Bouger régulièrement suffit déjà pour progresser vite.

@intervals cas
N Hoe loop ik intervallen?
n intervaltraining lopen; interval schema; 400 meter herhalingen; sneller lopen; hoe word ik sneller; tempotraining; heuveltraining
= Loop 10 minuten in, doe dan bijvoorbeeld 6 keer 400 m vlot met 200 m rustig ertussen, en loop uit. De laatste moet even snel kunnen als de eerste.
= Eén snelle training per week is genoeg als je 2 of 3 keer loopt. De rest hou je rustig: zo word je sneller.
E How do I run intervals?
e interval training running; interval workout; 400 meter repeats; run faster; how do i get faster; tempo training; hill training
= Jog for 10 minutes, then for example 6 times 400 m fast with 200 m easy in between, and jog to finish. The last one should be as fast as the first.
= One fast workout a week is enough when you run 2 or 3 times. Keep the rest easy: that is how you get faster.
F Comment courir des fractionnés ?
f fractionné course; séance d'intervalles; répétitions de 400 mètres; courir plus vite; devenir plus rapide; allure tempo; côtes
= Trottine 10 minutes, puis fais par exemple 6 fois 400 m vite avec 200 m facile entre, et finis en trottinant. La dernière doit être aussi rapide que la première.
= Une séance rapide par semaine suffit si tu cours 2 ou 3 fois. Le reste reste facile : c'est ainsi qu'on devient plus rapide.

@runtypes cas
N Wat is een duurloop, fartlek of LSD?
n lsd lopen; fartlek; extensieve duurloop; intensieve duurloop; lange duurloop; soorten looptrainingen; long run; steigerungen; strides
= Een LSD is een lange rustige loop. Een extensieve duurloop is rustig tot vlot, een intensieve duurloop vlot en korter. Fartlek is spelen met tempo: sneller en trager zoals jij wil.
= Steigerungen zijn korte versnellingen van ongeveer 100 m, mooi en los gelopen.
E What is an endurance run, fartlek or LSD?
e lsd running; fartlek; extensive endurance run; intensive endurance run; long run; types of running workouts; strides
= An LSD is a long slow run. An extensive endurance run is easy to steady, an intensive one brisk and shorter. Fartlek is playing with speed: faster and slower as you like.
= Strides are short accelerations of about 100 m, run relaxed.
F C'est quoi une sortie longue, le fartlek ou LSD ?
f lsd course; fartlek; endurance extensive; endurance intensive; sortie longue; types de séances de course; lignes droites
= Une LSD est une longue sortie lente. L'endurance extensive est facile à soutenue, l'intensive plus vive et plus courte. Le fartlek, c'est jouer avec l'allure : plus vite et plus lent comme tu veux.
= Les lignes droites sont de courtes accélérations d'environ 100 m, courues relâché.

@taperrace cas
N Wat doe ik in de week voor een wedstrijd?
n tapering; taper; week voor de marathon; rusten voor een wedstrijd; dag voor de wedstrijd; koolhydraten stapelen; carboloaden; wat eten voor een wedstrijd
= Train minder maar blijf bewegen: ongeveer de helft van je gewone duur, met enkele korte stukjes op wedstrijdtempo. Je wordt nu niet meer fitter, wel frisser.
= Eet de laatste 1 tot 2 dagen meer koolhydraten bij een wedstrijd van meer dan 90 minuten. Probeer op de dag zelf niets nieuws: geen nieuwe schoenen of gels.
E What do I do in the week before a race?
e tapering; taper; week before the marathon; rest before a race; day before the race; carb loading; what to eat before a race
= Train less but keep moving: about half your usual time, with a few short bits at race pace. You will not get fitter now, but fresher.
= Eat more carbs in the last 1 to 2 days for a race of more than 90 minutes. Try nothing new on the day itself: no new shoes or gels.
F Que faire la semaine avant une course ?
f affûtage; taper; semaine avant le marathon; repos avant une course; veille de la course; charge en glucides; que manger avant une course
= Entraîne-toi moins mais reste en mouvement : environ la moitié de ta durée habituelle, avec quelques passages à l'allure de course. Tu ne seras plus en meilleure forme, mais plus frais.
= Mange plus de glucides les 1 à 2 derniers jours pour une course de plus de 90 minutes. Le jour même, rien de nouveau : ni chaussures ni gels.

@gels cas
N Wat eet en drink ik tijdens een lange training?
n gels; sportdrank; eten tijdens het lopen; eten op de fiets; man met de hamer; hoeveel koolhydraten per uur; drinken tijdens marathon; isotone drank
= Tot ongeveer een uur is water genoeg. Vanaf 90 minuten neem je 30 tot 60 gram koolhydraten per uur: een gel, sportdrank, banaan of winegums. Bij heel lange inspanningen kan het meer zijn.
= Begin er vroeg mee en oefen het in je training. Drink op je dorst en neem bij warm weer ook wat zout.
E What do I eat and drink during long training?
e gels; sports drink; eating while running; food on the bike; hitting the wall; bonk; how many carbs per hour; drinking during marathon; isotonic drink
= Up to about an hour, water is enough. From 90 minutes on, take 30 to 60 grams of carbs an hour: a gel, sports drink, banana or wine gums. For very long efforts it can be more.
= Start early and practise it in training. Drink to thirst and take some salt too in hot weather.
F Que manger et boire pendant une longue séance ?
f gels; boisson de sport; manger en courant; manger à vélo; mur du marathon; combien de glucides par heure; boire pendant le marathon; boisson isotonique
= Jusqu'à environ une heure, l'eau suffit. À partir de 90 minutes, prends 30 à 60 g de glucides par heure : gel, boisson de sport, banane ou bonbons. Pour de très longs efforts, ça peut être plus.
= Commence tôt et entraîne-toi à le faire. Bois à ta soif et prends un peu de sel par temps chaud.

@treadmill cas
N Is lopen op de loopband hetzelfde als buiten?
n loopband of buiten lopen; helling op de loopband; 1 procent helling; tempo op loopband; treadmill
= Bijna. Binnen heb je geen wind, dus op hogere snelheid voelt het iets lichter: zet de helling dan op 1%. Rustig lopen mag gewoon vlak.
= Loop je een wedstrijd buiten, train dan ook minstens een deel buiten.
E Is running on a treadmill the same as outside?
e treadmill or outdoors; incline on treadmill; 1 percent incline; treadmill pace
= Almost. Inside there is no wind, so at higher speed it feels a bit lighter: set the incline to 1%. Easy running can be flat.
= If you race outside, also train at least partly outside.
F Courir sur tapis, est-ce pareil que dehors ?
f tapis roulant ou dehors; pente sur le tapis; 1 pour cent de pente; allure sur tapis
= Presque. À l'intérieur il n'y a pas de vent, donc à vitesse élevée c'est un peu plus facile : mets la pente à 1 %. Pour courir doucement, à plat suffit.
= Si ta course est dehors, entraîne-toi au moins en partie dehors.

@hyroxwhat cas
N Wat is Hyrox en welke stations zijn er?
n hyrox uitleg; volgorde hyrox; hyrox stations; hoe lang is een hyrox; onderdelen van hyrox; wat moet ik kunnen voor hyrox
= Hyrox is 8 keer 1 km lopen, met na elke km een station: SkiErg 1000 m, sled push 50 m, sled pull 50 m, burpee broad jumps 80 m, roeien 1000 m, farmers carry 200 m, sandbag lunges 100 m en wall balls (100 herhalingen).
= Lopen is ongeveer de helft van je tijd. Train dus vooral lopen, en stations met vermoeide benen.
E What is Hyrox and which stations are there?
e hyrox explained; hyrox order; hyrox stations; how long is a hyrox; parts of hyrox; what do i need for hyrox
= Hyrox is 8 times 1 km of running, with a station after each km: SkiErg 1000 m, sled push 50 m, sled pull 50 m, burpee broad jumps 80 m, rowing 1000 m, farmers carry 200 m, sandbag lunges 100 m and wall balls (100 reps).
= Running is about half of your time. So mostly train running, and stations on tired legs.
F C'est quoi Hyrox et quelles sont les stations ?
f hyrox expliqué; ordre hyrox; stations hyrox; durée d'un hyrox; épreuves hyrox; que faut-il pour hyrox
= Hyrox, c'est 8 fois 1 km de course avec une station après chaque km : SkiErg 1000 m, sled push 50 m, sled pull 50 m, burpee broad jumps 80 m, rameur 1000 m, farmers carry 200 m, fentes avec sac 100 m et wall balls (100 répétitions).
= La course représente environ la moitié de ton temps. Travaille donc surtout la course, et les stations avec les jambes fatiguées.

@formats cas
N Wat betekenen EMOM, AMRAP en tabata?
n emom; amrap; tabata; wat is for time; circuittraining; crossfit termen; metcon; wod
= EMOM: elke minuut begin je aan je herhalingen, wat over is van de minuut is rust. AMRAP: zoveel mogelijk rondes in de tijd. For time: zo snel mogelijk klaar.
= Tabata: 8 keer 20 seconden voluit met 10 seconden rust, samen 4 minuten.
E What do EMOM, AMRAP and tabata mean?
e emom; amrap; tabata; what is for time; circuit training; crossfit terms; metcon; wod
= EMOM: every minute you start your reps, what is left of the minute is rest. AMRAP: as many rounds as possible in the time. For time: finish as fast as you can.
= Tabata: 8 times 20 seconds all out with 10 seconds of rest, 4 minutes in total.
F Que veulent dire EMOM, AMRAP et tabata ?
f emom; amrap; tabata; c'est quoi for time; circuit training; termes crossfit; metcon; wod
= EMOM : chaque minute, tu fais tes répétitions, le reste de la minute est du repos. AMRAP : le plus de tours possible dans le temps. For time : finir le plus vite possible.
= Tabata : 8 fois 20 secondes à fond avec 10 secondes de repos, 4 minutes en tout.

@hiitgood cas
N Is HIIT beter dan rustige cardio?
n hiit of cardio; high intensity interval training; vet verbranden met hiit; hoe vaak hiit; liss cardio; nabrandeffect
= HIIT spaart tijd en maakt je snel fitter. Rustige cardio kan je langer en vaker doen, met minder vermoeidheid. Voor vetverlies telt vooral hoeveel je in totaal beweegt en eet.
= Doe HIIT hoogstens 1 tot 3 keer per week, met minstens een dag ertussen.
E Is HIIT better than easy cardio?
e hiit or cardio; high intensity interval training; burn fat with hiit; how often hiit; liss cardio; afterburn
= HIIT saves time and makes you fitter quickly. Easy cardio can be done longer and more often, with less fatigue. For losing fat, how much you move and eat in total counts most.
= Do HIIT at most 1 to 3 times a week, with at least a day in between.
F Le HIIT est-il mieux que le cardio facile ?
f hiit ou cardio; entraînement par intervalles à haute intensité; brûler les graisses avec le hiit; combien de fois hiit; cardio lent
= Le HIIT fait gagner du temps et améliore vite la forme. Le cardio facile se fait plus longtemps et plus souvent, avec moins de fatigue. Pour perdre de la graisse, c'est le total de mouvement et d'alimentation qui compte.
= Fais du HIIT 1 à 3 fois par semaine maximum, avec au moins un jour entre.

@coretrain cas
N Hoe train ik mijn buikspieren?
n buikspieren elke dag trainen; hoe vaak core; sterke core krijgen; sit-ups of plank; onderste buikspieren; corestability
= Twee tot drie keer per week, met verschillende soorten: tegenhouden (plank, dead bug), zijwaarts (zijplank), draaien (Pallof press) en buigen (crunch, benen heffen).
= Maak ze zwaarder in plaats van eindeloos langer: 8 tot 15 herhalingen of 20 tot 45 seconden is genoeg.
E How do I train my abs?
e abs every day; how often core; get a strong core; sit-ups or plank; lower abs; core stability
= Two to three times a week, with different kinds: holding (plank, dead bug), sideways (side plank), turning (Pallof press) and bending (crunch, leg raises).
= Make them harder instead of endlessly longer: 8 to 15 reps or 20 to 45 seconds is enough.
F Comment travailler mes abdos ?
f abdos tous les jours; combien de fois le gainage; avoir un tronc solide; sit-ups ou planche; abdos du bas; gainage
= Deux à trois fois par semaine, avec plusieurs types : tenir (planche, dead bug), sur le côté (planche latérale), rotation (Pallof press) et flexion (crunch, relevés de jambes).
= Rends-les plus durs plutôt que toujours plus longs : 8 à 15 répétitions ou 20 à 45 secondes suffisent.

@posturefix cas
N Hoe verbeter ik mijn houding?
n slechte houding; ronde schouders; bureauwerk; stijf van het zitten; kromme rug; nek naar voren; zithouding
= Sta elk halfuur even op en wissel vaak van houding: de beste houding is de volgende. Train je bovenrug en core 2 tot 3 keer per week met roeien, face pulls en dead bugs.
= Maak ook je borst en bovenrug losser. Er bestaat niet één perfecte houding.
E How do I improve my posture?
e bad posture; rounded shoulders; desk job; stiff from sitting; hunched back; forward head; sitting posture
= Stand up every half hour and change position often: the best posture is the next one. Train your upper back and core 2 to 3 times a week with rows, face pulls and dead bugs.
= Also loosen your chest and upper back. There is no single perfect posture.
F Comment améliorer ma posture ?
f mauvaise posture; épaules arrondies; travail de bureau; raide à force d'être assis; dos rond; tête en avant
= Lève-toi toutes les demi-heures et change souvent de position : la meilleure posture est la suivante. Travaille le haut du dos et le tronc 2 à 3 fois par semaine avec du rowing, des face pulls et des dead bugs.
= Assouplis aussi ta poitrine et le haut du dos. Il n'existe pas une seule posture parfaite.

@squatdepth cas
N Hoe diep moet ik squatten?
n squat diepte; mogen mijn knieen voorbij mijn tenen; knieën over tenen; ik kom niet diep in mijn squat; hielen komen los; butt wink; knieën vallen naar binnen; is squatten slecht voor je knieen
= Zo diep als je kan met een neutrale rug en je hielen op de grond. Ongeveer dijen evenwijdig aan de vloer is voor de meesten een goed doel.
= Je knieën mogen voorbij je tenen. Duw ze in de richting van je voeten. Kom je niet diep, zet je hielen dan op kleine schijven of oefen met een goblet squat.
E How deep should I squat?
e squat depth; can my knees go past my toes; knees over toes; i cannot squat deep; heels come up; butt wink; knees cave in; are squats bad for your knees
= As deep as you can with a neutral back and your heels on the floor. Thighs about parallel to the floor is a good aim for most people.
= Your knees may go past your toes. Push them in the direction of your feet. If you do not get deep, put your heels on small plates or practise with a goblet squat.
F À quelle profondeur dois-je squatter ?
f profondeur du squat; les genoux peuvent-ils dépasser les orteils; genoux devant les orteils; je ne descends pas bas; talons qui décollent; butt wink; genoux qui rentrent; le squat est-il mauvais pour les genoux
= Aussi bas que possible avec le dos neutre et les talons au sol. Cuisses à peu près parallèles au sol est un bon but pour la plupart.
= Tes genoux peuvent dépasser tes orteils. Pousse-les dans la direction des pieds. Si tu ne descends pas, mets les talons sur de petits disques ou exerce-toi avec un goblet squat.

@deadliftback cas
N Is een deadlift slecht voor mijn rug?
n bolle rug bij deadlift; deadlift techniek; deadlift gevaarlijk; hoe til ik veilig; rug recht houden bij tillen
= Nee, goed uitgevoerd maakt hij je rug net sterker. Begin licht: stang tegen je schenen, borst trots, buik gespannen, en duw de vloer weg.
= Wordt je rug tijdens de set ronder, neem dan minder gewicht of stop de set. Begin met een Roemeense deadlift of kettlebell deadlift als je het nog moet leren.
E Is the deadlift bad for my back?
e rounded back in deadlift; deadlift technique; deadlift dangerous; how to lift safely; keep back straight when lifting
= No, done well it makes your back stronger. Start light: bar against your shins, chest proud, belly braced, and push the floor away.
= If your back rounds during the set, take less weight or stop the set. Start with a Romanian or kettlebell deadlift if you still have to learn it.
F Le soulevé de terre est-il mauvais pour le dos ?
f dos rond au soulevé de terre; technique du soulevé; soulevé de terre dangereux; soulever en sécurité; garder le dos droit
= Non, bien fait, il renforce ton dos. Commence léger : barre contre les tibias, poitrine fière, ventre gainé, et pousse le sol.
= Si ton dos s'arrondit pendant la série, prends moins lourd ou arrête. Commence par un soulevé roumain ou avec kettlebell si tu dois encore apprendre.

@firstpullup cas
N Hoe leer ik mijn eerste pull-up?
n eerste pull-up halen; leren optrekken; ik kan geen pull-up; pull-ups opbouwen; meer pull-ups doen; chin-up leren
= Train 2 tot 3 keer per week in stappen: 20 seconden hangen, dan traag zakken in 3 tot 5 seconden (3 sets van 3 tot 5), dan met een hulpband. Roei er ook bij.
= Kan je er al enkele? Doe dan vaak kleine sets en stop telkens met 1 of 2 over.
E How do I learn my first pull-up?
e get first pull-up; learn pull-ups; cannot do a pull-up; build up pull-ups; do more pull-ups; learn chin-up
= Train 2 to 3 times a week in steps: hang for 20 seconds, then lower slowly in 3 to 5 seconds (3 sets of 3 to 5), then with a band to help. Add rows too.
= Can you do a few already? Then do many small sets and stop each time with 1 or 2 left.
F Comment réussir ma première traction ?
f première traction; apprendre les tractions; je ne sais pas faire de traction; progresser aux tractions; faire plus de tractions
= Entraîne-toi 2 à 3 fois par semaine par étapes : 20 secondes de suspension, puis descends lentement en 3 à 5 secondes (3 séries de 3 à 5), puis avec un élastique. Ajoute du rowing.
= Tu en fais déjà quelques-unes ? Fais souvent de petites séries et arrête avec 1 ou 2 en réserve.

@firstpushup cas
N Hoe leer ik mijn eerste push-up?
n eerste push-up; leren opdrukken; ik kan geen push-up; ik kan niet opdrukken; meer push-ups doen; push-ups opbouwen
= Zet je handen op een tafel of bank en doe 3 sets van 8 tot 12. Lukt dat vlot, neem dan een lagere steun, tot je op de grond bent.
= Hou je lichaam zoals een plank en je ellebogen schuin naar achter. Op je knieën kan ook, maar met je handen hoger leer je het sneller.
E How do I learn my first push-up?
e first push-up; learn push-ups; cannot do a push-up; do more push-ups; build up push-ups
= Put your hands on a table or bench and do 3 sets of 8 to 12. When that goes well, take a lower support, until you reach the floor.
= Keep your body like a plank and your elbows slanted back. On your knees works too, but with raised hands you learn it faster.
F Comment réussir ma première pompe ?
f première pompe; apprendre les pompes; je ne sais pas faire de pompe; faire plus de pompes; progresser aux pompes
= Pose les mains sur une table ou un banc et fais 3 séries de 8 à 12. Quand c'est facile, prends un appui plus bas, jusqu'au sol.
= Garde le corps comme une planche et les coudes vers l'arrière. Sur les genoux, ça marche aussi, mais avec les mains surélevées on apprend plus vite.

@planklong cas
N Hoelang moet ik een plank houden?
n plank tijd; hoe lang planken; hoeveel seconden plank; plank record; plank opbouwen; is 1 minuut plank goed
= 20 tot 45 seconden met alles goed gespannen is genoeg, 3 keer. Stop als je heupen zakken.
= Hou je makkelijk een minuut? Maak hem dan zwaarder: een arm of been opheffen, of je ellebogen verder naar voren.
E How long should I hold a plank?
e plank time; how many seconds plank; plank record; build up plank; is a 1 minute plank good
= 20 to 45 seconds with everything well braced is enough, 3 times. Stop when your hips drop.
= Is a minute easy? Then make it harder: lift an arm or leg, or put your elbows further forward.
F Combien de temps tenir la planche ?
f durée de la planche; combien de secondes de planche; record de planche; progresser à la planche; 1 minute de planche
= 20 à 45 secondes en restant bien gainé suffisent, 3 fois. Arrête quand tes hanches descendent.
= Une minute est facile ? Rends-la plus dure : lève un bras ou une jambe, ou avance les coudes.

@swimbetter cas
N Hoe zwem ik beter crawl?
n crawl leren; ademen bij crawl; ik ben snel moe bij het zwemmen; zwemtechniek; benen zakken bij zwemmen; sneller zwemmen
= Lig zo plat mogelijk: kijk naar de bodem en niet vooruit. Adem onder water rustig uit en draai je hoofd mee met je romp om in te ademen.
= Zwem trager dan je denkt, met korte stukken van 25 tot 50 m en rust ertussen. Techniek geeft in het water meer winst dan kracht.
E How do I swim better front crawl?
e learn front crawl; breathing in front crawl; i get tired quickly swimming; swimming technique; legs sink when swimming; swim faster
= Lie as flat as you can: look at the bottom, not forward. Breathe out calmly under water and turn your head with your body to breathe in.
= Swim slower than you think, in short bits of 25 to 50 m with rest in between. In water, technique gives more than strength.
F Comment mieux nager le crawl ?
f apprendre le crawl; respirer en crawl; je me fatigue vite en nageant; technique de natation; jambes qui coulent; nager plus vite
= Reste le plus à plat possible : regarde le fond, pas devant. Expire calmement sous l'eau et tourne la tête avec le corps pour inspirer.
= Nage plus lentement que tu ne penses, par morceaux de 25 à 50 m avec du repos. Dans l'eau, la technique rapporte plus que la force.

@bikecadence cas
N Welke cadans is goed op de fiets? En wat is FTP?
n trapfrequentie; omwentelingen per minuut fietsen; rpm fietsen; ftp test; wat is ftp; watt per kilo; ftp verhogen
= Op de weg is 80 tot 95 omwentelingen per minuut voor de meesten prettig. Bergop mag het lager.
= FTP is het vermogen dat je ongeveer een uur volhoudt. Test: rij 20 minuten zo hard als je gelijkmatig kan en neem 95% van je gemiddelde watts.
E Which cadence is good on the bike? And what is FTP?
e pedalling rate; rpm cycling; ftp test; what is ftp; watts per kilo; raise ftp
= On the road, 80 to 95 turns a minute feels good for most people. Uphill it may be lower.
= FTP is the power you can hold for about an hour. Test: ride 20 minutes as hard as you can evenly and take 95% of your average watts.
F Quelle cadence à vélo ? Et c'est quoi la FTP ?
f fréquence de pédalage; tours par minute vélo; test ftp; c'est quoi la ftp; watts par kilo; augmenter la ftp
= Sur route, 80 à 95 tours par minute conviennent à la plupart. En montée, ça peut être moins.
= La FTP est la puissance que tu tiens environ une heure. Test : roule 20 minutes aussi fort que possible à allure régulière et prends 95 % de ta moyenne en watts.

@saddle cas
N Hoe hoog zet ik mijn zadel?
n zadelhoogte; fiets afstellen; zadel te laag; spinningfiets instellen; bike fit
= Zet je hiel op het pedaal in de laagste stand: je been is dan net gestrekt. Met je voorvoet op het pedaal blijft er zo een kleine buiging over.
= Wiebelen je heupen, dan staat het te hoog. Zit je veel op de fiets of krijg je last, laat dan een bikefitting doen.
E How high do I set my saddle?
e saddle height; adjust bike; saddle too low; set up spinning bike; bike fit
= Put your heel on the pedal at the lowest point: your leg is then just straight. With the ball of your foot on the pedal, a small bend remains.
= If your hips rock, it is too high. If you ride a lot or get complaints, have a bike fit done.
F À quelle hauteur régler ma selle ?
f hauteur de selle; régler le vélo; selle trop basse; régler le vélo de spinning; étude posturale
= Pose le talon sur la pédale au point le plus bas : ta jambe est alors juste tendue. Avec l'avant du pied, il reste une légère flexion.
= Si ton bassin balance, elle est trop haute. Si tu roules beaucoup ou as une gêne, fais faire une étude posturale.

@gainmass cas
N Hoe kom ik aan in spiermassa?
n aankomen; bulken; ik ben te mager; meer eten voor spieren; massa kweken; dikkere armen krijgen; grotere borst; grotere billen krijgen
= Eet elke dag iets meer dan je verbruikt, ongeveer 200 tot 300 kcal, met genoeg eiwitten over de dag. Train elke spier twee keer per week en word stap voor stap sterker.
= Wil je één spier groter, geef die dan 3 tot 5 sets meer per week. Reken op maanden, niet op weken.
E How do I gain muscle mass?
e gain weight; bulking; i am too thin; eat more for muscle; build mass; bigger arms; bigger chest; bigger glutes
= Eat a little more than you use every day, about 200 to 300 kcal, with enough protein over the day. Train each muscle twice a week and get stronger step by step.
= To make one muscle bigger, give it 3 to 5 more sets a week. Think in months, not weeks.
F Comment prendre de la masse musculaire ?
f prendre du poids; prise de masse; je suis trop maigre; manger plus pour le muscle; plus gros bras; plus gros pectoraux; plus gros fessiers
= Mange chaque jour un peu plus que ta dépense, environ 200 à 300 kcal, avec assez de protéines sur la journée. Entraîne chaque muscle deux fois par semaine et deviens plus fort pas à pas.
= Pour développer un muscle, donne-lui 3 à 5 séries de plus par semaine. Compte en mois, pas en semaines.

@hometrain cas
N Kan ik thuis even goed trainen als in de gym?
n thuis trainen; trainen zonder materiaal; geen fitness nodig; wat koop ik voor thuis; home gym beginnen; trainen op vakantie
= Ja, zeker de eerste maanden. Met push-ups, squats, uitvalspassen, heupbruggen en roeien met een elastiek train je je hele lichaam. Maak ze zwaarder door trager te gaan of op één been.
= Eerst kopen? Verstelbare dumbbells en enkele elastieken. Vraag me gerust: oefeningen zonder materiaal voor je benen.
E Can I train as well at home as in the gym?
e train at home; training without equipment; no gym needed; what to buy for home; start a home gym; train on holiday
= Yes, certainly the first months. With push-ups, squats, lunges, glute bridges and rows with a band you train your whole body. Make them harder by going slower or on one leg.
= What to buy first? Adjustable dumbbells and some bands. Feel free to ask me: exercises without equipment for legs.
F Puis-je m'entraîner aussi bien à la maison qu'en salle ?
f s'entraîner à la maison; entraînement sans matériel; pas besoin de salle; quoi acheter pour la maison; home gym; s'entraîner en vacances
= Oui, surtout les premiers mois. Avec pompes, squats, fentes, ponts fessiers et rowing à l'élastique, tu travailles tout le corps. Rends-les plus durs en allant plus lentement ou sur une jambe.
= Quoi acheter d'abord ? Des haltères réglables et quelques élastiques. Demande-moi : exercices sans matériel pour les jambes.

@motivation cas
N Ik heb geen zin om te trainen. Hoe hou ik het vol?
n motivatie; geen goesting; volhouden; ik ben mijn motivatie kwijt; hoe maak ik er een gewoonte van; geen tijd om te sporten; discipline
= Spreek met jezelf af om 10 minuten te doen. Meestal ga je dan door, en zo niet heb je toch bewogen.
= Vaste dagen in je kalender, je spullen klaarleggen en met iemand samen trainen helpen het meest. Een week gemist? Gewoon verder doen, niet inhalen.
E I do not feel like training. How do I keep it up?
e motivation; keep going; lost my motivation; how to make it a habit; no time to exercise; discipline
= Agree with yourself to do 10 minutes. Mostly you carry on, and if not, you still moved.
= Fixed days in your calendar, your things ready and training with someone help most. Missed a week? Just go on, do not catch up.
F Je n'ai pas envie de m'entraîner. Comment tenir ?
f motivation; tenir sur la durée; j'ai perdu ma motivation; en faire une habitude; pas le temps de faire du sport; discipline
= Promets-toi de faire 10 minutes. En général tu continues, et sinon tu as quand même bougé.
= Des jours fixes dans ton calendrier, tes affaires prêtes et t'entraîner avec quelqu'un aident le plus. Une semaine manquée ? Continue simplement, sans rattraper.

@cramps cas
N Ik krijg kramp. Wat helpt?
n kramp in mijn kuit; kramp bij het lopen; spierkramp; kramp s nachts; krampen voorkomen
= Rek de spier zacht uit tot de kramp weg is, bij je kuit door je tenen naar je toe te trekken. Daarna rustig verder.
= Kramp komt vaak door vermoeidheid: bouw rustiger op en train die spier sterker. Drink genoeg bij warm weer. Krijg je vaak kramp zonder reden, vraag het dan aan je arts.
E I get cramps. What helps?
e cramp in my calf; cramp when running; muscle cramp; cramps at night; prevent cramps
= Gently stretch the muscle until the cramp is gone, for your calf by pulling your toes towards you. Then go on easily.
= Cramps often come from fatigue: build up more calmly and make that muscle stronger. Drink enough in hot weather. If you often get cramps for no reason, ask your doctor.
F J'ai des crampes. Que faire ?
f crampe au mollet; crampe en courant; crampe musculaire; crampes la nuit; éviter les crampes
= Étire doucement le muscle jusqu'à ce que la crampe passe, pour le mollet en tirant les orteils vers toi. Puis reprends doucement.
= Les crampes viennent souvent de la fatigue : progresse plus calmement et renforce ce muscle. Bois assez par temps chaud. Si tu en as souvent sans raison, demande à ton médecin.

@dizzy cas
N Ik word duizelig of misselijk tijdens het sporten.
n duizelig bij training; misselijk na training; licht in het hoofd; sterretjes zien; zwart voor mijn ogen; overgeven na het sporten
= Stop, ga zitten of liggen met je benen hoog, drink wat en eet iets zoets. Ga pas verder als je je weer helemaal goed voelt, en doe het rustiger.
= Vaak komt het door te weinig eten, te snel starten of te snel rechtstaan. Val je flauw, heb je pijn op de borst of gebeurt het nog eens, laat je dan nakijken door een arts.
E I get dizzy or sick during exercise.
e dizzy when training; nauseous after training; light-headed; seeing stars; black before my eyes; throwing up after exercise
= Stop, sit or lie down with your legs up, drink something and eat something sweet. Only go on when you feel completely fine again, and take it easier.
= It often comes from eating too little, starting too fast or standing up too quickly. If you faint, have chest pain or it happens again, have a doctor check you.
F J'ai des vertiges ou des nausées pendant l'effort.
f vertige à l'entraînement; nausée après la séance; tête qui tourne; voir des étoiles; voile noir; vomir après le sport
= Arrête, assieds-toi ou allonge-toi les jambes levées, bois et mange quelque chose de sucré. Ne reprends que si tu te sens tout à fait bien, et plus doucement.
= Ça vient souvent de trop peu de nourriture, d'un départ trop rapide ou de se lever trop vite. Si tu t'évanouis, as mal à la poitrine ou si ça revient, consulte un médecin.

@period cas
N Kan ik trainen tijdens mijn menstruatie?
n menstruatie en sport; regels en trainen; maandstonden; cyclus en training; ongesteld
= Ja. Bewegen mag en kan krampen zelfs verlichten. Voel je je minder goed, train dan lichter of korter; ga af op hoe je je voelt.
= Blijft je menstruatie maanden weg terwijl je veel traint, dan eet je misschien te weinig voor wat je doet. Bespreek dat met je arts.
E Can I train during my period?
e period and exercise; menstruation and training; menstrual cycle; training on my period
= Yes. Moving is fine and can even ease cramps. If you feel less well, train lighter or shorter; go by how you feel.
= If your period stays away for months while you train a lot, you may be eating too little for what you do. Talk to your doctor about it.
F Puis-je m'entraîner pendant mes règles ?
f règles et sport; menstruation et entraînement; cycle menstruel
= Oui. Bouger est permis et peut même soulager les crampes. Si tu te sens moins bien, fais plus léger ou plus court ; fie-toi à ton ressenti.
= Si tes règles disparaissent pendant des mois alors que tu t'entraînes beaucoup, tu manges peut-être trop peu pour ton effort. Parles-en à ton médecin.

@dailysteps cas
N Hoeveel stappen per dag zijn goed?
n 10000 stappen; stappen per dag; is wandelen genoeg; wandelen als training; helpt wandelen bij afvallen; veel bewegen
= 7.000 tot 10.000 is een mooi doel, maar elke 1.000 meer dan nu helpt al. 10.000 is geen magisch getal.
= Wandelen is goede beweging en vermoeit weinig. Voeg er twee keer per week kracht aan toe voor je spieren en botten.
E How many steps a day are good?
e 10000 steps; steps a day; is walking enough; walking as training; does walking help lose weight; move more
= 7,000 to 10,000 is a nice aim, but every 1,000 more than now already helps. 10,000 is not a magic number.
= Walking is good exercise and tires you little. Add strength twice a week for your muscles and bones.
F Combien de pas par jour ?
f 10000 pas; pas par jour; la marche suffit-elle; marcher comme entraînement; marcher pour maigrir; bouger plus
= 7 000 à 10 000 est un bel objectif, mais chaque 1 000 pas de plus que maintenant aide déjà. 10 000 n'est pas un chiffre magique.
= Marcher est un bon exercice qui fatigue peu. Ajoute de la force deux fois par semaine pour tes muscles et tes os.

@dropset cas
N Wat is een dropset, myo-rep of cluster?
n dropset; drop set; rest pause; myo reps; cluster set; giant set; intensiteitstechnieken; backoff set; back-off set
= Dropset: na je set meteen 20 tot 30% lichter verder gaan. Rest-pause: 15 seconden rusten en nog enkele herhalingen doen. Een cluster is een zware set in stukjes met korte rust.
= Ze sparen tijd, maar vermoeien veel. Gebruik ze hooguit in de laatste set van een kleine oefening.
E What is a drop set, myo-rep or cluster?
e dropset; drop set; rest pause; myo reps; cluster set; giant set; intensity techniques; back-off set
= Drop set: right after your set, go on with 20 to 30% less weight. Rest-pause: rest 15 seconds and do a few more reps. A cluster is a heavy set in pieces with short rest.
= They save time but tire you a lot. At most use them in the last set of a small exercise.
F C'est quoi un dropset, myo-rep ou cluster ?
f dropset; série dégressive; rest pause; myo reps; cluster; série géante; techniques d'intensité; back-off set
= Dropset : juste après ta série, continue avec 20 à 30 % de moins. Rest-pause : 15 secondes de repos puis quelques répétitions de plus. Un cluster est une série lourde en morceaux avec de courts repos.
= Ça fait gagner du temps mais fatigue beaucoup. À utiliser tout au plus à la dernière série d'un petit exercice.

@periodise cas
N Wat is periodisering?
n periodiseren; fases in een programma; mesocyclus; macrocyclus; opbouwfase; hoe plan ik een jaar training; trainingsfases; stabilisatie en kracht fase
= Je training verdelen in blokken met elk een doel, bijvoorbeeld eerst techniek en stabiliteit, dan spieropbouw, dan kracht, dan explosief. Een blok duurt meestal 4 tot 6 weken.
= Elke vierde week wat lichter geeft je lichaam tijd om te herstellen. De programma's van Trainbord zijn zo opgebouwd.
E What is periodisation?
e periodization; phases in a program; mesocycle; macrocycle; build phase; how to plan a year of training; training phases
= Dividing your training into blocks that each have a goal, for example first technique and stability, then muscle, then strength, then power. A block usually lasts 4 to 6 weeks.
= Every fourth week a bit lighter gives your body time to recover. Trainbord programs are built that way.
F C'est quoi la périodisation ?
f périodiser; phases d'un programme; mésocycle; macrocycle; phase de construction; planifier une année d'entraînement; phases d'entraînement
= Diviser ton entraînement en blocs qui ont chacun un but, par exemple d'abord technique et stabilité, puis muscle, puis force, puis puissance. Un bloc dure en général 4 à 6 semaines.
= Une semaine sur quatre plus légère laisse ton corps récupérer. Les programmes de Trainbord sont construits ainsi.

@rangeofmotion cas
N Moet ik de volledige beweging maken?
n range of motion; rom; halve herhalingen; volledig strekken; lengthened partials; hoe snel moet ik bewegen; traag of snel tillen; spier voelen werken
= Ja, meestal. Een grote beweging met controle geeft meer kracht en groei dan halve herhalingen met te veel gewicht. Het stuk waar je spier lang is, telt het meest.
= Zak in ongeveer 2 seconden en kom vlot omhoog. Voel je de spier niet, neem dan minder gewicht en ga trager.
E Do I have to use the full range of motion?
e range of motion; rom; half reps; lock out; lengthened partials; how fast should i move; slow or fast lifting; feel the muscle working
= Mostly yes. A big movement with control gives more strength and growth than half reps with too much weight. The part where your muscle is long counts most.
= Lower in about 2 seconds and come up briskly. If you do not feel the muscle, take less weight and go slower.
F Dois-je faire le mouvement complet ?
f amplitude; amplitude de mouvement; demi-répétitions; tendre complètement; vitesse d'exécution; soulever lentement ou vite; sentir le muscle
= Le plus souvent oui. Un grand mouvement contrôlé donne plus de force et de muscle que des demi-répétitions trop lourdes. La partie où le muscle est étiré compte le plus.
= Descends en environ 2 secondes et remonte vite. Si tu ne sens pas le muscle, prends moins lourd et va plus lentement.

@comeback cas
N Hoe begin ik opnieuw na een lange pauze?
n terug beginnen trainen; na maanden niet gesport; na vakantie weer trainen; na corona; opnieuw opstarten; conditie kwijt; hoe snel verlies ik spieren
= Neem de eerste 2 weken ongeveer de helft van je vroegere gewicht of afstand, en bouw dan elke week wat op. Je spieren onthouden veel: je komt sneller terug dan de eerste keer.
= Na 2 tot 3 weken stilzitten verlies je nog weinig kracht, je conditie zakt sneller. Was je ziek, wacht dan tot je weer helemaal goed bent.
E How do I start again after a long break?
e get back to training; months without exercise; training after holiday; after covid; restart; lost my fitness; how fast do i lose muscle
= In the first 2 weeks take about half of your earlier weight or distance, then build up a bit each week. Your muscles remember a lot: you come back faster than the first time.
= After 2 to 3 weeks of rest you lose little strength, but fitness drops faster. If you were ill, wait until you are completely well.
F Comment reprendre après une longue pause ?
f recommencer l'entraînement; des mois sans sport; reprise après les vacances; après le covid; reprendre; condition perdue; combien de temps pour perdre du muscle
= Les 2 premières semaines, prends environ la moitié de ta charge ou distance d'avant, puis augmente un peu chaque semaine. Tes muscles se souviennent : tu reviens plus vite que la première fois.
= Après 2 à 3 semaines d'arrêt, tu perds peu de force, mais le souffle baisse plus vite. Si tu étais malade, attends d'être tout à fait rétabli.

@beginner cas
N Ik ben beginner. Hoe begin ik met fitness?
n starten met sporten; eerste keer naar de gym; welke oefeningen voor beginners; bang voor de gym; beginnen met krachttraining; hoe start ik met trainen
= Train 2 tot 3 keer per week je hele lichaam met 5 of 6 basisoefeningen: een squat, een heupoefening, duwen, trekken en een plank. Doe 2 tot 3 sets van 8 tot 12.
= Begin te licht. Leer eerst de beweging en maak het daarna pas zwaarder. Vraag me gerust hoe je een oefening doet.
E I am a beginner. How do I start in the gym?
e start exercising; first time at the gym; which exercises for beginners; nervous about the gym; begin strength training; how to start training
= Train your whole body 2 to 3 times a week with 5 or 6 basics: a squat, a hip exercise, a push, a pull and a plank. Do 2 to 3 sets of 8 to 12.
= Start too light. First learn the movement, and only then make it heavier. Feel free to ask me how to do an exercise.
F Je suis débutant. Comment commencer la musculation ?
f commencer le sport; première fois à la salle; quels exercices pour débutants; peur de la salle; débuter la musculation; comment débuter
= Entraîne tout le corps 2 à 3 fois par semaine avec 5 ou 6 bases : un squat, un exercice de hanches, pousser, tirer et une planche. Fais 2 à 3 séries de 8 à 12.
= Commence trop léger. Apprends d'abord le mouvement, puis charge. Demande-moi quand tu veux comment faire un exercice.

@triathlonstart cas
N Hoe train ik drie sporten voor een triatlon?
n brick training; koppeltraining; lopen na het fietsen; zware benen na fietsen; wissel triatlon; triatlon beginner
= Doe elke sport minstens 1 keer per week en je zwakste sport 2 keer. Een koppeltraining, dus meteen na het fietsen 10 tot 20 minuten lopen, went je aan die zware benen.
= Je haalt de meeste tijd uit fietsen, en de meeste rust uit goed leren zwemmen. Oefen ook je wissels.
E How do I train three sports for a triathlon?
e brick workout; run after the bike; heavy legs after cycling; triathlon transition; triathlon beginner
= Do each sport at least once a week and your weakest one twice. A brick, so running 10 to 20 minutes right after the bike, gets you used to those heavy legs.
= Cycling gives you the most time, and swimming well gives you the most calm. Practise your transitions too.
F Comment entraîner trois sports pour un triathlon ?
f enchaînement vélo course; brick; courir après le vélo; jambes lourdes après le vélo; transition triathlon; triathlon débutant
= Fais chaque sport au moins 1 fois par semaine et ton point faible 2 fois. Un enchaînement, donc courir 10 à 20 minutes juste après le vélo, t'habitue aux jambes lourdes.
= Le vélo fait gagner le plus de temps, et bien nager donne le plus de calme. Travaille aussi tes transitions.

@firstsession c
N Wat doe ik in een eerste sessie met een klant?
n eerste training nieuwe klant; kennismaking klant; start met een klant; eerste afspraak pt; startsessie; screening klant
= Praat eerst: doel, ervaring, blessures, tijd en wat iemand leuk vindt. Laat de intake en de gezondheidscheck vooraf invullen.
= Kijk daarna naar enkele basisbewegingen: squat, heupscharnier, duwen, trekken en plank. Eindig met een korte training die lukt, zodat je klant met een goed gevoel vertrekt.
E What do I do in a first session with a client?
e first training new client; getting to know a client; start with a client; first pt appointment; screening a client
= Talk first: goal, experience, injuries, time and what someone enjoys. Have the intake and the health check filled in beforehand.
= Then look at some basic movements: squat, hip hinge, push, pull and plank. End with a short workout that goes well, so your client leaves with a good feeling.
F Que faire lors d'une première séance avec un client ?
f première séance nouveau client; faire connaissance avec un client; débuter avec un client; premier rendez-vous coach; bilan client
= Parle d'abord : objectif, expérience, blessures, temps et ce que la personne aime. Fais remplir l'intake et le bilan de santé avant.
= Regarde ensuite quelques mouvements de base : squat, charnière de hanche, pousser, tirer et planche. Termine par une courte séance réussie, pour que ton client parte content.

@clientmotivation c
N Hoe hou ik mijn klanten gemotiveerd?
n klant haakt af; klant komt niet opdagen; klant motiveren; klant doet huiswerk niet; klanten behouden; klant heeft geen zin
= Laat vooruitgang zien, ook kleine: een extra herhaling, minder pijntjes, beter slapen. Vraag wat in hun week echt haalbaar is en maak het doel kleiner als het niet lukt.
= Laat je klant mee kiezen tussen twee oefeningen, en stuur tussendoor een kort berichtje. Wie zelf kiest, houdt het langer vol.
E How do I keep my clients motivated?
e client drops out; client does not show up; motivate a client; client does not do homework; keep clients; client has no energy
= Show progress, small steps too: one extra rep, fewer aches, better sleep. Ask what is really doable in their week, and make the goal smaller if it does not work out.
= Let your client choose between two exercises, and send a short message in between. People who choose themselves last longer.
F Comment garder mes clients motivés ?
f client qui abandonne; client qui ne vient pas; motiver un client; client ne fait pas ses devoirs; fidéliser les clients
= Montre les progrès, même petits : une répétition de plus, moins de gêne, un meilleur sommeil. Demande ce qui est faisable dans leur semaine et réduis l'objectif si besoin.
= Laisse ton client choisir entre deux exercices, et envoie un petit message entre les séances. Ceux qui choisissent tiennent plus longtemps.


@smalltalk cas
N Hoe gaat het met jou, Bella?
n hoe gaat het; ik hou van jou; hoe oud ben je; heb je een vriend; vertel een mop; ben je lief; je bent slim; je bent dom; ik vind je leuk
= Met mij gaat het prima, ik sta altijd stevig met beide voeten op de grond. Dat krijg je als je een kettlebell bent.
= Mijn lievelingseten? IJzer. En mijn beste mop: ik ben de enige die blij is als iemand me laat zakken, zolang het maar traag is.
E Are you feeling well, Bella?
e how are you feeling; how is it going; i love you; how old are you; do you have a boyfriend; tell me a joke; you are sweet; you are smart; you are stupid; i like you
= I am fine, I always stand firmly with both feet on the ground. That comes with being a kettlebell.
= My favourite food? Iron. And my best joke: I am the only one who likes being let down, as long as it is done slowly.
F Comment vas-tu, Bella ?
f ça va; je t'aime; qu'est-ce que tu aimes manger; quel âge as-tu; as-tu un copain; raconte une blague; tu es gentille; tu es intelligente; tu es bête; je t'aime bien
= Je vais très bien, j'ai toujours les deux pieds sur terre. C'est l'avantage d'être une kettlebell.
= Mon plat préféré ? Le fer. Et ma meilleure blague : je suis la seule à aimer qu'on me laisse descendre, tant que c'est lentement.
`;
