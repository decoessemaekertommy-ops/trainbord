# De vragendatabase van Trainbord

198 vragen in 17 categorieën. De 310 vragen van de lijst zitten er allemaal in: 159 samengevoegde vragen, plus 39 die Bella al kende.
Elke oorspronkelijke vraag staat bij `also_asked`, zodat zoeken op die zin ook werkt.

## Stap 1: de structuur

| Veld | Betekenis |
|---|---|
| `id` | Vast nummer. Verandert nooit, ook niet als er vragen bijkomen. |
| `category` | Een van de 17 categorieën. |
| `question`, `answer` | De vraag en het antwoord. Een lege regel scheidt de alinea's: eerst het korte antwoord, dan de details. |
| `difficulty` | `Beginner` of `Gevorderd`. |
| `tags` | Zoekwoorden. |
| `related_questions` | Drie nummers van vervolgvragen. |
| `popularity` | Hoe vaak de vraag geopend werd. In het bestand altijd 0; de app haalt de echte telling van de server. |
| `key` | Extra: korte naam die het antwoord koppelt aan Bella. |
| `also_asked` | Extra: andere manieren om hetzelfde te vragen. |
| `medical` | Extra: `true` als de app de gezondheidswaarschuwing moet tonen. |
| `sources` | Extra: bronnen, waar het antwoord op een richtlijn of studie steunt. |
| `link` | Extra, niet overal: de pagina in de app die erbij hoort. |

## Stap 2: waar alles staat

| Onderdeel | Bestand |
|---|---|
| Antwoorden (NL, EN, FR) | `packages/core/src/bella-*.ts` |
| Categorie, niveau, tags, vervolgvragen | `packages/core/src/faq-data.ts` |
| Database maken, zoeken, populairste | `packages/core/src/faq.ts` |
| Pagina | `apps/web/src/app/app/questions/page.tsx` |
| Teller op de server | `supabase/migrations/20270102150000_faq_counts.sql` |
| Tests | `packages/core/src/faq.test.ts`, `tests/sql/99zs_faq_counts.sql` |

## Stap 3: gebruiken

```ts
import { faqList, popular, searchFaq } from '@trainbord/core/faq';

const all = faqList('nl', 's', { creatine: 12 });   // taal, wie (c coach, a met coach, s zelfstandig), tellingen
searchFaq(all, 'hoeveel eiwt', 'nl');               // eigen woorden, halve woorden en typfouten
popular(all);                                       // { counted, list }
```

`counted` is `false` zolang er minder dan zes gelezen vragen zijn. De pagina toont dan een vaste startlijst en noemt die niet populair.

## Stap 4: een vraag toevoegen

1. Schrijf het antwoord in `bella-faq.ts`, in drie talen, met een nieuwe naam na de `@`.
2. Zet een regel onder de juiste categorie in `faq-data.ts`.
3. Zet de naam achteraan in `FAQ_IDS`. Verander de volgorde nooit.
4. Draai `node --test packages/core/src/faq.test.ts`. Die test zegt wat er ontbreekt.

## Stap 5: als JSON exporteren

`node scripts/export-faq.mjs nl > faq.json` (ook `en` en `fr`).

## Afspraken voor antwoorden

- Kort eerst, dan de details. Geen garanties en geen diagnose.
- Geen strenge diëten of extreme trainingen, en geen afvaladvies voor minderjarigen zonder arts of diëtist.
- Zet de naam bij `MEDICAL` in `faq.ts` als iemand naar een arts of kinesist moet.
- Noem alleen een bron die het antwoord echt draagt.
