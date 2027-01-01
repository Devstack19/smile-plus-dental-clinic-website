import { BookBand, Faqs, PageHead } from "@/components/site/blocks";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { ld } from "@/lib/seo";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/faq", (m) => m.faq);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), items = d.faqs.map((f) => ({ q: pick(f, "question", l), a: pick(f, "answer", l) }));
  return <><PageHead title={m.faq.title} lead={m.faq.lead} /><div className="wrap py-14"><div className="max-w-4xl"><Faqs items={items} /></div></div><BookBand m={m} locale={l} phone={d.profile.phone} />
    <script type="application/ld+json" dangerouslySetInnerHTML={ld({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: l, mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) })} /></>;
}
