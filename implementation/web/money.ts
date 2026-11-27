import { rawSettings } from "./settings.ts";

export type Money = number;
export type WholeUnits = "auto" | "always" | "never";
export type FormatOptions = { wholeUnits?: WholeUnits; symbolBefore?: boolean; grouping?: boolean };
export type MoneySettings = { currency: string };

// ISO 4217 list one, published 2026-09-17: every currency with a minor unit, by its number of minor digits.
// Funds and metals without a minor unit (XAU, XDR, XTS and the like) are not amounts a shop charges.
const CURRENCIES: Record<string, string> = {
  0: "BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF",
  2: "AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BMD BND BOB BOV BRL BSD BTN BWP BYN BZD CAD CDF CHE CHF CHW CNY COP COU CRC "
    + "CUP CVE CZK DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HTG HUF IDR ILS INR IRR JMD KES KGS KHR "
    + "KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN "
    + "PGK PHP PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TOP TRY TTD TWD TZS "
    + "UAH USD USN UYU UZS VED VES WST XAD XCD XCG YER ZAR ZMW ZWG",
  3: "BHD IQD JOD KWD LYD OMR TND",
  4: "CLF UYW",
};
const DIGITS = new Map<string, number>();
for (const [digits, codes] of Object.entries(CURRENCIES)) for (const code of codes.split(" ")) DIGITS.set(code, Number(digits));

export const DEFAULT_SETTINGS: MoneySettings = { currency: "EUR" };

// A value still in its {{name}} form (the source, before installation renders it) takes the default.
const unrendered = (value: unknown) => typeof value === "string" && /^\{\{[A-Za-z][A-Za-z0-9_.-]*\}\}$/.test(value);

export function settingsFrom(raw: { currency?: unknown }): MoneySettings {
  const currency = raw.currency === undefined || unrendered(raw.currency) ? DEFAULT_SETTINGS.currency : raw.currency;
  if (typeof currency !== "string" || !DIGITS.has(currency)) {
    throw new RangeError("currency is an upper-case ISO 4217 code with a minor unit, such as EUR, GBP or CHF");
  }
  return { currency };
}

export const installedSettings = (): MoneySettings => settingsFrom(rawSettings);

function digitsOf(currency: unknown): number {
  const digits = typeof currency === "string" ? DIGITS.get(currency) : undefined;
  if (digits === undefined) throw new RangeError(`${JSON.stringify(currency)} is not an upper-case ISO 4217 currency code with a minor unit`);
  return digits;
}

function wholeAmount(amount: unknown): number {
  if (typeof amount !== "number" || !Number.isSafeInteger(amount)) throw new RangeError(`an amount is a whole number of minor units, got ${String(amount)}`);
  return amount;
}

function finite(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${name} must be a finite number, got ${String(value)}`);
  return value;
}

export function minorDigits(currency: string): number {
  return digitsOf(currency);
}

export function fromMajor(units: number, currency: string): Money {
  const scaled = finite(units, "units") * 10 ** digitsOf(currency);
  // Below 10^15, 15 significant digits drop the binary error of the product (1.005 * 100 is 100.49999999999999) before rounding.
  const amount = Math.round(Math.abs(scaled) < 1e15 ? Number(scaled.toPrecision(15)) : scaled);
  if (!Number.isSafeInteger(amount)) throw new RangeError(`${units} ${currency} is too large`);
  return amount === 0 ? 0 : amount;
}

export function toMajor(amount: Money, currency: string): number {
  const digits = digitsOf(currency);
  return wholeAmount(amount) / 10 ** digits;
}

export function percentOf(amount: Money, percent: number): Money {
  const result = Math.round((wholeAmount(amount) * finite(percent, "percent")) / 100);
  return result === 0 ? 0 : result;
}

// The amount as exact decimal text ("37.50"), so Intl formats it without binary rounding.
function decimalText(amount: number, digits: number): Intl.StringNumericLiteral {
  const sign = amount < 0 ? "-" : "";
  const text = String(Math.abs(amount)).padStart(digits + 1, "0");
  return (digits === 0 ? sign + text : `${sign}${text.slice(0, -digits)}.${text.slice(-digits)}`) as Intl.StringNumericLiteral;
}

export function formatMoney(amount: Money, currency: string, language: string, options: FormatOptions = {}): string {
  const digits = digitsOf(currency);
  wholeAmount(amount);
  const wholeUnits = options.wholeUnits ?? "auto";
  if (wholeUnits !== "auto" && wholeUnits !== "always" && wholeUnits !== "never") {
    throw new RangeError(`wholeUnits is auto, always or never, got ${String(wholeUnits)}`);
  }
  const fraction = wholeUnits === "always" || (wholeUnits === "auto" && amount % 10 ** digits === 0) ? 0 : digits;
  const format = new Intl.NumberFormat(language, {
    style: "currency", currency, currencyDisplay: "narrowSymbol",
    minimumFractionDigits: fraction, maximumFractionDigits: fraction, ...(options.grouping === false ? { useGrouping: false } : {}),
  });
  // A negative amount that rounds to zero units is shown as zero, without a minus.
  const value = fraction < digits && amount < 0 && -2 * amount < 10 ** digits ? "0" : decimalText(amount, digits);
  if (options.symbolBefore !== true) return format.format(value);
  let sign = "";
  let symbol = "";
  let number = "";
  for (const part of format.formatToParts(value)) {
    if (part.type === "minusSign") sign += part.value;
    else if (part.type === "currency") symbol += part.value;
    else if (part.type !== "literal") number += part.value;
  }
  // A sign written in letters keeps a space before the number: CHF 60, not CHF60.
  return sign + symbol + (isLetter(symbol.at(-1)) ? "\u00a0" : "") + number;
}

const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";
const isLetter = (c: string | undefined) => c !== undefined && /\p{L}/u.test(c);
const isSpace = (c: string | undefined) => c !== undefined && /\s/.test(c);
const isMinus = (c: string | undefined) => c === "-" || c === "\u2212";

// The languages whose ways of writing a currency's sign parseMoney recognises, besides the code itself.
const SIGN_LOCALES = ["en", "en-GB", "en-US", "en-CA", "en-AU", "en-NZ", "en-IN", "en-IE", "en-ZA", "en-SG", "en-HK", "es", "es-MX", "es-AR",
  "fr", "fr-CH", "fr-CA", "de", "de-CH", "de-AT", "it", "it-CH", "pt", "pt-BR", "nl", "sv", "da", "nb", "fi", "is", "pl", "cs", "sk", "hu",
  "ro", "bg", "hr", "sl", "el", "tr", "ru", "uk", "he", "ar", "fa", "hi", "bn", "th", "id", "ms", "vi", "ja", "ko", "zh", "zh-TW"];
const signCache = new Map<string, string[]>();

function signsOf(currency: string): string[] {
  let signs = signCache.get(currency);
  if (signs === undefined) {
    const found = new Set([currency, currency.toLowerCase(), currency[0] + currency.slice(1).toLowerCase()]);
    for (const locale of SIGN_LOCALES) {
      for (const currencyDisplay of ["symbol", "narrowSymbol"] as const) {
        const part = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay }).formatToParts(1)
          .find((item) => item.type === "currency");
        const sign = part?.value.replace(BIDI, "").trim();
        if (sign) found.add(sign);
      }
    }
    signs = [...found].sort((a, b) => b.length - a.length);
    signCache.set(currency, signs);
  }
  return signs;
}

const BIDI = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;

// Without direction marks, with every script's decimal digits as 0 to 9 and the Arabic decimal and group signs as "." and ",".
// Unicode encodes decimal digits in runs of ten from 0 to 9, so a digit's value is its distance from its run's start, modulo 10.
function normalised(text: string): string {
  return text.replace(BIDI, "").replace(/\u066b/g, ".").replace(/\u066c/g, ",").replace(/\p{Nd}/gu, (digit) => {
    let code = digit.codePointAt(0) as number;
    if (code <= 0x39) return digit;
    let steps = 0;
    while (/\p{Nd}/u.test(String.fromCodePoint(code - 1))) {
      code--;
      steps++;
    }
    return String(steps % 10);
  });
}

type Written = { start: number; end: number; raw: string };

// The number written from `start`, with ".", ",", "'" or a space between digit groups and an optional ",-" for no minor units.
function numberAt(text: string, start: number): Written {
  let j = start + 1;
  while (j < text.length) {
    const c = text[j];
    if (isDigit(c)) j++;
    else if ((c === "." || c === "," || c === "'" || c === "\u2019") && isDigit(text[j + 1])) j++;
    else if (isSpace(c) && /^[0-9]{3}(?![0-9])/.test(text.slice(j + 1, j + 5))) j++;
    else break;
  }
  if ((text[j] === "," || text[j] === ".") && (text[j + 1] === "-" || text[j + 1] === "\u2013")) j += 2;
  return { start, end: j, raw: text.slice(start, j) };
}

function writtenNumbers(text: string): Written[] {
  const found: Written[] = [];
  for (let i = 0; i < text.length; i++) {
    const before = text[i - 1];
    if (!isDigit(text[i]) || isDigit(before) || before === "." || before === ",") continue;
    const item = numberAt(text, i);
    found.push(item);
    i = item.end - 1;
  }
  return found;
}

const groupKind = (c: string) => (isSpace(c) ? " " : c === "\u2019" ? "'" : c);

// Groups of three after the first (1,234,567), or the Indian grouping of twos ending in three (12,34,567).
function grouped(groups: string[]): boolean {
  if (groups.length === 1) return true;
  if (!/^[1-9][0-9]{0,2}$/.test(groups[0])) return false;
  const rest = groups.slice(1);
  if (rest.every((group) => group.length === 3)) return true;
  return groups[0].length <= 2 && rest.length >= 2 && rest.at(-1)?.length === 3 && rest.slice(0, -1).every((group) => group.length === 2);
}

// Minor units of a written number: the last "." or "," is the decimal mark when both appear, when it appears once and is not
// followed by exactly three digits (a group, as in 1.200), or when the currency has three minor digits; null when it is no number.
function minorUnits(raw: string, digits: number): number | null {
  let body = raw;
  const noMinor = /[.,][-\u2013]$/.test(body);
  if (noMinor) body = body.slice(0, -2);
  let mark = -1;
  const last = Math.max(body.lastIndexOf("."), body.lastIndexOf(","));
  if (!noMinor && last >= 0) {
    const point = body[last];
    const both = body.includes(point === "." ? "," : ".");
    const once = body.indexOf(point) === last;
    const others = /[\s'\u2019]/.test(body);
    const group = !both && once && !others && digits !== 3 && body.length - last - 1 === 3 && /^[1-9][0-9]{0,2}$/.test(body.slice(0, last));
    if (both || (once && !group)) mark = last;
  }
  const whole = mark >= 0 ? body.slice(0, mark) : body;
  let fraction = mark >= 0 ? body.slice(mark + 1) : "";
  if (!/^[0-9]*$/.test(fraction)) return null;
  const groups = whole.split(/[^0-9]/);
  if (groups.length > 1) {
    const kinds = new Set([...whole.replace(/[0-9]/g, "")].map(groupKind));
    if (kinds.size !== 1 || (mark >= 0 && kinds.has(body[mark])) || !grouped(groups)) return null;
  }
  if (fraction.length > digits) {
    if (/[^0]/.test(fraction.slice(digits))) return null;
    fraction = fraction.slice(0, digits);
  }
  const units = groups.join("");
  if (units.length > 16) return null;
  const amount = Number(units) * 10 ** digits + Number(fraction.padEnd(digits, "0") || "0");
  return Number.isSafeInteger(amount) ? amount : null;
}

// Whether the sign at start..end is a sign and not part of a word: "A$" is not "$", "EURO" is not "EUR".
function standsAlone(text: string, start: number, end: number): boolean {
  if (isLetter(text[start - 1])) return false;
  return !(isLetter(text[end - 1]) && isLetter(text[end]));
}

// The first amount in the text written with the currency's code or sign before or after it ("85 €", "€85", "CHF 60", "$1,200.00").
export function parseMoney(text: string, currency: string = installedSettings().currency): Money | null {
  const digits = digitsOf(currency);
  if (typeof text !== "string") return null;
  const clean = normalised(text);
  const written = writtenNumbers(clean);
  const signs = signsOf(currency);
  for (let i = 0; i < clean.length; i++) {
    const sign = signs.find((candidate) => clean.startsWith(candidate, i) && standsAlone(clean, i, i + candidate.length));
    if (sign === undefined) continue;
    const end = i + sign.length;
    const choices: Array<{ item: Written; gap: number; negative: boolean }> = [];
    // A number glued to a word ("x60 €") is not an amount.
    const before = written.findLast((item) => item.end <= i);
    if (before && /^\s*$/.test(clean.slice(before.end, i)) && !isLetter(clean[before.start - 1])) {
      choices.push({ item: before, gap: i - before.end, negative: isMinus(clean[before.start - 1]) && !isDigit(clean[before.start - 2]) });
    }
    // After a sign the number may touch it (CHF60), follow an abbreviation dot (Rs. 60) or a minus (€ -5).
    const dot = isLetter(sign.at(-1)) && clean[end] === "." ? 1 : 0;
    const between = /^\s*([-\u2212]?)\s*/.exec(clean.slice(end + dot)) as RegExpExecArray;
    const start = end + dot + between[0].length;
    if (isDigit(clean[start])) {
      const item = numberAt(clean, start);
      if (!isLetter(clean[item.end])) {
        choices.push({ item, gap: start - end, negative: between[1] !== "" || (isMinus(clean[i - 1]) && !isDigit(clean[i - 2])) });
      }
    }
    choices.sort((a, b) => a.gap - b.gap);
    for (const choice of choices) {
      const amount = minorUnits(choice.item.raw, digits);
      if (amount !== null) return choice.negative && amount !== 0 ? -amount : amount;
    }
    i = end - 1;
  }
  return null;
}
