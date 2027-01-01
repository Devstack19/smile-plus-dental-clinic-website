import { BookBand, PageHead } from "@/components/site/blocks";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/about", (m) => m.about);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData();
  return <><PageHead title={m.about.title} lead={m.about.lead} />
    <div className="wrap divide-y divide-rule py-10">{m.about.sections.map((s) => <section key={s.t} className="grid gap-3 py-10 md:grid-cols-[1fr_1.7fr] md:gap-12"><h2 className="text-3xl">{s.t}</h2><p className="prose-w text-lg text-ink-soft">{s.d}</p></section>)}</div>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
