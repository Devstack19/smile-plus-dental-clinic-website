import { sql, pgCode, nextNumber, type Tx } from "./db";
import { bookingReference } from "./crypto";
import { enqueue } from "./notify";
import { getBookingSettings } from "./settings";
import { dayTimes, slotsForDate, type Schedule } from "./slots";
import { addDays, fmtDate, fmtTime, fromIst, istDate, istTime, type Loc } from "./time";

export type BookingErrorCode = "slot_taken" | "duplicate" | "too_many" | "unavailable" | "too_late";
export class BookingError extends Error {
  constructor(public code: BookingErrorCode) { super(code); }
}

export async function loadSchedule(tx: Tx, doctorId: string, treatmentId: string, from: string, to: string, opts: { excludeId?: string; staff?: boolean } = {}): Promise<Schedule | null> {
  const s = await getBookingSettings(tx);
  const [t] = await tx`select duration_minutes from treatments where id = ${treatmentId} ${opts.staff ? tx`` : tx`and bookable`}`;
  const [d] = await tx`select daily_limit from doctors where id = ${doctorId} and active ${opts.staff ? tx`` : tx`and accepts_online`}`;
  if (!t || !d) return null;
  const clinic = await tx`select weekday, opens as "from", closes as "to" from clinic_hours`;
  const doctor = await tx`select weekday, starts as "from", ends as "to" from doctor_availability where doctor_id = ${doctorId}`;
  const blocks = await tx`select starts_on, ends_on, start_time, end_time from blocked_periods where (doctor_id = ${doctorId} or doctor_id is null) and ends_on >= ${from} and starts_on <= ${to}`;
  const busy = await tx`select starts_at, ends_at from appointments where doctor_id = ${doctorId} and status in ('pending','confirmed','checked_in','completed')
    and starts_at >= ${fromIst(from, "00:00")} and starts_at < ${fromIst(addDays(to, 1), "00:00")} ${opts.excludeId ? tx`and id <> ${opts.excludeId}` : tx``}`;
  return {
    clinic: [...clinic] as never, doctor: [...doctor] as never, blocks: [...blocks] as never, busy: [...busy] as never,
    step: s.slotMinutes, duration: t.duration_minutes, dailyLimit: d.daily_limit,
    minNoticeMinutes: opts.staff ? 0 : s.minNoticeMinutes, maxAdvanceDays: opts.staff ? 365 : s.maxAdvanceDays,
  };
}

/** Open slots per day across a date range. Used by the public calendar and by reception. */
export async function availability(doctorId: string, treatmentId: string, from: string, to: string, opts: { excludeId?: string; staff?: boolean } = {}) {
  const s = await loadSchedule(sql, doctorId, treatmentId, from, to, opts);
  if (!s) throw new BookingError("unavailable"); // the dentist or treatment is no longer offered, which is not the same as "no free days"
  const out: Record<string, string[]> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) out[d] = slotsForDate(d, s);
  return out;
}

/** The same range with times that are already booked, so the public calendar can show a full day as full, not closed. */
export async function openings(doctorId: string, treatmentId: string, from: string, to: string) {
  const s = await loadSchedule(sql, doctorId, treatmentId, from, to);
  if (!s) throw new BookingError("unavailable");
  const slots: Record<string, string[]> = {}, taken: Record<string, string[]> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) { const x = dayTimes(d, s); slots[d] = x.free; if (x.taken.length) taken[d] = x.taken; }
  return { slots, taken };
}

/** Serialises every write to one dentist's day. The exclusion constraint is the second, independent guard. */
const lockDay = (tx: Tx, doctorId: string, date: string) => tx`select pg_advisory_xact_lock(hashtextextended(${`${doctorId}:${date}`}, 0))`;

async function claim(tx: Tx, doctorId: string, treatmentId: string, date: string, time: string, opts: { excludeId?: string; staff?: boolean }) {
  await lockDay(tx, doctorId, date);
  const s = await loadSchedule(tx, doctorId, treatmentId, date, date, opts);
  if (!s) throw new BookingError("unavailable");
  if (!slotsForDate(date, s).includes(time)) throw new BookingError("slot_taken");
  const start = fromIst(date, time);
  return { start, end: new Date(start.getTime() + s.duration * 60000) };
}

export const whenText = (d: Date, l: string) => `${fmtDate(d, l as Loc)}, ${fmtTime(d, l as Loc)}`;

export type NewBooking = {
  doctorId: string; treatmentId: string; date: string; time: string;
  name: string; phone: string; email?: string | null; locale: string; note?: string | null;
  whatsapp: boolean; sms: boolean; emailConsent: boolean;
  idempotencyKey?: string; source: "website" | "portal" | "reception" | "phone"; patientId?: string; followUp?: boolean; actor: string; isDemo: boolean;
};

export async function createBooking(b: NewBooking) {
  const staff = b.source === "reception" || b.source === "phone";
  const byKey = async () => b.idempotencyKey ? (await sql`select id, reference, status from appointments where idempotency_key = ${b.idempotencyKey}`)[0] : undefined;
  const existing = await byKey();
  if (existing) return { id: existing.id as string, reference: existing.reference as string, status: existing.status as string, messages: [] as string[] };
  try {
    return await sql.begin(async (tx) => {
      const settings = await getBookingSettings(tx);
      const { start, end } = await claim(tx, b.doctorId, b.treatmentId, b.date, b.time, { staff });
      await tx`select pg_advisory_xact_lock(hashtextextended(${`phone:${b.phone}`}, 1))`;
      if (!staff) {
        const [{ n }] = await tx`select count(*)::int as n from appointments a join patients p on p.id = a.patient_id where p.phone = ${b.phone} and a.starts_at > now() and a.status in ('pending','confirmed')`;
        if (n >= settings.maxActivePerPhone) throw new BookingError("too_many");
      }
      // One phone often serves a whole family, so a patient is matched on phone and name together.
      let [p] = b.patientId
        ? await tx`select * from patients where id = ${b.patientId}`
        : await tx`select * from patients where phone = ${b.phone} and lower(name) = lower(${b.name}) and archived_at is null order by created_at limit 1`;
      if (!p) {
        [p] = await tx`insert into patients ${tx({
          patient_no: `SPD-${String(await nextNumber(tx, "patient")).padStart(5, "0")}`, name: b.name, phone: b.phone, email: b.email || null, preferred_locale: b.locale,
          consent_whatsapp: b.whatsapp, consent_sms: b.sms, consent_email: b.emailConsent && !!b.email, consent_updated_at: new Date(), is_demo: b.isDemo,
        })} returning *`;
      } else {
        const [dup] = await tx`select 1 from appointments where patient_id = ${p.id} and status in ('pending','confirmed','checked_in') and (starts_at at time zone 'Asia/Kolkata')::date = ${b.date}`;
        if (dup) throw new BookingError("duplicate");
      }
      // The choices made for this booking govern its own messages. They do not silently rewrite an existing patient's stored preferences.
      const contact = staff || b.source === "portal" ? p : { ...p, email: b.email || null, preferred_locale: b.locale, consent_whatsapp: b.whatsapp, consent_sms: b.sms, consent_email: b.emailConsent && !!b.email };
      const status = staff || settings.autoConfirm ? "confirmed" : "pending";
      const [a] = await tx`insert into appointments ${tx({
        reference: bookingReference(), patient_id: p.id, doctor_id: b.doctorId, treatment_id: b.treatmentId, starts_at: start, ends_at: end, status, source: b.source,
        note: b.note || null, idempotency_key: b.idempotencyKey ?? null, consent_at: staff ? null : new Date(), is_follow_up: !!b.followUp,
      })} returning id, reference, status`;
      await tx`insert into appointment_events (appointment_id, event, actor) values (${a.id}, ${status === "confirmed" ? "booked and confirmed" : "requested"}, ${b.actor})`;
      const messages = await enqueue(tx, contact as never, status === "confirmed" ? "booking_confirmed" : "booking_received", { ref: a.reference, when: whenText(start, contact.preferred_locale) }, a.id);
      return { id: a.id as string, reference: a.reference as string, status: a.status as string, messages };
    });
  } catch (e) {
    // A retry can arrive while the first attempt is still committing. It then collides with its own booking, which is a success.
    if (e instanceof BookingError || ["23P01", "23505"].includes(pgCode(e) ?? "")) { const again = await byKey(); if (again) return { id: again.id as string, reference: again.reference as string, status: again.status as string, messages: [] as string[] }; }
    if (pgCode(e) === "23P01") throw new BookingError("slot_taken");
    throw e;
  }
}

type Change = { id: string; actor: string; staff: boolean };
async function lockAppointment(tx: Tx, c: Change) {
  const [a] = await tx`select * from appointments where id = ${c.id} for update`;
  if (!a || !["pending", "confirmed"].includes(a.status)) throw new BookingError("unavailable");
  const { changeNoticeHours } = await getBookingSettings(tx);
  if (!c.staff && a.starts_at.getTime() - Date.now() < changeNoticeHours * 36e5) throw new BookingError("too_late");
  return a;
}

export async function rescheduleBooking(c: Change & { date: string; time: string; doctorId?: string }) {
  try {
    return await sql.begin(async (tx) => {
      const a = await lockAppointment(tx, c);
      const doctorId = c.doctorId ?? a.doctor_id;
      const { start, end } = await claim(tx, doctorId, a.treatment_id, c.date, c.time, { staff: true, excludeId: a.id });
      const settings = await getBookingSettings(tx);
      if (!c.staff && (start.getTime() < Date.now() + settings.minNoticeMinutes * 6e4 || c.date > addDays(istDate(), settings.maxAdvanceDays))) throw new BookingError("unavailable");
      const status = c.staff || settings.autoConfirm ? "confirmed" : "pending";
      await tx`update appointments set doctor_id = ${doctorId}, starts_at = ${start}, ends_at = ${end}, status = ${status}, reminder_sent_at = null, updated_at = now() where id = ${a.id}`;
      await tx`insert into appointment_events (appointment_id, event, detail, actor) values (${a.id}, 'moved', ${`${whenText(a.starts_at, "en")} to ${whenText(start, "en")}`}, ${c.actor})`;
      const [p] = await tx`select * from patients where id = ${a.patient_id}`;
      const params = { ref: a.reference, when: whenText(start, p.preferred_locale) };
      return { status, messages: await enqueue(tx, p as never, status === "confirmed" ? "booking_rescheduled" : "booking_received", params, a.id) };
    });
  } catch (e) {
    if (pgCode(e) === "23P01") throw new BookingError("slot_taken");
    throw e;
  }
}

export async function cancelBooking(c: Change & { reason?: string }) {
  return sql.begin(async (tx) => {
    const a = await lockAppointment(tx, c);
    await tx`update appointments set status = 'cancelled', cancel_reason = ${c.reason || null}, updated_at = now() where id = ${a.id}`;
    await tx`insert into appointment_events (appointment_id, event, detail, actor) values (${a.id}, 'cancelled', ${c.reason || null}, ${c.actor})`;
    const [p] = await tx`select * from patients where id = ${a.patient_id}`;
    return { messages: await enqueue(tx, p as never, "booking_cancelled", { ref: a.reference, when: whenText(a.starts_at, p.preferred_locale) }, a.id) };
  });
}

const NEXT: Record<string, string[]> = { pending: ["confirmed"], confirmed: ["checked_in", "no_show"], checked_in: ["completed"], no_show: [], completed: [], cancelled: [] };
export const nextStatuses = (s: string) => NEXT[s] ?? [];
export async function setBookingStatus(id: string, to: string, actor: string) {
  return sql.begin(async (tx) => {
    const [a] = await tx`select * from appointments where id = ${id} for update`;
    if (!a || !nextStatuses(a.status).includes(to)) throw new BookingError("unavailable");
    await tx`update appointments set status = ${to}, updated_at = now() where id = ${id}`;
    await tx`insert into appointment_events (appointment_id, event, actor) values (${id}, ${to.replace("_", " ")}, ${actor})`;
    if (to !== "confirmed") return { messages: [] as string[] };
    const [p] = await tx`select * from patients where id = ${a.patient_id}`;
    return { messages: await enqueue(tx, p as never, "booking_confirmed", { ref: a.reference, when: whenText(a.starts_at, p.preferred_locale) }, id) };
  });
}

/** Called by the scheduler. Queues a reminder for confirmed visits 2–26 hours ahead, and follow-up prompts due in two days. */
export async function queueReminders() {
  return sql.begin(async (tx) => {
    const due = await tx`update appointments set reminder_sent_at = now() where status = 'confirmed' and reminder_sent_at is null and starts_at between now() + interval '2 hours' and now() + interval '26 hours' returning id, reference, starts_at, patient_id`;
    const ids: string[] = [];
    for (const a of due) {
      const [p] = await tx`select * from patients where id = ${a.patient_id}`;
      ids.push(...(await enqueue(tx, p as never, "reminder", { ref: a.reference, when: whenText(a.starts_at, p.preferred_locale) }, a.id)));
    }
    const target = addDays(istDate(), 2);
    const follow = await tx`select distinct on (p.id) p.*, v.follow_up_on from visits v join patients p on p.id = v.patient_id
      where v.status = 'approved' and v.follow_up_on = ${target}
      and not exists (select 1 from appointments a where a.patient_id = p.id and a.status in ('pending','confirmed') and a.starts_at > now())
      and not exists (select 1 from notifications n where n.patient_id = p.id and n.template = 'follow_up' and n.created_at > now() - interval '7 days')`;
    for (const p of follow) ids.push(...(await enqueue(tx, p as never, "follow_up", { when: fmtDate(p.follow_up_on, p.preferred_locale) })));
    return ids;
  });
}
export { istTime };
