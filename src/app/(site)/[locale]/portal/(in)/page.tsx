import Link from "next/link";
import { StatusPill } from "@/components/site/status-manager";
import { pick } from "@/i18n";
import { requirePatient } from "@/lib/auth";
import { sql } from "@/lib/db";
import { inr } from "@/lib/money";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { fmtDate, fmtDateLong, fmtTime, istDate } from "@/lib/time";
export const generateMetadata = pageMeta("/portal", (m) => ({ title: m.portal.title, lead: m.portal.loginLead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), t = m.portal, h = `/${l}/portal`;
  const [[p], [next], [bal], [plans], follow] = await Promise.all([
    sql`select patient_no from patients where id = ${u.patient_id}`,
    sql`select a.starts_at, a.status, a.reference, d.name as doctor, t.name_en, t.name_gu, t.name_hi from appointments a join doctors d on d.id = a.doctor_id join treatments t on t.id = a.treatment_id where a.patient_id = ${u.patient_id} and a.status in ('pending','confirmed') and a.starts_at > now() order by a.starts_at limit 1`,
    sql`select coalesce(sum(i.total - coalesce((select sum(amount) from payments where invoice_id = i.id and status = 'captured'), 0)), 0)::int as due from invoices i where i.patient_id = ${u.patient_id} and i.kind = 'invoice' and i.status = 'issued'`,
    sql`select count(*)::int as n from treatment_plans where patient_id = ${u.patient_id} and status = 'approved'`,
    sql`select follow_up_on from visits where patient_id = ${u.patient_id} and status = 'approved' and shared_with_patient and follow_up_on >= ${istDate()} order by follow_up_on limit 3`,
  ]);
  return <><h1 className="sr-only">{t.nav.home}</h1><section className="marble rounded-3xl border border-rule p-7 md:p-10"><h2 className="text-2xl">{t.next}</h2>{next ? <><p className="mt-3 font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight">{fmtDateLong(next.starts_at, l)}, {fmtTime(next.starts_at, l)}</p><p className="mt-2 text-lg">{pick(next, "name", l)}, {next.doctor}</p><div className="mt-4 flex flex-wrap items-center gap-4"><StatusPill status={next.status} m={m} /><Link className="link" href={`${h}/appointments`}>{m.booking.manage}</Link></div></> : <><p className="mt-3 text-lg">{t.noNext}</p><Link className="btn btn-metal mt-5" href={`/${l}/book`}>{m.nav.book}</Link></>}</section>
    <dl className="mt-8 divide-y divide-rule border-y border-rule text-lg">{[[t.outstanding, inr(bal.due), "/bills"], [t.plansWaiting, String(plans.n), "/plans"], [t.followUps, follow.length ? follow.map((f) => fmtDate(f.follow_up_on, l)).join(", ") : m.common.none, "/records"]].map(([k, v, to]) => <div key={k} className="flex flex-wrap justify-between gap-3 py-4"><dt><Link className="link" href={h + to}>{k}</Link></dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}<div className="flex justify-between gap-3 py-4"><dt>{t.patientNo}</dt><dd className="font-semibold">{p.patient_no}</dd></div></dl></>;
}
