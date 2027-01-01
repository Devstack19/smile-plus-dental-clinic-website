import "server-only";
import { sql } from "./db";
import { refOptions } from "./list";
export async function invoiceFormData() {
  const t = await sql`select id, name_en, price_from, tax_percent from treatments order by sort`;
  return { treatments: t.map((x) => ({ id: x.id as string, name: x.name_en as string, price: x.price_from as number | null, tax: x.tax_percent as number })), doctors: await refOptions("select id, name as label from doctors where active order by sort") };
}
