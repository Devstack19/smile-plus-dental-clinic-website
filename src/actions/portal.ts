"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { locales, type Messages } from "@/i18n";
import { audit } from "@/lib/audit";
import { clientIp, currentUser, endSession, startSession, type SessionUser } from "@/lib/auth";
import { BookingError, cancelBooking, rescheduleBooking } from "@/lib/booking";
import { hashPassword, safeEqual, sha256, verifyPassword } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { dispatch } from "@/lib/notify";
import { captureOrder, checkoutSignatureOk, createOrder, PaymentError, recordPayment } from "@/lib/payments";
import { normalisePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { isDate } from "@/lib/time";

type Code = keyof Messages["errors"];
export type Res = { ok: true } | { ok: false; error: Code; field?: string };
const no = (error: Code, field?: string): Res => ({ ok: false, error, field });

/** Every action below resolves the patient from the session. No action accepts a patient id from the browser. */
async function asPatient(fn: (u: SessionUser & { patient_id: string }) => Promise<Res>): Promise<Res> {
  const u = await currentUser();
  if (!u || u.role !== "patient" || !u.patient_id) return no("login");
  try { const r = await fn(u as SessionUser & { patient_id: string }); if (r.ok) refresh(); return r; } catch (e) {
    if (e instanceof BookingError) return no(e.code);
    if (e instanceof PaymentError) return no("unavailable");
    console.error("portal action failed", e instanceof Error ? e.message : "unknown"); return no("generic");
  }
}

export async function portalLogin(phoneIn: string, password: string): Promise<Res> {
  const phone = normalisePhone(String(phoneIn)), pw = String(password).slice(0, 200);
  if (!(await rateLimit(`plogin:${await clientIp()}`, 15, 900))) return no("rate");
  const found = phone ? await sql`select id, name, role, password_hash, locked_until from users where phone = ${phone} and role = 'patient' and active and password_hash is not null limit 5` : [];
  if (found.some((u) => u.locked_until && u.locked_until > new Date())) return no("locked");
  let hit = null;
  for (const u of found) if (await verifyPassword(pw, u.password_hash)) hit = u;
  if (!found.length) await verifyPassword(pw, null);
  if (!hit) {
    if (found.length) await sql`update users set failed_attempts = failed_attempts + 1, locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' end where id in ${sql(found.map((u) => u.id))}`;
    return no("login");
  }
  await sql`update users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = ${hit.id}`;
  await startSession(hit.id);
  await audit(hit as never, "signed in", "portal", hit.id);
  return { ok: true };
}

export async function portalActivate(phoneIn: string, codeIn: string, password: string): Promise<Res> {
  const phone = normalisePhone(String(phoneIn)), code = String(codeIn).toUpperCase().replace(/[^A-Z0-9]/g, ""), pw = String(password);
  if (pw.length < 10 || pw.length > 200) return no("password", "password");
  if (!(await rateLimit(`pact:${await clientIp()}`, 15, 900)) || !phone) return no("code", "code");
  const rows = await sql`select v.id, v.code_hash, v.patient_id, p.name from portal_invites v join patients p on p.id = v.patient_id where p.phone = ${phone} and p.archived_at is null and v.used_at is null and v.expires_at > now() and v.attempts < 5`;
  const v = rows.find((r) => safeEqual(r.code_hash, sha256(code)));
  if (!v) { if (rows.length) await sql`update portal_invites set attempts = attempts + 1 where id in ${sql(rows.map((r) => r.id))}`; return no("code", "code"); }
  const hash = await hashPassword(pw);
  const id = await sql.begin(async (tx) => {
    const [used] = await tx`update portal_invites set used_at = now() where id = ${v.id} and used_at is null returning id`;
    if (!used) return null;
    const [u] = await tx`insert into users (role, name, phone, password_hash, patient_id) values ('patient', ${v.name}, ${phone}, ${hash}, ${v.patient_id})
      on conflict (patient_id) do update set password_hash = excluded.password_hash, phone = excluded.phone, name = excluded.name, active = true, failed_attempts = 0, locked_until = null returning id`;
    await tx`delete from sessions where user_id = ${u.id}`;
    return u.id as string;
  });
  if (!id) return no("code", "code");
  await startSession(id);
  await audit({ id: null, name: v.name, role: "patient" }, "activated portal", "portal", id);
  return { ok: true };
}
export async function portalLogout(locale: string) { await endSession(); redirect(`/${(locales as readonly string[]).includes(locale) ? locale : "en"}/portal/login`); }

const text = z.string().trim().max(2000).transform((v) => v || null);
const history = z.object({ conditions: text, allergies: text, medications: text, previous_procedures: text, dental_history: text, tobacco: z.string().trim().max(200).transform((v) => v || null), pregnancy: z.string().trim().max(200).transform((v) => v || null) });
export async function sendHistory(input: z.input<typeof history>) {
  return asPatient(async (u) => {
    const v = history.safeParse(input);
    if (!v.success) return no("tooLong", String(v.error.issues[0].path[0]));
    if (!Object.values(v.data).some(Boolean)) return no("required", "conditions");
    if (!(await rateLimit(`hist:${u.id}`, 10, 3600))) return no("rate");
    const [r] = await sql`insert into medical_histories ${sql({ ...v.data, patient_id: u.patient_id, source: "patient", created_by: u.id })} returning id`;
    await audit(u, "submitted", "medical history", r.id);
    return { ok: true };
  });
}
export async function answerPlan(id: string, answer: "accepted" | "declined") {
  return asPatient(async (u) => {
    if (!z.uuid().safeParse(id).success || !["accepted", "declined"].includes(answer)) return no("unavailable");
    const r = await sql`update treatment_plans set status = ${answer}, patient_response_at = now() where id = ${id} and patient_id = ${u.patient_id} and status = 'approved' returning id`;
    if (!r.length) return no("unavailable");
    await audit(u, answer, "treatment plan", id);
    return { ok: true };
  });
}
export async function changeOwn(id: string, to: { date: string; time: string } | { cancel: true; reason: string }) {
  return asPatient(async (u) => {
    const [a] = z.uuid().safeParse(id).success ? await sql`select id from appointments where id = ${id} and patient_id = ${u.patient_id}` : [];
    if (!a) return no("unavailable");
    const base = { id: a.id, actor: "Patient, in the portal", staff: false };
    let r;
    if ("cancel" in to) r = await cancelBooking({ ...base, reason: String(to.reason).slice(0, 300) });
    else { if (!isDate(to.date) || !/^\d{2}:\d{2}$/.test(to.time)) return no("date"); r = await rescheduleBooking({ ...base, date: to.date, time: to.time }); }
    await audit(u, "cancel" in to ? "cancelled" : "moved", "appointment", a.id);
    after(() => dispatch(r.messages));
    return { ok: true };
  });
}
const prefs = z.object({ email: z.union([z.literal(""), z.email().max(200)]), address: z.string().trim().max(300), emergency: z.string().trim().max(120), locale: z.enum(locales), whatsapp: z.boolean(), sms: z.boolean(), emailOk: z.boolean() });
export async function saveProfile(input: z.input<typeof prefs>) {
  return asPatient(async (u) => {
    const v = prefs.safeParse(input);
    if (!v.success) return no(v.error.issues[0].path[0] === "email" ? "email" : "tooLong", String(v.error.issues[0].path[0]));
    const p = v.data;
    await sql`update patients set email = ${p.email || null}, address = ${p.address || null}, emergency_contact = ${p.emergency || null}, preferred_locale = ${p.locale},
      consent_updated_at = case when (consent_whatsapp, consent_sms, consent_email) is distinct from (${p.whatsapp}::boolean, ${p.sms}::boolean, ${p.emailOk && !!p.email}::boolean) then now() else consent_updated_at end,
      consent_whatsapp = ${p.whatsapp}, consent_sms = ${p.sms}, consent_email = ${p.emailOk && !!p.email}, updated_at = now() where id = ${u.patient_id}`;
    await audit(u, "updated", "own profile", u.patient_id, { whatsapp: p.whatsapp, sms: p.sms, email: p.emailOk });
    return { ok: true };
  });
}
export async function changePassword(current: string, next: string) {
  return asPatient(async (u) => {
    if (next.length < 10 || next.length > 200) return no("password", "next");
    if (!(await rateLimit(`pw:${u.id}`, 6, 900))) return no("rate");
    const [row] = await sql`select password_hash from users where id = ${u.id}`;
    if (!(await verifyPassword(current, row.password_hash))) return no("current", "current");
    await sql`update users set password_hash = ${await hashPassword(next)} where id = ${u.id}`;
    await sql`delete from sessions where user_id = ${u.id} and id <> ${u.session_id}`;
    await audit(u, "changed password", "portal", u.id);
    return { ok: true };
  });
}
export async function sendPrivacyRequest(kind: string, details: string) {
  return asPatient(async (u) => {
    const k = z.enum(["access", "correction", "erasure", "withdraw_consent", "nominate"]).safeParse(kind);
    if (!k.success) return no("required", "kind");
    if (!(await rateLimit(`priv:${u.id}`, 10, 86400))) return no("rate");
    const [r] = await sql`insert into privacy_requests (patient_id, kind, details) values (${u.patient_id}, ${k.data}, ${details.trim().slice(0, 1000) || null}) returning id`;
    await audit(u, "requested", "privacy request", r.id, { kind: k.data });
    return { ok: true };
  });
}

// ── Payments ──
const owns = async (u: { patient_id: string }, invoiceId: string) => z.uuid().safeParse(invoiceId).success && (await sql`select id, total - (select coalesce(sum(amount), 0) from payments where invoice_id = i.id and status = 'captured')::int as due from invoices i where id = ${invoiceId} and patient_id = ${u.patient_id} and kind = 'invoice' and status = 'issued'`)[0];
/** Presentation mode only. Recorded and labelled as simulated everywhere it appears. */
export async function simulatePayment(invoiceId: string) {
  return asPatient(async (u) => {
    const i = isDemo() && (await owns(u, invoiceId));
    if (!i || i.due <= 0) return no("unavailable");
    const r = await recordPayment({ invoiceId, amount: i.due, method: "online", simulated: true, reference: "Simulated, no money moved" });
    await audit(u, "simulated payment", "invoice", invoiceId);
    after(() => dispatch(r.messages));
    return { ok: true };
  });
}
export async function startPayment(invoiceId: string): Promise<{ ok: true; order: string; key: string; amount: number; number: string } | { ok: false }> {
  const u = await currentUser();
  if (u?.role !== "patient" || !u.patient_id || !z.uuid().safeParse(invoiceId).success) return { ok: false };
  const o = await createOrder(invoiceId, u.patient_id).catch(() => null);
  return o ? { ok: true, ...o } : { ok: false };
}
export async function finishPayment(r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  return asPatient(async (u) => {
    if (!checkoutSignatureOk(String(r.razorpay_order_id), String(r.razorpay_payment_id), String(r.razorpay_signature))) return no("generic");
    const [own] = await sql`select 1 from payments y join invoices i on i.id = y.invoice_id where y.provider_order_id = ${r.razorpay_order_id} and i.patient_id = ${u.patient_id}`;
    if (!own) return no("unavailable");
    const c = await captureOrder(r.razorpay_order_id, r.razorpay_payment_id);
    after(() => dispatch(c.messages));
    return { ok: true };
  });
}
