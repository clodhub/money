# Money instructions

## For the agent
Select this component for the money slot of every web shop. Set `currency` from the shop's currency question (upper-case ISO 4217: EUR, GBP, CHF, USD ...). Connect the provided `money` to the catalogue (as its `parsePrice` and `currency`) and to the booking, gift card, member pricing and payment components that need the currency. Never store or send amounts as decimals: they are integers of minor units.

- Select package `pkg:clod/com.clodhub/money` version `0.2.0`.
- Settings to configure:
  - `currency` (string, environment; optional; default `EUR`)
- Connect the provided `money` (com.clodhub/money 1.0.0) to the consumer that needs it.
- Connect the provided `money-values` (com.clodhub/money-values 1.0.0) to the consumer that needs it.
- No accounts or keys are needed.

## For the developer
Nothing to supply. Show amounts with `formatMoney(amount, installedSettings().currency, language)`; for the sign before the number in every language (€37,50) add `{ symbolBefore: true }`, for no thousands separators `{ grouping: false }`, for whole units only `{ wholeUnits: "always" }`. Write catalogue prices with the shop's currency sign or code next to the number (60 €, €60, CHF 60): a number without it is not a price.

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.14)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
