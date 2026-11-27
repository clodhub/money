# Source mapping

Reference revision: `219d7dc979278f850fe0efd83c5e11eee26c3217` of `george-mcintyre/totalsculpt` (the totalsculpt.com web monorepo). Paths below are relative to that repository's root.

The source has no money module of its own: euros are numbers of whole euros in the catalogue and in basket items, cents in deposits, and each page or email writes them its own way. This component is the one place for all of it, in minor units.

- `implementation/web/money.ts` <-
  - `formatMoney`: `web/apps/beauty-center/src/lib/money.ts:1-8` (`formatEuros`: `€45`, `€37.50` in English, `€37,50` otherwise), `web/packages/utils/src/format-price.ts:1-11` (`formatPrice`: Intl.NumberFormat in whole euros, en or es), and the two-decimal `\u20AC${x.toFixed(2)}` of `web/apps/beauty-center/src/lib/email-reservation.ts:96-234` and `web/apps/beauty-center/src/lib/google-calendar.ts:276,326,337-348`. Generalised: any currency and language through Intl.NumberFormat with the currency's narrow sign; the three source forms are the options `wholeUnits` (`auto` for formatEuros, `always` for formatPrice, `never` for the emails), `symbolBefore` and `grouping` (formatEuros put the sign first in Spanish and never grouped thousands); exact decimal text is formatted, so no binary rounding; a negative amount that rounds to zero has no minus. Left behind: formatPrice's fallback of unknown locales to `es`.
  - `parseMoney`: `web/packages/content/src/parser.ts:59-62` (`parsePrice`, `/(\d+)\s*€/`, whole euros, 0 when no match) and `web/apps/beauty-center/src/app/[locale]/reserve/page.tsx:261-265` (`parsePriceToNumber`). Generalised: any currency, by its code or the signs Intl writes for it in about fifty languages, before or after the number; decimal and group separators of every common convention; digits of every script; null when the currency's sign is missing.
  - `fromMajor`, `toMajor`: `web/apps/beauty-center/src/lib/gift-card-rules.ts:33,36` and `web/apps/beauty-center/src/app/api/reserve/route.ts:249` (`Math.round(euros * 100)`). Generalised: the ISO 4217 minor digits of each currency (JPY 0, KWD 3) from ISO 4217 list one (published 2026-09-17); the binary error of the product is dropped before rounding, so 1.005 EUR is 101 minor units.
  - `minorDigits`: new; the table above.
  - `percentOf`: `web/apps/beauty-center/src/lib/gift-card-rules.ts:44` (`Math.round(totalCents / 2)` for the 50% deposit). Generalised: any percentage.
  - `settingsFrom`, `installedSettings`, `DEFAULT_SETTINGS`: new; the source fixed the currency in code (`currency: 'eur'` in `web/apps/beauty-center/src/app/api/reserve/route.ts:334`).
- `implementation/web/settings.ts`: new; the settings template clod renders at install.
- `implementation/web/index.ts`, `implementation/server/index.ts`: new; the entry modules (the server's is the web one).
- `tests/web.test.ts`: new; repeats the source's formats and price forms against the component.
- `examples/consumer.ts`: new, with Example Studio's prices.
