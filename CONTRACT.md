# Money component

## Purpose and facilities
Every price, deposit, gift card and discount in the web shop is an amount of money. This component keeps amounts as whole numbers of the currency's minor unit (3750 is 37.50 EUR), so sums and percentages never meet binary fractions, and gives the shop one way to show them (`formatMoney`, by language through Intl.NumberFormat: €37.50 in English, 37,50 € in Spanish), one way to read the prices the owner writes in the catalogue (`parseMoney`: 85 €, €85, 37,50 €, 1.200,00 €, £60, CHF 60) and the currency's ISO 4217 minor digits (`minorDigits`, `fromMajor`, `toMajor`), with `percentOf` for deposits and discounts.

Facilities: `money` (Format amounts in minor units for a language, read written prices such as 85 €, €85, CHF 60 or 1.200,00 €, convert between units and minor units, and take percentages).

## User inputs
`currency` is the shop's currency as an upper-case ISO 4217 code (EUR, GBP, CHF, USD, JPY ...). It is the default of `parseMoney` and what the application passes to `formatMoney` and to the components that charge.

- `currency` (string, environment; optional; default `EUR`)

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/money/`:

- `implementation/server/index.ts` -> `components/money/server/index.ts`
- `implementation/web/index.ts` -> `components/money/web/index.ts`
- `implementation/web/money.ts` -> `components/money/web/money.ts`
- `implementation/web/settings.ts` -> `components/money/web/settings.ts`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.5. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/money.json` defines `money` version 1.0.0: `formatMoney`, `parseMoney`, `fromMajor`, `toMajor`, `minorDigits`, `percentOf`, `settingsFrom`, `installedSettings` (and the constant `DEFAULT_SETTINGS`), exported by both `web/index.ts` and `server/index.ts`.

## Required interfaces
None.

## Integration
Import from the entry modules only: `components/<slot>/web/index.ts` in pages and `components/<slot>/server/index.ts` in route handlers (the same functions). The application reads the currency with `installedSettings().currency` and passes it on: to `formatMoney(amount, currency, language)` wherever an amount is shown, to the catalogue builder as `parsePrice: parseMoney` with `currency`, and to the payment and booking components. Amounts stay integers end to end; convert with `fromMajor` only where a person types units.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
No service or account: pure functions in the application's own code, in the browser and on the server. Intl.NumberFormat comes with Node and every current browser.

## Verification
`tests/web.test.ts` checks the settings template, that the server entry module is the web one, the source's three ways of writing euros (formatEuros, formatPrice and the emails' two decimals) reproduced through options, price cells read as minor units, the shop's price forms in their own currency only, separators, signs, scripts and minus signs, conversions and percentages, and the example. The class suite (`classes/money-class/check.mjs`) checks the shared contract: settings, minor digits, conversions, rounding, formatting in English and Spanish in euros and pounds with and without minor digits, reading prices, and that what `formatMoney` writes reads back as the same amount in six languages and four currencies.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)

## Scenarios and presentation
Example Studio shows "Relaxing Massage, 60 min: €75" on its English pages and "75 €" on its Spanish ones from the same 7500, reads "75,00 €" from its catalogue file, and asks a deposit of `percentOf(7500, 50)`, 3750, shown as €37.50. A shop in Zurich sets `currency` CHF and writes "CHF 60" in its catalogue.

## Updates and removal
Patch updates replace the files only; the component keeps no data. Removing it means replacing every call with another implementation of the money class, which has the same functions.
