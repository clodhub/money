import { formatMoney, parseMoney, percentOf } from "../implementation/web/index.ts";

// A price list as Example Shop writes it, read once and shown in each of its languages, with the deposit due at booking.
export function priceList(language: string): string[] {
  const written = [["Example service 1, 45 min", "60 €"], ["Example service 1, 60 min", "75,00 €"], ["Example service 2, 60 min", "€80"]];
  return written.map(([name, price]) => {
    const amount = parseMoney(price, "EUR");
    if (amount === null) return `${name}: price on request`;
    return `${name}: ${formatMoney(amount, "EUR", language)} (deposit ${formatMoney(percentOf(amount, 50), "EUR", language)})`;
  });
}
