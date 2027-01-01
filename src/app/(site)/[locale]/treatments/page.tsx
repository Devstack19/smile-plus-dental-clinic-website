import Link from "next/link";
import { BookBand, PageHead } from "@/components/site/blocks";
import { artFor, ToothArt } from "@/components/site/tooth-art";
import { treatmentContent } from "@/content/treatments";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/treatments", (m) => m.treatments);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), list = d.treatments.filter((t) => t.published);
  return <><PageHead title={m.treatments.title} lead={m.treatments.lead} />
    <ul className="wrap divide-y divide-rule py-8">{list.map((t) => <li key={t.id}><Link href={`/${l}/treatments/${t.slug}`} className="group grid items-center gap-6 py-9 md:grid-cols-[15rem_1fr_auto] md:gap-12">
      <ToothArt focus={artFor(t.slug)} className="w-full max-w-72 transition-transform duration-500 group-hover:scale-[1.03] md:max-w-none" />
      <span><span className="font-display text-[2.1rem] leading-tight underline-offset-8 group-hover:underline group-hover:decoration-gold">{pick(t, "name", l)}</span><span className="prose-w mt-2 block text-lg text-ink-soft">{treatmentContent(t.slug, l)?.data.summary}</span></span><span className="link">{m.common.readMore}</span></Link></li>)}</ul>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
