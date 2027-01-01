import { notFound } from "next/navigation";
import { z } from "zod";
import { AppointmentActions } from "@/components/admin/appointment-forms";
import { Head, KV, More, Panel, Pill } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { nextStatuses } from "@/lib/booking";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { refOptions } from "@/lib/list";
import { showPhone } from "@/lib/phone";
import { resources } from "@/lib/resources";
import { addDays, fmtDateLong, fmtDateTime, fmtTime, istDate } from "@/lib/time";
export const metadata = { title: "Appointment" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("appointments"); const { id } = await params;
  const [a] = z.uuid().safeParse(id).success ? await sql`select a.*, p.name as patient, p.phone, p.patient_no, p.medical_alert, t.name_en as treatment, d.name as doctor from appointments a join patients p on p.id = a.patient_id join treatments t on t.id = a.treatment_id join doctors d on d.id = a.doctor_id where a.id = ${id}` : [];
  if (!a) notFound();
  const [events, msgs, doctors] = await Promise.all([sql`select * from appointment_events where appointment_id = ${id} order by created_at`, sql`select * from notifications where appointment_id = ${id} order by created_at`, refOptions("select id, name as label from doctors where active order by sort")]);
  const S = Object.fromEntries(resources.appointments.columns.find((c) => c.key === "status")!.labels ? Object.entries(resources.appointments.columns.find((c) => c.key === "status")!.labels!) : []), N = resources.notifications.columns.find((c) => c.key === "status")!.labels!;
  return <><Head title={`${fmtDateLong(a.starts_at)}, ${fmtTime(a.starts_at)}`} lead={<><Pill s={a.status} label={S[a.status]} /> <span className="ml-2">{a.reference}</span></>}><More href={`/admin/appointments?date=${istDate(a.starts_at)}`}>Back to calendar</More></Head>
    <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]"><Panel><KV rows={[["Patient", <More key="p" href={`/admin/patients/${a.patient_id}`}>{a.patient}, {a.patient_no}</More>], ["Mobile", <a key="t" className="link" href={`tel:${a.phone}`}>{showPhone(a.phone)}</a>], ["Visit for", a.treatment], ["Dentist", a.doctor], ["Follow-up visit", a.is_follow_up ? "Yes" : "No"], ["Booked via", a.source], ["Patient’s note", a.note], ["Cancellation reason", a.cancel_reason], ["Booking consent", a.consent_at && fmtDateTime(a.consent_at)]]} /><div className="mt-6"><AppointmentActions id={id} status={a.status} next={nextStatuses(a.status)} doctorId={a.doctor_id} treatmentId={a.treatment_id} doctors={doctors} maxDate={addDays(istDate(), 365)} /></div><p className="mt-6 flex flex-wrap gap-6"><a className="link" href={`${signedDocUrl("appointment", id)}&l=en`}>Download confirmation</a><More href={`/admin/invoices/new?patient=${a.patient_id}&appointment=${id}`}>Create invoice</More></p></Panel>
      <div className="grid content-start gap-6"><Panel title="History"><ol className="space-y-2">{events.map((e) => <li key={e.id}><span className="font-semibold first-letter:uppercase inline-block">{e.event}</span>{e.detail && `: ${e.detail}`}<span className="block text-ink-soft">{e.actor}, {fmtDateTime(e.created_at)}</span></li>)}</ol></Panel>
        <Panel title="Messages">{msgs.length ? <ul className="space-y-4">{msgs.map((n) => <li key={n.id}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink-soft">{{ whatsapp: "WhatsApp", sms: "SMS", email: "Email" }[n.channel as string]}, {fmtDateTime(n.created_at)}</span><Pill s={n.status} label={N[n.status]} /></div>{n.status === "skipped" ? <p className="mt-1">{n.error}</p> : <p lang={n.locale} className="mt-1.5 rounded-2xl rounded-tl-sm bg-[#e9efea] px-4 py-3">{n.body}</p>}</li>)}</ul> : <p className="text-ink-soft">No messages.</p>}</Panel></div></div></>;
}
