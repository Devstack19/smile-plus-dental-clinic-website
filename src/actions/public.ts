"use server";
import { after } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { audit, visitor } from "@/lib/audit";
import { availability, BookingError, cancelBooking, createBooking, rescheduleBooking } from "@/lib/booking";
import { dispatch } from "@/lib/notify";
import { isDemo } from "@/lib/env";
import { normalisePhone } from "@/lib/phone";
import { randomCode, signedDocUrl } from "@/lib/crypto";
import { addDays, isDate } from "@/lib/time";
import { locales, type Messages } from "@/i18n";

export type ErrorCode = keyof Messages["errors"];
export type Fail = { ok: false; error?: ErrorCode; fields?: Record<string, ErrorCode> };
type Ok<T> = { ok: true } & T;
const fail = (error: ErrorCode): Fail => ({ ok: false, error });

const id = z.uuid();
const date = z.string().refine(isDate, "date");
const time = z.string().regex(/^\d{2}:\d{2}$/);
const phone = z.string().transform((v, c) => normalisePhone(v) ?? (c.addIssue({ code: "custom", message: "phone" }), z.NEVER));
const fieldErrors = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), (["phone", "name", "email", "consent", "date", "tooLong", "rating"].includes(i.message) ? i.message : "required") as ErrorCode]));

async function guard<T>(fn: () => Promise<T | Fail>): Promise<T | Fail> {
  try { return await fn(); } catch (e) {
    if (e instanceof BookingError) return fail(e.code);
    console.error("public action failed", e instanceof Error ? e.message : "unknown");
    return fail("generic");
  }
}

export async function getAvailability(doctorId: string, treatmentId: string, from: string, days: number) {
  return guard(async () => {
    const v = z.object({ doctorId: id, treatmentId: id, from: date, days: z.number().int().min(1).max(42) }).safeParse({ doctorId, treatmentId, from, days });
    if (!v.success) return fail("unavailable");
    if (!(await rateLimit(`avail:${await clientIp()}`, 120, 60))) return fail("rate");
    return { ok: true as const, slots: await availability(doctorId, treatmentId, from, addDays(from, days - 1)) };
  });
}

const booking = z.object({
  doctorId: id, treatmentId: id, date, time, locale: z.enum(locales), key: z.uuid(),
  name: z.string().trim().min(2, "name").max(120, "tooLong").regex(/^[\p{L}\p{M}][\p{L}\p{M}\p{Zs}.'’-]*$/u, "name"),
  phone, email: z.union([z.literal(""), z.email("email").max(200, "tooLong")]), note: z.string().trim().max(300, "tooLong"),
  privacy: z.literal(true, "consent"), whatsapp: z.boolean(), sms: z.boolean(), emailConsent: z.boolean(),
});
export type BookingInput = z.input<typeof booking>;
export type BookingDone = Ok<{ reference: string; status: string; pdf: string; message: string | null }>;

export async function submitBooking(input: BookingInput): Promise<BookingDone | Fail> {
  return guard(async () => {
    const v = booking.safeParse(input);
    if (!v.success) return { ok: false, fields: fieldErrors(v.error) } as Fail;
    const ip = await clientIp();
    if (!(await rateLimit(`book:${ip}`, 8, 600)) || !(await rateLimit(`book:${v.data.phone}`, 5, 3600))) return fail("rate");
    const r = await createBooking({ ...v.data, idempotencyKey: v.data.key, source: "website", actor: "Patient, on the website", isDemo: isDemo() });
    await audit(visitor, "booked", "appointment", r.id);
    after(() => dispatch(r.messages));
    const [m] = isDemo() ? await sql`select body from notifications where appointment_id = ${r.id} and channel = 'whatsapp' and status <> 'skipped' order by created_at limit 1` : [];
    return { ok: true as const, reference: r.reference, status: r.status, pdf: signedDocUrl("appointment", r.id, 3600), message: m?.body ?? null };
  });
}

const lookup = z.object({ reference: z.string().trim().toUpperCase().regex(/^SP-[A-Z0-9]{4}-[A-Z0-9]{4}$/), phone });
async function find(reference: string, ph: string) {
  const v = lookup.safeParse({ reference, phone: ph });
  // Failed lookups are throttled per address, so references cannot be guessed.
  if (!(await rateLimit(`lookup:${await clientIp()}`, 20, 600))) throw new Limited();
  if (!v.success) return null;
  const [a] = await sql`select a.id, a.reference, a.status, a.starts_at, a.doctor_id, a.treatment_id, d.name as doctor, t.name_en, t.name_gu, t.name_hi
    from appointments a join patients p on p.id = a.patient_id join doctors d on d.id = a.doctor_id join treatments t on t.id = a.treatment_id where a.reference = ${v.data.reference} and p.phone = ${v.data.phone}`;
  return a ?? null;
}
class Limited extends Error {}
export type Found = { reference: string; status: string; starts_at: string; doctor_id: string; treatment_id: string; doctor: string; name_en: string; name_gu: string; name_hi: string; pdf: string; events: { event: string; created_at: string }[] };

export async function findAppointment(reference: string, ph: string): Promise<Ok<{ appointment: Found | null }> | Fail> {
  return guard(async () => {
    try {
      const a = await find(reference, ph);
      if (!a) return { ok: true as const, appointment: null };
      const events = await sql`select event, created_at from appointment_events where appointment_id = ${a.id} order by created_at`;
      const { id: aid, ...rest } = a;
      return { ok: true as const, appointment: JSON.parse(JSON.stringify({ ...rest, events, pdf: signedDocUrl("appointment", aid, 3600) })) as Found };
    } catch (e) { if (e instanceof Limited) return fail("rate"); throw e; }
  });
}
export async function changeAppointment(reference: string, ph: string, to: { date: string; time: string } | { cancel: true; reason: string }): Promise<Ok<object> | Fail> {
  return guard(async () => {
    try {
      const a = await find(reference, ph);
      if (!a) return fail("unavailable");
      const base = { id: a.id, actor: "Patient, on the website", staff: false };
      let r;
      if ("cancel" in to) r = await cancelBooking({ ...base, reason: z.string().trim().max(300).catch("").parse(to.reason) });
      else {
        const v = z.object({ date, time }).safeParse(to);
        if (!v.success) return fail("date");
        r = await rescheduleBooking({ ...base, ...v.data });
      }
      await audit(visitor, "cancel" in to ? "cancelled" : "moved", "appointment", a.id);
      after(() => dispatch(r.messages));
      return { ok: true as const };
    } catch (e) { if (e instanceof Limited) return fail("rate"); throw e; }
  });
}

const message = z.object({
  kind: z.enum(["enquiry", "feedback", "grievance"]), name: z.string().trim().min(2, "name").max(120, "tooLong"), phone: z.union([z.literal("").transform(() => null), phone]),
  email: z.union([z.literal(""), z.email("email").max(200, "tooLong")]), body: z.string().trim().min(3, "required").max(2000, "tooLong"), rating: z.number().int().min(1).max(5).nullable(), website: z.string(),
}).refine((v) => v.kind !== "feedback" || v.rating, { path: ["rating"], message: "rating" });
export async function sendMessage(input: z.input<typeof message>): Promise<Ok<{ reference: string }> | Fail> {
  return guard(async () => {
    const v = message.safeParse(input);
    if (!v.success) return { ok: false, fields: fieldErrors(v.error) } as Fail;
    const reference = `MSG-${randomCode(6)}`;
    if (v.data.website) return { ok: true as const, reference }; // honeypot: bots fill the hidden field
    if (!(await rateLimit(`msg:${await clientIp()}`, 5, 600))) return fail("rate");
    const { website: _unused, ...row } = v.data;
    await sql`insert into messages ${sql({ ...row, email: row.email || null, reference })}`;
    return { ok: true as const, reference };
  });
}
