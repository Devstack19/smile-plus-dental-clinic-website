/** All amounts are integer paise. */
export const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
export const toPaise = (rupees: number | string) => Math.round(Number(rupees) * 100);

export type Line = { quantity: number; unit_price: number; tax_percent: number };
/** Discount is spread across lines in proportion, then tax applies to the discounted value, rounded once per line. */
export function totals(lines: Line[], discount = 0) {
  const gross = lines.map((l) => l.quantity * l.unit_price);
  const subtotal = gross.reduce((a, b) => a + b, 0);
  if (discount > subtotal) throw new Error("Discount exceeds the subtotal");
  const tax = lines.reduce((sum, l, i) => sum + Math.round(((gross[i] - (subtotal ? (discount * gross[i]) / subtotal : 0)) * l.tax_percent) / 100), 0);
  return { subtotal, discount, tax, total: subtotal - discount + tax };
}
