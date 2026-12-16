# Money component

## Purpose and facilities
Independent money presentation and exact currency-bearing arithmetic interfaces.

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
- `implementation/web/values.mjs` -> `components/money/web/values.mjs`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.14. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/money.json` defines `money` (com.clodhub/money) version 1.0.0.
- `interfaces/money-values.json` defines `money-values` (com.clodhub/money-values) version 1.0.0.

## Required interfaces
None.

## Integration
Use currency-bearing values for exchange and arithmetic. Pass amountMinor and currency explicitly to the presentation functions. Human price parsing is not a machine format.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
No service or account: pure functions in the application's own code, in the browser and on the server. Intl.NumberFormat comes with Node and every current browser.

## Verification
Package and independent class checks cover presentation, exact values, currencies, rounding, overflow and remainder allocation.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.14)

## Scenarios and presentation
A price presentation formats 7500 minor units as EUR 75; a deposit calculation scales {amountMinor:7500,currency:EUR} by one half and preserves the currency.

## Updates and removal
Patch updates replace the files only; the component keeps no data. Removing it means replacing every call with another implementation of the money class, which has the same functions.
