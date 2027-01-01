import Link from "next/link";
import { BookBand, PageHead } from "@/components/site/blocks";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/patient-information", (m) => m.patients);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData();
  return <><PageHead title={m.patients.title} lead={m.patients.lead} />
    <div className="wrap divide-y divide-rule py-10">{m.patients.sections.map((s, i) => <section key={s.t} className="grid gap-5 py-10 md:grid-cols-[1fr_1.7fr] md:gap-12"><h2 className="text-3xl">{s.t}</h2><ul className="prose-w space-y-3 text-lg">{s.items.map((x) => <li key={x} className={`border-l-2 pl-5 ${i === 2 ? "border-danger" : "border-gold"}`}>{x}</li>)}</ul></section>)}
      <p className="flex flex-wrap gap-x-7 gap-y-3 py-10"><Link className="link" href={`/${l}/patient-rights`}>{m.footer.rights}</Link><Link className="link" href={`/${l}/portal`}>{m.nav.portal}</Link><Link className="link" href={`/${l}/faq`}>{m.nav.faq}</Link></p></div>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
