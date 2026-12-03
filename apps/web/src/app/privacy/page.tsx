import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { PRIVACY_UPDATED } from '@/lib/privacy';

export const metadata: Metadata = { title: 'Privacyverklaring', description: 'Welke gegevens Trainbord bewaart, waarom, hoe lang, en wat je rechten zijn.' };

const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="mt-12 scroll-mt-20 text-[28px]">{children}</h2>;

export default function PrivacyPage() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/85 backdrop-blur">
        <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8" aria-label="Main">
          <Link href="/" aria-label="Trainbord home"><Logo size={30} /></Link>
          <Link href="/app" className="btn btn-quiet">Naar de app</Link>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-[760px] px-5 py-10 leading-relaxed sm:px-8 lg:py-14 [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="text-[clamp(40px,6vw,64px)]">Privacyverklaring</h1>
        <p className="text-muted">Laatst bijgewerkt op {PRIVACY_UPDATED}.</p>

        <section aria-labelledby="kort" className="mt-8 rounded-lg bg-ink p-6 text-ground [&_p]:mt-2">
          <h2 id="kort" className="text-2xl">In het kort</h2>
          <ul className="list-disc pl-6">
            <li>Trainbord helpt coaches en sporters met trainen, herstel en voeding. We bewaren alleen wat daarvoor nodig is.</li>
            <li>Je gegevens staan in een database in Frankfurt (Duitsland, EU). Je coach ziet alleen de gegevens van zijn eigen sporters.</li>
            <li>Hoe je slaapt, hoe je je voelt, wat je eet en je lichaamsmetingen zijn gezondheidsgegevens. Die bewaren we alleen met je uitdrukkelijke toestemming.</li>
            <li>Geen advertenties, geen tracking, geen cookies. We verkopen niets door.</li>
            <li>Je kan al je gegevens downloaden en je account met alles erin zelf verwijderen, via Settings.</li>
          </ul>
        </section>

        <H id="wie">1. Wie is verantwoordelijk</H>
        <p>Trainbord is een project van Tommy De Coessemaeker (Gent, België). Hij is de verwerkingsverantwoordelijke in de zin van de Algemene Verordening Gegevensbescherming (AVG/GDPR).</p>
        <p>Contact over privacy: <a className="underline" href="mailto:decoessemaekertommy@gmail.com">decoessemaekertommy@gmail.com</a>.</p>

        <H id="rollen">2. Coaches en sporters</H>
        <p>Er zijn twee soorten accounts. Een <b>coach</b> maakt programma&apos;s, plant sessies en publiceert groepslessen. Een <b>sporter</b> traint, logt zijn trainingen en kan zich koppelen aan een coach via een uitnodiging.</p>
        <p>Zodra je gekoppeld bent, ziet je coach je trainingen, check-ins, herstel, voeding en metingen, zodat hij je kan begeleiden. Een coach ziet nooit gegevens van sporters die niet aan hem gekoppeld zijn. Je kan de koppeling laten stopzetten; vanaf dan ziet die coach je nieuwe gegevens niet meer.</p>

        <H id="welke">3. Welke gegevens</H>
        <ul>
          <li><b>Account:</b> naam, e-mailadres, wachtwoord (alleen versleuteld opgeslagen, wij kunnen het niet lezen), en technische gegevens zoals het IP-adres bij het inloggen.</li>
          <li><b>Profiel:</b> geboortedatum, lengte en geslacht als je die invult (voor je calorie- en krachtberekeningen), je sport, doelen, beschikbare dagen en materiaal.</li>
          <li><b>Training:</b> geplande en gelogde sessies, oefeningen, gewichten, herhalingen, tijden en afstanden, RPE, notities, records, programma&apos;s en geboekte groepslessen.</li>
          <li><b>Gezondheidsgegevens</b> (bijzondere persoonsgegevens): je dagelijkse herstelcheck (slaap, energie, spierpijn, stress), je wekelijkse check-in, je voedingsdagboek en doelen, water, lichaamsgewicht en andere metingen, en klachten die je meldt.</li>
          <li><b>Horloge en telefoon</b> (alleen in de Trainbord-app, en alleen als je zelf koppelt): uit Apple Health of Health Connect lezen we je slaapduur, rusthartslag, hartslagvariabiliteit (HRV), stappen, actieve calorieën en trainingen (sport, tijdstip, duur, afstand, calorieën en hartslag). Trainbord leest alleen en schrijft niets terug naar je telefoon. Dit zijn ook gezondheidsgegevens; je coach ziet ze naast je check-ins. Ontkoppel je in Settings, dan verwijderen we ze.</li>
          <li><b>Berichten</b> tussen jou en je coach.</li>
          <li><b>Meldingen:</b> als je herinneringen aanzet, het adres dat je browser daarvoor geeft (een pushabonnement), en je tijdzone.</li>
        </ul>
        <p>We vragen geen rijksregisternummer, betaalgegevens of je locatie, en we maken geen profielen voor reclame.</p>

        <H id="waarom">4. Waarom en op welke basis</H>
        <ul>
          <li><b>De app laten werken</b> (inloggen, je gegevens op elk toestel, planning, programma&apos;s, groepslessen boeken, mails voor bevestiging en wachtwoord): nodig om de dienst te leveren die je vraagt (art. 6.1.b AVG).</li>
          <li><b>Gezondheidsgegevens</b> bewaren en met je coach delen: alleen met je <b>uitdrukkelijke toestemming</b> (art. 9.2.a AVG). We vragen die apart, de eerste keer dat je de app opent, en bewaren wanneer je ze gaf. Je kan ze altijd intrekken door je account te verwijderen; tot dan blijft wat je eerder gaf rechtmatig verwerkt.</li>
          <li><b>Herinneringen</b> sturen: alleen als je ze zelf aanzet (toestemming, art. 6.1.a AVG). Uitzetten kan altijd in Settings.</li>
          <li><b>Beveiliging en misbruik tegengaan</b> (logbestanden, IP-adres bij het inloggen): ons gerechtvaardigd belang om de app veilig te houden (art. 6.1.f AVG).</li>
        </ul>
        <p>De adviezen in de app (zoals je herstelscore, hartslagzones en caloriedoelen) zijn algemene trainingsrichtlijnen, geen medisch advies, en er worden geen automatische beslissingen over je genomen.</p>

        <H id="verwerkers">5. Wie de gegevens verwerkt</H>
        <ul>
          <li><b>Supabase</b>: database, inloggen, het ophalen van nieuws en het versturen van mails en herinneringen. De database staat in Frankfurt (EU). Supabase is onze verwerker, met een verwerkersovereenkomst; voor ondersteunende diensten kan het subverwerkers buiten de EU inschakelen, met de door de EU goedgekeurde standaardcontractbepalingen.</li>
          <li><b>GitHub Pages</b> (GitHub, Inc., Verenigde Staten): hosting van de website zelf. GitHub ziet technische gegevens zoals je IP-adres, maar geen account- of trainingsgegevens.</li>
          <li><b>Pushdiensten</b> van je browser of toestel (Google, Apple of Mozilla), alleen als je herinneringen aanzet. De inhoud van een melding is versleuteld: de pushdienst kan ze niet lezen.</li>
          <li><b>Nieuws:</b> de foto&apos;s bij nieuwsberichten worden rechtstreeks van de nieuwssite geladen. Die site ziet dan je IP-adres, zoals bij elk bezoek aan een website. Klik je op een bericht, dan ga je naar de site van de bron en geldt hun privacybeleid.</li>
          <li><b>Voedingsdatabanken</b> (Open Food Facts, USDA): als je een product opzoekt of scant, vraagt onze server de voedingswaarden op. Er gaan geen persoonsgegevens mee.</li>
        </ul>
        <p>We geven gegevens nooit door aan andere partijen, tenzij de wet ons daartoe verplicht.</p>

        <H id="bewaren">6. Hoe lang we bewaren</H>
        <ul>
          <li>Je gegevens blijven bewaard zolang je account bestaat. Verwijder je je account, dan worden het account en alle bijhorende gegevens meteen definitief verwijderd.</li>
          <li>Nieuwsberichten (alleen titel, inleiding en link) blijven 90 dagen staan.</li>
          <li>Technische logbestanden van onze dienstverleners worden na een beperkte periode automatisch gewist.</li>
          <li>Een account dat langer dan 2 jaar niet gebruikt werd, mogen we na een waarschuwing per mail verwijderen.</li>
        </ul>

        <H id="beveiliging">7. Beveiliging</H>
        <ul>
          <li>Alle verkeer loopt over een versleutelde verbinding (HTTPS). Wachtwoorden worden alleen versleuteld (gehasht) opgeslagen.</li>
          <li>De database controleert bij elke vraag wie wat mag zien (row level security): een sporter ziet alleen zijn eigen gegevens, een coach alleen die van zijn eigen sporters.</li>
          <li>Gebeurt er toch een datalek met risico voor jou, dan melden we dat binnen de wettelijke termijnen aan de Gegevensbeschermingsautoriteit en, waar nodig, aan jou.</li>
        </ul>

        <H id="toestel">8. Opslag op je toestel</H>
        <p>Trainbord gebruikt <b>geen cookies</b>. De app bewaart wel een paar dingen in de opslag van je browser, alleen om te werken: je inlogsessie, je instellingen en, als je herinneringen aanzet, het pushabonnement.</p>

        <H id="rechten">9. Je rechten</H>
        <p>Je hebt het recht om je gegevens in te zien, te verbeteren, te laten verwijderen, de verwerking te beperken, bezwaar te maken en je gegevens mee te nemen. In de app kan je:</p>
        <ul>
          <li>al je gegevens <b>downloaden</b> als bestand (Settings → Your data);</li>
          <li>je profiel en logs zelf <b>aanpassen</b>;</li>
          <li>je account met alles erin <b>verwijderen</b> (Settings → Your data).</li>
        </ul>
        <p>Voor al het andere, of als iets niet lukt: mail naar <a className="underline" href="mailto:decoessemaekertommy@gmail.com">decoessemaekertommy@gmail.com</a>. We antwoorden binnen een maand.</p>

        <H id="minderjarigen">10. Minderjarigen</H>
        <p>Ben je jonger dan 16, dan heb je de toestemming van een ouder of voogd nodig om Trainbord te gebruiken.</p>

        <H id="klacht">11. Klacht indienen</H>
        <p>Ben je niet tevreden over hoe we met je gegevens omgaan, dan kan je een klacht indienen bij de Gegevensbeschermingsautoriteit (<a className="underline" href="https://www.gegevensbeschermingsautoriteit.be">gegevensbeschermingsautoriteit.be</a>), Drukpersstraat 35, 1000 Brussel.</p>

        <H id="wijzigingen">12. Wijzigingen</H>
        <p>Passen we deze verklaring op een belangrijke manier aan, dan vragen we je bij je volgende bezoek aan de app opnieuw om akkoord te gaan.</p>
      </main>
    </>
  );
}
