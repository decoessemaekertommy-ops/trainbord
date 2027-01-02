// The question database: which answer belongs to which category, for whom, and every way people ask it. One line per question:
//   key | B beginner, G advanced | tags | related keys | ways to ask it; more ways | ways Bella answers better herself
// The key is the @id of an answer in the bella-*.ts files. Adding a question: write the answer there, add a line here at the END of
// its category. Nothing else is needed. The number (id) of a question is fixed in FAQ_IDS below: always add new keys at the end.
export const FAQ_DATA = String.raw`
# Afvallen en vetverlies
losespeed|B|afvallen,tempo,gezond|deficit,eatlose,keepmuscle|Hoe kan ik snel en gezond afvallen?;Hoeveel kilo kan ik per week afvallen?;Hoe kunnen vrouwen gezond afvallen?|
deficit|B|calorieën,afvallen|bmrwhat,foodgoal,losespeed|Wat is een calorietekort?|
foodgoal|B|calorieën,doel,voeding|deficit,proteinneed,bmrwhat|Hoeveel calorieën moet ik eten om af te vallen?|
notlosing|G|afvallen,stilstand|scaleup,deficit,burnmore|Waarom val ik niet meer af?|
keepweight|G|gewicht,jojo-effect|losespeed,weighoften,consistent|Hoe voorkom ik het jojo-effect?;Hoe houd ik mijn gewicht stabiel?|
dietnosport|B|afvallen,voeding|eatlose,walking,fatlosstraining|Kan ik afvallen zonder te sporten?|
fatlosstraining|B|vetverlies,cardio,krachttraining|combine,keepmuscle,walking|Is cardio of krachttraining beter om af te vallen?;Wat is de beste cardio voor vetverlies?;Wat is een goed schema voor vetverlies?|
bellyfat|B|buikvet,sixpack|coretrain,losespeed,fatlosstraining|Hoe verlies ik buikvet?;Hoe krijg ik zichtbare buikspieren?;Hoe krijg ik een sixpack?;Kan ik buikvet plaatselijk verbranden?|
burnmore|B|calorieën,bewegen|burntable,walking,dailysteps|Hoe verbrand ik meer calorieën?|
walking|B|wandelen,afvallen,gezondheid|dailysteps,burntable,cardiooften|Is wandelen goed om af te vallen?;Wat zijn de voordelen van dagelijks wandelen?|
dailysteps|B|stappen,wandelen|walking,sitting,burnmore|Hoeveel stappen moet ik per dag zetten?|
fasting|G|vasten,voeding|breakfast,deficit,beforetraining|Is intermittent fasting effectief?;Is sporten op een lege maag goed?|
keepmuscle|G|spierbehoud,vetverlies|proteinneed,recomp,losespeed|Hoe verlies ik vet zonder spieren te verliezen?;Hoe voorkom ik spierverlies?|
recomp|G|spieropbouw,vetverlies|keepmuscle,weightvsfat,proteinneed||
scaleup|B|gewicht,weegschaal|||
# Spieropbouw
buildmuscle|B|spiergroei,krachttraining|setsweek,eatmuscle,musclefreq|Hoe bouw ik snel spiermassa op?;Hoe train ik voor maximale spiergroei?;Wat is het beste schema voor spiergroei?|
musclefreq|B|frequentie,spiergroei|setsweek,splitplans,restdays|Hoe vaak moet ik trainen om spieren te kweken?;Hoe vaak mag ik dezelfde spiergroep trainen?;Wat is de beste trainingsfrequentie voor spiergroei?|
setsweek|G|sets,volume|repsgoal,musclefreq,failure|Hoeveel sets en herhalingen moet ik doen?;Wat is een trainingsvolume?;Hoe optimaliseer ik mijn trainingsvolume?|
repsgoal|B|herhalingen,kracht,hypertrofie|setsweek,failure,restlong|Moet ik zwaar of licht trainen?;Wat is beter: 8 of 12 herhalingen?;Wat is hypertrofie?;Wat is spierhypertrofie versus krachtontwikkeling?;Wat is het verschil tussen kracht en hypertrofie?|
overload|B|progressie,sterker|addweight,plateau,setsweek|Wat is progressive overload?;Hoe word ik sterker?|
failure|G|spierfalen,intensiteit|autoreg,repsgoal,setsweek|Wat is spierfalen?;Is trainen tot spierfalen noodzakelijk?|
restlong|B|rust,sets|repsgoal,setsweek,losestrength|Hoeveel rust heb ik nodig tussen sets?|
musclepermonth|B|spiergroei,resultaat|results,buildmuscle,notgrowing|Hoe lang duurt het voordat ik spieren zie?|
results|B|resultaat,geduld|measure3,musclepermonth,consistent||
notgrowing|G|spiergroei,stilstand|plateau,eatmuscle,sleeptrain|Waarom groeien mijn spieren niet?|
bigarms|B|armen,biceps,triceps|gripforearm,addweight,setsweek|Hoe train ik mijn armen?;Hoe krijg ik sterkere armen?;Hoe train ik mijn armen thuis?|
bigchest|B|borst,bench press|howbench,bigarms,bigshoulders|Hoe krijg ik grotere borstspieren?;Hoe bouw ik een sterke borst op?;Hoe train ik mijn borst thuis?|
bigshoulders|B|schouders|bigback,bigchest,setsweek|Hoe bouw ik brede schouders op?;Hoe ontwikkel ik bredere schouders?|
bigback|B|rug,v-vorm|lowerback,bigshoulders,posturefix|Hoe train ik mijn rug voor een V-vorm?;Hoe krijg ik een sterkere rug?|
biglegs|B|benen|howsquat,bigglutes,calves|Hoe krijg ik grotere benen?;Hoe krijg ik sterkere benen?;Hoe train ik mijn benen als vrouw?;Hoe train ik mijn benen thuis?|
bigglutes|B|billen,glutes|biglegs,howdeadlift,musclefreq|Welke oefeningen zijn goed voor de billen?;Hoe train ik mijn glutes?;Hoe vaak moet ik mijn billen trainen?|
calves|B|kuiten|biglegs,strongknees,plyo|Hoe train ik mijn kuiten?|
gripforearm|G|grip,onderarmen|bigarms,howdeadlift,bigback|Hoe verbeter ik mijn gripkracht?;Hoe train ik mijn onderarmen?|
necktrain|G|nek,veiligheid|posturefix,lowerback,prevent|Hoe train ik mijn nek veilig?|
addweight|B|progressie,gewicht|||
plateau|G|stilstand|||
# Beginnen met fitness
beginner|B|beginner,start|firstgym,fullbodyplan,daysweek|Hoe begin ik met fitness?;Welke oefeningen zijn het beste voor beginners?|
firstgym|B|beginner,toestellen|machines3,gymfear,gymbag|Wat moet ik doen tijdens mijn eerste fitnessbezoek?;Hoe gebruik ik fitnessapparaten?|
daysweek|B|frequentie,beginner|restdays,shortworkout,fullbodyplan|Hoeveel dagen per week moet ik sporten?;Is drie keer per week trainen voldoende?;Hoeveel keer per week moet ik thuis trainen?|
shortworkout|B|duur,tijd|busy,daysweek,homeplan|Hoe lang moet een training duren?|
trainwell|G|techniek,schema|measure3,changeplan,setsweek|Hoe weet ik of ik goed train?;Analyseer mijn huidige trainingsschema.|
gymfear|B|onzekerheid,motivatie|firstgym,homeplan,gymbag|Hoe overwin ik onzekerheid in de fitness?|
needcoach|B|coach|trainwell,makeschedule,beginner||
gymbag|B|gym,regels|||
# Voeding
healthyfood|B|gezond eten|eatmuscle,eatlose,mealprep|Is brood gezond?;Hoe maak ik een gezond voedingsschema?;Hoe creëer ik een gezonde balans tussen voeding en beweging?|
eatmuscle|B|spieropbouw,voeding|proteinneed,proteinfoods,buildmuscle|Wat moet ik eten om spieren op te bouwen?;Maak een voedingsschema voor spieropbouw.|
eatlose|B|afvallen,voeding|deficit,healthyfood,mealprep|Wat moet ik eten om af te vallen?;Maak een voedingsschema voor vetverlies.;Pas mijn voedingsschema aan mijn doel aan.|
proteinneed|B|eiwit|proteinfoods,proteinwhen,vegan|Hoeveel eiwitten heb ik nodig?;Bereken hoeveel eiwitten ik dagelijks nodig heb.|
proteinfoods|B|eiwit,voedingsmiddelen|proteinneed,mealsday,vegan|Welke voedingsmiddelen bevatten veel eiwitten?|
proteinwhen|G|eiwit,whey,caseïne|proteinpowder,aftertraining,proteinneed|Wanneer moet ik eiwitten innemen?;Wat is whey protein?;Wat is het verschil tussen whey en caseïne?|
mealcount|B|calorieën,macro's|macros,foodgoal,healthyfood|Hoeveel calorieën bevat mijn maaltijd?;Bereken de calorieën en macro's van mijn maaltijd.|
macros|B|eiwit,vet,koolhydraten|carbsbad,proteinneed,healthyfood|Zijn vetten noodzakelijk?;Wat is het verschil tussen eiwitten, vetten en koolhydraten?|
carbsbad|B|koolhydraten|macros,beforetraining,sugar|Zijn koolhydraten slecht?|
breakfast|B|ontbijt|proteinfoods,healthyfood,mealsday|Wat is een gezond ontbijt?|
mealsday|B|maaltijden,snacks|proteinneed,healthyfood,mealprep|Hoeveel maaltijden moet ik per dag eten?;Wat zijn gezonde snacks?|
beforetraining|B|voeding,training|aftertraining,coffee,drinkday|Wat moet ik eten voordat ik ga sporten?;Wat eet ik het beste voor een training?|
aftertraining|B|voeding,herstel|proteinwhen,hungry,recoverfast|Wat eet ik het beste na een training?|
drinkday|B|water,drinken|electrolytes,heat,water|Hoeveel water moet ik per dag drinken?;Hoeveel water moet ik drinken tijdens het sporten?|
eggs|B|eieren,eiwit|proteinfoods,healthyfood,breakfast|Zijn eieren gezond?|
sugar|B|suiker|healthyfood,lightdrinks,mealsday|Hoeveel suiker mag ik per dag eten?|
mealprep|B|meal prep,budget,boodschappen|healthyfood,proteinfoods,mealsday|Wat is meal prepping?;Hoe eet ik gezond met een beperkt budget?;Maak een boodschappenlijst voor mijn fitnessvoeding.|
hungry|B|honger,voeding|aftertraining,mealsday,healthyfood|Waarom heb ik honger na het sporten?|
vegan|B|vegetarisch,eiwit|proteinfoods,proteinneed,supplements||
binge|B|eetbuien,hulp|stress,mental,sleepbetter|Hoe voorkom ik eetbuien?|
water|B|water,app|||
lightdrinks|B|frisdrank,energiedrank|||
# Cardio en conditie
stamina|B|conditie,uithouding|cardiooften,hiitgood,hrzones|Hoe verbeter ik mijn conditie?;Hoe verbeter ik mijn uithoudingsvermogen?;Hoe train ik mijn uithoudingsvermogen?;Hoe train ik mijn hart en longen?|
cardiooften|B|cardio,duur|stamina,combine,startrun|Hoe vaak moet ik cardio doen?;Hoe lang moet ik hardlopen?|
bikeorrun|B|fietsen,lopen,zwemmen|stamina,startrun,swimbetter|Wat is beter: fietsen of lopen?;Is zwemmen goed voor mijn lichaam?|
hiitgood|G|hiit,intervallen|intervals,stamina,combine|Wat is HIIT-training?|
hrzones|G|hartslag,zones|stamina,threshold,restinghr|Wat is zone 2 cardio?;Wat is hartslagzone 1 tot 5?|Hoe bereken ik mijn maximale hartslag?
combine|G|cardio,krachttraining,planning|cardiofirst,twiceaday,busy|Hoe combineer ik cardio met krachttraining?;Hoe combineer ik krachttraining en cardio?;Maak een weekplanning met fitness en cardio.|
cardiofirst|B|cardio,volgorde|combine,warmup,fatlosstraining|Moet ik eerst cardio of krachttraining doen?|
burntable|B|calorieën,sport|burnmore,bmrwhat,walking||Hoeveel calorieën verbrand ik tijdens het lopen?;Hoeveel calorieën verbrand ik tijdens krachttraining?;Hoeveel calorieën verbrand ik met 10.000 stappen?;Hoeveel calorieën verbrand ik met fietsen?;Hoeveel calorieën verbrand ik tijdens zwemmen?
swimbetter|B|zwemmen,techniek|||
# Lopen en duursport
startrun|B|lopen,5 km,beginner|runbreath,runshoes,runoften|Hoe begin ik met joggen?;Hoe train ik voor mijn eerste 5 kilometer?;Wat is een goede hardloopsnelheid voor beginners?|
raceprep|G|10 km,halve marathon,marathon|longrun,taperrace,pacing|Hoe bereid ik me voor op een 10 kilometer?;Hoe train ik voor een halve marathon?;Hoe train ik voor een marathon?|
runfaster|G|lopen,snelheid|intervals,threshold,cadence|Hoe word ik sneller met hardlopen?|
runoften|B|lopen,frequentie|startrun,prevent,restdays|Is dagelijks hardlopen gezond?|
intervals|G|intervallen,lopen|hiitgood,runfaster,threshold|Wat is intervaltraining?|
runbreath|B|ademhaling,lopen|startrun,stamina,hrzones|Hoe voorkom ik dat ik snel buiten adem raak?|
runshoes|B|schoenen,lopen|startrun,chafing,treadmill|Welke schoenen zijn geschikt voor hardlopen?|
longrun|G|duurloop,voeding|beforetraining,electrolytes,raceprep|Wat moet ik eten voor een lange duurloop?|
marathonrest|G|herstel,marathon|recoverfast,raceprep,runoften|Hoe herstel ik na een marathon?|
cadence|G|pasfrequentie,lopen|||
pacing|G|wedstrijd,lopen|||
taperrace|G|wedstrijd,taper|||
threshold|G|drempel,lactaat|||
treadmill|B|loopband|||
heat|B|warmte,drinken|||
# Buik en core
coretrain|B|core,buikspieren|bellyfat,planklong,lowerback|Hoe vaak moet ik mijn buikspieren trainen?;Welke oefeningen zijn het beste voor mijn buik?;Hoe train ik mijn onderste buikspieren?;Hoe versterk ik mijn core?;Zijn crunches effectief?;Hoe train ik mijn buik thuis?;Hoe ontwikkel ik een sterke core?|
planklong|B|plank,core|howplank,coretrain,lowerback|Hoe lang moet ik planken?|
lowerback|G|onderrug,rugklachten|coretrain,posturefix,deadliftback|Welke oefeningen helpen tegen rugklachten?;Hoe versterk ik mijn onderrug?|
# Trainingsschema's
makeschedule|B|schema|fullbodyplan,splitplans,overload|Hoe maak ik een trainingsschema?;Hoe pas ik mijn schema aan als beginner?|
makeprogram|B|schema,generator|makeschedule,chooseprogram,goodgoal|Maak een trainingsschema op basis van mijn leeftijd en gewicht.;Maak een trainingsschema voor drie dagen per week.;Maak een trainingsschema voor vijf dagen per week.;Maak een beginnersschema voor de fitness.;Maak een schema om sterker te worden.;Maak een schema om conditie op te bouwen.;Maak een persoonlijk fitnessplan voor de komende 12 weken.|
fullbodyplan|B|full body,schema|splitfull,splitplans,makeschedule|Wat is een goed full-body trainingsschema?|
splitplans|G|push pull legs,upper lower|splitfull,fullbodyplan,restdays|Wat is een push-pull-legs schema?;Wat is een upper-lower schema?;Hoe maak ik een schema voor vier dagen?;Hoe train ik vijf dagen per week?|
splitfull|G|split,spiergroepen|splitplans,fullbodyplan,musclefreq|Hoe verdeel ik mijn spiergroepen over de week?|
changeplan|G|schema,verandering|plateau,periodise,trainwell|Wanneer moet ik mijn trainingsschema veranderen?|
busy|B|tijd,efficiënt|shortworkout,homeplan,consistent|Hoe train ik efficiënt als ik weinig tijd heb?;Hoe blijf ik sporten tijdens drukke periodes?;Hoe combineer ik werk en fitness?|
chooseprogram|B|programma|||
twiceaday|G|planning|||
# Thuis trainen
homeplan|B|thuis,lichaamsgewicht|homegear,hometrain,makeschedule|Wat is een goed schema voor thuis?;Hoe maak ik een trainingsschema zonder fitnessapparaten?;Hoe kan ik thuis fit worden?;Welke oefeningen kan ik thuis doen zonder materiaal?;Hoe train ik mijn hele lichaam thuis?;Wat is een goede workout voor kleine ruimtes?|Hoe maak ik een thuisworkout van 20 minuten?;Maak een thuisworkout van 30 minuten.
hometrain|B|thuis,spieropbouw|homeplan,homegear,calisthenics|Kan ik thuis spieren opbouwen?;Kan ik thuis spieren opbouwen?|
homegear|B|materiaal,weerstandsbanden|dumbbellplan,homeplan,hometrain|Welke fitnessapparatuur heb ik thuis nodig?;Zijn weerstandsbanden effectief?|
dumbbellplan|B|dumbbells|homegear,fullbodyplan,freeormachine|Hoe train ik met dumbbells?|
calisthenics|G|calisthenics,lichaamsgewicht|firstpullup,homeplan,firstpushup|Wat is beter: krachttraining of calisthenics?|
firstpullup|G|pull-up|||
firstpushup|B|push-up|||
# Herstel en slaap
sleeptrain|B|slaap,herstel|sleepbetter,recoverfast,nap|Hoeveel uur moet ik slapen voor spiergroei?;Hoe beïnvloedt slaap mijn spiergroei?|
sleepbetter|B|slaap|sleeptrain,stress,coffee|Kan ik sporten voor het slapengaan?;Hoe verbeter ik mijn slaapkwaliteit?|
recoverysigns|G|herstel,overtraining|restdays,deload,sleeptrain|Hoe lang moeten mijn spieren herstellen?;Hoe voorkom ik overtraining?;Hoeveel rust moet ik nemen tussen trainingen?;Wat zijn tekenen van overtraining?|
recoverfast|B|herstel|sleeptrain,aftertraining,coldbath|Hoe verbeter ik mijn herstel?;Hoe herstel ik sneller na een zware training?|
restdays|B|rustdag|recoverysigns,daysweek,walking|Hoeveel rustdagen moet ik nemen?;Is een rustdag belangrijk?;Kan ik elke dag sporten?|
whatsore|B|spierpijn|soreness,nosoreness,sorenessorinjury|Wat is spierpijn?;Waarom heb ik spierpijn na twee dagen?|
soreness|B|spierpijn,training|whatsore,sorenessorinjury,recoverfast|Mag ik trainen met spierpijn?|
tiredafter|B|moe,energie|sleeptrain,recoverysigns,healthyfood|Waarom ben ik zo moe na het sporten?;Hoe verbeter ik mijn dagelijkse energie?|
stretchwhen|B|stretchen|mobility,cooldown,warmup|Is stretchen na het sporten noodzakelijk?|
deload|G|deload,herstel|periodise,recoverysigns,changeplan|Wat is een deloadweek?|
sauna|B|sauna,herstel|coldbath,recoverfast,drinkday|Is sauna goed voor herstel?|
coldbath|B|koud water,herstel|sauna,recoverfast,whatsore|Is koud douchen goed na het sporten?|
losestrength|G|kracht,vermoeidheid|restlong,beforetraining,liftorder|Waarom verlies ik kracht tijdens een training?|
nap|B|slaap|||
nosoreness|B|spierpijn|||
# Supplementen
supplements|B|supplementen,bcaa,vitamines|creatine,proteinpowder,vitamind|Heb ik BCAA's nodig?;Zijn multivitaminen nuttig?;Welke supplementen helpen bij spieropbouw?;Kan ik spieren opbouwen zonder supplementen?|
creatine|B|creatine|supplements,proteinpowder,scaleup|Wat is creatine?;Is creatine veilig?;Hoeveel creatine moet ik nemen?;Kan ik creatine combineren met eiwitpoeder?|
proteinpowder|B|eiwitpoeder|proteinneed,proteinwhen,proteinfoods|Heb ik eiwitshakes nodig?|
coffee|B|cafeïne,pre-workout|beforetraining,sleepbetter,supplements|Wat zijn pre-workout supplementen?;Werkt cafeïne voor sportprestaties?|
electrolytes|G|elektrolyten,drinken|drinkday,heat,longrun|Wat zijn elektrolyten?|
vitamind|B|vitamines,omega 3|||
# Sportprestaties
jumphigh|G|explosiviteit,sprongkracht|plyo,sprint,biglegs|Hoe verbeter ik mijn explosiviteit?;Hoe verbeter ik mijn sprongkracht?|
sprint|G|snelheid,sprinten|jumphigh,agility,runfaster|Hoe verhoog ik mijn snelheid?|
balance|B|balans|strongknees,agility,older|Hoe verbeter ik mijn balans?|
mobility|B|mobiliteit,lenigheid|stretchwhen,warmup,posturefix|Hoe word ik flexibeler?;Hoe verbeter ik mijn mobiliteit?;Hoe verbeter ik mijn mobiliteit van de heupen?|
agility|G|wendbaarheid,reactie|sprint,balance,athletic|Hoe verbeter ik mijn reactievermogen?;Hoe train ik mijn wendbaarheid?|
athletic|G|atletisch,prestaties,voetbal|jumphigh,sprint,combine|Hoe word ik beter in voetbal?;Hoe verbeter ik mijn prestaties tijdens het sporten?;Hoe word ik atletischer?;Hoe train ik voor een atletisch lichaam?|
strongknees|G|knieën|biglegs,balance,clicking|Hoe krijg ik sterkere knieën?|
posturefix|B|houding|sitting,bigback,mobility|Hoe verbeter ik mijn houding?;Hoe verbeter ik mijn lichaamshouding?|
plyo|G|plyometrie,sprongen|||
older|B|ouder worden,kracht|||
# Vrouwen en fitness
womentrain|B|vrouwen,spieropbouw|womenbulky,buildmuscle,bigglutes|Hoe kunnen vrouwen spieren opbouwen?|
womenbulky|B|vrouwen,krachttraining|womentrain,results,biglegs|Word ik als vrouw te gespierd door krachttraining?|
period|B|menstruatie|cycletrain,cramps,tiredafter|Is krachttraining goed tijdens de menstruatie?|
cycletrain|G|cyclus,hormonen|period,menopause,womentrain|Hoe pas ik mijn training aan tijdens mijn cyclus?;Hoe combineer ik fitness met hormonale veranderingen?|
pregnantfit|B|zwangerschap,medisch|postpartum,medical,walking|Hoe blijf ik fit tijdens de zwangerschap?|
postpartum|B|zwangerschap,bekkenbodem,medisch|pregnantfit,comeback,coretrain|Wanneer kan ik na een zwangerschap opnieuw sporten?|
menopause|G|menopauze,botten|womentrain,sleepbetter,cycletrain||
# Blessures en veiligheid
prevent|B|blessurepreventie|warmup,recoverysigns,overuse|Hoe voorkom ik blessures?;Hoe voorkom ik sportblessures?;Hoe voorkom ik blessures tijdens het lopen?|
painalone|B|pijn,medisch|sorenessorinjury,backafterinjury,overuse|Wat moet ik doen bij kniepijn tijdens het sporten?;Wat moet ik doen bij schouderpijn?|
overuse|G|overbelasting,medisch|prevent,backafterinjury,sorenessorinjury|Hoe herken ik een overbelasting?|
sorenessorinjury|B|spierpijn,blessure,medisch|whatsore,backafterinjury,overuse|Wanneer moet ik stoppen met trainen?;Wat is het verschil tussen spierpijn en een blessure?;Wanneer moet ik medische hulp zoeken bij sportklachten?|
backafterinjury|G|herstel,blessure,medisch|comeback,prevent,sorenessorinjury|Hoe ga ik veilig opnieuw sporten na een blessure?|
warmup|B|opwarming|cooldown,stretchwhen,mobility|Hoe warm ik goed op?|
cooldown|B|cooling-down|warmup,stretchwhen,recoverfast|Hoe belangrijk is cooling-down?|
sickcold|B|ziek,medisch|comeback,restdays,recoverysigns|Mag ik sporten als ik verkouden ben?|
deadliftback|B|deadlift,rug|||
clicking|B|gewrichten|||
wrists|B|polsen|||
cramps|B|kramp|||
chafing|B|blaren,lopen|||
comeback|B|herstarten|||
medical|B|medisch,zwangerschap,ziekte|||
# Motivatie en gewoontes
motivation|B|motivatie|consistent,goodgoal,buddies|Hoe blijf ik gemotiveerd?;Hoe blijf ik gemotiveerd om te sporten?;Hoe voorkom ik dat ik fitness opgeef?;Hoe ga ik om met weinig motivatie?;Geef mij dagelijkse fitnessmotivatie.|
consistent|B|gewoonte,discipline|motivation,busy,goodgoal|Hoe bouw ik sportdiscipline op?;Hoe maak ik van sporten een gewoonte?;Hoe blijf ik consistent?;Hoe bouw ik discipline op?;Hoe maak ik gezonde gewoontes?|
goodgoal|B|doelen|measure3,makeprogram,consistent|Hoe stel ik realistische fitnessdoelen?|
stress|B|stress,ontspanning|mental,sleepbetter,walking|Hoe verminder ik stress?|
mental|B|mentale gezondheid,medisch|stress,walking,sleepbetter|Is sporten goed voor mijn mentale gezondheid?|
sitting|B|zitten,gezondheid|walking,posturefix,dailysteps|Hoe blijf ik gezond als ik veel zit?;Hoe voorkom ik een zittende levensstijl?|
buddies|B|samen trainen|||
# Meten en kennis
measure3|B|vooruitgang,meten|results,trainwell,weighoften|Hoe meet ik mijn vooruitgang?;Hoe meet ik mijn spiergroei?;Hoe weet ik of ik vooruitgang boek?;Help mij mijn fitnessdoelen bij te houden.;Help mij mijn trainingsprogressie analyseren.|
bmiwhat|B|bmi,gewicht|bodyfat,weightvsfat,weighoften|Wat is BMI?;Hoe bereken ik mijn BMI?;Wat is mijn ideale gewicht?|
bodyfat|G|vetpercentage|bmiwhat,weightvsfat,measure3|Wat is lichaamsvetpercentage?;Hoe meet ik mijn lichaamsvet?|
weightvsfat|B|gewicht,vet,spiermassa|recomp,bodyfat,scaleup|Hoe verbeter ik mijn lichaamssamenstelling?;Wat is het verschil tussen gewicht verliezen en vet verliezen?;Wat is spiermassa?|
bmrwhat|G|caloriebehoefte,bmr|deficit,metabolism,foodgoal|Hoe bereken ik mijn caloriebehoefte?;Wat is mijn basaal metabolisme?;Wat is mijn dagelijkse caloriebehoefte?;Bereken mijn dagelijkse caloriebehoefte.|
metabolism|B|stofwisseling|bmrwhat,bodytype,burnmore|Wat betekent metabolisme?|
weighoften|B|wegen,gewicht|scaleup,weightvsfat,measure3|Hoe vaak moet ik mijn gewicht meten?|
restinghr|G|hartslag|||
bodytype|B|lichaamstype|||
# Techniek en gevorderd
howsquat|B|squat,techniek|squatdepth,highlowbar,biglegs||Hoe voer ik een squat correct uit?
howbench|B|bench press,techniek|bigchest,wrists,breathlift||Hoe voer ik een bench press correct uit?
howdeadlift|B|deadlift,techniek|deadliftback,sumo,squatvsdeadlift||Hoe voer ik een deadlift correct uit?
howplank|B|plank,techniek|planklong,coretrain,lowerback||Hoe voer ik een plank correct uit?
squatvsdeadlift|B|squat,deadlift|howsquat,howdeadlift,compound||Wat is het verschil tussen deadlift en squat?
machines3|B|toestellen,techniek|firstgym,freeormachine,treadmill|Hoe gebruik ik een loopband?;Hoe gebruik ik een roeimachine?|Hoe gebruik ik een leg press?
rpe|G|rpe,inspanning|autoreg,failure,addweight|Wat is RPE?|
autoreg|G|autoregulatie,rir|rpe,failure,periodise|Wat is RIR?;Wat is autoregulatie in krachttraining?|
onerm|G|1rm,kracht|repsgoal,rpe,addweight|Hoe bereken ik mijn 1RM?|
periodise|G|periodisering|deload,changeplan,overload|Wat is periodisering?|
compound|B|compound,isolatie|liftorder,fullbodyplan,freeormachine|Wat is een compound oefening?;Wat is een isolatieoefening?|
tut|G|tempo,time under tension|mindmuscle,repsgoal,rangeofmotion|Wat is time under tension?|
mindmuscle|G|mind-muscle|tut,bigglutes,bigback|Hoe verbeter ik mijn mind-muscle connection?|
breathlift|B|ademhaling,techniek|||
freeormachine|B|toestellen,gewichten|||
liftorder|G|volgorde|||
squatdepth|B|squat,diepte|||
highlowbar|G|squat,techniek|||
sumo|G|deadlift,techniek|||
rangeofmotion|G|beweging|||
`;
/** The numbers of the questions, in order of adding. Never change the order, only add: links and counts use them. */
export const FAQ_IDS = 'losespeed deficit foodgoal notlosing keepweight dietnosport fatlosstraining bellyfat burnmore walking dailysteps fasting keepmuscle recomp scaleup buildmuscle musclefreq setsweek repsgoal overload failure restlong musclepermonth results notgrowing bigarms bigchest bigshoulders bigback biglegs bigglutes calves gripforearm necktrain addweight plateau beginner firstgym daysweek shortworkout trainwell gymfear needcoach gymbag healthyfood eatmuscle eatlose proteinneed proteinfoods proteinwhen mealcount macros carbsbad breakfast mealsday beforetraining aftertraining drinkday eggs sugar mealprep hungry vegan binge water lightdrinks stamina cardiooften bikeorrun hiitgood hrzones combine cardiofirst burntable swimbetter startrun raceprep runfaster runoften intervals runbreath runshoes longrun marathonrest cadence pacing taperrace threshold treadmill heat coretrain planklong lowerback makeschedule makeprogram fullbodyplan splitplans splitfull changeplan busy chooseprogram twiceaday homeplan hometrain homegear dumbbellplan calisthenics firstpullup firstpushup sleeptrain sleepbetter recoverysigns recoverfast restdays whatsore soreness tiredafter stretchwhen deload sauna coldbath losestrength nap nosoreness supplements creatine proteinpowder coffee electrolytes vitamind jumphigh sprint balance mobility agility athletic strongknees posturefix plyo older womentrain womenbulky period cycletrain pregnantfit postpartum menopause prevent painalone overuse sorenessorinjury backafterinjury warmup cooldown sickcold deadliftback clicking wrists cramps chafing comeback medical motivation consistent goodgoal stress mental sitting buddies measure3 bmiwhat bodyfat weightvsfat bmrwhat metabolism weighoften restinghr bodytype howsquat howbench howdeadlift howplank squatvsdeadlift machines3 rpe autoreg onerm periodise compound tut mindmuscle breathlift freeormachine liftorder squatdepth highlowbar sumo rangeofmotion'.split(' ');
