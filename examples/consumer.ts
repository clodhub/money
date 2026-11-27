import { formatMoney, parseMoney, percentOf } from "../implementation/web/index.ts";

// A price list as Example Studio writes it, read once and shown in each of its languages, with the deposit due at booking.
export function priceList(language: string): string[] {
  const written = [["Relaxing Massage, 45 min", "60 €"], ["Relaxing Massage, 60 min", "75,00 €"], ["Deep Facial, 60 min", "€80"]];
  return written.map(([name, price]) => {
    const amount = parseMoney(price, "EUR");
    if (amount === null) return `${name}: price on request`;
    return `${name}: ${formatMoney(amount, "EUR", language)} (deposit ${formatMoney(percentOf(amount, 50), "EUR", language)})`;
  });
}
