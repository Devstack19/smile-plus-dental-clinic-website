import { z } from "zod";
import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { can } from "@/lib/permissions";
export const dynamic = "force-dynamic";
/** Everything held about one person, for an access request. Files are listed; their contents are downloaded separately. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser(), { id } = await params;
  if (!u || !can(u, "compliance") || !can(u, "clinical.read")) return new Response("Not allowed", { status: 403 });
  const [patient] = z.uuid().safeParse(id).success ? await sql`select * from patients where id = ${id}` : []; if (!patient) return new Response("Not found", { status: 404 });
  const T = ["appointments", "medical_histories", "visits", "tooth_records", "treatment_plans", "consents", "prescriptions", "invoices", "notifications", "privacy_requests"];
  const parts = Object.fromEntries(await Promise.all(T.map(async (t) => [t, await sql`select * from ${sql(t)} where patient_id = ${id}`])));
  const payments = await sql`select y.* from payments y join invoices i on i.id = y.invoice_id where i.patient_id = ${id}`, invoice_items = await sql`select x.* from invoice_items x join invoices i on i.id = x.invoice_id where i.patient_id = ${id}`, files = await sql`select id, category, label, filename, mime, size, sha256, created_at from files where patient_id = ${id}`;
  await audit(u, "exported all data", "patient", id);
  return new Response(JSON.stringify({ exported_at: new Date(), amounts: "integer paise", patient, ...parts, payments, invoice_items, files }, null, 2), { headers: { "content-type": "application/json", "content-disposition": `attachment; filename="${patient.patient_no}.json"`, "cache-control": "no-store" } });
}
