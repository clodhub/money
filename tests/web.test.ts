import assert from "node:assert/strict";
import test from "node:test";
import * as web from "../implementation/web/index.ts";
import * as server from "../implementation/server/index.ts";
import { importRendered, placeholders } from "./render.ts";
import { priceList } from "../examples/consumer.ts";

const { DEFAULT_SETTINGS, formatMoney, installedSettings, minorDigits, parseMoney, settingsFrom, moneyValue, scaleMoney, moneyFromDecimal, moneyToDecimal, addMoney, allocateMoney } = web;
const template = new URL("../implementation/web/settings.ts", import.meta.url);

test("the settings template names only the currency and renders to the defaults", async () => {
  assert.deepEqual(placeholders(template), ["currency"]);
  const rendered = await importRendered<{ rawSettings: Record<string, string> }>(template, { currency: "EUR" });
  assert.deepEqual(rendered.rawSettings, { currency: "EUR" });
  assert.deepEqual(settingsFrom(rendered.rawSettings), DEFAULT_SETTINGS);
  const pounds = await importRendered<{ rawSettings: Record<string, string> }>(template, { currency: "GBP" });
  assert.deepEqual(settingsFrom(pounds.rawSettings), { currency: "GBP" });
  assert.deepEqual(installedSettings(), DEFAULT_SETTINGS);
  assert.throws(() => settingsFrom({ currency: "Euro" }), RangeError);
  assert.throws(() => settingsFrom({ currency: "EUR_" }), RangeError);
});

test("the server entry module is the web one", () => {
  assert.deepEqual(Object.keys(server).sort(), Object.keys(web).sort());
  for (const name of Object.keys(web)) assert.equal((server as Record<string, unknown>)[name], (web as Record<string, unknown>)[name]);
});

test("formatEuros is formatMoney with the sign first and no grouping", () => {
  const source = (cents: number, locale: string) => {
    if (cents % 100 === 0) return `€${cents / 100}`;
    const fixed = (cents / 100).toFixed(2);
    return `€${locale === "en" ? fixed : fixed.replace(".", ",")}`;
  };
  for (const locale of ["en", "es"]) {
    for (const cents of [0, 1, 50, 3705, 3750, 4500, 7500, 99999, 120000, 123456]) {
      assert.equal(formatMoney(cents, "EUR", locale, { wholeUnits: "auto", symbolBefore: true, grouping: false }), source(cents, locale));
    }
  }
  // The language's own way, which the reserve page did not follow in Spanish.
  assert.equal(formatMoney(3750, "EUR", "es"), "37,50\u00a0€");
});

test("formatPrice is formatMoney in whole units", () => {
  for (const locale of ["en", "es"]) {
    const source = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
    for (const euros of [30, 45, 60, 85, 190, 1200]) assert.equal(formatMoney(euros * 100, "EUR", locale, { wholeUnits: "always" }), source.format(euros));
  }
});

test("the emails' two decimals are wholeUnits never", () => {
  for (const euros of [45, 37.5, 1234.56]) {
    assert.equal(formatMoney(moneyFromDecimal(String(euros), "EUR").amountMinor, "EUR", "en", { wholeUnits: "never", symbolBefore: true, grouping: false }), `\u20AC${euros.toFixed(2)}`);
  }
});

test("formatMoney follows each language and currency", () => {
  assert.equal(formatMoney(123456, "EUR", "en"), "€1,234.56");
  assert.equal(formatMoney(123456, "EUR", "de"), "1.234,56\u00a0€");
  assert.equal(formatMoney(123456, "EUR", "fr"), "1\u202f234,56\u00a0€");
  assert.equal(formatMoney(6000, "GBP", "en"), "£60");
  assert.equal(formatMoney(6000, "CHF", "de-CH"), new Intl.NumberFormat("de-CH", {
    style: "currency", currency: "CHF", currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(60));
  const swiss = new Intl.NumberFormat("fr-CH", { style: "currency", currency: "CHF", currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0, maximumFractionDigits: 0 });
  assert.equal(formatMoney(6000, "CHF", "fr-CH"), swiss.format("60"));
  const swissSign = swiss.formatToParts("60").find(part => part.type === "currency")!.value;
  assert.equal(formatMoney(6000, "CHF", "fr-CH", { symbolBefore: true }), swissSign + (/\p{L}/u.test(swissSign) ? "\u00a0" : "") + "60");
  assert.equal(formatMoney(5000, "JPY", "ja"), "￥5,000");
  assert.equal(formatMoney(-1, "EUR", "en"), "-€0.01");
  assert.equal(formatMoney(-49, "EUR", "en", { wholeUnits: "always" }), "€0");
  assert.equal(formatMoney(Number.MAX_SAFE_INTEGER, "EUR", "en", { grouping: false }), "€90071992547409.91");
});

test("parsePrice price cells read as minor units", () => {
  const cells = { "70€": 7000, "70 €": 7000, "75 € / sesión": 7500, "130€ / session": 13000, "160€": 16000 };
  for (const [cell, cents] of Object.entries(cells)) assert.equal(parseMoney(cell, "EUR"), cents, cell);
  // Decimal and group separators are read in every common convention.
  assert.equal(parseMoney("37,50 €", "EUR"), 3750);
  assert.equal(parseMoney("1.200,00 €", "EUR"), 120000);
  assert.equal(parseMoney("30 minutes", "EUR"), null);
  assert.equal(parseMoney("Small area", "EUR"), null);
});

test("parseMoney reads the ways Example Shop's prices are written, in the shop's currency only", () => {
  assert.equal(parseMoney("£60", "GBP"), 6000);
  assert.equal(parseMoney("60 €", "EUR"), 6000);
  assert.equal(parseMoney("€60", "EUR"), 6000);
  assert.equal(parseMoney("60,00 €", "EUR"), 6000);
  assert.equal(parseMoney("CHF 60", "CHF"), 6000);
  for (const [text, currency] of [["£60", "EUR"], ["60 €", "GBP"], ["CHF 60", "EUR"], ["€60", "CHF"]]) assert.equal(parseMoney(text, currency), null);
});

test("parseMoney reads separators, signs, scripts and minus signs", () => {
  assert.equal(parseMoney("Price: 1.234,56 € an hour", "EUR"), 123456);
  assert.equal(parseMoney("12,34,567.00 ₹", "INR"), 123456700);
  assert.equal(parseMoney("Rs. 60", "INR"), 6000);
  assert.equal(parseMoney("US$ 1,200.00", "USD"), 120000);
  assert.equal(parseMoney("$5", "CAD"), 500);
  assert.equal(parseMoney("kr 450", "SEK"), 45000);
  assert.equal(parseMoney("\u200f100 \u200f€", "EUR"), 10000);
  assert.equal(parseMoney("€۱۲٫۵۰", "EUR"), 1250);
  assert.equal(parseMoney("€१२.५०", "EUR"), 1250);
  assert.equal(parseMoney("−37,50 €", "EUR"), -3750);
  assert.equal(parseMoney("60-75 €", "EUR"), 7500);
  assert.equal(parseMoney("30€ - 40€", "EUR"), 3000);
  assert.equal(parseMoney("0.500 €", "EUR"), 50);
  assert.equal(parseMoney("KWD 1.500", "KWD"), 1500);
  assert.equal(parseMoney("€.50", "EUR"), null);
  assert.equal(parseMoney("A60 €", "EUR"), null);
  assert.equal(parseMoney("60 euros", "EUR"), null);
  assert.equal(parseMoney("€ 1,2,3", "EUR"), null);
  assert.equal(parseMoney("€ 12.345.67", "EUR"), null);
  assert.equal(parseMoney("€ 99999999999999999", "EUR"), null);
  assert.equal(parseMoney(42 as unknown as string, "EUR"), null);
  assert.equal(parseMoney("85 €"), 8500);
  assert.throws(() => parseMoney("85 €", "Euro"), RangeError);
});

test("exact values keep currency and round rational amounts away from zero", () => {
  assert.deepEqual(moneyFromDecimal("1.005", "EUR"), moneyValue(101, "EUR"));
  assert.deepEqual(moneyFromDecimal("-1.005", "EUR"), moneyValue(-101, "EUR"));
  assert.equal(moneyToDecimal(moneyValue(Number.MAX_SAFE_INTEGER, "KWD")), "9007199254740.991");
  assert.throws(() => addMoney(moneyValue(1, "EUR"), moneyValue(1, "USD")), RangeError);
  assert.throws(() => scaleMoney(moneyValue(Number.MAX_SAFE_INTEGER, "EUR"), 2), RangeError);
  assert.deepEqual(allocateMoney(moneyValue(5, "EUR"), [1, 1, 1]).map(value => value.amountMinor), [2, 2, 1]);
  assert.equal(minorDigits("ISK"), 0);
  assert.equal(minorDigits("TND"), 3);
  assert.equal(minorDigits("UYW"), 4);
  assert.equal(scaleMoney(moneyValue(-75, "EUR"), 1, 2).amountMinor, -38);
});

test("the example lists Example Shop's prices with their deposits", () => {
  assert.deepEqual(priceList("en"), [
    "Example service 1, 45 min: €60 (deposit €30)", "Example service 1, 60 min: €75 (deposit €37.50)", "Example service 2, 60 min: €80 (deposit €40)"]);
  assert.equal(priceList("es")[1], "Example service 1, 60 min: 75\u00a0€ (deposit 37,50\u00a0€)");
});
