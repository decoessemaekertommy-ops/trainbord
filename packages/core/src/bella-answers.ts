// What Bella knows: the questions people have about Trainbord and about training, with the answers, in three languages.
// Every answer names the buttons as they are in the app; when a page changes, change the answer here too.
// One entry:  @id  who (c coach, a athlete with a coach, s athlete on their own)  page  name of the page
//   N / E / F  the question (Dutch, English, French)      n / e / f  other ways to ask it, split by ;      =  the answer
export const ANSWERS = String.raw`
@hello cas
N Wie is Bella?
n wat ben jij; mascotte; wat kan jij; wat kan ik vragen; hallo; hey; goeiedag; hoi bella; ben je een echte mens; ben je een robot; waarom heet je bella; wat kan jij allemaal; goeiemorgen; goedemorgen; goeieavond; dag bella; wat weet jij
= Ik ben Bella, de mascotte van Trainbord: een kettlebell met een hoofdband. Mijn naam komt van dumbbell, barbell en kettlebell.
= Ik ken alle oefeningen, zoek oefeningen voor elke spier, maak een training, reken je 1RM en je looptempo uit, en leg uit hoe de app werkt. Probeer: oefeningen voor billen met dumbbells, of: 5 km in 25:00, wat kan ik op 10 km?
= Mijn antwoorden komen uit de gegevens van Trainbord: ik ben geen mens en geen AI, dus ik weet niet alles.
E Who is Bella?
e what are you; mascot; what can you do; what can i ask; hello; hi; hey bella; are you human; are you a robot; why are you called bella; what can you do; good morning; good evening; what do you know
= I am Bella, the mascot of Trainbord: a kettlebell with a headband. My name comes from dumbbell, barbell and kettlebell.
= I know all the exercises, find exercises for every muscle, make a workout, work out your 1RM and running pace, and explain how the app works. Try: exercises for glutes with dumbbells, or: 5 km in 25:00, what can I do on 10 km?
= My answers come from the data of Trainbord: I am not a person and not an AI, so I do not know everything.
F Qui est Bella ?
f que peux-tu faire; mascotte; que puis-je demander; bonjour; salut; coucou bella; es-tu humaine; es-tu un robot; pourquoi tu t'appelles bella; que sais tu faire; bonjour; bonsoir; que sais tu
= Je suis Bella, la mascotte de Trainbord : un kettlebell avec un bandeau. Mon nom vient de dumbbell, barbell et kettlebell.
= Je connais tous les exercices, je trouve des exercices pour chaque muscle, je fais une séance, je calcule ton 1RM et ton allure, et j'explique l'app. Essaie : exercices fessiers avec haltères, ou : 5 km en 25:00, combien sur 10 km ?
= Mes réponses viennent des données de Trainbord : je ne suis ni une personne ni une IA, donc je ne sais pas tout.

@bellagrow as /app/progress#bella Your Bella
N Hoe wordt Bella sterker?
n waarom weegt bella 4 kg; bella wordt zwaarder; gouden bella; bella groeit; mijn bella; waarom slaapt bella; hoeveel kilo is bella
= Door jou! Elke dag dat je een training afrondt, telt mee. Ik begin op 4 kg en kan groeien tot 32 kg, met sterkere armen en extra's onderweg. De laatste stap is goud.
= Meer dan één training per dag telt maar één keer, en ik word nooit lichter. Train je een week niet, dan doe ik een dutje. Na één training ben ik weer wakker.
E How does Bella get stronger?
e why does bella weigh 4 kg; bella gets heavier; golden bella; bella grows; my bella; why is bella sleeping; how many kilos is bella
= Through you! Every day you finish a training counts. I start at 4 kg and can grow to 32 kg, with stronger arms and extras on the way. The last step is gold.
= More than one training a day counts only once, and I never get lighter. After a week without training I take a nap. One training and I am awake again.
F Comment Bella devient-elle plus forte ?
f pourquoi bella pèse 4 kg; bella devient plus lourde; bella en or; bella grandit; ma bella; pourquoi bella dort; combien de kilos pèse bella
= Grâce à toi ! Chaque jour où tu termines une séance compte. Je commence à 4 kg et je peux aller jusqu'à 32 kg, avec des bras plus forts et des surprises en chemin. La dernière étape est en or.
= Plusieurs séances le même jour ne comptent qu'une fois, et je ne deviens jamais plus légère. Après une semaine sans entraînement, je fais une sieste. Une séance et je suis réveillée.

@bellamove cas
N Kan ik Bella verplaatsen?
n bella verslepen; bella staat in de weg; bella hangt over een knop; bella verzetten; bella weg; bella op een andere plaats
= Ja. Hou mijn knop vast en sleep me naar waar je me wil. Ik blijf daar staan op dit toestel. Een korte tik opent me zoals altijd.
E Can I move Bella?
e drag bella; bella is in the way; bella covers a button; put bella somewhere else; hide bella
= Yes. Hold my button and drag me to where you want me. I stay there on this device. A short tap opens me as always.
F Puis-je déplacer Bella ?
f glisser bella; bella gêne; bella cache un bouton; mettre bella ailleurs; bella dans le chemin
= Oui. Maintiens mon bouton et glisse-moi où tu veux. Je reste là sur cet appareil. Un petit appui m'ouvre comme toujours.

@thanks cas
N Bedankt!
n dank je; dankjewel; merci; top; super bedankt; perfect; je bent geweldig; goed gedaan bella; je bent de beste; super bella
= Graag gedaan! Veel plezier met je training.
E Thank you!
e thanks; thanks a lot; great thanks; perfect; you are great; well done bella; you are the best
= You are welcome! Enjoy your training.
F Merci !
f merci beaucoup; super merci; parfait; tu es géniale; bien joué bella; tu es la meilleure
= Avec plaisir ! Bon entraînement.

@guide cas /app/start How Trainbord works
N Hoe werkt Trainbord?
n uitleg over de app; waar begin ik; handleiding; ik snap de app niet; filmpje over de app; instructievideo; eerste stappen
= Er is een korte pagina met uitleg en een video van ongeveer anderhalve minuut. Je vindt ze altijd terug via Instellingen.
E How does Trainbord work?
e explain the app; where do i start; manual; i do not understand the app; video about the app; first steps; getting started
= There is a short page with the steps and a video of about a minute and a half. You always find it again through Settings.
F Comment fonctionne Trainbord ?
f explique l'app; par où commencer; mode d'emploi; je ne comprends pas l'app; vidéo sur l'app; premiers pas
= Il y a une courte page d'explications avec une vidéo d'environ une minute et demie. Tu la retrouves toujours dans Paramètres.

@language cas /app/settings#language Language
N Hoe verander ik de taal?
n app in het engels zetten; app in het nederlands; app in het frans; andere taal kiezen; taal wijzigen
= Ga naar Instellingen en kies bij Taal voor Nederlands, English of Français. De app past zich meteen aan.
E How do I change the language?
e app in dutch; app in english; app in french; choose another language; switch language
= Go to Settings and choose Nederlands, English or Français under Language. The app changes right away.
F Comment changer la langue ?
f app en néerlandais; app en anglais; app en français; choisir une autre langue; modifier la langue
= Va dans Paramètres et choisis Nederlands, English ou Français sous Langue. L'app s'adapte tout de suite.

@theme cas /app/settings#appearance Appearance
N Kan ik de app donker zetten?
n donkere modus; dark mode; lichte modus; kleuren van de app veranderen; thema aanpassen
= Ja. Kies in Instellingen, bij Weergave, voor Licht, Donker of Zoals het toestel.
E Can I make the app dark?
e dark mode; light mode; change the colours of the app; change theme
= Yes. In Settings, under Appearance, choose Light, Dark or Same as device.
F Puis-je mettre l'app en mode sombre ?
f mode sombre; mode clair; changer les couleurs de l'app; changer de thème
= Oui. Dans Paramètres, sous Apparence, choisis clair, sombre ou comme l'appareil.

@install cas
N Hoe zet ik Trainbord op mijn telefoon?
n app installeren; app downloaden; op beginscherm zetten; staat trainbord in de app store; play store; trainbord op mijn gsm
= Trainbord staat nog niet in de App Store of Play Store, maar je kan het als app op je beginscherm zetten.
= iPhone: open Trainbord in Safari, tik op de deelknop en kies Zet op beginscherm.
= Android: open het menu van je browser en kies App installeren of Toevoegen aan startscherm.
E How do I put Trainbord on my phone?
e install the app; download the app; add to home screen; is trainbord in the app store; play store
= Trainbord is not in the App Store or Play Store yet, but you can add it to your home screen as an app.
= iPhone: open Trainbord in Safari, tap the Share button and choose Add to Home Screen.
= Android: open the menu of your browser and choose Install app or Add to home screen.
F Comment mettre Trainbord sur mon téléphone ?
f installer l'app; télécharger l'app; ajouter à l'écran d'accueil; trainbord dans l'app store; play store
= Trainbord n'est pas encore dans l'App Store ni le Play Store, mais tu peux l'ajouter à ton écran d'accueil comme une app.
= iPhone : ouvre Trainbord dans Safari, touche le bouton Partager et choisis Sur l'écran d'accueil.
= Android : ouvre le menu de ton navigateur et choisis Installer l'application ou Ajouter à l'écran d'accueil.

@notify cas /app/settings#reminders Reminders
N Hoe zet ik meldingen aan?
n ik krijg geen meldingen; herinneringen aanzetten; herinnering training; push berichten; notificaties werken niet; meldingen uitzetten
= Ga naar Instellingen, Herinneringen, en tik op Meldingen aanzetten. Doe dat apart op elk toestel. Met Stuur een test kijk je na of het werkt.
= Op een iPhone werkt dit alleen als je Trainbord eerst op je beginscherm zet en van daaruit opent.
E How do I turn on notifications?
e i get no notifications; turn on reminders; training reminder; push messages; notifications do not work; turn off notifications
= Go to Settings, Reminders, and tap Turn on notifications. Do this on each device. Send a test shows whether it works.
= On an iPhone this only works when you first add Trainbord to your home screen and open it from there.
F Comment activer les notifications ?
f je ne reçois pas de notifications; activer les rappels; rappel d'entraînement; messages push; les notifications ne marchent pas; désactiver les notifications
= Va dans Paramètres, Rappels, et touche Activer les notifications. Fais-le sur chaque appareil. Envoyer un test te montre si ça marche.
= Sur iPhone, cela ne marche que si tu ajoutes d'abord Trainbord à ton écran d'accueil et que tu l'ouvres de là.

@password cas /app/settings#account Account
N Hoe verander ik mijn wachtwoord?
n nieuw wachtwoord; wachtwoord wijzigen; wachtwoord vergeten; ik kan niet inloggen; wachtwoord resetten
= Ga naar Instellingen, Account, typ een nieuw wachtwoord van minstens 10 tekens en tik op Wachtwoord wijzigen.
= Ben je het vergeten? Tik op de inlogpagina op Wachtwoord vergeten? en je krijgt een mail met een link. Kijk ook in je spam.
E How do I change my password?
e new password; forgot password; i cannot sign in; reset password; cannot log in
= Go to Settings, Account, type a new password of at least 10 characters and tap Change password.
= Forgot it? On the sign-in page tap Forgot your password? and you get an e-mail with a link. Look in your spam folder too.
F Comment changer mon mot de passe ?
f nouveau mot de passe; mot de passe oublié; je ne peux pas me connecter; réinitialiser le mot de passe
= Va dans Paramètres, Compte, tape un nouveau mot de passe d'au moins 10 caractères et touche Changer le mot de passe.
= Oublié ? Sur la page de connexion, touche Mot de passe oublié ? et tu reçois un e-mail avec un lien. Regarde aussi dans tes spams.

@email cas /app/settings#profile Profile
N Kan ik mijn naam of e-mailadres wijzigen?
n ander e-mailadres; e-mail veranderen; naam aanpassen; telefoonnummer wijzigen; profiel aanpassen
= Je naam en telefoonnummer pas je aan in Instellingen, bij Profiel. Je e-mailadres kan je daar niet zelf wijzigen. Mail ons daarvoor; het adres staat in de privacyverklaring, onderaan Instellingen.
E Can I change my name or e-mail address?
e other email address; change email; change my name; change phone number; edit profile
= You change your name and phone number in Settings, under Profile. You cannot change your e-mail address there yourself. E-mail us for that; the address is in the privacy statement, at the bottom of Settings.
F Puis-je changer mon nom ou mon adresse e-mail ?
f autre adresse e-mail; changer d'e-mail; modifier mon nom; changer de numéro de téléphone; modifier mon profil
= Tu modifies ton nom et ton téléphone dans Paramètres, sous Profil. Tu ne peux pas y changer toi-même ton adresse e-mail. Écris-nous pour cela ; l'adresse est dans la déclaration de confidentialité, en bas des Paramètres.

@mydata cas /app/settings#data Your data
N Hoe download of verwijder ik mijn gegevens?
n account verwijderen; mijn account wissen; me uitschrijven; gegevens downloaden; gdpr; stoppen met trainbord; uitschrijven
= Ga naar Instellingen, Je gegevens. Met Mijn gegevens downloaden krijg je alles in één bestand.
= Met Mijn account verwijderen wis je je account en alles erin, meteen en voorgoed. Download dus eerst wat je wil houden.
E How do I download or delete my data?
e delete my account; remove my account; download data; gdpr; stop using trainbord; unsubscribe
= Go to Settings, Your data. Download my data gives you everything in one file.
= Delete my account removes your account and everything in it, at once and for good. So first download what you want to keep.
F Comment télécharger ou supprimer mes données ?
f supprimer mon compte; effacer mon compte; télécharger mes données; rgpd; arrêter trainbord; se désinscrire
= Va dans Paramètres, Tes données. Télécharger mes données te donne tout dans un seul fichier.
= Supprimer mon compte efface ton compte et tout son contenu, tout de suite et pour toujours. Télécharge donc d'abord ce que tu veux garder.

@privacy as /privacy Privacy statement
N Wie kan mijn gegevens zien?
n privacy; ziet mijn coach alles; kan mijn coach zien wat ik eet; wie ziet mijn gewicht; zijn mijn gegevens veilig; kan iedereen mijn trainingen zien; is mijn data veilig; zijn mijn gegevens veilig opgeslagen; verkopen jullie mijn gegevens
= Jij en, als je er een hebt, je coach en de andere coaches van dezelfde club: zij zien je trainingen, check-ins, metingen en voeding. Een andere club of klant ziet niets van je. Train je zonder coach, dan zie alleen jij ze. In de privacyverklaring staat alles precies.
E Who can see my data?
e privacy; does my coach see everything; can my coach see what i eat; who sees my weight; is my data safe; can everybody see my workouts; is my data safe; do you sell my data
= You and, if you have one, your coach and the other coaches of the same club: they see your workouts, check-ins, measurements and nutrition. Another club or athlete sees nothing of yours. If you train without a coach, only you see them. The privacy statement has the details.
F Qui peut voir mes données ?
f confidentialité; mon coach voit-il tout; mon coach voit-il ce que je mange; qui voit mon poids; mes données sont-elles en sécurité; tout le monde voit mes séances; mes données sont elles en sécurité; vendez vous mes données
= Toi et, si tu en as un, ton coach et les autres coachs du même club : ils voient tes séances, bilans, mesures et alimentation. Un autre club ou sportif ne voit rien de toi. Sans coach, toi seul les vois. Tous les détails sont dans la déclaration de confidentialité.

@offline cas
N Werkt de app zonder internet?
n geen verbinding; offline; geen bereik in de gym; geen wifi; zijn mijn sets bewaard zonder internet; wijzigingen wachten
= Ja, een training doen lukt ook zonder verbinding. De trainingen van de komende week staan op je telefoon als je de app dagelijks één keer met internet opent.
= Vink je sets gewoon af. Zodra je weer online bent, wordt alles vanzelf verstuurd. Meld je niet af voor dat gebeurd is.
E Does the app work without internet?
e no connection; offline; no signal in the gym; no wifi; are my sets saved without internet; changes are waiting
= Yes, you can do a workout without a connection. The workouts of the coming week are on your phone if you open the app once a day with internet.
= Just tick off your sets. As soon as you are online again, everything is sent by itself. Do not sign out before that.
F L'app fonctionne-t-elle sans internet ?
f pas de connexion; hors ligne; pas de réseau à la salle; pas de wifi; mes séries sont-elles gardées sans internet; modifications en attente
= Oui, tu peux faire une séance sans connexion. Les séances de la semaine à venir sont sur ton téléphone si tu ouvres l'app une fois par jour avec internet.
= Coche simplement tes séries. Dès que tu es de nouveau en ligne, tout est envoyé automatiquement. Ne te déconnecte pas avant.

@broken cas
N De app werkt niet goed. Wat doe ik?
n er is een fout; pagina laadt niet; app loopt vast; wit scherm; bug; probleem met de app; iets werkt niet; er klopt iets niet
= Sluit Trainbord helemaal en open het opnieuw. Dan heb je ook de nieuwste versie. Kijk na of je internet hebt.
= Blijft het fout? Mail ons wat je deed en wat je zag, liefst met een schermfoto. Het adres staat in de privacyverklaring, onderaan Instellingen.
E The app does not work properly. What do I do?
e there is an error; page does not load; app is stuck; white screen; bug; problem with the app; something is broken
= Close Trainbord completely and open it again. That also gives you the newest version. Check that you have internet.
= Still wrong? E-mail us what you did and what you saw, with a screenshot if you can. The address is in the privacy statement, at the bottom of Settings.
F L'app ne fonctionne pas bien. Que faire ?
f il y a une erreur; la page ne charge pas; l'app est bloquée; écran blanc; bug; problème avec l'app; quelque chose ne marche pas
= Ferme complètement Trainbord et rouvre-le. Tu as alors aussi la dernière version. Vérifie que tu as internet.
= Toujours un problème ? Écris-nous ce que tu as fait et ce que tu as vu, si possible avec une capture d'écran. L'adresse est dans la déclaration de confidentialité, en bas des Paramètres.

@price s /app/programs Programs
N Wat kost Trainbord?
n is de app gratis; moet ik betalen; waarom is week 2 vergrendeld; premium; abonnement; prijs; volgende weken niet zichtbaar; week op slot
= Een account maken is gratis. We testen de app nu, dus tot en met 28 februari 2027 zijn alle weken van elk programma gratis. Daarna is week 1 gratis en horen de weken erna bij Trainbord Premium. Dat kan je nu nog niet kopen.
= Train je met een coach op Trainbord? Dan gaat elke week van je programma open.
E What does Trainbord cost?
e is the app free; do i have to pay; why is week 2 locked; premium; subscription; price; cannot see the next weeks
= Making an account is free. We are testing the app, so up to and including 28 February 2027 all weeks of every program are free. After that week 1 is free and the other weeks belong to Trainbord Premium. You cannot buy it yet.
= Do you train with a coach on Trainbord? Then every week of your program opens.
F Combien coûte Trainbord ?
f l'app est-elle gratuite; dois-je payer; pourquoi la semaine 2 est verrouillée; premium; abonnement; prix; je ne vois pas les semaines suivantes
= Créer un compte est gratuit. Nous testons l'app : jusqu'au 28 février 2027 inclus, toutes les semaines de chaque programme sont gratuites. Ensuite la semaine 1 est gratuite et les autres font partie de Trainbord Premium. Tu ne peux pas encore l'acheter.
= Tu t'entraînes avec un coach sur Trainbord ? Alors chaque semaine de ton programme s'ouvre.

@minor as /app/settings Settings
N Ik ben jonger dan 18. Kan ik Trainbord gebruiken?
n toestemming ouder; minderjarig; mijn ouder moet akkoord gaan; jonger dan 13; link voor mijn ouder
= Ja. Een ouder of voogd moet wel akkoord gaan voor Trainbord je slaap, herstel en andere gezondheidsgegevens bewaart. Ben je jonger dan 13, dan moet dat voor je de app gebruikt.
= Tik op Vraag een ouder en stuur de link door. Je ouder heeft geen account nodig.
E I am younger than 18. Can I use Trainbord?
e parental consent; minor; my parent has to agree; younger than 13; link for my parent
= Yes. A parent or guardian has to agree before Trainbord keeps your sleep, recovery and other health data. If you are younger than 13, this is needed before you use the app.
= Tap Ask a parent and send them the link. Your parent does not need an account.
F J'ai moins de 18 ans. Puis-je utiliser Trainbord ?
f accord parental; mineur; mon parent doit donner son accord; moins de 13 ans; lien pour mon parent
= Oui. Un parent ou tuteur doit donner son accord avant que Trainbord garde ton sommeil, ta récupération et d'autres données de santé. Si tu as moins de 13 ans, il le faut avant d'utiliser l'app.
= Touche Demander à un parent et envoie le lien. Ton parent n'a pas besoin de compte.

@watch as /app/settings#health Watch & health
N Hoe koppel ik mijn horloge?
n garmin koppelen; apple watch; polar; fitbit; coros; suunto; apple health; health connect; horloge synchroniseren; stappen in de app
= Dat werkt alleen in de Trainbord-app voor iPhone of Android, niet in de browser. Die app staat nog niet in de winkels.
= Heb je ze, ga dan naar Instellingen, Horloge & gezondheid, en koppel Apple Health of Health Connect. Garmin, Polar, Coros, Suunto en Fitbit komen via die weg binnen.
E How do I connect my watch?
e connect garmin; apple watch; polar; fitbit; coros; suunto; apple health; health connect; sync watch; steps in the app
= That only works in the Trainbord app for iPhone or Android, not in the browser. That app is not in the stores yet.
= If you have it, go to Settings, Watch & health, and connect Apple Health or Health Connect. Garmin, Polar, Coros, Suunto and Fitbit come in through there.
F Comment connecter ma montre ?
f connecter garmin; apple watch; polar; fitbit; coros; suunto; apple health; santé connect; synchroniser la montre; pas dans l'app
= Cela ne marche que dans l'app Trainbord pour iPhone ou Android, pas dans le navigateur. Cette app n'est pas encore dans les stores.
= Si tu l'as, va dans Paramètres, Montre & santé, et connecte Apple Health ou Health Connect. Garmin, Polar, Coros, Suunto et Fitbit passent par là.

@readiness cas
N Wat is de paraatheidsscore?
n paraatheid; wat is hrv; herstelscore; hoe wordt mijn herstel berekend; lage paraatheid
= Een score die elke ochtend zegt hoe goed je hersteld bent. Ze komt uit je slaap, je rusthartslag en je HRV (hoe veel de tijd tussen je hartslagen verschilt). Je hebt er een gekoppeld horloge voor nodig dat je ook 's nachts draagt.
= Een lage score is geen diagnose. Voel je je ook moe, doe dan een rustigere training.
E What is the readiness score?
e readiness; what is hrv; recovery score; how is my recovery calculated; low readiness
= A score that tells you every morning how well you recovered. It comes from your sleep, your resting heart rate and your HRV (how much the time between heartbeats varies). You need a connected watch that you also wear at night.
= A low score is not a diagnosis. If you feel tired too, do an easier workout.
F Qu'est-ce que le score de forme du jour ?
f forme du jour; qu'est-ce que la vfc; hrv; score de récupération; comment ma récupération est-elle calculée; forme basse
= Un score qui te dit chaque matin si tu as bien récupéré. Il vient de ton sommeil, de ta fréquence cardiaque au repos et de ta VFC (la variation du temps entre tes battements). Il faut une montre connectée que tu portes aussi la nuit.
= Un score bas n'est pas un diagnostic. Si tu te sens fatigué aussi, fais une séance plus légère.

@rpe cas
N Wat is RPE?
n wat betekent rpe 8; hoe zwaar moet het aanvoelen; inspanning van 1 tot 10; rpe uitleg
= RPE zegt hoe zwaar iets aanvoelt, van 1 (heel licht) tot 10 (alles gegeven).
= Bij krachttraining tel je hoeveel herhalingen je nog had kunnen doen. RPE 8 betekent dat je er nog ongeveer 2 over had, RPE 9 nog 1, RPE 10 geen enkele.
E What is RPE?
e what does rpe 8 mean; how hard should it feel; effort from 1 to 10; rpe explained
= RPE tells how hard something feels, from 1 (very easy) to 10 (everything you had).
= In strength training you count how many more reps you could have done. RPE 8 means about 2 left, RPE 9 one left, RPE 10 none.
F Qu'est-ce que le RPE ?
f que veut dire rpe 8; quelle difficulté ressentir; effort de 1 à 10; explication rpe
= Le RPE dit à quel point un effort semble dur, de 1 (très facile) à 10 (à fond).
= En musculation, tu comptes combien de répétitions il te restait. RPE 8 veut dire qu'il t'en restait environ 2, RPE 9 une, RPE 10 aucune.

@onerm cas
N Wat is een 1RM?
n geschatte 1rm; e1rm; one rep max; maximale kracht; hoe wordt mijn 1rm berekend; moet ik mijn 1rm testen
= Je 1RM is het zwaarste gewicht dat je één keer kan tillen. Je hoeft dat niet te testen: Trainbord schat het uit je gewone sets.
= Voorbeeld: 80 kg voor 8 herhalingen komt ongeveer overeen met 100 kg voor één keer. Hoe minder herhalingen, hoe juister de schatting.
E What is a 1RM?
e estimated 1rm; e1rm; one rep max; maximum strength; how is my 1rm calculated; do i have to test my 1rm
= Your 1RM is the heaviest weight you can lift once. You do not have to test it: Trainbord estimates it from your normal sets.
= Example: 80 kg for 8 reps is about the same as 100 kg once. The fewer reps, the better the estimate.
F Qu'est-ce qu'un 1RM ?
f 1rm estimé; e1rm; one rep max; force maximale; comment mon 1rm est-il calculé; dois-je tester mon 1rm
= Ton 1RM est la charge la plus lourde que tu peux soulever une fois. Pas besoin de le tester : Trainbord l'estime à partir de tes séries normales.
= Exemple : 80 kg pour 8 répétitions correspond à environ 100 kg une fois. Moins il y a de répétitions, plus l'estimation est juste.

@pr cas
N Wat is een PR?
n persoonlijk record; wanneer is iets een record; personal record
= PR betekent persoonlijk record: je beste prestatie ooit op een oefening of afstand. De app herkent ze vanzelf uit wat je noteert.
E What is a PR?
e personal record; when is something a record; personal best
= PR means personal record: your best performance ever on an exercise or distance. The app spots them by itself from what you log.
F Qu'est-ce qu'un PR ?
f record personnel; quand est-ce un record; meilleure performance
= PR veut dire record personnel : ta meilleure performance sur un exercice ou une distance. L'app les repère toute seule à partir de ce que tu notes.

@zones cas
N Hoe snel is zone 2, rustig of drempeltempo?
n hartslagzones; wat is zone 2; wat is drempel; op welk tempo moet ik lopen; praattempo; hoe snel lopen; hartslag bij lopen
= Zone 2 is rustig: je kan nog een gesprek voeren (60 tot 70% van je maximale hartslag). De meeste looptrainingen horen zo.
= Drempel is zone 4: je zegt nog een paar woorden na elkaar (80 tot 90%). Zone 5 is heel zwaar en alleen voor korte intervallen.
= Twijfel je? Ga af op hoe goed je nog kan praten. Een horloge is niet nodig.
E How fast is zone 2, easy or threshold pace?
e heart rate zones; what is zone 2; what is threshold; what pace should i run; talking pace; how fast to run; heart rate when running
= Zone 2 is easy: you can still have a conversation (60 to 70% of your maximum heart rate). Most of your running belongs here.
= Threshold is zone 4: a few words at a time (80 to 90%). Zone 5 is very hard and only for short intervals.
= In doubt? Go by how well you can still talk. You do not need a watch.
F À quelle allure courir en zone 2, facile ou au seuil ?
f zones cardiaques; qu'est-ce que la zone 2; qu'est-ce que le seuil; à quelle allure courir; allure conversation; fréquence cardiaque en course
= La zone 2 est facile : tu peux encore discuter (60 à 70 % de ta fréquence cardiaque maximale). La plupart de tes courses se font ainsi.
= Le seuil est la zone 4 : quelques mots à la fois (80 à 90 %). La zone 5 est très dure, seulement pour de courts intervalles.
= Un doute ? Fie-toi à ta capacité à parler. Pas besoin de montre.

@tempo cas
N Wat betekent een tempo zoals 4/2/1?
n tempo bij krachttraining; cijfers 4 2 1; hoe traag moet ik zakken; x in het tempo
= Het zijn seconden: 4 seconden zakken, 2 seconden stil onderaan, 1 seconde omhoog. Een X betekent zo snel als je kan, met controle.
E What does a tempo like 4/2/1 mean?
e tempo in strength training; numbers 4 2 1; how slowly to lower; x in the tempo
= They are seconds: 4 seconds down, 2 seconds still at the bottom, 1 second up. An X means as fast as you can, with control.
F Que veut dire un tempo comme 4/2/1 ?
f tempo en musculation; chiffres 4 2 1; à quelle vitesse descendre; x dans le tempo
= Ce sont des secondes : 4 secondes pour descendre, 2 secondes d'arrêt en bas, 1 seconde pour monter. Un X veut dire aussi vite que possible, avec contrôle.

@superset cas
N Wat is een superset?
n a1 en a2; twee oefeningen na elkaar; wat betekent a1 a2
= Oefeningen die samenhoren, zoals A1 en A2. Doe één set van elk, meteen na elkaar, en rust pas na de laatste.
E What is a superset?
e a1 and a2; two exercises back to back; what does a1 a2 mean
= Exercises that belong together, such as A1 and A2. Do one set of each, back to back, and rest only after the last one.
F Qu'est-ce qu'un superset ?
f a1 et a2; deux exercices à la suite; que veut dire a1 a2
= Des exercices qui vont ensemble, comme A1 et A2. Fais une série de chacun à la suite et ne te repose qu'après le dernier.

@deload cas
N Waarom is er een lichtere week?
n deload; lichtere week in mijn programma; waarom minder gewicht deze week; moet ik de rustige week doen
= In een lichtere week (deload) krijgt je lichaam tijd om te herstellen van de zware weken ervoor. Daarna kan je weer verder opbouwen. Sla ze dus niet over en maak ze niet zwaarder.
E Why is there a lighter week?
e deload; lighter week in my program; why less weight this week; do i have to do the easy week
= In a lighter week (deload) your body gets time to recover from the hard weeks before it. After that you can build up again. So do not skip it and do not make it harder.
F Pourquoi y a-t-il une semaine plus légère ?
f deload; semaine allégée dans mon programme; pourquoi moins de poids cette semaine; dois-je faire la semaine légère
= Pendant une semaine plus légère (deload), ton corps récupère des semaines dures qui précèdent. Ensuite tu peux de nouveau progresser. Ne la saute donc pas et ne la rends pas plus dure.

@soreness as
N Mag ik trainen met spierpijn?
n spierpijn na training; stijve spieren; mijn spieren doen pijn van gisteren; hoelang duurt spierpijn
= Meestal wel. Spierpijn komt vaak een dag na een nieuwe of zware training en gaat na enkele dagen vanzelf weg. Warm goed op, of train die dag andere spieren.
= Is het een scherpe pijn, zit ze in een gewricht of gaat ze niet weg? Dan is het geen gewone spierpijn. Stop dan met die oefening en vraag raad aan een arts of kinesist.
E Can I train with sore muscles?
e muscle soreness after training; stiff muscles; my muscles hurt from yesterday; how long does soreness last; doms
= Usually yes. Soreness often comes the day after a new or hard workout and goes away by itself in a few days. Warm up well, or train other muscles that day.
= Is it a sharp pain, in a joint, or does it stay? Then it is not normal soreness. Stop that exercise and ask a doctor or physio.
F Puis-je m'entraîner avec des courbatures ?
f courbatures après l'entraînement; muscles raides; mes muscles font mal depuis hier; combien de temps durent les courbatures
= Le plus souvent oui. Les courbatures arrivent souvent le lendemain d'une séance nouvelle ou dure et partent toutes seules en quelques jours. Échauffe-toi bien, ou travaille d'autres muscles ce jour-là.
= Une douleur vive, dans une articulation, ou qui ne part pas ? Ce n'est pas une courbature normale. Arrête cet exercice et demande conseil à un médecin ou un kiné.

@painalone s
N Er doet iets pijn. Wat doe ik?
n pijn bij een oefening; pijn in mijn knie; pijn in mijn rug; schouderpijn; blessure; geblesseerd; ik heb me pijn gedaan
= Stop met de oefening die pijn doet. Tik op Oefening overslaan, of op Andere oefening voor iets anders. Geef na de training aan waar het pijn deed.
= Blijft de pijn of wordt ze erger? Ga dan naar een arts of kinesist. Ik kan niet zeggen wat er scheelt.
E Something hurts. What do I do?
e pain during an exercise; my knee hurts; my back hurts; shoulder pain; injury; injured; i hurt myself
= Stop the exercise that hurts. Tap Skip exercise, or Other exercise for something else. After the workout, say where it hurt.
= Does the pain stay or get worse? Then see a doctor or physio. I cannot tell you what is wrong.
F J'ai mal quelque part. Que faire ?
f douleur pendant un exercice; mal au genou; mal au dos; douleur à l'épaule; blessure; blessé; je me suis fait mal
= Arrête l'exercice qui fait mal. Touche Passer l'exercice, ou Autre exercice pour autre chose. Après la séance, indique où tu as eu mal.
= La douleur reste ou empire ? Va voir un médecin ou un kiné. Je ne peux pas dire ce que tu as.

@paincoached a /app/messages Messages
N Er doet iets pijn. Wat doe ik?
n pijn bij een oefening; pijn in mijn knie; pijn in mijn rug; schouderpijn; blessure; geblesseerd; ik heb me pijn gedaan
= Stop met de oefening die pijn doet en zeg het tegen je coach, tijdens de training of in een bericht. Geef na de training ook aan waar het pijn deed: je coach ziet dat.
= Blijft de pijn of wordt ze erger? Ga dan naar een arts of kinesist. Ik kan niet zeggen wat er scheelt.
E Something hurts. What do I do?
e pain during an exercise; my knee hurts; my back hurts; shoulder pain; injury; injured; i hurt myself
= Stop the exercise that hurts and tell your coach, during the training or in a message. After the workout, also say where it hurt: your coach sees that.
= Does the pain stay or get worse? Then see a doctor or physio. I cannot tell you what is wrong.
F J'ai mal quelque part. Que faire ?
f douleur pendant un exercice; mal au genou; mal au dos; douleur à l'épaule; blessure; blessé; je me suis fait mal
= Arrête l'exercice qui fait mal et dis-le à ton coach, pendant la séance ou par message. Après la séance, indique aussi où tu as eu mal : ton coach le voit.
= La douleur reste ou empire ? Va voir un médecin ou un kiné. Je ne peux pas dire ce que tu as.

@howexercise as
N Hoe doe ik een oefening juist?
n uitleg oefening; hoe voer ik de oefening uit; techniek; filmpje van de oefening; ik snap de oefening niet; welke spieren train ik; ik ken deze oefening niet
= Tik in je training op de naam van de oefening. Je ziet dan de uitvoering stap voor stap, de spieren die werken, en een makkelijkere en moeilijkere versie.
E How do I do an exercise correctly?
e exercise explanation; how to perform the exercise; technique; video of the exercise; i do not understand the exercise; which muscles do i train; i do not know this exercise
= In your workout, tap the name of the exercise. You see how to do it step by step, the muscles that work, and an easier and a harder version.
F Comment bien faire un exercice ?
f explication de l'exercice; comment exécuter l'exercice; technique; vidéo de l'exercice; je ne comprends pas l'exercice; quels muscles; je ne connais pas cet exercice
= Dans ta séance, touche le nom de l'exercice. Tu vois l'exécution étape par étape, les muscles qui travaillent, et une version plus facile et plus difficile.

@easier as
N Een oefening is te moeilijk of te makkelijk. Wat nu?
n makkelijkere oefening; moeilijkere versie; regressie; progressie; te zwaar voor mij; te licht; ik kan deze oefening niet
= Tik op de naam van de oefening. Bij Regressie staat een makkelijkere versie en bij Progressie een moeilijkere. Je kan ook gewoon het gewicht aanpassen: je volgende gewichten houden er rekening mee.
E An exercise is too hard or too easy. What now?
e easier exercise; harder version; regression; progression; too heavy for me; too light; i cannot do this exercise
= Tap the name of the exercise. Regression shows an easier version and Progression a harder one. You can also just change the weight: your next weights take it into account.
F Un exercice est trop dur ou trop facile. Que faire ?
f exercice plus facile; version plus difficile; régression; progression; trop lourd pour moi; trop léger; je n'arrive pas à faire cet exercice
= Touche le nom de l'exercice. Régression montre une version plus facile et Progression une plus difficile. Tu peux aussi changer simplement la charge : tes prochaines charges en tiennent compte.

@startworkout s /app Home
N Hoe start ik een training?
n training beginnen; wat is mijn volgende training; volgende training; wanneer train ik; waar is mijn training van vandaag; workout openen; wat moet ik vandaag doen; wat moet ik vandaag trainen
= Op Start staat je training van vandaag. Tik op Starten en ga oefening per oefening verder. Een andere training open je vanuit je Kalender.
E How do I start a workout?
e begin training; what is my next workout; next training; when do i train; where is my workout of today; open workout; what do i have to do today
= Home shows your workout of today. Tap Start and go through it exercise by exercise. You open another workout from your Calendar.
F Comment commencer une séance ?
f débuter l'entraînement; quelle est ma prochaine séance; prochain entraînement; où est ma séance du jour; ouvrir une séance; que dois-je faire aujourd'hui
= L'Accueil montre ta séance du jour. Touche Commencer et avance exercice par exercice. Tu ouvres une autre séance depuis ton Calendrier.

@logset as
N Hoe noteer ik mijn sets en gewichten?
n set afvinken; gewicht invullen; herhalingen invullen; kilo's noteren; set verkeerd ingevuld; vinkje ongedaan maken; extra set toevoegen
= Kijk de kilo's en de herhalingen na, pas ze aan als dat nodig is, en tik op het vinkje. De set is meteen bewaard en de rusttijd start.
= Fout ingevuld? Tik nog eens op het vinkje om het ongedaan te maken. Met + Set toevoegen doe je er een set bij.
E How do I log my sets and weights?
e tick off a set; enter weight; enter reps; log kilos; wrong set; undo a set; add an extra set
= Check the kilos and the reps, change them if needed, and tap the tick. The set is saved at once and the rest timer starts.
= Made a mistake? Tap the tick again to undo it. + Add a set gives you one more.
F Comment noter mes séries et mes charges ?
f cocher une série; entrer le poids; entrer les répétitions; noter les kilos; série mal remplie; annuler une série; ajouter une série
= Vérifie les kilos et les répétitions, change-les si besoin, et touche la coche. La série est enregistrée tout de suite et le repos démarre.
= Une erreur ? Touche la coche encore une fois pour annuler. + Ajouter une série en ajoute une.

@whichweight as
N Met welk gewicht moet ik beginnen?
n hoeveel kilo; welk gewicht kiezen; welk gewicht nemen; mijn gewicht is niet ingevuld; hoe weet ik hoe zwaar; het juiste gewicht kiezen; hoe kies ik het juiste gewicht
= Neem een gewicht waarmee je alle herhalingen netjes doet en er nog 2 of 3 over hebt. Vul in wat je deed: de volgende keer rekent de app je gewicht uit, ook wanneer je kan verhogen.
= Vul je bij je sportprofiel je lichaamsgewicht en geslacht in, dan krijg je al een eerste voorstel.
E Which weight should I start with?
e how many kilos; choose a weight; my weight is not filled in; how heavy; when do i increase the weight; go heavier; choose the right weight
= Take a weight with which you do all reps well and have 2 or 3 left. Fill in what you did: next time the app works out your weight, also when you can go up.
= Fill in your body weight and sex in your sport profile and you get a first suggestion right away.
F Avec quelle charge commencer ?
f combien de kilos; choisir un poids; ma charge n'est pas remplie; quel poids prendre; choisir le bon poids
= Prends une charge avec laquelle tu fais bien toutes les répétitions et il t'en reste 2 ou 3. Note ce que tu as fait : la prochaine fois, l'app calcule ta charge, et aussi quand tu peux augmenter.
= Remplis ton poids et ton sexe dans ton profil sportif et tu as déjà une première proposition.

@rest as
N Hoe werkt de rusttijd?
n rusttimer; timer; langer rusten; rust overslaan; seconden aftellen; pauze
= Als je een set afvinkt, telt de rusttijd af onderaan je scherm. Met +15 s rust je langer, met Rust overslaan ga je meteen verder. Rust bij zware oefeningen liever wat langer dan te kort.
E How does the rest timer work?
e timer; rest longer; skip rest; countdown; break
= When you tick off a set, the rest counts down at the bottom of your screen. +15 s gives you longer, Skip rest lets you go on. With heavy exercises, rest a bit longer rather than too short.
F Comment fonctionne le temps de repos ?
f minuteur; se reposer plus; passer le repos; compte à rebours; pause
= Quand tu coches une série, le repos défile en bas de l'écran. +15 s te donne plus de temps, Passer le repos te fait continuer. Avec les exercices lourds, repose-toi plutôt un peu plus que trop peu.

@swap as
N Het toestel is bezet. Kan ik een andere oefening doen?
n oefening wisselen; oefening vervangen; toestel is bezet; ik heb dit materiaal niet; toestel niet beschikbaar; alternatief voor een oefening; andere oefening kiezen
= Ja. Tik bij de oefening op Andere oefening en kies er een die op dezelfde spieren werkt. De sets en herhalingen blijven gelijk. Dit kan alleen met internet, en voor je sets van die oefening noteerde.
E The machine is taken. Can I do another exercise?
e swap exercise; replace exercise; i do not have this equipment; machine not available; alternative exercise; choose another exercise
= Yes. Tap Other exercise and pick one that works the same muscles. The sets and reps stay the same. This needs internet, and has to happen before you log sets of that exercise.
F La machine est occupée. Puis-je faire un autre exercice ?
f changer d'exercice; remplacer un exercice; je n'ai pas ce matériel; machine indisponible; alternative; choisir un autre exercice
= Oui. Touche Autre exercice et choisis-en un qui travaille les mêmes muscles. Les séries et répétitions restent les mêmes. Il faut internet, et le faire avant de noter des séries de cet exercice.

@finish as
N Hoe rond ik een training af?
n training stoppen; workout beëindigen; training afsluiten; ik heb geen tijd meer; oefening overslaan; training niet volledig gedaan
= Tik onderaan op Training afronden en geef aan hoe zwaar het was. Geen tijd meer? Dan kan je ook afronden met sets die nog openstaan, of vooraf Oefening overslaan kiezen.
E How do I finish a workout?
e end workout; close the workout; i have no time left; skip exercise; workout not complete
= Tap Finish workout at the bottom and say how hard it was. No time left? You can also finish with sets still open, or choose Skip exercise first.
F Comment terminer une séance ?
f clôturer la séance; je n'ai plus le temps; passer un exercice; séance incomplète
= Touche Terminer la séance en bas et dis à quel point c'était dur. Plus le temps ? Tu peux aussi terminer avec des séries ouvertes, ou choisir d'abord Passer l'exercice.

@plates cas
N Welke schijven moet ik op de stang leggen?
n hoeveel weegt de stang; schijven berekenen; barbell gewicht; hoeveel schijven per kant
= Trainbord rekent het uit. In een training zie je bij een oefening met de halterstang wat er per kant op moet. Tik erop om een ander gewicht of een andere stang te kiezen. Een gewone lange stang weegt meestal 20 kg.
E Which plates do I put on the bar?
e how much does the bar weigh; calculate plates; barbell weight; how many plates per side
= Trainbord works it out. In a workout, an exercise with the barbell shows what goes on each side. Tap it to choose another weight or bar. A normal long bar usually weighs 20 kg.
F Quels disques mettre sur la barre ?
f combien pèse la barre; calculer les disques; poids de la barre; combien de disques par côté
= Trainbord le calcule. Dans une séance, un exercice à la barre montre ce qu'il faut mettre de chaque côté. Touche-le pour choisir une autre charge ou une autre barre. Une barre longue normale pèse le plus souvent 20 kg.

@techvideo a /app/calendar Calendar
N Kan ik mijn techniek laten nakijken?
n video naar mijn coach; filmpje sturen naar coach; techniekvideo; filmpje opsturen; doe ik de oefening goed; feedback op mijn techniek
= Ja. Film één reeks, open de training en kies bij Techniekvideo's voor Video toevoegen. Je coach bekijkt hem en schrijft er feedback bij. De video mag maximaal 50 MB zijn.
E Can someone check my technique?
e video to my coach; technique video; send a video; am i doing it right; feedback on my technique
= Yes. Film one set, open the workout and choose Add a video under Technique videos. Your coach watches it and writes feedback. The video can be at most 50 MB.
F Quelqu'un peut-il vérifier ma technique ?
f vidéo à mon coach; vidéo de technique; est-ce que je fais bien l'exercice; retour sur ma technique
= Oui. Filme une série, ouvre la séance et choisis Ajouter une vidéo sous Vidéos de technique. Ton coach la regarde et écrit son avis. La vidéo peut faire 50 Mo maximum.

@joincoach as /join Enter the code
N Hoe koppel ik mijn coach?
n code van mijn coach; uitnodigingslink; coach toevoegen; aansluiten bij een gym; ik heb een code gekregen; mijn link werkt niet; tweede coach
= Kreeg je een link? Open hem en je bent meteen gekoppeld. Kreeg je een code? Vul ze in via Instellingen, Clubs & coaches.
= Werkt de link niet? Een persoonlijke link geldt 14 dagen en voor één account. Vraag je coach dan om een nieuwe. Je kan met één account bij meer dan één coach trainen.
E How do I connect my coach?
e code from my coach; invite link; add a coach; join a gym; i got a code; my link does not work; second coach
= Got a link? Open it and you are connected right away. Got a code? Enter it in Settings, Gyms & coaches.
= Link not working? A personal link is valid for 14 days and for one account. Ask your coach for a new one. With one account you can train with more than one coach.
F Comment connecter mon coach ?
f code de mon coach; lien d'invitation; ajouter un coach; rejoindre une salle; j'ai reçu un code; mon lien ne marche pas; deuxième coach
= Tu as reçu un lien ? Ouvre-le et tu es connecté tout de suite. Un code ? Saisis-le dans Paramètres, Salles & coachs.
= Le lien ne marche pas ? Un lien personnel est valable 14 jours et pour un seul compte. Demandes-en un nouveau à ton coach. Avec un seul compte, tu peux t'entraîner avec plusieurs coachs.

@leavecoach a /app/messages Messages
N Hoe stop ik met mijn coach?
n van coach veranderen; ik wil een andere coach; coach verwijderen; ontkoppelen van mijn gym; niet meer bij deze coach; stoppen bij de club
= Laat het je coach weten in een bericht. Je coach kan de koppeling stoppen. Je account en alles wat je deed, blijven van jou. Daarna kan je zelfstandig verder of een andere coach koppelen.
E How do I stop with my coach?
e change coach; i want another coach; remove coach; disconnect from my gym; no longer with this coach; leave the club
= Tell your coach in a message. Your coach can end the connection. Your account and everything you did stay yours. After that you can go on alone or connect another coach.
F Comment arrêter avec mon coach ?
f changer de coach; je veux un autre coach; supprimer mon coach; quitter ma salle; plus avec ce coach; quitter le club
= Dis-le à ton coach dans un message. Ton coach peut mettre fin au lien. Ton compte et tout ce que tu as fait restent à toi. Ensuite tu peux continuer seul ou connecter un autre coach.

@whereprogram a /app/calendar Calendar
N Waarom zie ik mijn programma niet?
n waar staat mijn programma; wat gaan we trainen; ik wil mijn schema zien; oefeningen vooraf zien; volgende training bekijken
= Je coach begeleidt je erdoor. Daarom zie je vooraf alleen wanneer jullie samen trainen en in welke week je zit. Na de training staat alles wat je deed in je Kalender.
= Een training die je alleen mag doen, zie je wel vooraf. Wil je meer zien? Vraag het je coach: die kan je programma voor jou openzetten.
E Why do I not see my program?
e where is my program; what will we train; i want to see my plan; see exercises beforehand; view next training
= Your coach guides you through it. That is why you only see beforehand when you train together and which week you are in. After the training, everything you did is in your Calendar.
= A workout to do alone you do see beforehand. Want to see more? Ask your coach, who can open your program for you.
F Pourquoi je ne vois pas mon programme ?
f où est mon programme; qu'allons-nous faire; je veux voir mon plan; voir les exercices à l'avance; voir la prochaine séance
= Ton coach te guide. C'est pourquoi tu vois seulement à l'avance quand vous vous entraînez ensemble et dans quelle semaine tu es. Après la séance, tout ce que tu as fait est dans ton Calendrier.
= Une séance à faire seul, tu la vois à l'avance. Tu veux voir plus ? Demande à ton coach, qui peut t'ouvrir ton programme.

@nexttraining a /app/calendar Calendar
N Wanneer train ik met mijn coach?
n volgende training; hoe laat is mijn training; afspraak met mijn coach; training verplaatsen; training afzeggen; ik kan niet komen; ik ben ziek; ander uur
= Op Start en in je Kalender zie je je volgende training. Je coach plant die trainingen, dus je kan ze niet zelf verplaatsen of afzeggen. Stuur je coach een bericht als je niet kan.
E When do I train with my coach?
e next training; what time is my training; appointment with my coach; move training; cancel training; i cannot come; i am ill; other time
= Home and your Calendar show your next training. Your coach plans these sessions, so you cannot move or cancel them yourself. Send your coach a message when you cannot come.
F Quand est-ce que je m'entraîne avec mon coach ?
f prochaine séance; à quelle heure est ma séance; rendez-vous avec mon coach; déplacer la séance; annuler la séance; je ne peux pas venir; je suis malade; autre heure
= L'Accueil et ton Calendrier montrent ta prochaine séance. Ton coach planifie ces séances, donc tu ne peux pas les déplacer ni les annuler toi-même. Envoie un message à ton coach si tu ne peux pas.

@msgcoach a /app/messages Messages
N Hoe stuur ik mijn coach een bericht?
n vraag stellen aan mijn coach; antwoorden aan mijn coach; reageren op bericht van coach; contact met coach; chatten; berichten sturen
= Ga naar Berichten, typ je bericht en tik op Versturen. Je coach ziet het in zijn app.
E How do I send my coach a message?
e ask my coach a question; contact coach; chat; send messages
= Go to Messages, type your message and tap Send. Your coach sees it in their app.
F Comment envoyer un message à mon coach ?
f poser une question à mon coach; contacter le coach; discuter; envoyer des messages
= Va dans Messages, écris ton message et touche Envoyer. Ton coach le voit dans son app.

@checkin a /app Home
N Wat is de wekelijkse check-in?
n check-in invullen; vragenlijst per week; waarom check-in; score voor slaap en energie
= Een korte vragenlijst van ongeveer 2 minuten: je geeft een score voor onder andere slaap, energie, stress en spierpijn. Je coach leest ze en stuurt je training bij. Je vindt ze op Start.
E What is the weekly check-in?
e fill in check-in; weekly questions; why check-in; score for sleep and energy
= A short list of questions, about 2 minutes: you score things like sleep, energy, stress and soreness. Your coach reads it and adjusts your training. You find it on Home.
F Qu'est-ce que le bilan hebdomadaire ?
f remplir le bilan; questions de la semaine; pourquoi un bilan; score de sommeil et d'énergie
= Une courte liste de questions, environ 2 minutes : tu donnes un score pour le sommeil, l'énergie, le stress, les courbatures et plus. Ton coach le lit et adapte ton entraînement. Tu le trouves sur l'Accueil.

@homeworkclient a /app Home
N Wat is een huistaak?
n oefeningen voor thuis van mijn coach; mobiliteit thuis; huiswerk; taak afvinken
= Iets dat je coach je tussen de trainingen laat doen, bijvoorbeeld mobiliteit. Het staat op Start. Tik op Vandaag gedaan als het klaar is; je coach ziet dat.
E What is homework?
e exercises at home from my coach; mobility at home; tick off homework; task
= Something your coach gives you to do between trainings, such as mobility. It is on Home. Tap Done today when you did it; your coach sees that.
F Qu'est-ce qu'un devoir ?
f exercices à la maison de mon coach; mobilité à la maison; cocher un devoir; tâche
= Quelque chose que ton coach te donne à faire entre les séances, comme de la mobilité. C'est sur l'Accueil. Coche-le quand c'est fait ; ton coach le voit.

@bookclass a /app/calendar?classes=1 Classes
N Hoe boek ik een groepsles?
n les boeken; inschrijven voor een les; spinning boeken; les annuleren; boeking annuleren; wachtlijst; les is volzet
= Tik in je Kalender op Lessen, kies een les en tik op Plaats boeken. Ze komt meteen in je kalender. Annuleren doe je op dezelfde plaats.
= Is de les volzet? Kies Op de wachtlijst. Komt er een plaats vrij, dan ben je ingeschreven en krijg je een bericht.
E How do I book a class?
e book a lesson; sign up for a class; book spinning; cancel class; cancel booking; waiting list; class is full
= In your Calendar, tap Classes, choose a class and tap Book my place. It goes into your calendar at once. You cancel in the same place.
= Is the class full? Choose Join the waitlist. When a place comes free, you are in and you get a message.
F Comment réserver un cours collectif ?
f réserver un cours; m'inscrire à un cours; réserver spinning; annuler un cours; annuler la réservation; liste d'attente; cours complet
= Dans ton Calendrier, touche Cours, choisis un cours et touche Réserver ma place. Il arrive tout de suite dans ton calendrier. Tu annules au même endroit.
= Le cours est complet ? Choisis Rejoindre la liste d'attente. Si une place se libère, tu es inscrit et tu reçois un message.

@passclient a /app Home
N Hoeveel beurten heb ik nog?
n beurtenkaart; 10-beurtenkaart; lessenkaart; hoeveel sessies over; kaart is op
= Heeft je coach je een beurtenkaart gegeven, dan zie je die op Start, met hoeveel er over is en tot wanneer ze geldt. Betalen gebeurt buiten de app, bij je coach.
E How many sessions do I have left?
e session pass; 10 session card; class card; sessions left; pass is used up
= If your coach gave you a session pass, you see it on Home, with how many are left and until when it is valid. You pay your coach outside the app.
F Combien de séances me reste-t-il ?
f carte de séances; carte de 10 séances; carte de cours; séances restantes; carte épuisée
= Si ton coach t'a donné une carte de séances, tu la vois sur l'Accueil, avec ce qu'il reste et jusqu'à quand. Tu paies ton coach en dehors de l'app.

@intakeclient a /app/intake Intake
N Moet ik de intake zelf invullen?
n intake; vragenlijst bij de start; gezondheidscheck; mijn antwoorden aanpassen
= Nee, de intake doe je samen met je coach. Je kan je antwoorden wel zelf bekijken en aanpassen.
E Do I have to fill in the intake myself?
e intake; questions at the start; health check; change my answers
= No, you do the intake together with your coach. You can look at your answers and change them yourself.
F Dois-je remplir l'intake moi-même ?
f intake; questionnaire de départ; bilan de santé; modifier mes réponses
= Non, tu fais l'intake avec ton coach. Tu peux quand même voir tes réponses et les modifier toi-même.

@intakealone s /app/intake Intake
N Waarom moet ik een intake invullen?
n intake; vragenlijst bij de start; gezondheidscheck; doel invullen; trainingsdagen invullen; mijn doel aanpassen
= Met je sport, doel, trainingsdagen en materiaal toont Trainbord programma's die bij je passen. Het duurt ongeveer 3 minuten. Bij de gezondheidscheck betekent een ja dat je best eerst je arts raadpleegt.
= Je kan alles later aanpassen, ook via Instellingen, Sportprofiel.
E Why do I have to fill in an intake?
e intake; questions at the start; health check; enter my goal; enter training days
= With your sport, goal, training days and equipment, Trainbord shows programs that suit you. It takes about 3 minutes. In the health check, a yes means you should see your doctor first.
= You can change everything later, also in Settings, Sport profile.
F Pourquoi dois-je remplir un intake ?
f intake; questionnaire de départ; bilan de santé; indiquer mon objectif; jours d'entraînement
= Avec ton sport, ton objectif, tes jours et ton matériel, Trainbord montre les programmes qui te conviennent. Cela prend environ 3 minutes. Dans le bilan de santé, un oui veut dire qu'il vaut mieux voir ton médecin d'abord.
= Tu peux tout changer plus tard, aussi dans Paramètres, Profil sportif.

@chooseprogram s /app/programs Programs
N Welk programma past bij mij?
n programma kiezen; programma starten; schema zoeken; beginner programma; schema om af te vallen; ik wil afvallen welk schema; schema voor spieren; sterker worden; spieren opbouwen; trainingsschema; waar vind ik programma's
= Kies bij Programma's wat je wil doen, bijvoorbeeld Kracht of Lopen, en dan een programma. Kijk naar het niveau: begin liever iets te makkelijk. In het programma kies je hoeveel dagen per week en welke dagen, en dan staat elke training in je kalender.
= Vind je niets? Met de Programmagenerator krijg je een schema op maat.
E Which program suits me?
e choose a program; build muscle; start a program; find a plan; beginner program; plan to lose weight; plan for muscles; training plan; where are the programs
= Under Programs, choose what you want to do, such as Strength or Running, and then a program. Look at the level: better start a bit too easy. In the program you choose how many days a week and which days, and every workout is in your calendar.
= Nothing that fits? The Program generator makes one to measure.
F Quel programme me convient ?
f choisir un programme; prendre du muscle; commencer un programme; chercher un plan; programme débutant; programme pour perdre du poids; programme pour les muscles; plan d'entraînement; où sont les programmes
= Sous Programmes, choisis ce que tu veux faire, par exemple Force ou Course, puis un programme. Regarde le niveau : commence plutôt un peu trop facile. Dans le programme, tu choisis combien de jours par semaine et lesquels, et chaque séance est dans ton calendrier.
= Rien ne convient ? Le Générateur de programmes en fait un sur mesure.

@makeprogram s /app/programs Programs
N Kan ik een schema op maat maken?
n programmagenerator; eigen programma maken; schema genereren; persoonlijk schema; programma van 8 weken
= Ja. Kies bij Programma's voor de Programmagenerator (kracht), Loopgenerator of Triatlongenerator. Je vult je doel, je dagen en je tijd in en krijgt elke week uitgeschreven.
E Can I make a plan to measure?
e program generator; make my own program; generate a plan; personal plan; program of 8 weeks
= Yes. Under Programs, choose the Program generator (strength), Running generator or Triathlon generator. You fill in your goal, days and time and get every week written out.
F Puis-je faire un plan sur mesure ?
f générateur de programmes; créer mon programme; générer un plan; plan personnel; programme de 8 semaines
= Oui. Sous Programmes, choisis le Générateur de programmes (force), de course ou de triathlon. Tu indiques ton objectif, tes jours et ton temps, et tu reçois chaque semaine détaillée.

@runplan s /app/generator?m=run Running generator
N Hoe maak ik een loopschema?
n start to run; schema 5 km; schema 10 km; halve marathon; marathon schema; leren lopen; hardlopen; tijdsdoel; mijn eerste 10 km lopen; mijn eerste 5 km lopen; eerste wedstrijd lopen
= Open de Loopgenerator. Kies je doel, van Start to run tot een marathon, je loopdagen en hoeveel je nu loopt, in kilometers of minuten. Het schema groeit met hoogstens 10 tot 15% per week. Heb je een wedstrijd, vul dan de datum in: het schema eindigt op die dag met een rustigere laatste periode. Kies ook of je vlak of heuvelachtig loopt: op vlak terrein krijg je geen heuveltraining. De verdeling rustig en intensief is ongeveer 70/30 voor recreatief, 80/20 voor ervaren en 90/10 voor competitie.
= Met een recent resultaat krijg je ook je eigen tempo's en zie je of je tijdsdoel haalbaar is.
E How do I make a running plan?
e start to run; 5 km plan; 10 km plan; half marathon; marathon plan; learn to run; running; time goal; run my first 10 km; run my first 5 km
= Open the Running generator. Choose your goal, from Start to run to a marathon, your running days and how much you run now, in kilometres or minutes. The plan grows by at most 10 to 15% a week. Have a race? Enter the date: the plan ends on that day, with an easier last period. Also choose flat or hilly: on the flat you get no hill training. The split between easy and intensive is about 70/30 for recreational, 80/20 for experienced and 90/10 for competitive.
= With a recent result you also get your own paces and see whether your time goal is realistic.
F Comment faire un plan de course ?
f start to run; plan 5 km; plan 10 km; semi-marathon; plan marathon; apprendre à courir; course à pied; objectif de temps; courir mes premiers 10 km; courir mes premiers 5 km
= Ouvre le Générateur de course. Choisis ton objectif, de Start to run au marathon, tes jours et ce que tu cours maintenant, en kilomètres ou en minutes. Le plan augmente d'au plus 10 à 15 % par semaine. Une course prévue ? Indique la date : le plan se termine ce jour-là, avec une dernière période plus légère. Choisis aussi plat ou vallonné : sur le plat, pas de séances de côtes. La répartition facile et intensif est d'environ 70/30 en loisir, 80/20 pour les expérimentés et 90/10 en compétition.
= Avec un résultat récent, tu as aussi tes propres allures et tu vois si ton objectif de temps est réaliste.

@hyroxplan s /app/generator?m=hyroxplan Hyrox generator
N Hoe maak ik een Hyrox-schema?
n hyrox programma; hyrox schema; trainen voor hyrox; hyrox voorbereiding; hyrox gewichten; hyrox wedstrijd; mijn vorige hyrox tijd; snellere hyrox tijd
= Open de Hyrox-generator. Kies je niveau, je categorie, je dagen en het materiaal dat je hebt. Je krijgt weken met lopen, kracht en de stations, en op het einde een simulatie van de wedstrijd.
= Vul je wedstrijddatum in, dan eindigt het schema op die dag. Deed je al een Hyrox? Vul je categorie en je tijd in: dan zie je welke tijd nu realistisch is.
E How do I make a Hyrox plan?
e hyrox program; hyrox plan; train for hyrox; hyrox preparation; hyrox weights; hyrox race; my last hyrox time; faster hyrox time
= Open the Hyrox generator. Choose your level, division, days and the material you have. You get weeks of running, strength and stations, with a race simulation at the end.
= Enter your race date and the plan ends on that day. Done a Hyrox before? Fill in your division and time: you then see which time is realistic now.
F Comment faire un plan Hyrox ?
f programme hyrox; plan hyrox; s'entraîner pour hyrox; préparation hyrox; charges hyrox; course hyrox; mon temps hyrox précédent
= Ouvre le Générateur Hyrox. Choisis ton niveau, ta catégorie, tes jours et ton matériel. Tu reçois des semaines de course, de force et d'ateliers, avec une simulation à la fin.
= Indique la date de ta course et le plan se termine ce jour-là. Déjà fait un Hyrox ? Indique ta catégorie et ton temps : tu vois alors quel temps est réaliste maintenant.

@comboplan s /app/generator?m=combo Running + strength
N Kan ik lopen en kracht combineren?
n lopen en kracht samen; lopen combineren met krachttraining; hybride training; hybrid schema; kracht voor lopers; krachttraining voor lopers
= Ja, met Lopen + kracht in de generator. Je kiest een loopdoel, een krachtdoel en wat het meest telt. Het schema verdeelt de dagen zo dat je benen zo fris mogelijk zijn voor de zware en de lange loop.
E Can I combine running and strength?
e running and strength together; combine running with strength training; hybrid training; strength for runners
= Yes, with Running + strength in the generator. You choose a running goal, a strength goal and what counts most. The plan divides the days so your legs are as fresh as possible for the hard and the long run.
F Puis-je combiner course et force ?
f course et force ensemble; combiner course et musculation; entraînement hybride; force pour coureurs
= Oui, avec Course + force dans le générateur. Tu choisis un objectif de course, un objectif de force et ce qui compte le plus. Le programme répartit les jours pour que tes jambes soient aussi fraîches que possible pour la séance dure et la sortie longue.

@bikeplan s /app/generator?m=bike Cycling generator
N Hoe maak ik een fietsschema?
n fietsschema; fietsprogramma; trainen voor een toertocht; sneller fietsen; ftp verhogen; klimmen op de fiets; indoor fietsen schema
= Open de Fietsgenerator. Kies een afstand of toertocht, sneller worden, klimmen of conditie. Vul in hoeveel uur je nu fietst en wat je langste rit is: het schema start daar. Ken je je FTP, dan krijg je je wattages.
E How do I make a cycling plan?
e cycling plan; bike program; train for a cycling tour; ride faster; raise my ftp; climbing on the bike; indoor cycling plan
= Open the Cycling generator. Choose a distance or tour, getting faster, climbing or fitness. Fill in how many hours you ride now and your longest ride: the plan starts there. If you know your FTP, you get your watts.
F Comment faire un programme de vélo ?
f programme de vélo; plan cyclisme; préparer une randonnée à vélo; rouler plus vite; augmenter mon ftp; grimper à vélo
= Ouvre le Générateur de vélo. Choisis une distance ou une randonnée, devenir plus rapide, grimper ou la condition. Indique combien d'heures tu roules maintenant et ta plus longue sortie : le programme part de là. Si tu connais ton FTP, tu reçois tes watts.

@swimplan s /app/generator?m=swim Swimming generator
N Hoe maak ik een zwemschema?
n zwemschema; zwemprogramma; verder leren zwemmen; 1 km zwemmen; sneller zwemmen; zwemtechniek schema
= Open de Zwemgenerator. Je moet al 25 m kunnen zwemmen. Vul in hoe ver je zwemt zonder te stoppen, je zwemdagen en de lengte van het bad. Je krijgt per training de afstanden, de techniek en de rust.
= Kan je nog geen 25 m zwemmen? Volg dan eerst zwemles.
E How do I make a swimming plan?
e swimming plan; swim program; swim further; swim 1 km; swim faster; swimming technique plan
= Open the Swimming generator. You need to be able to swim 25 m. Fill in how far you swim without stopping, your days and the length of the pool. For every workout you get the distances, technique and rest.
= Can you not swim 25 m yet? Take swimming lessons first.
F Comment faire un programme de natation ?
f programme de natation; plan natation; nager plus loin; nager 1 km; nager plus vite; technique de nage programme
= Ouvre le Générateur de natation. Tu dois déjà savoir nager 25 m. Indique la distance que tu nages sans t'arrêter, tes jours et la longueur de la piscine. Pour chaque séance, tu reçois les distances, la technique et le repos.
= Tu ne sais pas encore nager 25 m ? Prends d'abord des cours de natation.

@mobilityplan s /app/generator?m=mobility Mobility generator
N Hoe word ik leniger?
n mobiliteitsschema; leniger worden; soepeler worden; spagaat leren; stretchschema; tenen aanraken; stijve heupen programma
= Open de Mobiliteitsgenerator. Kies heel het lichaam, je heupen, enkels, schouders, benen, richting spagaat of los na het zitten. Je krijgt korte sessies van 10 tot 30 minuten, zonder materiaal. In de eerste en de laatste week meet je je vooruitgang.
E How do I become more flexible?
e mobility plan; become more flexible; more supple; learn the splits; stretching plan; touch my toes; tight hips program
= Open the Mobility generator. Choose the whole body, your hips, ankles, shoulders, legs, towards the split or loose after sitting. You get short sessions of 10 to 30 minutes, without material. In the first and last week you measure your progress.
F Comment devenir plus souple ?
f programme de mobilité; devenir plus souple; souplesse programme; apprendre le grand écart; programme d'étirements; toucher mes orteils
= Ouvre le Générateur de mobilité. Choisis tout le corps, tes hanches, tes chevilles, tes épaules, tes jambes, vers le grand écart ou te délier après la position assise. Tu reçois de courtes séances de 10 à 30 minutes, sans matériel. La première et la dernière semaine, tu mesures tes progrès.

@oneworkout s /app/generator Generator
N Kan ik één losse training per sport maken?
n losse looptraining; losse fietstraining; losse zwemtraining; koppeltraining triatlon; losse mobiliteitssessie; één training lopen; training voor vandaag lopen
= Ja. Open de Generator en kies onder Losse trainingen eerst voor wie: personal, duo of groep. Tik daarna bij Wat op lopen, fietsen, zwemmen, Hyrox, een koppeltraining of mobiliteit. Start de timer, bewaar de training of plan ze in.
E Can I make a single workout per sport?
e single running workout; single cycling workout; single swimming workout; brick workout triathlon; single mobility session; one running workout; running workout for today
= Yes. Open the Generator and choose under Single workouts for whom first: personal, duo or group. Then tap running, cycling, swimming, Hyrox, a brick workout or mobility under What. Start the timer, save the workout or plan it.
F Puis-je faire une séance unique par sport ?
f séance de course unique; séance de vélo unique; séance de natation unique; séance de mobilité unique; une séance de course; séance de course pour aujourd'hui
= Oui. Ouvre le Générateur et choisis d'abord pour qui sous Séances uniques : personal, duo ou groupe. Touche ensuite course, vélo, natation, Hyrox, un enchaînement ou mobilité sous Quoi. Lance le minuteur, enregistre la séance ou planifie-la.

@ownplan s /app/generator?m=ownplan Build your own program
N Kan ik zelf een programma maken?
n eigen programma bouwen; zelf schema maken; bouw je eigen programma; eigen schema opstellen; oefening toevoegen aan mijn training; oefening verwijderen uit mijn programma; volgorde van oefeningen wijzigen
= Ja. Kies bij Programma's voor Bouw je eigen programma. Je kiest de weken en de dagen, en daarna zet je de oefeningen erin. Een week kopieer je in één tik naar de andere weken.
= Je vindt het terug bij Programma's, onder Mijn programma's.
E Can I make a program myself?
e build my own program; make my own plan; create own schedule; add an exercise to my workout; remove an exercise from my program
= Yes. Under Programs, choose Build your own program. You choose the weeks and days, and then add the exercises. You copy a week to the other weeks in one tap.
= You find it back under Programs, at My programs.
F Puis-je créer un programme moi-même ?
f créer mon propre programme; faire mon propre plan; construire un programme; ajouter un exercice à ma séance; enlever un exercice de mon programme
= Oui. Dans Programmes, choisis Crée ton propre programme. Tu choisis les semaines et les jours, puis tu ajoutes les exercices. Tu copies une semaine vers les autres d'un geste.
= Tu le retrouves dans Programmes, sous Mes programmes.

@keepprogram s /app/programs Programs
N Hoe bewaar ik een programma voor later?
n programma opslaan; programma bewaren; mijn programma's; opgeslagen programma's; favoriet programma
= Open het programma en tik op Programma bewaren. Bij een generator tik je op Bewaren voor later. Je vindt alles bij Programma's, onder Mijn programma's.
E How do I save a program for later?
e save program; keep program; my programs; saved programs; favourite program
= Open the program and tap Save program. In a generator, tap Save for later. You find everything under Programs, at My programs.
F Comment garder un programme pour plus tard ?
f enregistrer un programme; garder un programme; mes programmes; programmes enregistrés; programme favori
= Ouvre le programme et touche Garder le programme. Dans un générateur, touche Garder pour plus tard. Tu retrouves tout dans Programmes, sous Mes programmes.

@triplan s /app/generator?m=tri Triathlon generator
N Kan ik een triatlonschema maken?
n triatlon; schema zwemmen fietsen lopen; ironman; kwarttriatlon; sprinttriatlon
= Ja, met de Triatlongenerator: van een sprint tot een hele triatlon. Vul eerlijk in wat je nu kan in elke sport, want het schema vertrekt daar. Je ziet ook of je doel haalbaar is.
E Can I make a triathlon plan?
e triathlon; plan swim bike run; ironman; sprint triathlon; olympic triathlon
= Yes, with the Triathlon generator: from a sprint to a full triathlon. Be honest about what you can do now in each sport, because the plan starts there. You also see whether your goal is realistic.
F Puis-je faire un plan de triathlon ?
f triathlon; plan natation vélo course; ironman; triathlon sprint; triathlon olympique
= Oui, avec le Générateur de triathlon : du sprint au triathlon complet. Sois honnête sur ton niveau actuel dans chaque sport, car le plan part de là. Tu vois aussi si ton objectif est réaliste.

@changedays s /app/program My program
N Kan ik mijn trainingsdagen veranderen?
n andere dag trainen; training verplaatsen; workout verschuiven; andere trainingsdagen; vandaag kan ik niet; uur wijzigen
= Eén training verplaatsen: tik bij de training op Andere dag, of versleep ze in je Kalender (op je gsm bij Uren).
= Alle trainingen op andere dagen: open je programma en tik bij Trainingsdagen op Wijzigen. Wat je al deed, blijft staan.
E Can I change my training days?
e train on another day; move a workout; other training days; i cannot train today; change time; reschedule
= Move one workout: tap Another day, or drag it in your Calendar (on a phone under Hours).
= All workouts on other days: open your program and tap Change next to Training days. What you already did stays.
F Puis-je changer mes jours d'entraînement ?
f m'entraîner un autre jour; déplacer une séance; autres jours d'entraînement; je ne peux pas aujourd'hui; changer l'heure
= Déplacer une séance : touche Un autre jour, ou fais-la glisser dans ton Calendrier (sur ton téléphone sous Heures).
= Toutes les séances à d'autres jours : ouvre ton programme et touche Modifier à côté de Jours d'entraînement. Ce que tu as déjà fait reste.

@missed s /app Home
N Ik heb een training gemist. Wat nu?
n training overgeslagen; niet getraind; ik heb een week niet getraind; week gemist; ziek geweest; op vakantie; training inhalen; programma een week opschuiven; achter op schema
= Geen probleem. Op Start kies je wat je wil: inhalen, overslaan en verdergaan, of je programma een week opschuiven. Was je ziek of een week weg? Dan is een week opschuiven meestal het beste.
E I missed a workout. What now?
e skipped training; did not train this week; missed a week; been ill; on holiday; catch up; move my program a week; behind on schedule
= No problem. On Home you choose what you want: catch up, skip it and go on, or move your program a week later. Were you ill or away for a week? Then moving it a week is usually best.
F J'ai manqué une séance. Que faire ?
f séance sautée; j'ai raté une séance; séance ratée; semaine manquée; malade; en vacances; rattraper une séance; décaler le programme d'une semaine; en retard
= Pas de souci. Sur l'Accueil, tu choisis : rattraper, passer et continuer, ou décaler ton programme d'une semaine. Malade ou absent une semaine ? Alors décaler d'une semaine est souvent le mieux.

@stopprogram s /app/program My program
N Hoe stop ik mijn programma of kies ik een ander?
n programma stoppen; ander programma; programma wisselen; van programma veranderen; programma verwijderen
= Open je programma en tik op Dit programma stoppen. Kies je gewoon een nieuw programma, dan vervangt dat het oude. Wat je al deed, blijft in je vooruitgang staan.
E How do I stop my program or choose another?
e stop program; other program; switch program; change program; delete program
= Open your program and tap Stop this program. If you simply choose a new program, it replaces the old one. What you already did stays in your progress.
F Comment arrêter mon programme ou en choisir un autre ?
f arrêter le programme; autre programme; changer de programme; supprimer le programme
= Ouvre ton programme et touche Arrêter ce programme. Si tu choisis un nouveau programme, il remplace l'ancien. Ce que tu as déjà fait reste dans ta progression.

@quick s /app Home
N Kan ik ook één losse training doen?
n snelle workout; training zonder programma; workout van 30 minuten; thuis trainen; workout zonder materiaal; ik heb weinig tijd; iets anders trainen
= Ja. Open op Start onderaan Meer en kies bij Iets anders trainen voor Snelle training: zeg hoeveel tijd je hebt en waar je traint, en je krijgt een volledige training. Bij Trainingen thuis staan kant-en-klare trainingen zonder fitness.
E Can I also do a single workout?
e quick workout; training without a program; 30 minute workout; train at home; workout without equipment; i have little time; train something else
= Yes. On Home, open More at the bottom and choose Quick workout under Train something else: say how much time you have and where you train, and you get a complete workout. Workouts at home has ready-made ones without a gym.
F Puis-je aussi faire une séance unique ?
f séance rapide; entraînement sans programme; séance de 30 minutes; m'entraîner à la maison; séance sans matériel; j'ai peu de temps; faire autre chose
= Oui. Sur l'Accueil, choisis Séance rapide : dis combien de temps tu as et où tu t'entraînes, et tu reçois une séance complète. Séances à la maison en propose des toutes prêtes, sans salle.

@howoften s
N Hoe vaak moet ik trainen per week?
n hoeveel keer per week trainen; hoeveel rustdagen; elke dag trainen; is 2 keer per week genoeg; rustdag
= Voor kracht is 2 tot 3 keer per week voor de meeste mensen een goede start. Belangrijker dan veel is dat je het volhoudt.
= Hou minstens één dag per week vrij en laat een spiergroep na een zware training ongeveer twee dagen rusten.
E How often should I train per week?
e how many times a week; how many rest days; train every day; is twice a week enough; rest day
= For strength, 2 to 3 times a week is a good start for most people. Keeping it up matters more than doing a lot.
= Keep at least one day a week free and give a muscle group about two days of rest after a hard workout.
F Combien de fois par semaine m'entraîner ?
f combien de séances par semaine; combien de jours de repos; m'entraîner tous les jours; deux fois par semaine suffit; jour de repos
= Pour la force, 2 à 3 fois par semaine est un bon début pour la plupart des gens. Tenir dans la durée compte plus que d'en faire beaucoup.
= Garde au moins un jour libre par semaine et laisse un groupe musculaire se reposer environ deux jours après une séance dure.

@goalrisk cas
N Waarom zegt de app dat mijn doel niet haalbaar is?
n doel niet haalbaar; nipt haalbaar; op eigen risico; tijdsdoel te snel; te weinig weken tot de wedstrijd
= De generator vergelijkt wat iemand nu kan met de tijd die er nog is, op basis van gemiddelden. Er zijn vier trappen: niet haalbaar (rood), nipt, haalbaar en ruim haalbaar. Rood betekent dat het met dit programma niet lukt. Je mag het toch proberen, maar op eigen risico. Kies liever een later moment, een kortere afstand of een tragere tijd.
E Why does the app say my goal is not realistic?
e goal not achievable; just achievable; at your own risk; time goal too fast; too few weeks until the race
= The generator compares what someone can do now with the time that is left, based on averages. There are four steps: not achievable (red), just, achievable and well achievable. Red means it will not work with this program. You may still try, at your own risk. A later date, a shorter distance or a slower time is the better choice.
F Pourquoi l'app dit que mon objectif n'est pas réaliste ?
f objectif pas réalisable; tout juste réalisable; à mes risques; objectif de temps trop rapide; trop peu de semaines avant la course
= Le générateur compare ce que quelqu'un sait faire maintenant avec le temps qui reste, sur base de moyennes. Il y a quatre niveaux : pas réalisable (rouge), tout juste, réalisable et largement réalisable. Rouge veut dire que ça ne marchera pas avec ce programme. Tu peux essayer, à tes risques. Mieux vaut une date plus tardive, une distance plus courte ou un temps plus lent.

@progress as /app/progress Progress
N Waar zie ik mijn vooruitgang?
n grafiek; ben ik sterker geworden; resultaten bekijken; records bekijken; wat heb ik gedaan; geschiedenis; oude trainingen
= Bij Vooruitgang zie je je records, je geschatte 1RM per oefening, je lopen en je metingen. Een training die je al deed, open je in je Kalender. Bij Maandoverzicht staat je maand samengevat.
E Where do I see my progress?
e graph; did i get stronger; view results; view records; what did i do; history; old workouts
= Progress shows your records, your estimated 1RM per exercise, your running and your measurements. You open a workout you did from your Calendar. Monthly overview sums up your month.
F Où voir ma progression ?
f graphique; suis-je plus fort; voir mes résultats; voir mes records; qu'ai-je fait; historique; anciennes séances
= Progression montre tes records, ton 1RM estimé par exercice, ta course et tes mesures. Tu ouvres une séance déjà faite dans ton Calendrier. Bilan du mois résume ton mois.

@measure as /app/progress Progress
N Hoe vul ik mijn gewicht of metingen in?
n lichaamsgewicht noteren; omtrek; wegen; gewicht bijhouden; meting toevoegen
= Ga naar Vooruitgang en kies Meting toevoegen. Je kan je gewicht en je omtrekken invullen; laat gerust leeg wat je niet meet. Meet telkens op hetzelfde moment van de dag, want je gewicht schommelt.
E How do I enter my weight or measurements?
e log body weight; circumference; weigh; track weight; add measurement
= Go to Progress and choose Add a measurement. You can enter your weight and circumferences; leave out what you do not measure. Measure at the same time of day, because your weight goes up and down.
F Comment entrer mon poids ou mes mesures ?
f noter mon poids; me peser; suivre mon poids; ajouter une mesure
= Va dans Progression et choisis Ajouter une mesure. Tu peux entrer ton poids et tes tours ; laisse vide ce que tu ne mesures pas. Mesure toujours au même moment de la journée, car le poids varie.

@badges as
N Hoe verdien ik badges?
n badge; beloning; medailles; wat zijn badges; weken op rij
= Badges krijg je vanzelf: voor trainingen die je afrondt, weken op rij met trainingen, records en getilde kilo's. Tik op een badge om te zien waarvoor ze is en wat je nog nodig hebt.
E How do I earn badges?
e badge; reward; medals; what are badges; weeks in a row; streak
= Badges come by themselves: for workouts you finish, weeks in a row with training, records and kilos lifted. Tap a badge to see what it is for and what you still need.
F Comment gagner des badges ?
f badge; récompense; médailles; que sont les badges; semaines d'affilée
= Les badges arrivent tout seuls : pour les séances terminées, les semaines d'affilée avec entraînement, les records et les kilos soulevés. Touche un badge pour voir à quoi il sert et ce qu'il te manque.

@logfood cas /app/nutrition Nutrition
N Hoe noteer ik wat ik eet?
n eten toevoegen; voeding loggen; barcode scannen; product niet gevonden; eigen product; calorieën tellen; voedingsdagboek
= Ga naar Voeding en tik op Voedingsmiddel toevoegen. Zoek op naam of scan de barcode. Staat het er niet tussen? Kies Eigen product en neem de waarden over van het etiket. Met de ster hou je het bij je favorieten.
E How do I log what I eat?
e add food; log nutrition; scan barcode; product not found; own food; count calories; food diary
= Go to Nutrition and tap Add food. Search by name or scan the barcode. Not in the list? Choose Own food and copy the values from the label. The star keeps it with your favourites.
F Comment noter ce que je mange ?
f ajouter un aliment; noter mon alimentation; scanner un code-barres; produit introuvable; mon produit; compter les calories; journal alimentaire
= Va dans Alimentation et touche Ajouter un aliment. Cherche par nom ou scanne le code-barres. Introuvable ? Choisis Mon produit et recopie les valeurs de l'étiquette. L'étoile le garde dans tes favoris.

@foodgoal cas /app/nutrition/goals Nutrition
N Hoeveel calorieën en eiwit heb ik nodig?
n caloriedoel instellen; hoeveel eiwit per dag; eiwitten; macro's; hoeveel eten om af te vallen; aankomen; hoeveel moet ik eten; voedingsdoelen
= Bij Voeding, doelen, vul je je lengte, gewicht, activiteit en doel in. Trainbord maakt daar een schatting van en je kan ze zelf aanpassen.
= Het blijft een schatting, geen medisch advies. Heb je een aandoening, ben je zwanger of heb je het moeilijk met eten? Praat dan met een arts of diëtist.
E How many calories and how much protein do I need?
e set calorie goal; how much protein per day; macros; how much to eat to lose weight; gain weight; how much should i eat; nutrition goals
= Under Nutrition, goals, you enter your height, weight, activity and goal. Trainbord makes an estimate and you can change it yourself.
= It stays an estimate, not medical advice. Do you have a condition, are you pregnant or is eating difficult for you? Talk to a doctor or dietitian.
F De combien de calories et de protéines ai-je besoin ?
f objectif de calories; combien de protéines par jour; macros; combien manger pour perdre du poids; prendre du poids; combien dois-je manger; objectifs alimentaires
= Sous Alimentation, objectifs, tu indiques ta taille, ton poids, ton activité et ton but. Trainbord fait une estimation que tu peux modifier.
= Cela reste une estimation, pas un avis médical. Tu as une maladie, tu es enceinte ou manger est difficile pour toi ? Parles-en à un médecin ou un diététicien.

@water cas /app/nutrition/water Water
N Hoe hou ik bij hoeveel ik drink?
n water noteren; hoeveel water per dag; drinken bijhouden; waterdoel; hoe drink ik genoeg; genoeg drinken
= Bij Voeding tik je op het water om een glas of fles toe te voegen. Bij Details zie je de laatste 14 dagen. Je doel stel je in bij je voedingsdoelen.
E How do I track how much I drink?
e log water; how much water per day; track drinking; water goal; drink enough
= Under Nutrition you tap the water to add a glass or bottle. Details shows the last 14 days. You set your goal with your nutrition goals.
F Comment suivre ce que je bois ?
f noter l'eau; combien d'eau par jour; suivre la boisson; objectif d'eau; boire assez
= Sous Alimentation, touche l'eau pour ajouter un verre ou une bouteille. Détails montre les 14 derniers jours. Tu règles ton objectif avec tes objectifs alimentaires.

@recipes as /app/nutrition/recipes Recipes
N Zijn er recepten in de app?
n recept; wat kan ik eten; maaltijd van de dag; gezonde maaltijd; eten voor training
= Ja. Op Start staat onder Meer de maaltijd van de dag, met ingrediënten, bereiding en voedingswaarden. Vanuit het recept zet je het meteen in je voedingsdagboek.
E Are there recipes in the app?
e recipe; what can i eat; meal of the day; healthy meal; food before training
= Yes. On Home, under More, you find the meal of the day, with ingredients, steps and nutrition values. From the recipe you add it straight to your food diary.
F Y a-t-il des recettes dans l'app ?
f recette; que puis-je manger; repas du jour; repas sain; manger avant l'entraînement
= Oui. L'Accueil montre le repas du jour, avec ingrédients, préparation et valeurs nutritives. Depuis la recette, tu l'ajoutes directement à ton journal alimentaire.

@addclient c /app/athletes Athletes
N Hoe voeg ik een klant toe?
n nieuwe klant; sporter toevoegen; klant aanmaken; klant zonder account; eerste klant
= Ga naar Klanten en tik op Klant toevoegen. Een naam is genoeg. Je kan meteen plannen en noteren, ook zonder dat de klant een account heeft.
= Maakt de klant later een account via jouw link, dan gaat alles wat je al noteerde mee.
E How do I add a client?
e new client; add athlete; create client; client without account; first client
= Go to Athletes and tap Add a client. A name is enough. You can plan and log right away, even when the client has no account.
= When the client later makes an account through your link, everything you logged moves along.
F Comment ajouter un client ?
f nouveau client; ajouter un sportif; créer un client; client sans compte; premier client
= Va dans Sportifs et touche Ajouter un client. Un nom suffit. Tu peux planifier et noter tout de suite, même si le client n'a pas de compte.
= Quand le client crée plus tard un compte avec ton lien, tout ce que tu as noté suit.

@inviteclient c /app/athletes Athletes
N Hoe nodig ik een klant uit?
n uitnodigingslink sturen; link sturen naar klant; klant toegang geven tot de app; code voor klanten; link delen; klant koppelen aan account; klant uitnodigen; mijn link; qr-code
= Staat de klant al in je lijst? Tik naast zijn naam op Uitnodigen en stuur de link door. Die geldt 14 dagen en voor één account.
= Voor nieuwe klanten tik je op Klant toevoegen, Uitnodigen om in te schrijven. Daar staat je vaste link, handig voor je bio of een affiche.
E How do I invite a client?
e send invite link; code for clients; share link; connect client to account; my link; qr code
= Is the client already in your list? Tap Invite next to the name and send the link. It is valid for 14 days and for one account.
= For new clients, tap Add a client and choose to invite them. There you find your fixed link, handy for your bio or a poster.
F Comment inviter un client ?
f envoyer le lien d'invitation; code pour les clients; partager le lien; connecter le client à son compte; mon lien; code qr
= Le client est déjà dans ta liste ? Touche Inviter à côté de son nom et envoie le lien. Il est valable 14 jours et pour un seul compte.
= Pour de nouveaux clients, touche Ajouter un client et choisis de les inviter. Tu y trouves ton lien permanent, pratique pour ta bio ou une affiche.

@invitefail c /app/athletes Athletes
N Mijn klant kan niet inloggen of de link werkt niet. Wat doe ik?
n link werkt niet; klant krijgt geen mail; uitnodiging verlopen; klant is niet gekoppeld; klant kan geen account maken; bevestigingsmail niet ontvangen
= Kijk eerst of de klant de bevestigingsmail kreeg, ook in de spam. Pas na een tik op die link werkt het account.
= Is de uitnodiging verlopen? Tik bij Klanten nog eens op Uitnodigen: je krijgt een nieuwe link en de oude stopt. Opent de klant de link op een toestel waar jij aangemeld bent, dan lukt het niet. Laat het op zijn eigen telefoon doen.
E My client cannot sign in or the link does not work. What do I do?
e link does not work; client gets no email; invite expired; client is not connected; client cannot make an account; confirmation email not received
= First check whether the client got the confirmation e-mail, also in the spam folder. The account only works after tapping that link.
= Has the invite expired? Tap Invite again under Athletes: you get a new link and the old one stops. It does not work when the client opens the link on a device where you are signed in. Let them do it on their own phone.
F Mon client ne peut pas se connecter ou le lien ne marche pas. Que faire ?
f le lien ne marche pas; le client ne reçoit pas d'e-mail; invitation expirée; le client n'est pas connecté; le client ne peut pas créer de compte; e-mail de confirmation non reçu
= Vérifie d'abord si le client a reçu l'e-mail de confirmation, aussi dans les spams. Le compte ne marche qu'après avoir touché ce lien.
= L'invitation a expiré ? Touche encore Inviter sous Sportifs : tu as un nouveau lien et l'ancien s'arrête. Cela ne marche pas si le client ouvre le lien sur un appareil où tu es connecté. Fais-le sur son propre téléphone.

@endclient c /app/team Team
N Hoe stop ik met een klant?
n klant verwijderen; koppeling beëindigen; sporter verwijderen; klant archiveren
= Ga naar Team, zoek de klant en tik bij jouw naam op het kruisje om de koppeling te beëindigen. De klant blijft bij je bedrijf en de geschiedenis blijft bewaard.
E How do I stop with a client?
e delete client; client stops; end the connection; remove athlete; archive client
= Go to Team, find the client and tap the cross next to your name to end the connection. The client stays with your company and the history is kept.
F Comment arrêter avec un client ?
f supprimer un client; le client arrête; mettre fin au lien; supprimer un sportif; archiver un client
= Va dans Équipe, cherche le client et touche la croix à côté de ton nom pour mettre fin au lien. Le client reste dans ton entreprise et l'historique est gardé.

@intakecoach c /app/athletes Athletes
N Hoe doe ik de intake met een klant?
n intake invullen; intakegesprek; par-q; gezondheidscheck klant; eerste gesprek; vragen voor nieuwe klant
= Open de pagina van je klant, kies Intake en vul hem samen in. Alles wordt bewaard terwijl je typt. Doe dit voor je een programma maakt: het programma vertrekt ervan.
= Bij de gezondheidscheck betekent een ja dat de klant eerst met een arts praat. Plan op het einde de eerste evaluatie, 4 weken later.
E How do I do the intake with a client?
e fill in intake; intake talk; par-q; health check client; first talk; questions for new client
= Open the page of your client, choose Intake and fill it in together. Everything is saved as you type. Do this before you make a program: the program starts from it.
= In the health check, a yes means the client talks to a doctor first. At the end, plan the first review, 4 weeks later.
F Comment faire l'intake avec un client ?
f remplir l'intake; entretien d'intake; par-q; bilan de santé client; premier entretien; questions pour nouveau client
= Ouvre la page de ton client, choisis Intake et remplissez-le ensemble. Tout est enregistré pendant que tu écris. Fais-le avant de créer un programme : il part de là.
= Dans le bilan de santé, un oui veut dire que le client parle d'abord à un médecin. À la fin, planifie la première évaluation, 4 semaines plus tard.

@intakequestions c /app/intake-questions Intake questions
N Kan ik eigen vragen toevoegen aan de intake?
n intakevragen aanpassen; extra vraag; vragenlijst wijzigen; eigen intake
= Ja. Tik bij Klanten op Intakevragen. Je kan vragen toevoegen, verplichten of uitschakelen. Wat klanten al antwoordden, blijft bewaard.
E Can I add my own questions to the intake?
e change intake questions; extra question; edit questionnaire; own intake
= Yes. Under Athletes, tap Intake questions. You can add questions, make them required or switch them off. What clients already answered is kept.
F Puis-je ajouter mes propres questions à l'intake ?
f modifier les questions d'intake; question supplémentaire; changer le questionnaire; mon intake
= Oui. Sous Sportifs, touche Questions d'intake. Tu peux ajouter des questions, les rendre obligatoires ou les désactiver. Les réponses déjà données sont gardées.

@phototests c /app/athletes Athletes
N Hoe neem ik foto's en testen af?
n screening; houding analyseren; squat test; mobiliteitstest; coopertest; prestatietesten; foto's van klant; houdingsanalyse
= Tik onderaan de intake op Foto's en testen starten, of later op de pagina van je klant bij Vooruitgang. Vraag eerst akkoord voor foto's.
= De app stelt testen voor die bij de klant passen. De meting op een foto is een schatting en nooit een diagnose. Herhaal de screening na ongeveer 6 weken.
E How do I take photos and tests?
e screening; analyse posture; squat test; mobility test; cooper test; performance tests; photos of client; posture analysis
= At the bottom of the intake tap Start photos and tests, or later on the page of your client, under Progress. Ask for agreement before you take photos.
= The app suggests tests that fit the client. What is measured on a photo is an estimate, never a diagnosis. Repeat the screening after about 6 weeks.
F Comment faire les photos et les tests ?
f screening; analyser la posture; test de squat; test de mobilité; test de cooper; tests de performance; photos du client; analyse posturale
= En bas de l'intake, touche Commencer photos et tests, ou plus tard sur la page de ton client, sous Progression. Demande d'abord l'accord pour les photos.
= L'app propose des tests adaptés au client. La mesure sur une photo est une estimation, jamais un diagnostic. Refais le screening après environ 6 semaines.

@giveprogram c /app/library Library
N Hoe geef ik een klant een programma?
n programma toewijzen; schema aan klant geven; programma starten voor klant; programma koppelen
= Open een programma in de Bibliotheek, kies de klant en een startdatum en tik op Programma toewijzen. De trainingen komen op de trainingsdagen uit de intake.
= Liever op maat? Kies je klant in de Programma-, Loop- of Triatlongenerator.
E How do I give a client a program?
e assign program; give plan to client; start program for client; link program
= Open a program in the Library, choose the client and a start date and tap Assign program. The workouts go on the training days from the intake.
= Rather to measure? Choose your client in the Program, Running or Triathlon generator.
F Comment donner un programme à un client ?
f attribuer un programme; donner un plan au client; commencer un programme pour un client
= Ouvre un programme dans la Bibliothèque, choisis le client et une date de début et touche Attribuer le programme. Les séances arrivent aux jours d'entraînement de l'intake.
= Plutôt sur mesure ? Choisis ton client dans le Générateur de programmes, de course ou de triathlon.

@genprogram c /app/generator?m=program Program generator
N Hoe maak ik een programma op maat voor mijn klant?
n programmagenerator; krachtschema maken; schema genereren; trainingsschema maken voor een beginner; programma van 12 weken; schema afvallen; programma voor vrouwen
= Open de Programmagenerator en kies je klant: dagen, niveau en wat er in het profiel staat, zijn dan ingevuld. Kies het doel en het aantal weken en genereer.
= Kijk alles na, zeker bij pijn of een blessure, want dat hou je zelf in het oog. Pas daarna wijs je het toe.
E How do I make a program to measure for my client?
e program generator; make strength plan; generate plan; 12 week program; weight loss plan; program for women
= Open the Program generator and choose your client: days, level and what is in the profile are filled in. Choose the goal and the number of weeks and generate.
= Check everything, especially with pain or an injury, because that is up to you. Only then assign it.
F Comment faire un programme sur mesure pour mon client ?
f générateur de programmes; créer un plan de force; générer un plan; programme de 12 semaines; plan pour perdre du poids; programme pour femmes
= Ouvre le Générateur de programmes et choisis ton client : jours, niveau et données du profil sont remplis. Choisis l'objectif et le nombre de semaines, puis génère.
= Vérifie tout, surtout en cas de douleur ou de blessure, car c'est à toi d'y veiller. Attribue-le seulement ensuite.

@rungen c /app/generator?m=run Running generator
N Hoe maak ik een loop- of triatlonschema voor een klant?
n loopschema; marathon schema; loopgenerator; triatlon schema; start to run klant; wedstrijd voorbereiden; tapering
= Gebruik in de Generator de Loopgenerator of de Triatlongenerator en kies je klant. Vul de wedstrijddatum in, dan eindigt het schema op die dag met een rustigere laatste periode (tapering).
= Met een recent resultaat zie je meteen of het doel haalbaar is.
E How do I make a running or triathlon plan for a client?
e running plan; marathon plan; running generator; triathlon plan; start to run client; prepare a race; taper
= In the Generator, use the Running or Triathlon generator and choose your client. Enter the race date and the plan ends on that day, with an easier last period (taper).
= With a recent result you see right away whether the goal is realistic.
F Comment faire un plan de course ou de triathlon pour un client ?
f plan de course; plan marathon; générateur de course; plan de triathlon; start to run client; préparer une course; affûtage
= Dans le Générateur, utilise celui de course ou de triathlon et choisis ton client. Indique la date de la course et le plan se termine ce jour-là, avec une dernière période plus légère (affûtage).
= Avec un résultat récent, tu vois tout de suite si l'objectif est réaliste.

@editprogram c /app/library Library
N Hoe pas ik een programma aan?
n programma wijzigen; eigen programma maken; programma kopiëren; week kopiëren; oefening vervangen in programma; programma dupliceren; programma bewerken
= Je eigen programma's open je in de Bibliotheek en pas je daar aan. Een kant-en-klaar programma kopieer je eerst met Programma dupliceren.
= Met Week kopiëren neem je een week met alle oefeningen over naar andere weken.
E How do I change a program?
e edit program; make my own program; copy program; copy week; replace exercise in program; duplicate program
= You open your own programs in the Library and change them there. A ready-made program you first copy with Duplicate program.
= Copy week puts a week, with all its exercises, into other weeks.
F Comment modifier un programme ?
f changer un programme; créer mon programme; copier un programme; copier une semaine; remplacer un exercice; dupliquer un programme
= Tu ouvres tes propres programmes dans la Bibliothèque et tu les modifies là. Un programme tout prêt, copie-le d'abord avec Dupliquer le programme.
= Copier la semaine reprend une semaine, avec tous ses exercices, dans d'autres semaines.

@clientsees c /app/athletes Athletes
N Wat ziet mijn klant van het programma?
n ziet mijn klant het schema; kan mijn klant het programma zien; programma verbergen; programma zichtbaar maken; klant alleen laten trainen; coachen op afstand; klant traint zelf; alleen laten doen
= Standaard ziet je klant niet het programma, alleen de week en wanneer jullie samen trainen. Achteraf ziet hij wat hij deed.
= Mag hij één training alleen doen? Open op zijn pagina, bij Training, het programma en tik op Alleen laten doen. Coach je op afstand, vink dan bovenaan zijn pagina aan dat hij het programma mag zien.
E What does my client see of the program?
e does my client see the plan; hide program; make program visible; let client train alone; online coaching; client trains alone; give to do alone
= By default your client does not see the program, only the week and when you train together. Afterwards they see what they did.
= May they do one workout alone? On their page, under Training, open the program and tap Give to do alone. For online coaching, tick at the top of their page that they may see the program.
F Que voit mon client du programme ?
f mon client voit-il le plan; cacher le programme; rendre le programme visible; laisser le client s'entraîner seul; coaching à distance; à faire seul
= Par défaut, ton client ne voit pas le programme, seulement la semaine et quand vous vous entraînez ensemble. Ensuite il voit ce qu'il a fait.
= Il peut faire une séance seul ? Sur sa page, sous Entraînement, ouvre le programme et touche À faire seul. Pour le coaching à distance, coche en haut de sa page qu'il peut voir le programme.

@plansession c /app/calendar Calendar
N Hoe plan ik een training in de kalender?
n afspraak maken; training inplannen; training plannen voor klant; pt-sessie plannen; duosessie; sessie verplaatsen; sessie verwijderen; uur wijzigen; les geven door collega
= Klik in de Kalender op een leeg uur of op Training plannen. Kies voor wie, welke soort, het uur en eventueel de training uit het programma.
= Verplaatsen doe je door te slepen; op je telefoon hou je de training eerst even vast. Open een training om ze te verwijderen.
E How do I plan a session in the calendar?
e make an appointment; schedule training; plan pt session; duo session; move session; delete session; change time; session by colleague
= In the Calendar, click an empty hour or Plan a session. Choose for whom, which kind, the time and, if you want, the workout from the program.
= You move it by dragging; on your phone, hold it for a moment first. Open a session to delete it.
F Comment planifier une séance dans le calendrier ?
f prendre rendez-vous; planifier un entraînement; séance pt; séance duo; déplacer une séance; supprimer une séance; changer l'heure
= Dans le Calendrier, clique sur une heure libre ou sur Planifier une séance. Choisis pour qui, quel type, l'heure et, si tu veux, la séance du programme.
= Tu la déplaces en la faisant glisser ; sur ton téléphone, maintiens-la d'abord un instant. Ouvre une séance pour la supprimer.

@publishclass c /app/calendar?classes=1 Classes
N Hoe publiceer ik een groepsles?
n nieuwe les; les aanmaken; spinning les plannen; sporters laten inschrijven; aantal plaatsen; hoeveel mensen in mijn les; wachtlijst; wie komt er naar mijn les; wie boekte mijn les; deelnemers
= Tik in de Kalender op Lessen en dan op Nieuwe les. Kies titel, uur, plaats en aantal plaatsen, en publiceer. Je klanten boeken zelf.
= Open de les om te zien wie komt. Is ze vol, dan komt iedereen erna op de wachtlijst en schuift vanzelf door.
E How do I publish a class?
e new class; create lesson; plan spinning class; let athletes sign up; number of places; waiting list; who comes to my class; who booked my class; participants
= In the Calendar tap Classes, then New class. Choose the title, time, place and number of places, and publish. Your athletes book themselves.
= Open the class to see who is coming. When it is full, the next people go on the waiting list and move up by themselves.
F Comment publier un cours collectif ?
f nouveau cours; créer un cours; planifier un cours de spinning; laisser les sportifs s'inscrire; nombre de places; liste d'attente; qui vient à mon cours; participants
= Dans le Calendrier, touche Cours, puis Nouveau cours. Choisis le titre, l'heure, le lieu et le nombre de places, et publie. Tes sportifs réservent eux-mêmes.
= Ouvre le cours pour voir qui vient. S'il est complet, les suivants vont sur la liste d'attente et avancent automatiquement.

@generator c /app/generator Generator
N Hoe maak ik een training met de generator?
n training genereren; personal training maken; groepstraining maken; duotraining; circuit; les voorbereiden; hyrox training; workout generator; boksen; spinning les maken
= Kies in de Generator personal, duo, groep, Hyrox of een les. Vul de tijd, het doel en het niveau in en genereer. Je krijgt opwarming, kern en cooling-down.
= Daarna kan je elke oefening wisselen, makkelijker of moeilijker maken, en de training plannen of bewaren.
E How do I make a workout with the generator?
e generate training; make personal training; make group training; duo training; circuit; prepare a class; hyrox training; workout generator; boxing; make a spinning class
= In the Generator, choose personal, duo, group, Hyrox or a class. Enter the time, goal and level and generate. You get a warm-up, core part and cool-down.
= After that you can swap every exercise, make it easier or harder, and plan or save the workout.
F Comment créer une séance avec le générateur ?
f générer un entraînement; créer un personal training; entraînement de groupe; séance duo; circuit; préparer un cours; entraînement hyrox; boxe; cours de spinning
= Dans le Générateur, choisis personal, duo, groupe, Hyrox ou un cours. Indique le temps, l'objectif et le niveau, puis génère. Tu as l'échauffement, le corps de séance et le retour au calme.
= Ensuite tu peux changer chaque exercice, le rendre plus facile ou plus dur, et planifier ou enregistrer la séance.

@material c /app/settings#material Material
N Hoe kies ik welk materiaal de generator gebruikt?
n materiaal instellen; kettlebells toevoegen; ik heb geen toestellen; oefening met battle ropes; materiaal zeker gebruiken; ster bij materiaal; materiaal van mijn gym
= Je vaste materiaal vink je aan in Instellingen, bij Materiaal. Voor één training pas je het aan in de generator zelf.
= Wil je iets zeker gebruiken? Tik daar op de ster ernaast: er komt dan minstens één oefening mee.
E How do I choose which material the generator uses?
e set equipment; add kettlebells; i have no machines; exercise with battle ropes; must use equipment; star at material; equipment of my gym
= You tick your regular material in Settings, under Material. For one training you change it in the generator itself.
= Want to be sure something is used? Tap the star next to it there: you get at least one exercise with it.
F Comment choisir le matériel du générateur ?
f régler le matériel; ajouter des kettlebells; je n'ai pas de machines; exercice avec battle ropes; utiliser absolument du matériel; étoile; matériel de ma salle
= Coche ton matériel habituel dans Paramètres, sous Matériel. Pour une seule séance, change-le dans le générateur même.
= Tu veux être sûr d'utiliser quelque chose ? Touche l'étoile à côté : tu as alors au moins un exercice avec.

@injurygen c /app/generator Generator
N Kan de generator rekening houden met een blessure?
n klant met knieklachten; rugpijn klant; oefeningen vermijden; blessure in de generator; klant heeft pijn; klant geblesseerd
= Ja. Duid bij een losse training de blessure aan bij Blessures: oefeningen die daar niet bij passen, worden vermeden. In een programma kies je Ontzien.
= De app stelt geen diagnose. Blijft de pijn of is ze scherp, stuur je klant dan naar een arts of kinesist.
E Can the generator take an injury into account?
e client with knee problems; back pain client; avoid exercises; injury in the generator; client has pain; client injured
= Yes. For a single workout, mark the injury under Injuries: exercises that do not fit are avoided. In a program you choose what to spare.
= The app makes no diagnosis. If the pain stays or is sharp, send your client to a doctor or physio.
F Le générateur tient-il compte d'une blessure ?
f client avec mal au genou; client mal au dos; éviter des exercices; blessure dans le générateur; le client a mal; client blessé
= Oui. Pour une séance unique, indique la blessure sous Blessures : les exercices qui ne conviennent pas sont évités. Dans un programme, tu choisis ce qu'il faut ménager.
= L'app ne pose pas de diagnostic. Si la douleur reste ou est vive, envoie ton client chez un médecin ou un kiné.

@timer c /app/generator Generator
N Is er een timer voor groepstrainingen?
n timer starten; intervaltimer; tabata timer; emom; bel; tijd per station; scherm voor de groep
= Ja. Maak een training in de Generator en tik op Starten met timer. Je ziet groot in beeld wat er nu is, wat erna komt en hoeveel tijd er over is. Je kan pauzeren, terug en vooruit.
E Is there a timer for group training?
e start timer; interval timer; tabata timer; emom; bell; time per station; screen for the group
= Yes. Make a workout in the Generator and tap Start with timer. You see in large print what is on now, what comes next and how much time is left. You can pause, go back and go on.
F Y a-t-il un minuteur pour les cours de groupe ?
f lancer le minuteur; minuteur d'intervalles; tabata; emom; cloche; temps par station; écran pour le groupe
= Oui. Crée une séance dans le Générateur et touche Lancer avec le minuteur. Tu vois en grand ce qui se passe, ce qui suit et le temps restant. Tu peux mettre en pause, revenir et avancer.

@saveworkout c /app/library Library
N Hoe bewaar of deel ik een training?
n workout opslaan; opgeslagen workouts; workout delen met collega; eigen workout bouwen; workout hergebruiken; zelf een training maken
= Tik in de Generator op Bewaren. Je vindt de training terug in de Bibliotheek, bij Trainingen. Daar kan je ze plannen en delen met je team.
= Zelf iets bouwen kan in de Generator: een training, een groepsles of een heel programma.
E How do I save or share a workout?
e save workout; saved workouts; share workout with colleague; build my own workout; reuse a workout; make a training myself
= In the Generator, tap Save. You find the workout in the Library, under Workouts. There you can plan it and share it with your team.
= You can build your own in the Generator: a workout, a class or a whole program.
F Comment enregistrer ou partager une séance ?
f sauvegarder une séance; séances enregistrées; partager avec un collègue; créer ma propre séance; réutiliser une séance
= Dans le Générateur, touche Enregistrer. Tu retrouves la séance dans la Bibliothèque, sous Séances. Là, tu peux la planifier et la partager avec ton équipe.
= Tu peux aussi créer toi-même dans le Générateur : une séance, un cours ou un programme entier.

@livesession c /app/athletes Athletes
N Hoe noteer ik de gewichten van mijn klant tijdens de training?
n sessie starten met klant; loggen voor klant; training begeleiden; sets invullen klant; workout van vandaag klant; oefening wisselen tijdens sessie
= Open de pagina van je klant. De training van vandaag staat bovenaan: tik op Starten, ga oefening per oefening en vink de sets af met de gewichten. Wisselen of overslaan kan altijd.
= Stuur je klant achteraf een woordje: het staat bovenaan zijn startscherm.
E How do I log my client's weights during the training?
e start session with client; log for client; guide a training; fill in sets for client; workout of today client; swap exercise during session
= Open the page of your client. The workout of today is at the top: tap Start, go exercise by exercise and tick off the sets with the weights. You can always swap or skip.
= Send your client a word afterwards: it is at the top of their home screen.
F Comment noter les charges de mon client pendant la séance ?
f commencer la séance avec le client; noter pour le client; guider une séance; remplir les séries du client; séance du jour du client; changer un exercice pendant la séance
= Ouvre la page de ton client. La séance du jour est en haut : touche Commencer, avance exercice par exercice et coche les séries avec les charges. Tu peux toujours changer ou passer.
= Envoie un mot à ton client après : il est en haut de son écran d'accueil.

@lighter c /app/athletes Athletes
N Hoe maak ik de training van een klant lichter?
n klant is moe; lichtere training; programma een week verschuiven; klant is ziek; klant op vakantie; programma aanpassen na evaluatie; programma zwaarder maken
= Op de pagina van je klant kies je Volgende training lichter: minder sets en ongeveer 10% minder gewicht. Is de klant een week weg? Kies Een week later zetten.
= Na een evaluatie doet Programma aanpassen een voorstel voor de weken erna. Je kan het altijd ongedaan maken.
E How do I make a client's training lighter?
e client is tired; lighter training; move program a week; client is ill; client on holiday; adapt program after review; make program harder
= On the page of your client choose Lighter next workout: fewer sets and about 10% less weight. Is the client away for a week? Choose Move a week later.
= After a review, Adapt the program makes a proposal for the weeks that follow. You can always undo it.
F Comment alléger l'entraînement d'un client ?
f client fatigué; séance plus légère; décaler le programme d'une semaine; client malade; client en vacances; adapter le programme après évaluation; programme plus dur
= Sur la page de ton client, choisis Prochaine séance plus légère : moins de séries et environ 10 % de charge en moins. Client absent une semaine ? Choisis Décaler d'une semaine.
= Après une évaluation, Adapter le programme fait une proposition pour les semaines suivantes. Tu peux toujours annuler.

@checkinscoach c /app/check-ins Check-ins
N Waar lees ik de check-ins van mijn klanten?
n check-in bekijken; check-in beantwoorden; hoe voelt mijn klant zich; klant opvolgen; wie heeft aandacht nodig; heeft mijn klant getraind; evaluatie doen; opvolggesprek
= Bij Check-ins staan ze samen; je antwoord ziet de klant in zijn app. Op Start zie je wie aandacht nodig heeft, bijvoorbeeld door pijn, een gemiste training of een programma dat afloopt.
= Plan om de paar weken een opvolgevaluatie van 30 minuten in je Kalender.
E Where do I read my clients' check-ins?
e view check-in; answer check-in; how does my client feel; follow up client; who needs attention; did my client train; do a review; follow-up talk
= They are together under Check-ins; the client sees your answer in the app. Home shows who needs attention, for example because of pain, a missed workout or a program that ends.
= Every few weeks, plan a follow-up of 30 minutes in your Calendar.
F Où lire les bilans de mes clients ?
f voir un bilan; répondre à un bilan; comment va mon client; suivre un client; qui a besoin d'attention; mon client s'est-il entraîné; faire une évaluation; entretien de suivi
= Ils sont réunis sous Bilans ; le client voit ta réponse dans son app. L'Accueil montre qui a besoin d'attention, par exemple à cause d'une douleur, d'une séance manquée ou d'un programme qui se termine.
= Toutes les quelques semaines, planifie un suivi de 30 minutes dans ton Calendrier.

@massmsg c /app/messages Messages
N Kan ik meerdere klanten tegelijk een bericht sturen?
n groepsbericht; bericht naar iedereen; welkomstbericht; automatisch bericht; klant een bericht sturen; whatsapp herinnering; herinnering sturen naar klant
= Ja. Bij Berichten kies je Bericht naar meerdere klanten. Iedereen krijgt het apart, met zijn eigen voornaam. Daar zet je ook het Welkomstbericht voor nieuwe klanten aan.
= Een herinnering voor de training van morgen vind je in de Kalender, klaar om via WhatsApp of e-mail te versturen.
E Can I send several clients a message at once?
e group message; message to everyone; welcome message; automatic message; send client a message; whatsapp reminder; send reminder to client
= Yes. Under Messages choose Message several clients. Everyone gets it separately, with their own first name. There you also switch on the Welcome message for new clients.
= A reminder for tomorrow's training is in the Calendar, ready to send by WhatsApp or e-mail.
F Puis-je écrire à plusieurs clients à la fois ?
f message groupé; message à tous; message de bienvenue; message automatique; envoyer un message au client; rappel whatsapp; envoyer un rappel
= Oui. Sous Messages, choisis Message à plusieurs clients. Chacun le reçoit séparément, avec son prénom. Tu y actives aussi le Message de bienvenue pour les nouveaux clients.
= Un rappel pour la séance de demain se trouve dans le Calendrier, prêt à envoyer par WhatsApp ou e-mail.

@givehomework c /app/athletes Athletes
N Hoe geef ik een klant een huistaak?
n huiswerk geven; mobiliteit thuis klant; stretching voor klant; oefeningen voor thuis; corrigerende oefeningen
= Open de pagina van je klant, ga naar Training en tik op Huistaak geven. Kies wat, hoeveel keer per week en hoelang. De klant ziet ze op zijn startscherm en vinkt ze af.
E How do I give a client homework?
e give exercises for home; mobility at home client; stretching for client; corrective exercises; home exercises
= Open the page of your client, go to Training and tap Give homework. Choose what, how many times a week and for how long. The client sees it on the home screen and ticks it off.
F Comment donner un devoir à un client ?
f exercices à la maison; mobilité à la maison client; étirements pour client; exercices correctifs
= Ouvre la page de ton client, va à Entraînement et touche Donner un devoir. Choisis quoi, combien de fois par semaine et combien de temps. Le client le voit sur son écran d'accueil et le coche.

@passcoach c /app/athletes Athletes
N Hoe hou ik beurtenkaarten bij?
n 10-beurtenkaart; lessenkaart klant; sessies tellen; pakket van 10 sessies; beurtenkaart geven; kan ik klanten laten betalen; betaling; factuur
= Op de pagina van je klant, bij Beurtenkaarten, tik je op Nieuwe beurtenkaart. De beurten gaan vanzelf af en Start waarschuwt als een kaart bijna op is.
= Trainbord houdt alleen de telling bij. Betalen en factureren doe je buiten de app.
E How do I keep track of session passes?
e 10 session card; class card client; count sessions; pack of 10 sessions; give a pass; can clients pay; payment; invoice
= On the page of your client, under Session passes, tap New pass. Sessions are counted off by themselves and Home warns you when a pass is almost used up.
= Trainbord only keeps the count. Payment and invoices happen outside the app.
F Comment suivre les cartes de séances ?
f carte de 10 séances; carte de cours client; compter les séances; pack de 10 séances; donner une carte; paiement des clients; paiement; facture
= Sur la page de ton client, sous Cartes de séances, touche Nouvelle carte. Les séances se décomptent seules et l'Accueil te prévient quand une carte est presque finie.
= Trainbord garde seulement le compte. Paiement et factures se font en dehors de l'app.

@notes c /app/athletes Athletes
N Waar schrijf ik notities over een klant?
n notitie maken; privénotities; ziet mijn klant mijn notities; blessure noteren; afspraken noteren
= Op de pagina van je klant, bij Notities. Wat je bovenaan vastzet, blijft bovenaan staan. Je klant ziet deze notities niet.
E Where do I write notes about a client?
e make a note; private notes; does my client see my notes; write down injury; note agreements
= On the page of your client, under Notes. What you pin stays at the top. Your client does not see these notes.
F Où écrire des notes sur un client ?
f faire une note; notes privées; mon client voit-il mes notes; noter une blessure; noter des accords
= Sur la page de ton client, sous Notes. Ce que tu épingles reste en haut. Ton client ne voit pas ces notes.

@clientprogress c /app/athletes Athletes
N Waar zie ik de vooruitgang van mijn klant?
n resultaten klant; grafiek klant; maandoverzicht klant; metingen klant; klant wegen; rapport afdrukken; techniekvideo van klant bekijken
= Open de pagina van je klant en kies Vooruitgang. Daar staan records, metingen, foto's en testen. Maandoverzicht maakt een mooie samenvatting die je kan afdrukken.
= Een techniekvideo van je klant staat bij de training zelf, met plaats voor je feedback.
E Where do I see my client's progress?
e client results; client graph; client monthly overview; client measurements; weigh client; print report; watch technique video of client
= Open the page of your client and choose Progress. It has records, measurements, photos and tests. Monthly overview makes a summary you can print.
= A technique video of your client is with the workout itself, with room for your feedback.
F Où voir la progression de mon client ?
f résultats du client; graphique du client; bilan du mois du client; mesures du client; peser le client; imprimer un rapport; voir la vidéo de technique du client
= Ouvre la page de ton client et choisis Progression. Tu y trouves records, mesures, photos et tests. Bilan du mois fait un résumé que tu peux imprimer.
= Une vidéo de technique de ton client est dans la séance même, avec une place pour ton avis.

@team c /app/team Team
N Hoe voeg ik een collega toe aan mijn team?
n collega uitnodigen; andere coach toevoegen; beheerder maken; klant aan collega geven; coach vervangen; coach verwijderen uit team; meerdere trainers
= Ga naar Team en tik op Collega uitnodigen. De link geldt 7 dagen en voor één persoon. Een beheerder kiest wie nog beheerder is en wijst klanten toe aan coaches.
= Alle coaches van je team zien alle klanten van het bedrijf, zodat jullie elkaar kunnen vervangen.
E How do I add a colleague to my team?
e invite colleague; add another coach; make admin; give client to colleague; replace a coach; remove coach from team; several trainers
= Go to Team and tap Invite a colleague. The link is valid for 7 days and for one person. An admin decides who else is admin and assigns clients to coaches.
= All coaches of your team see all clients of the company, so you can stand in for each other.
F Comment ajouter un collègue à mon équipe ?
f inviter un collègue; ajouter un autre coach; nommer un admin; donner un client à un collègue; remplacer un coach; retirer un coach de l'équipe; plusieurs coachs
= Va dans Équipe et touche Inviter un collègue. Le lien est valable 7 jours et pour une personne. Un admin choisit qui d'autre est admin et attribue les clients aux coachs.
= Tous les coachs de ton équipe voient tous les clients de l'entreprise, pour pouvoir se remplacer.

@owntraining c /app/settings#work Where you work
N Kan ik als coach ook mijn eigen training bijhouden?
n eigen trainingen; zelf trainen als coach; mijn training; zelf sporten als trainer; wisselen tussen coach en sporter; naar mijn training
= Ja, met hetzelfde account. Ga naar Instellingen, Waar je werkt, en kies je eigen training. Op een computer kan het ook via het bedrijf in het menu links. Zo ga je ook terug naar Coach.
E Can I track my own training as a coach?
e own workouts; my training; train myself as a trainer; switch between coach and athlete; switch to my training
= Yes, with the same account. Go to Settings, Where you work, and choose your own training. On a computer you can also do it from the company in the menu on the left. That is also how you go back to Coach.
F Puis-je suivre mon propre entraînement comme coach ?
f mes propres séances; mon entraînement; m'entraîner comme coach; passer de coach à sportif
= Oui, avec le même compte. Va dans Paramètres, Où tu travailles, et choisis ton propre entraînement. Sur un ordinateur, c'est aussi possible via l'entreprise dans le menu à gauche. C'est aussi ainsi que tu reviens à Coach.

@findexercise c /app/library Library
N Hoe zoek ik een oefening?
n oefeningenbibliotheek; oefening voor bilspieren; oefening zoeken op spier; eigen oefening toevoegen; uitleg van een oefening; regressie en progressie
= In de Bibliotheek zoek je in meer dan 1.800 oefeningen op naam, spier of materiaal. Tik op een oefening voor de uitleg, de makkelijkere en de moeilijkere versie.
= Staat ze er niet bij? In een eigen programma of training typ je gewoon je eigen oefening.
E How do I find an exercise?
e exercise library; exercise for glutes; search exercise by muscle; add my own exercise; explanation of an exercise; regression and progression
= In the Library you search more than 1,800 exercises by name, muscle or material. Tap an exercise for the explanation, the easier and the harder version.
= Not there? In your own program or workout you simply type your own exercise.
F Comment chercher un exercice ?
f bibliothèque d'exercices; exercice pour les fessiers; chercher par muscle; ajouter mon propre exercice; explication d'un exercice; régression et progression
= Dans la Bibliothèque, tu cherches parmi plus de 1 800 exercices par nom, muscle ou matériel. Touche un exercice pour l'explication, la version plus facile et la plus difficile.
= Il n'y est pas ? Dans ton programme ou ta séance, tape simplement ton propre exercice.

@coachprivacy c /privacy Privacy statement
N Wie ziet de gegevens van mijn klanten?
n privacy klanten; gdpr klanten; zien andere bedrijven mijn klanten; zijn gegevens veilig; minderjarige klant; klant onder 18
= Alleen de coaches van jouw bedrijf en de klant zelf. Andere bedrijven zien niets, ook niet als de klant daar ook traint.
= Is een klant jonger dan 18, dan moet een ouder akkoord gaan voor gezondheidsgegevens bewaard worden. Zo'n klant krijgt in zijn app een link voor zijn ouder.
E Who sees my clients' data?
e privacy clients; gdpr clients; do other companies see my clients; is data safe; minor client; client under 18
= Only the coaches of your company and the client. Other companies see nothing, even when the client trains there too.
= Is a client younger than 18? Then a parent has to agree before health data is kept. The client gets a link for the parent in the app.
F Qui voit les données de mes clients ?
f confidentialité clients; rgpd clients; d'autres entreprises voient-elles mes clients; données en sécurité; client mineur; client de moins de 18 ans
= Seulement les coachs de ton entreprise et le client. Les autres entreprises ne voient rien, même si le client s'y entraîne aussi.
= Un client a moins de 18 ans ? Un parent doit donner son accord avant que des données de santé soient gardées. Le client reçoit dans son app un lien pour son parent.

@coachprice ca
N Wat kost Trainbord?
n prijs voor trainers; abonnement coach; is trainbord gratis; moet ik betalen; premium; licentie
= Op dit moment vraagt Trainbord coaches en hun klanten geen betaling in de app. Of dat later verandert, weet ik niet. Wat een klant aan zijn coach betaalt, spreken jullie samen af, buiten de app.
E What does Trainbord cost?
e price for trainers; coach subscription; is trainbord free; do i have to pay; premium; licence
= At the moment Trainbord does not ask coaches and their clients to pay in the app. I do not know whether that will change later. What a client pays a coach is agreed between them, outside the app.
F Combien coûte Trainbord ?
f prix pour les coachs; abonnement coach; trainbord est-il gratuit; dois-je payer; premium; licence
= Pour le moment, Trainbord ne demande pas de paiement dans l'app aux coachs et à leurs clients. Je ne sais pas si cela changera plus tard. Ce qu'un client paie à son coach se règle entre eux, en dehors de l'app.

@restday as /app#recovery Recovery
N Moet ik vandaag trainen of rusten?
n ik ben moe; rustdag nemen; slecht geslapen; bella zegt dat ik moet rusten; wanneer moet ik rusten; overtraind; ik voel me niet hersteld
= Is je horloge gekoppeld, dan zeg ik het op Start als je HRV of rusthartslag aangeeft dat je niet hersteld bent. Ook na 6 trainingsdagen na elkaar raad ik rust aan. Je beslist altijd zelf.
= Geen horloge? Ga dan af op je gevoel. Ben je ziek, uitgeput of heb je pijn, dan is rust de beste keuze.
E Should I train or rest today?
e i am tired; take a rest day; slept badly; bella says i should rest; when should i rest; overtrained; i do not feel recovered
= If your watch is connected, I tell you on Home when your HRV or resting heart rate shows you have not recovered. After 6 training days in a row I also advise rest. You always decide yourself.
= No watch? Go by how you feel. If you are ill, exhausted or in pain, rest is the best choice.
F Dois-je m'entraîner ou me reposer aujourd'hui ?
f je suis fatigué; prendre un jour de repos; mal dormi; bella dit que je dois me reposer; quand me reposer; surentraîné; je ne me sens pas récupéré
= Si ta montre est connectée, je te le dis sur l'Accueil quand ta VFC ou ta fréquence cardiaque au repos montre que tu n'as pas récupéré. Après 6 jours d'entraînement de suite, je conseille aussi le repos. C'est toujours toi qui décides.
= Pas de montre ? Fie-toi à ton ressenti. Malade, épuisé ou avec une douleur, le repos est le meilleur choix.

@warmup cas
N Moet ik opwarmen?
n opwarming; hoe warm ik op; opwarmsets; warming-up; cooling-down; stretchen na de training
= Ja, altijd kort. In de trainingen van Trainbord staat de opwarming er meestal al in. Begin rustig en maak de bewegingen stap voor stap groter.
= Voor een zware oefening doe je eerst enkele lichtere sets. Met + Opwarmsets rekent de app die uit.
E Do I have to warm up?
e warm-up; how do i warm up; warm-up sets; cool-down; stretch after training
= Yes, always briefly. In Trainbord workouts the warm-up is usually already there. Start easy and make the movements bigger step by step.
= Before a heavy exercise, first do some lighter sets. + Warm-up sets works them out for you.
F Dois-je m'échauffer ?
f échauffement; comment m'échauffer; séries d'échauffement; étirements après l'entraînement
= Oui, toujours un peu. Dans les séances de Trainbord, l'échauffement est le plus souvent déjà prévu. Commence doucement et agrandis les mouvements petit à petit.
= Avant un exercice lourd, fais d'abord quelques séries plus légères. + Séries d'échauffement les calcule pour toi.

@medical as
N Mag ik trainen als ik zwanger of ziek ben, of een aandoening heb?
n zwanger; ik ben ziek mag ik trainen; koorts; hartprobleem; diabetes; hoge bloeddruk; medicatie; astma; na een operatie; zwangerschap sporten; sporten tijdens de zwangerschap; zwanger en sporten
= Vraag dit aan je arts, want ik ken jouw situatie niet. Met koorts of als je je echt ziek voelt, rust je beter tot je hersteld bent.
= Geef het ook door in je intake, bij de gezondheidscheck. Train je met een coach, zeg het dan zeker voor de volgende training.
E Can I train when I am pregnant, ill or have a condition?
e pregnant; i am ill can i train; fever; heart condition; diabetes; high blood pressure; medication; asthma; after surgery; pregnancy and sports; exercise during pregnancy
= Ask your doctor, because I do not know your situation. With a fever, or when you really feel ill, better rest until you have recovered.
= Also mention it in your intake, in the health check. If you train with a coach, tell them before the next training.
F Puis-je m'entraîner enceinte, malade ou avec un problème de santé ?
f enceinte; je suis malade puis-je m'entraîner; fièvre; problème cardiaque; diabète; hypertension; médicaments; asthme; après une opération; grossesse et sport; sport pendant la grossesse
= Demande à ton médecin, car je ne connais pas ta situation. Avec de la fièvre, ou si tu te sens vraiment malade, repose-toi jusqu'à ce que tu ailles mieux.
= Indique-le aussi dans ton intake, dans le bilan de santé. Si tu as un coach, dis-le-lui avant la prochaine séance.

@medicalclient c /app/athletes Athletes
N Mijn klant is zwanger, ziek of heeft een aandoening. Wat doe ik?
n klant zwanger; klant heeft hartproblemen; klant met diabetes; hoge bloeddruk klant; klant neemt medicatie; akkoord van de arts; klant na operatie
= Laat je klant eerst met een arts praten en noteer in de gezondheidscheck wat die aanraadt. Wacht met trainen of zwaarder maken tot er een akkoord is.
= Pas daarna het programma aan. De app en ik kunnen niet beoordelen wat medisch veilig is.
E My client is pregnant, ill or has a condition. What do I do?
e client pregnant; client has heart problems; client with diabetes; high blood pressure client; client takes medication; doctor's approval; client after surgery
= Let your client talk to a doctor first and write down in the health check what the doctor recommends. Wait with training or going harder until there is an approval.
= Then adapt the program. The app and I cannot judge what is medically safe.
F Mon client est enceinte, malade ou a un problème de santé. Que faire ?
f cliente enceinte; client problèmes cardiaques; client diabétique; hypertension client; client prend des médicaments; accord du médecin; client après opération
= Laisse d'abord ton client parler à un médecin et note dans le bilan de santé ce qu'il conseille. Attends son accord avant l'entraînement ou avant d'augmenter.
= Adapte ensuite le programme. L'app et moi ne pouvons pas juger ce qui est sûr sur le plan médical.

@duration s /app/programs Programs
N Hoelang duurt een training?
n duur van een workout; training korter maken; ik heb maar 30 minuten; tijd per training kiezen; training van een uur
= Bij elke training staat ongeveer hoelang ze duurt. Als je een programma start, kies je bij Tijd per training hoeveel tijd je hebt: met minder tijd vallen kleine oefeningen weg en blijven de belangrijkste.
E How long does a workout take?
e duration of a workout; make workout shorter; i only have 30 minutes; choose time per workout; one hour workout
= Every workout shows about how long it takes. When you start a program, you choose your time per workout: with less time, small exercises drop out and the main ones stay.
F Combien de temps dure une séance ?
f durée d'une séance; raccourcir la séance; je n'ai que 30 minutes; choisir le temps par séance; séance d'une heure
= Chaque séance indique environ sa durée. Quand tu commences un programme, tu choisis ton temps par séance : avec moins de temps, les petits exercices disparaissent et les principaux restent.

@newphone cas
N Ik heb een nieuwe telefoon. Ben ik alles kwijt?
n telefoon kwijt zijn mijn gegevens weg; ander toestel; trainbord op computer en telefoon; inloggen op tweede toestel; gegevens overzetten
= Nee. Alles zit in je account. Open Trainbord op het nieuwe toestel en meld je aan met hetzelfde e-mailadres. Je kan op meer dan één toestel tegelijk werken. Zet je meldingen wel opnieuw aan.
E I have a new phone. Did I lose everything?
e lost my phone is my data gone; other device; trainbord on computer and phone; sign in on second device; move my data
= No. Everything is in your account. Open Trainbord on the new device and sign in with the same e-mail address. You can use more than one device. Do turn on your notifications again.
F J'ai un nouveau téléphone. Ai-je tout perdu ?
f téléphone perdu données disparues; autre appareil; trainbord sur ordinateur et téléphone; se connecter sur un deuxième appareil; transférer mes données
= Non. Tout est dans ton compte. Ouvre Trainbord sur le nouvel appareil et connecte-toi avec la même adresse e-mail. Tu peux utiliser plusieurs appareils. Réactive seulement tes notifications.

@print cas /app/calendar Calendar
N Kan ik een training afdrukken of als pdf bewaren?
n afdrukken; printen; pdf maken; schema op papier; exporteren naar pdf; programma als pdf; programma downloaden; schema downloaden; programma printen
= Ja, per training. Open de training en tik op Afdrukken. Kies daar je printer of Bewaar als pdf. Ook het maandoverzicht kan je afdrukken. Een volledig programma? Open het en tik op Downloaden als PDF: alle weken die voor jou open zijn staan er dan in.
E Can I print a workout or save it as a PDF?
e print; make a pdf; plan on paper; export to pdf; program as pdf; download program; download my plan; print program
= Yes, per workout. Open the workout and tap Print. Choose your printer there, or Save as PDF. You can print the monthly overview too. A whole program? Open it and tap Download as PDF: it holds every week that is open to you.
F Puis-je imprimer une séance ou l'enregistrer en PDF ?
f imprimer; faire un pdf; plan sur papier; exporter en pdf; programme en pdf; télécharger le programme; imprimer le programme
= Oui, par séance. Ouvre la séance et touche Imprimer. Choisis ton imprimante, ou Enregistrer en PDF. Tu peux aussi imprimer le bilan du mois. Tout un programme ? Ouvre-le et touche Télécharger en PDF : il contient toutes les semaines ouvertes pour toi.

@notyet cas
N Kan ik iets voorstellen dat nog ontbreekt?
n idee voor de app; nieuwe functie; suggestie; muziek afspelen; eigen logo; kan de app dit ook; feedback geven op de app
= Graag. Mail je idee naar ons; het adres staat in de privacyverklaring, onderaan Instellingen. Muziek afspelen of je eigen logo in de app zetten kan bijvoorbeeld nog niet.
E Can I suggest something that is missing?
e idea for the app; new feature; suggestion; play music; my own logo; can the app do this too; feedback on the app
= Please do. E-mail us your idea; the address is in the privacy statement, at the bottom of Settings. Playing music or putting your own logo in the app, for example, is not possible yet.
F Puis-je proposer quelque chose qui manque ?
f idée pour l'app; nouvelle fonction; suggestion; écouter de la musique; mon propre logo; l'app peut-elle aussi; avis sur l'app
= Avec plaisir. Envoie-nous ton idée par e-mail ; l'adresse est dans la déclaration de confidentialité, en bas des Paramètres. Écouter de la musique ou mettre ton logo dans l'app, par exemple, n'est pas encore possible.
`;
