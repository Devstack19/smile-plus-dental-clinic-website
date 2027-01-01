import { Notice, PageHead } from "@/components/site/blocks";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
import { fmtDate } from "@/lib/time";
export const generateMetadata = pageMeta("/registrations", (m) => m.registrations);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), r = m.registrations, docs = d.doctors.filter((x) => x.registration_number);
  return <><PageHead title={r.title} lead={r.lead} /><div className="wrap max-w-5xl space-y-10 py-14">
    {docs.map((x) => <p key={x.id} className="text-lg">{r.dentist}: <strong>{x.name}</strong>, {x.qualification}. {m.doctor.reg}: <strong>{x.registration_number}</strong>, {x.registration_council}</p>)}
    {d.docs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[36rem] text-left"><thead><tr className="border-b-2 border-gold">{[r.doc, r.number, r.issuer, r.validity].map((h) => <th key={h} scope="col" className="py-3 pr-4">{h}</th>)}</tr></thead><tbody>{d.docs.map((x) => <tr key={x.id} className="border-b border-rule"><th scope="row" className="py-4 pr-4 font-normal">{x.title}</th><td className="pr-4">{x.number}</td><td className="pr-4">{x.issuer}</td><td>{x.expires_on ? fmtDate(x.expires_on, l) : ""}</td></tr>)}</tbody></table></div> : <Notice>{r.none}</Notice>}
    {d.profile.grievanceOfficer && <p>{m.contact.grievance}: {d.profile.grievanceOfficer}</p>}<p className="text-ink-soft">{r.software}</p></div></>;
}
