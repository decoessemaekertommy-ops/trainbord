# Trainbord-app (iPhone en Android)

De Trainbord-website in een echte app, met toegang tot **Apple Health** (iPhone) en **Health Connect** (Android).
De app laadt de live site (`https://trainbord.github.io/app/`): elke verbetering aan de website staat meteen in de app,
zonder opnieuw te bouwen. Alleen wijzigingen in deze map (rechten, icoon, plugins) vragen een nieuwe build.

Wat de app leest (alleen lezen, nooit schrijven): slaap, rusthartslag, HRV, stappen, actieve kcal en trainingen.
Dat gebeurt bij het openen van de app (hoogstens om de 15 minuten) en via **Settings → Watch & health → Sync now**.

## Eén keer klaarzetten op je Mac

1. **Xcode** installeren uit de App Store (groot, reken op een uur). Open het één keer en laat het de
   iOS-onderdelen installeren.
2. **Node.js 24 of nieuwer**: typ in Terminal `node -v`. Lager dan 24? Installeer de LTS-versie van nodejs.org.
3. In Terminal, in deze map:
   ```bash
   npm install
   npx cap sync
   ```
   `npx cap sync` is nodig na elke `npm install`: het koppelt de Health-plugin aan dezelfde Capacitor als de app.
   Sla je het over, dan geeft Xcode *Missing package product 'CapApp-SPM'*.

## Op je iPhone zetten (gratis Apple ID)

1. `npx cap sync ios && npx cap open ios`: Xcode opent het project.
2. Links het blauwe **App**-project, dan target **App** → tabblad **Signing & Capabilities**.
3. **Team** → *Add an Account…* → log in met je Apple ID → kies **(Personal Team)**.
4. Geeft Xcode een fout over de **Bundle Identifier**, verander `be.trainbord.app` in iets unieks,
   bv. `be.trainbord.tommy`.
5. Onder Signing moet **HealthKit** staan. Staat het er niet: **+ Capability** → **HealthKit**.
   - Zegt Xcode dat je *Personal Team* HealthKit niet ondersteunt, dan is een betaald Apple
     Developer-account nodig (€99/jaar). Alles in dit project is daar al op voorzien.
   - De rusttimer op het vergrendelscherm is een tweede target, **RestWidget**: kies daar in Signing hetzelfde **Team**.
     Veranderde je de Bundle Identifier van App, zet die van RestWidget dan op hetzelfde met `.RestWidget` erachter.
6. iPhone met de kabel aansluiten, op de iPhone **Vertrouw** tikken.
7. Bovenaan in Xcode je iPhone kiezen als doel en op ▶ (Run) klikken.
8. De eerste keer:
   - iPhone: **Instellingen → Privacy en beveiliging → Ontwikkelaarsmodus** aan (herstart).
   - Daarna **Instellingen → Algemeen → VPN en apparaatbeheer** → je Apple ID → **Vertrouw**.
9. In de app inloggen → **Settings → Watch & health → Connect Apple Health** → alles toestaan.

Met een gratis Apple ID werkt de app **7 dagen**; daarna gewoon opnieuw op ▶ klikken in Xcode.

## Op Android zetten

1. **Android Studio** installeren (developer.android.com/studio).
2. `npx cap open android`: Android Studio opent het project en laadt alles (de eerste keer duurt dat even).
3. Op de telefoon: **Instellingen → Over de telefoon** → 7× op **Buildnummer** tikken → bij
   *Ontwikkelaarsopties* **USB-foutopsporing** aan.
4. Telefoon aansluiten, kiezen in Android Studio, op ▶ klikken.
5. Android 13 of ouder: installeer eerst **Health Connect** uit de Play Store (vanaf Android 14 zit het erin).
6. In de app: **Settings → Watch & health → Connect Health Connect**.

Garmin, Polar, Coros, Suunto, Fitbit: zet in hun app het delen met Apple Health of Health Connect aan.

## Na een wijziging in deze map

```bash
npx cap sync
```
en opnieuw ▶ in Xcode of Android Studio.

## Voor de App Store en Play Store (later)

- Betaald Apple Developer-account (€99/jaar) en Google Play-ontwikkelaarsaccount (eenmalig $25).
- `server.url` in `capacitor.config.json` is bedoeld voor ontwikkeling. Voor de winkels bundelen we de site
  in de app (statische export zonder base path) of tonen we meer eigen app-functies; Apple weigert apps die
  alleen een website tonen.
- Apple App Review 5.1.3: gezondheidsgegevens niet voor reclame gebruiken, niet in iCloud bewaren. Trainbord doet geen van beide.
- Google Play vraagt een *Health apps declaration* en uitleg per Health Connect-recht.

> Gebruik geen `appStartPath` in `capacitor.config.json`: iOS zoekt die map ook in `www/` en sluit de app meteen af als ze daar niet staat. `allowNavigation` houdt inloggen en uitnodigingslinks in de app.
