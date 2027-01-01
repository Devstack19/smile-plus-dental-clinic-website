import Link from "next/link";
import { PageHead } from "@/components/site/blocks";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
import { fmtDate } from "@/lib/time";
export const generateMetadata = pageMeta("/articles", (m) => m.articles);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), { articles } = await siteData();
  return <><PageHead title={m.articles.title} lead={m.articles.lead} /><ul className="wrap divide-y divide-rule py-8">{articles.length ? articles.map((a) => <li key={a.slug}><Link href={`/${l}/articles/${a.slug}`} className="group grid gap-2 py-9 md:grid-cols-[12rem_1fr] md:gap-10"><time dateTime={a.published_on} className="pt-2 text-ink-soft">{fmtDate(a.published_on, l)}</time><span><span className="font-display text-3xl leading-tight group-hover:underline group-hover:decoration-gold group-hover:underline-offset-8">{pick(a, "title", l)}</span><span className="prose-w mt-2 block text-lg text-ink-soft">{pick(a, "excerpt", l)}</span></span></Link></li>) : <li className="py-8">{m.common.none}</li>}</ul></>;
}
