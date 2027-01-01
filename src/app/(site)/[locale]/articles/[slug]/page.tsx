import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice, PageHead } from "@/components/site/blocks";
import { pick } from "@/i18n";
import { ctx } from "@/lib/page";
import { meta } from "@/lib/seo";
import { siteData } from "@/lib/site-data";
import { fmtDate } from "@/lib/time";
type P = { params: Promise<{ locale: string; slug: string }> };
const find = async (p: P["params"]) => { const { slug } = await p; return (await siteData()).articles.find((a) => a.slug === slug); };
export async function generateMetadata({ params }: P) { const a = await find(params); if (!a) return {}; const { l } = await ctx(params); return meta(l, `/articles/${a.slug}`, pick(a, "title", l), pick(a, "excerpt", l)); }
export default async function Page({ params }: P) {
  const a = await find(params); if (!a) notFound(); const { l, m } = await ctx(params);
  return <article><PageHead title={pick(a, "title", l)} lead={pick(a, "excerpt", l)}><p className="text-ink-soft"><time dateTime={a.published_on}>{fmtDate(a.published_on, l)}</time>, {a.clinician_reviewed ? m.articles.reviewed : m.articles.unreviewed}</p></PageHead>
    <div className="wrap py-14"><div className="prose-w space-y-5 text-[1.2rem] leading-relaxed">{pick(a, "body", l).split(/\n\n+/).map((p) => <p key={p}>{p}</p>)}{!a.clinician_reviewed && <Notice>{m.common.reviewPending}</Notice>}<p className="pt-4"><Link href={`/${l}/articles`} className="link">{m.articles.title}</Link></p></div></div></article>;
}
