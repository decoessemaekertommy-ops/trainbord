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
