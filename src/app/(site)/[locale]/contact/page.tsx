import { Hours, LocationActions, MapCard, PageHead } from "@/components/site/blocks";
import { MessageForm } from "@/components/site/message-form";
import { clinic } from "@/config/clinic";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { showPhone } from "@/lib/phone";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/contact", (m) => m.contact);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), c = m.contact;
  return <><PageHead title={c.title} lead={c.lead}><LocationActions m={m} phone={d.profile.phone} /></PageHead>
    <div className="wrap grid gap-12 py-16 lg:grid-cols-[1fr_1.3fr] lg:gap-16"><div className="space-y-9">
      <section><h2 className="text-2xl">{c.address}</h2><address className="mt-2 text-lg not-italic"><strong>{c.floor}</strong><br />{clinic.address.line1}<br />{clinic.address.line2}<br />{clinic.address.city}, {clinic.address.state} {clinic.address.postalCode}</address><p className="mt-2 text-ink-soft">{c.plus}: {clinic.plusCode}</p></section>
      <section><h2 className="text-2xl">{c.nearby}</h2><ul className="mt-2 text-lg">{c.landmarks.map((x) => <li key={x}>{x}</li>)}</ul></section>
      <section><h2 className="text-2xl">{m.fields.phone}</h2><p className="mt-2 text-lg"><a className="link" href={`tel:${d.profile.phone}`}>{showPhone(d.profile.phone)}</a></p>{d.profile.email && <p className="text-lg"><a className="link" href={`mailto:${d.profile.email}`}>{d.profile.email}</a></p>}</section>
      <section><h2 className="mb-1 text-2xl">{m.home.hours}</h2><Hours hours={d.hours} locale={l} m={m} /></section></div><MapCard m={m} locale={l} /></div>
    <section className="border-t border-rule bg-white"><div className="wrap grid gap-10 py-16 lg:grid-cols-[1fr_1.3fr] lg:gap-16"><div><h2 className="text-4xl">{c.writeTitle}</h2><p className="mt-3 text-lg text-ink-soft">{c.writeLead}</p><h3 className="mt-8 text-2xl">{c.grievance}</h3><p className="mt-2 text-ink-soft">{c.grievanceText}</p>{d.profile.grievanceOfficer && <p className="mt-2 font-semibold">{d.profile.grievanceOfficer}</p>}</div><div className="relative"><MessageForm m={m} /></div></div></section></>;
}
