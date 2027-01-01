import Link from "next/link";
import { OwnAppointment } from "@/components/portal/forms";
import { StatusPill } from "@/components/site/status-manager";
import { pick } from "@/i18n";
import { requirePatient } from "@/lib/auth";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { getBookingSettings } from "@/lib/settings";
import { addDays, fmtDateLong, fmtTime, istDate } from "@/lib/time";
export const generateMetadata = pageMeta("/portal/appointments", (m) => ({ title: m.portal.nav.appointments, lead: m.portal.loginLead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), s = await getBookingSettings(), t = m.portal;
  const rows = await sql`select a.*, a.starts_at > now() as future, a.starts_at > now() + make_interval(hours => ${s.changeNoticeHours}::int) as changeable, d.name as doctor, t.name_en, t.name_gu, t.name_hi from appointments a join doctors d on d.id = a.doctor_id join treatments t on t.id = a.treatment_id where a.patient_id = ${u.patient_id} order by a.starts_at desc limit 200`;
  const live = rows.filter((a) => a.future && ["pending", "confirmed"].includes(a.status)).reverse(), past = rows.filter((a) => !live.includes(a));
  const item = (a: (typeof rows)[number], on: boolean) => <li key={a.id} className="py-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-display text-2xl">{fmtDateLong(a.starts_at, l)}, {fmtTime(a.starts_at, l)}</p><p className="text-ink-soft">{pick(a, "name", l)}, {a.doctor}. {a.reference}</p></div><StatusPill status={a.status} m={m} /></div>{on && <>{a.changeable ? <OwnAppointment m={m} locale={l} a={{ id: a.id, doctor_id: a.doctor_id, treatment_id: a.treatment_id }} maxDate={addDays(istDate(), s.maxAdvanceDays)} /> : <p className="mt-3">{m.status.tooLate}</p>}<p className="mt-4"><a className="link" href={`${signedDocUrl("appointment", a.id)}&l=${l}`}>{m.booking.downloadPdf}</a></p></>}</li>;
  return <><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">{t.nav.appointments}</h1><Link href={`/${l}/book`} className="btn btn-metal btn-sm">{m.nav.book}</Link></div>
    <h2 className="mt-8 text-2xl">{t.upcoming}</h2>{live.length ? <ul className="divide-y divide-rule">{live.map((a) => item(a, true))}</ul> : <p className="mt-3">{t.noNext}</p>}<h2 className="mt-10 text-2xl">{t.past}</h2>{past.length ? <ul className="divide-y divide-rule">{past.map((a) => item(a, false))}</ul> : <p className="mt-3">{m.common.none}</p>}</>;
}
