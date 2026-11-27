// The entry module of money's browser and server code: everything code outside the component may use.
export {
  DEFAULT_SETTINGS, formatMoney, fromMajor, installedSettings, minorDigits, parseMoney, percentOf, settingsFrom, toMajor,
} from "./money.ts";
export type { FormatOptions, Money, MoneySettings, WholeUnits } from "./money.ts";
