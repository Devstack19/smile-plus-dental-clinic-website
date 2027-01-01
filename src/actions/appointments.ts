"use server";
import { after } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/auth";
import { availability, cancelBooking, createBooking, queueReminders, rescheduleBooking, setBookingStatus } from "@/lib/booking";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { dispatch } from "@/lib/notify";
import { can } from "@/lib/permissions";
import { normalisePhone } from "@/lib/phone";
import { addDays, isDate } from "@/lib/time";
import type { Out } from "./auth";
import { Problem, staff } from "./staff-core";
const uuid = z.uuid(), ok = (s: string) => uuid.safeParse(s).success;
const gone = () => new Problem("This record no longer exists.");

export async function staffSlots(doctorId: string, treatmentId: string, from: string, days: number, excludeId?: string): Promise<{ ok: true; slots: Record<string, string[]> } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u || !can(u, "appointments") || !ok(doctorId) || !ok(treatmentId) || !isDate(from) || days < 1 || days > 42 || (excludeId && !ok(excludeId))) return { ok: false, error: "generic" };
  return { ok: true, slots: await availability(doctorId, treatmentId, from, addDays(from, days - 1), { staff: true, excludeId }) };
}
export async function findPatients(q: string) {
  const u = await currentUser();
  if (!u || !can(u, "patients") || q.trim().length < 2) return [];
  const like = `%${q.trim().slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`, digits = q.replace(/\D/g, "");
  return [...(await sql`select id, name, phone, patient_no from patients where archived_at is null and (name ilike ${like} or patient_no ilike ${like} ${digits.length > 3 ? sql`or phone like ${`%${digits.slice(-10)}%`}` : sql``}) order by name limit 8`)].map((p) => ({ id: p.id as string, name: p.name as string, phone: p.phone as string, patient_no: p.patient_no as string }));
}
export type StaffBooking = { patientId: string | null; name: string; phone: string; locale: string; whatsapp: boolean; doctorId: string; treatmentId: string; date: string; time: string; note: string; followUp: boolean; source: "reception" | "phone"; key: string };
export async function staffBook(b: StaffBooking): Promise<Out> {
  return staff("appointments", async (u) => {
    if (![b.doctorId, b.treatmentId, b.key].every(ok) || !isDate(b.date) || !/^\d{2}:\d{2}$/.test(b.time)) throw new Problem("Choose a dentist, a treatment and a time.");
    let name = b.name.trim(), phone = normalisePhone(b.phone);
    if (b.patientId) { const [p] = ok(b.patientId) ? await sql`select name, phone from patients where id = ${b.patientId} and archived_at is null` : []; if (!p) throw gone(); name = p.name; phone = p.phone; }
    if (name.length < 2 || name.length > 120) throw new Problem("Enter the patient’s full name.");
    if (!phone) throw new Problem("Enter a 10-digit Indian mobile number.");
    const r = await createBooking({ doctorId: b.doctorId, treatmentId: b.treatmentId, date: b.date, time: b.time, name, phone, locale: z.enum(["en", "gu", "hi"]).catch("gu").parse(b.locale), note: b.note.slice(0, 300), whatsapp: b.whatsapp, sms: false, emailConsent: false, idempotencyKey: b.key, source: b.source === "phone" ? "phone" : "reception", patientId: b.patientId ?? undefined, followUp: b.followUp, actor: u.name, isDemo: isDemo() });
    await audit(u, "booked", "appointment", r.id);
    after(() => dispatch(r.messages));
    return { ok: true, message: `Booked. Reference ${r.reference}.`, to: `/admin/appointments/${r.id}` };
  });
}
export async function staffStatus(id: string, to: string): Promise<Out> {
  return staff("appointments", async (u) => { if (!ok(id)) throw gone(); const r = await setBookingStatus(id, to, u.name); await audit(u, to.replace("_", " "), "appointment", id); after(() => dispatch(r.messages)); return { ok: true, message: { confirmed: "Appointment confirmed.", checked_in: "Patient checked in.", completed: "Visit completed.", no_show: "Marked as missed." }[to] }; });
}
export async function staffMove(id: string, doctorId: string, date: string, time: string): Promise<Out> {
  return staff("appointments", async (u) => { if (!ok(id) || !ok(doctorId) || !isDate(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Problem("Choose a new time."); const r = await rescheduleBooking({ id, doctorId, date, time, actor: u.name, staff: true }); await audit(u, "moved", "appointment", id); after(() => dispatch(r.messages)); return { ok: true, message: "Appointment moved." }; });
}
export async function staffCancel(id: string, reason: string): Promise<Out> {
  return staff("appointments", async (u) => { if (!ok(id)) throw gone(); const r = await cancelBooking({ id, reason: reason.slice(0, 300), actor: u.name, staff: true }); await audit(u, "cancelled", "appointment", id); after(() => dispatch(r.messages)); return { ok: true, message: "Appointment cancelled." }; });
}
export async function sendReminders(): Promise<Out> {
  return staff("notifications", async (u) => { const ids = await queueReminders(); await dispatch(); await audit(u, "ran reminders", "notifications", null, { queued: ids.length }); return { ok: true, message: ids.length ? `${ids.length} reminder${ids.length === 1 ? "" : "s"} ${isDemo() ? "simulated" : "sent to the providers"}.` : "No reminders are due." }; });
}
export async function retryMessage(id: string): Promise<Out> {
  return staff("notifications", async (u) => { if (!ok(id)) throw gone(); const [n] = await sql`update notifications set status = 'queued', attempts = 0, error = null where id = ${id} and status = 'failed' returning id`; if (!n) throw new Problem("Only failed messages can be tried again."); await dispatch([id]); await audit(u, "retried", "notification", id); return { ok: true, message: "Tried again. The result is in the log." }; });
}
