"use server";
import { after } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { toPaise, totals } from "@/lib/money";
import { dispatch } from "@/lib/notify";
import { documentNumber, recordPayment } from "@/lib/payments";
import { can } from "@/lib/permissions";
import { istDate } from "@/lib/time";
import type { Out } from "./auth";
import { Problem, staff } from "./staff-core";
const ok = (s: unknown) => z.uuid().safeParse(s).success;
const inv = z.object({
  kind: z.enum(["invoice", "estimate"]), patientId: z.uuid("Choose a patient."), doctorId: z.union([z.literal(""), z.uuid()]), issueDate: z.iso.date("Enter a valid date."), dueDate: z.union([z.literal(""), z.iso.date()]),
  discount: z.number().min(0).max(1e7), discountReason: z.string().trim().max(200), notes: z.string().trim().max(2000),
  items: z.array(z.object({ treatmentId: z.union([z.literal(""), z.uuid()]), description: z.string().trim().min(1, "Every line needs a description.").max(200), tooth: z.string().trim().max(20), quantity: z.number().int().min(1, "Quantity must be 1 or more.").max(100), price: z.number().min(0, "Price cannot be negative.").max(1e7), tax: z.number().min(0).max(28) })).min(1, "Add at least one line.").max(40),
});
export type InvoiceInput = z.input<typeof inv>;
/** Totals are always worked out here. Figures shown in the browser are only a preview. */
export async function saveInvoice(id: string | null, input: InvoiceInput, issue: boolean): Promise<Out> {
  return staff("billing", async (u) => {
    const p = inv.safeParse(input); if (!p.success) throw new Problem(p.error.issues[0].message); const v = p.data;
    const items = v.items.map((i) => ({ treatment_id: i.treatmentId || null, description: i.description, tooth: i.tooth || null, quantity: i.quantity, unit_price: toPaise(i.price), tax_percent: i.tax }));
    const discount = toPaise(v.discount); if (discount > items.reduce((s, i) => s + i.quantity * i.unit_price, 0)) throw new Problem("The discount is larger than the bill.");
    if (v.dueDate && v.dueDate < v.issueDate) throw new Problem("The due date is before the invoice date.");
    const t = totals(items, discount);
    return sql.begin(async (tx) => {
      const [old] = id ? (ok(id) ? await tx`select * from invoices where id = ${id} for update` : []) : [undefined];
      if (id && (!old || old.status !== "draft")) throw new Problem("Only a draft can be changed. Void an issued invoice and make a new one.");
      // A discount someone else authorised survives an edit that leaves it alone.
      const same = old && old.discount === discount && old.discount_reason === v.discountReason;
      if (discount && !same && !can(u, "billing.discount")) throw new Problem("Only a dentist or administrator can give a discount.");
      if (discount && !v.discountReason) throw new Problem("Write the reason for the discount.");
      const row = { ...t, kind: v.kind, patient_id: v.patientId, doctor_id: v.doctorId || null, issue_date: v.issueDate, due_date: v.dueDate || null, notes: v.notes || null, discount_reason: discount ? v.discountReason : null, discount_by: discount ? (same ? old.discount_by : u.id) : null, status: issue ? "issued" : "draft" };
      const [r] = id ? await tx`update invoices set ${tx(row)} where id = ${id} returning id, number` : await tx`insert into invoices ${tx({ ...row, number: await documentNumber(tx, v.kind === "estimate" ? "EST" : "INV"), created_by: u.id })} returning id, number`;
      await tx`delete from invoice_items where invoice_id = ${r.id}`; await tx`insert into invoice_items ${tx(items.map((i, n) => ({ ...i, invoice_id: r.id, sort: n })))}`;
      await audit(u, issue ? "issued" : id ? "updated draft" : "drafted", v.kind, r.id, discount && !same ? { discount } : undefined, tx);
      return { ok: true, message: issue ? `${r.number} issued.` : "Draft saved.", to: `/admin/invoices/${r.id}` };
    });
  });
}
export async function deleteDraftInvoice(id: string): Promise<Out> { return staff("billing", async (u) => { const [r] = ok(id) ? await sql`update invoices set status = 'void' where id = ${id} and status = 'draft' returning id` : []; if (!r) throw new Problem("Only a draft can be discarded."); await audit(u, "discarded draft", "invoice", id); return { ok: true, message: "Draft discarded. Its number stays on record as void." }; }); }
export async function voidInvoice(id: string, reason: string): Promise<Out> {
  return staff("billing.void", async (u) => sql.begin(async (tx) => { const [i] = ok(id) ? await tx`select * from invoices where id = ${id} and status = 'issued' for update` : []; if (!i) throw new Problem("Only an issued document can be voided."); const [{ n }] = await tx`select count(*)::int as n from payments where invoice_id = ${id} and status = 'captured'`; if (n) throw new Problem("Reverse the payments on this invoice first."); await tx`update invoices set status = 'void', notes = concat_ws(E'\n', notes, ${`Voided: ${reason.slice(0, 300)}`}::text) where id = ${id}`; await audit(u, "voided", i.kind, id, { reason: reason.slice(0, 300) }, tx); return { ok: true, message: `${i.number} is void.` }; }));
}
export async function convertEstimate(id: string): Promise<Out> {
  return staff("billing", async (u) => sql.begin(async (tx) => {
    const [e] = ok(id) ? await tx`select * from invoices where id = ${id} and kind = 'estimate' and status = 'issued' for update` : []; if (!e) throw new Problem("Only an issued estimate can become an invoice.");
    const [r] = await tx`insert into invoices ${tx({ number: await documentNumber(tx, "INV"), kind: "invoice", patient_id: e.patient_id, doctor_id: e.doctor_id, converted_from: id, issue_date: istDate(), status: "draft", subtotal: e.subtotal, discount: e.discount, discount_reason: e.discount_reason, discount_by: e.discount_by, tax: e.tax, total: e.total, notes: e.notes, created_by: u.id })} returning id`;
    await tx`insert into invoice_items (invoice_id, treatment_id, description, tooth, quantity, unit_price, tax_percent, sort) select ${r.id}, treatment_id, description, tooth, quantity, unit_price, tax_percent, sort from invoice_items where invoice_id = ${id}`;
    await tx`update invoices set status = 'converted' where id = ${id}`; await audit(u, "converted to invoice", "estimate", id, undefined, tx); return { ok: true, message: "Draft invoice created from the estimate.", to: `/admin/invoices/${r.id}` };
  }));
}
export async function takePayment(id: string, _: Out | null, f: FormData): Promise<Out> {
  return staff("billing", async (u) => {
    const amount = Number(f.get("amount")), method = z.enum(["cash", "upi", "card", "online"]).safeParse(f.get("method")); const e: Record<string, string> = {};
    if (!Number.isFinite(amount) || amount <= 0) e.amount = "Enter the amount received."; if (!method.success) e.method = "Choose how it was paid."; if (!ok(id)) throw new Problem("This invoice no longer exists."); if (Object.keys(e).length) throw new Problem("", e);
    const r = await recordPayment({ invoiceId: id, amount: toPaise(amount), method: method.data!, reference: String(f.get("reference") ?? "").trim().slice(0, 100), userId: u.id, simulated: isDemo() });
    await audit(u, "recorded payment", "invoice", id, { receipt: r.receipt_no, method: method.data }); after(() => dispatch(r.messages)); return { ok: true, message: `Payment recorded. Receipt ${r.receipt_no}.` };
  });
}
export async function reversePayment(id: string, reason: string): Promise<Out> { return staff("billing.void", async (u) => { const [r] = ok(id) ? await sql`update payments set status = 'reversed', reference = concat_ws('. ', reference, ${`Reversed: ${reason.slice(0, 200)}`}::text) where id = ${id} and status = 'captured' returning receipt_no, invoice_id` : []; if (!r) throw new Problem("This payment has already been reversed."); await audit(u, "reversed payment", "invoice", r.invoice_id, { receipt: r.receipt_no, reason: reason.slice(0, 200) }); return { ok: true, message: `${r.receipt_no} reversed. Return the money to the patient separately.` }; }); }
