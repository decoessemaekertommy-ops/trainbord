# Trainbord

Trainingen op maat, groepslessen en een coachplatform voor personal trainers: klantenbeheer, trainingsprogramma's (A, B, C…), gewichten loggen tijdens personal en duo training, PR's en progressiegrafieken.

- Statische website (GitHub Pages): `index.html`, `oefeningen.json`, `supabase.js` (supabase-js 2.119.0, UMD).
- Database en login: Supabase (project `trainbord`, regio eu-central-1). Elke trainer ziet via row level security alleen zijn eigen gegevens.
- De publishable key in `index.html` is bedoeld om publiek te staan; de beveiliging zit in de RLS-regels van de database.

## Tabellen
`clients`, `programs`, `templates`, `custom_exercises`, `sessions`, `saved_workouts` en `set_logs` (één rij per afgewerkte set per klant, automatisch bijgehouden door een trigger op `sessions`).

## Database (v2)
- Alle migraties staan in `supabase/migrations/` (ook die van vóór v2), in dezelfde volgorde als op het Supabase-project.
- Het nieuwe datamodel (sporters, coaches, workouts, runs, PR's, check-ins, berichten) staat beschreven in `docs/datamodel.md`.
- Testen: `PGHOST=… PGPORT=… PGUSER=postgres tests/sql/run.sh` bouwt een lege database op met alle migraties en draait de scenario's.
- TypeScript-types: `packages/db/database.types.ts` (gegenereerd uit Supabase).

## Trainbord v2 (monorepo)
De nieuwe versie staat naast de huidige app (die blijft via GitHub Pages draaien vanuit de root).

| Map | Wat |
|---|---|
| `apps/web` | Next.js 16: website, login en de coach-webapp (`/app`) |
| `apps/mobile` | Expo 58 (iOS, Android): de app voor sporters |
| `packages/tokens` | Designsysteem: kleuren, typografie, afstanden (web + mobiel) |
| `packages/core` | Gedeelde rekenlogica (e1RM, tempo, tijden) met tests |
| `packages/db` | TypeScript-types van de Supabase-database |

Publiceren op GitHub Pages: `scripts/publish-pages.sh` bouwt de web-app in `v2/`; commit en push naar `main`. Live op https://decoessemaekertommy-ops.github.io/trainbord/v2/

Starten: `pnpm install`, dan `pnpm web` (http://localhost:3000) of `pnpm mobile` (Expo Go / simulator).
Kopieer eerst `apps/web/.env.example` naar `apps/web/.env.local` en `apps/mobile/.env.example` naar `apps/mobile/.env.local`.
Controleren: `pnpm typecheck`, `pnpm test`, `pnpm build`.
