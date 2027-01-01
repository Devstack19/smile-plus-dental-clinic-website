import "server-only";
import { createHmac } from "node:crypto";
import { sql, nextNumber, type Tx } from "./db";
import { safeEqual } from "./crypto";
import { isDemo } from "./env";
import { enqueue } from "./notify";
import { inr } from "./money";
import { istDate } from "./time";

/** Live keys stay refused until the clinic has approved them in writing and RAZORPAY_LIVE_APPROVED is set. Demo mode never calls Razorpay. */
export function razorpay() {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret, RAZORPAY_LIVE_APPROVED: live } = process.env;
  if (isDemo() || !id || !secret) return null;
  if (!id.startsWith("rzp_test_") && live !== "true") return null;
  return { id, secret, test: id.startsWith("rzp_test_") };
}
export const financialYear = (d = istDate()) => { const y = +d.slice(0, 4), a = +d.slice(5, 7) >= 4 ? y : y - 1; return `${String(a).slice(2)}${String(a + 1).slice(2)}`; };
export async function documentNumber(tx: Tx, prefix: "INV" | "EST" | "RCP" | "RX") { const fy = financialYear(); return `${prefix}-${fy}-${String(await nextNumber(tx, `${prefix}-${fy}`)).padStart(4, "0")}`; }

export async function balanceOf(tx: Tx, invoiceId: string) {
  const [i] = await tx`select * from invoices where id = ${invoiceId} for update`;
  if (!i || i.kind !== "invoice" || i.status !== "issued") return null;
  const [{ paid }] = await tx`select coalesce(sum(amount), 0)::int as paid from payments where invoice_id = ${invoiceId} and status = 'captured'`;
  return { invoice: i, paid: paid as number, due: i.total - paid };
}
export class PaymentError extends Error {}
/** Records money against an invoice while holding its row lock, so two payments can never exceed the balance. */
export async function recordPayment(p: { invoiceId: string; amount: number; method: "cash" | "upi" | "card" | "online"; reference?: string | null; userId?: string | null; simulated?: boolean }) {
  return sql.begin(async (tx) => {
    const b = await balanceOf(tx, p.invoiceId);
    if (!b) throw new PaymentError("This invoice cannot take payments.");
    if (p.amount <= 0 || p.amount > b.due) throw new PaymentError(`The balance is ${inr(b.due)}. Enter that amount or less.`);
    const receipt_no = await documentNumber(tx, "RCP");
    const [r] = await tx`insert into payments ${tx({ receipt_no, invoice_id: p.invoiceId, amount: p.amount, method: p.method, status: "captured", simulated: !!p.simulated, reference: p.reference || null, received_by: p.userId ?? null, paid_at: new Date() })} returning id`;
    const [pt] = await tx`select * from patients where id = ${b.invoice.patient_id}`;
    return { id: r.id as string, receipt_no, messages: await enqueue(tx, pt as never, "payment_receipt", { amount: inr(p.amount), ref: receipt_no }) };
  });
}

export async function createOrder(invoiceId: string, patientId: string) {
  const k = razorpay(); if (!k) return null;
  const [i] = await sql`select i.id, i.number, i.total - (select coalesce(sum(amount), 0) from payments where invoice_id = i.id and status = 'captured')::int as due from invoices i where i.id = ${invoiceId} and i.patient_id = ${patientId} and i.kind = 'invoice' and i.status = 'issued'`;
  if (!i || i.due <= 0) return null;
  const r = await fetch("https://api.razorpay.com/v1/orders", { method: "POST", headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${k.id}:${k.secret}`).toString("base64")}` }, body: JSON.stringify({ amount: i.due, currency: "INR", receipt: i.number }), signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Razorpay returned HTTP ${r.status}`);
  const o = (await r.json()) as { id: string };
  await sql`insert into payments ${sql({ invoice_id: invoiceId, amount: i.due, method: "online", status: "created", provider_order_id: o.id, reference: k.test ? "Razorpay test mode" : null })}`;
  return { order: o.id, key: k.id, amount: i.due as number, number: i.number as string };
}
/** Idempotent: the browser callback and the webhook may both arrive. A capture that would overpay is flagged for staff, never dropped. */
export async function captureOrder(orderId: string, paymentId: string) {
  return sql.begin(async (tx) => {
    const [y] = await tx`select * from payments where provider_order_id = ${orderId}`;
    if (!y) return { ok: false, messages: [] as string[] };
    const [i] = await tx`select * from invoices where id = ${y.invoice_id} for update`;
    const [cur] = await tx`select status from payments where id = ${y.id}`;
    if (cur.status === "captured") return { ok: true, messages: [] as string[] };
    const receipt_no = await documentNumber(tx, "RCP");
    await tx`update payments set status = 'captured', provider_payment_id = ${paymentId}, receipt_no = ${receipt_no}, paid_at = now() where id = ${y.id}`;
    const [{ paid }] = await tx`select sum(amount)::int as paid from payments where invoice_id = ${i.id} and status = 'captured'`;
    if (paid > i.total) await tx`insert into audit_logs (actor_name, actor_role, action, entity, entity_id) values ('Razorpay', 'system', 'overpayment: refund needed', 'invoice', ${i.id})`;
    const [pt] = await tx`select * from patients where id = ${i.patient_id}`;
    return { ok: true, messages: await enqueue(tx, pt as never, "payment_receipt", { amount: inr(y.amount), ref: receipt_no }) };
  });
}
export const checkoutSignatureOk = (order: string, payment: string, sig: string) => { const k = razorpay(); return !!k && safeEqual(sig, createHmac("sha256", k.secret).update(`${order}|${payment}`).digest("hex")); };
