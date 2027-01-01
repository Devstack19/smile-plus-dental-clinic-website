import { requirePatient } from "@/lib/auth";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { fmtDate } from "@/lib/time";
import { Icon } from "@/components/ui/icons";
export const generateMetadata = pageMeta("/portal/records", (m) => ({ title: m.portal.nav.records, lead: m.portal.loginLead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), t = m.portal.records;
  const [visits, rx, files] = await Promise.all([
    sql`select v.id, v.visit_date, v.diagnosis, v.recommendations, v.procedure_done, v.follow_up_on, d.name as doctor from visits v join doctors d on d.id = v.doctor_id where v.patient_id = ${u.patient_id} and v.status = 'approved' and v.shared_with_patient order by v.visit_date desc`,
    sql`select r.id, r.rx_no, r.version, r.rx_date, d.name as doctor from prescriptions r join doctors d on d.id = r.doctor_id where r.patient_id = ${u.patient_id} and r.status = 'approved' order by r.rx_date desc`,
    sql`select id, label, filename, created_at from files where patient_id = ${u.patient_id} and shared_with_patient order by created_at desc`,
  ]);
  const doc = (href: string, a: string, b: string) => <li key={href} className="flex flex-wrap items-center justify-between gap-3 py-4"><span><span className="block text-lg font-semibold">{a}</span><span className="text-ink-soft">{b}</span></span><a className="btn btn-line btn-sm" href={href} target="_blank" rel="noopener" aria-label={`${m.common.download}: ${a}`}><Icon name="download" size={18} />{m.common.download}</a></li>;
  return <><h1 className="text-4xl">{m.portal.nav.records}</h1>
    <section className="mt-8"><h2 className="text-2xl">{t.visits}</h2>{visits.length ? visits.map((v) => <article key={v.id} className="border-b border-rule py-5"><h3 className="text-xl">{fmtDate(v.visit_date, l)}, {v.doctor}</h3><dl className="mt-2 space-y-1.5">{([[t.done, v.procedure_done], [t.diagnosis, v.diagnosis], [t.recommendations, v.recommendations], [t.followUp, v.follow_up_on && fmtDate(v.follow_up_on, l)]] as const).filter(([, x]) => x).map(([k, x]) => <div key={k} className="sm:grid sm:grid-cols-[11rem_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="whitespace-pre-line">{x}</dd></div>)}</dl></article>) : <p className="mt-3">{t.empty}</p>}</section>
    <section className="mt-10"><h2 className="text-2xl">{t.prescriptions}</h2>{rx.length ? <ul className="divide-y divide-rule">{rx.map((r) => doc(signedDocUrl("prescription", r.id), r.rx_no, `${fmtDate(r.rx_date, l)}, ${r.doctor}`))}</ul> : <p className="mt-3">{t.empty}</p>}</section>
    <section className="mt-10"><h2 className="text-2xl">{t.documents}</h2>{files.length ? <ul className="divide-y divide-rule">{files.map((f) => doc(signedDocUrl("file", f.id), f.label ?? f.filename, fmtDate(f.created_at, l)))}</ul> : <p className="mt-3">{t.empty}</p>}</section></>;
}
