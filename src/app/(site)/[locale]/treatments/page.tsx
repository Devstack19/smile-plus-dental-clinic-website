import Image from "next/image";
import Link from "next/link";
import { BookBand, PageHead } from "@/components/site/blocks";
import { sceneFor } from "@/lib/scene-for";
import { treatmentContent } from "@/content/treatments";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/treatments", (m) => m.treatments);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), list = d.treatments.filter((t) => t.published);
  return <><PageHead title={m.treatments.title} lead={m.treatments.lead} />
    <ul data-fx="list" className="wrap divide-y divide-rule py-8">{list.map((t) => <li key={t.id}><Link href={`/${l}/treatments/${t.slug}`} className="group grid items-center gap-6 py-9 md:grid-cols-[17rem_1fr_auto] md:gap-12">
      <span className="marble relative block aspect-square w-full max-w-72 overflow-hidden rounded-3xl md:max-w-none"><Image src={`/models/${sceneFor(t.slug).scene}-${sceneFor(t.slug).step}.webp`} alt="" fill sizes="18rem" className="object-contain p-2 drop-shadow-[0_14px_12px_rgba(61,43,23,.25)] transition-transform duration-700 group-hover:scale-[1.07]" /></span>
      <span><span className="font-display text-[2.1rem] leading-tight underline-offset-8 group-hover:underline group-hover:decoration-gold">{pick(t, "name", l)}</span><span className="prose-w mt-2 block text-lg text-ink-soft">{treatmentContent(t.slug, l)?.data.summary}</span></span><span className="link">{m.common.readMore}</span></Link></li>)}</ul>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
