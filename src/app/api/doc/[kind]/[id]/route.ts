import { z } from "zod";
import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/auth";
import { verifyDocSignature } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { readFile } from "@/lib/files";
import { appointmentPdf, invoicePdf, prescriptionPdf, receiptPdf } from "@/lib/pdf/documents";
import { can, type Capability } from "@/lib/permissions";
import { istDate } from "@/lib/time";
import { isLocale, pick } from "@/i18n";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = (status: number) => new Response(status === 410 ? "This link has expired. Go back to the page and open the document again." : "This document is not available to you.", { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
const reply = (body: Buffer, type: string, name: string, inline = true) => new Response(new Uint8Array(body), { headers: { "content-type": type, "content-disposition": `${inline ? "inline" : "attachment"}; filename="${name.replace(/[^\w.-]/g, "_")}"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
const age = (dob: string | null) => { if (!dob) return null; const t = istDate(), y = +t.slice(0, 4) - +dob.slice(0, 4) - (t.slice(5) < dob.slice(5) ? 1 : 0); return `${y} years`; };

export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params, q = new URL(req.url).searchParams;
  if (!z.uuid().safeParse(id).success) return deny(404);
  if (!verifyDocSignature(kind, id, q.get("e"), q.get("s"))) return deny(410);
  // The booking summary goes to people without an account, so its short-lived signature is the whole check. It holds no clinical data.
  if (kind === "appointment") {
    const [a] = await sql`select a.reference, a.status, a.starts_at, d.name as doctor, p.name as patient, p.preferred_locale, t.name_en, t.name_gu, t.name_hi from appointments a join patients p on p.id = a.patient_id join doctors d on d.id = a.doctor_id join treatments t on t.id = a.treatment_id where a.id = ${id}`;
    if (!a) return deny(404);
    const asked = q.get("l") ?? "", locale = isLocale(asked) ? asked : isLocale(a.preferred_locale) ? a.preferred_locale : "en";
    return reply(await appointmentPdf({ ...(a as never as { reference: string; status: string; starts_at: Date; doctor: string; patient: string }), treatment: pick(a, "name", locale), locale }), "application/pdf", `${a.reference}.pdf`, false);
  }
  // Every other document also needs a session that is entitled to it. A leaked link alone opens nothing.
  const u = await currentUser();
  if (!u) return deny(403);
  const ok = (patientId: string | null, cap: Capability, visible: boolean) => (u.role === "patient" ? !!patientId && u.patient_id === patientId && visible : can(u, cap));
  const log = () => audit(u, "opened", kind, id);

  if (kind === "prescription") {
    const [r] = await sql`select r.*, p.name as patient, p.patient_no, p.dob, d.name as dname, d.qualification from prescriptions r join patients p on p.id = r.patient_id join doctors d on d.id = r.doctor_id where r.id = ${id}`;
    if (!r || !ok(r.patient_id, "clinical.read", r.status === "approved")) return deny(403);
    await log();
    return reply(await prescriptionPdf({ ...(r as never as Parameters<typeof prescriptionPdf>[0]), age: age(r.dob), doctor: { name: r.dname, qualification: r.qualification, registration: r.registration_snapshot } }), "application/pdf", `${r.rx_no}-v${r.version}.pdf`);
  }
  if (kind === "invoice") {
    const [i] = await sql`select i.*, p.name as patient, p.patient_no, d.name as dname, d.qualification, case when d.registration_verified then d.registration_number end as reg, (select coalesce(sum(amount), 0)::int from payments where invoice_id = i.id and status = 'captured') as paid from invoices i join patients p on p.id = i.patient_id left join doctors d on d.id = i.doctor_id where i.id = ${id}`;
    if (!i || !ok(i.patient_id, "billing", i.status !== "draft")) return deny(403);
    const items = await sql`select description, tooth, quantity, unit_price, tax_percent from invoice_items where invoice_id = ${id} order by sort`;
    await log();
    return reply(await invoicePdf({ ...(i as never as Parameters<typeof invoicePdf>[0]), items: [...items] as never, doctor: i.dname ? { name: i.dname, qualification: i.qualification, registration: i.reg } : null }), "application/pdf", `${i.number}.pdf`);
  }
  if (kind === "receipt") {
    const [r] = await sql`select y.*, i.number as invoice, i.total, i.patient_id, p.name as patient, p.patient_no, (select coalesce(sum(amount), 0)::int from payments where invoice_id = i.id and status = 'captured') as paid, case when d.registration_verified then d.registration_number end as registration
      from payments y join invoices i on i.id = y.invoice_id join patients p on p.id = i.patient_id left join doctors d on d.id = i.doctor_id where y.id = ${id} and y.receipt_no is not null`;
    if (!r || !ok(r.patient_id, "billing", true)) return deny(403);
    await log();
    return reply(await receiptPdf(r as never), "application/pdf", `${r.receipt_no}.pdf`);
  }
  if (kind === "file") {
    const [meta] = await sql`select patient_id, category, shared_with_patient from files where id = ${id}`;
    if (!meta || !ok(meta.patient_id, meta.category === "compliance" ? "compliance" : meta.category === "gallery" ? "content" : "clinical.read", meta.shared_with_patient)) return deny(403);
    const f = (await readFile(id))!;
    await log();
    return reply(f.data, f.mime, f.filename);
  }
  return deny(404);
}
