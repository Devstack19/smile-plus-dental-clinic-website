import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Faqs, Notice, PageHead } from "@/components/site/blocks";
import { ToothLab } from "@/components/site/tooth-lab";
import { hasModel, sceneFor } from "@/lib/scene-for";
import { treatmentContent } from "@/content/treatments";
import { fill, isLocale, pick } from "@/i18n";
import { inr } from "@/lib/money";
import { ctx } from "@/lib/page";
import { ld, meta } from "@/lib/seo";
import { siteData } from "@/lib/site-data";
type P = { params: Promise<{ locale: string; slug: string }> };
const load = async (p: P["params"]) => { const { slug, locale } = await p; const d = await siteData(); const t = d.treatments.find((x) => x.slug === slug && x.published); const c = treatmentContent(slug, isLocale(locale) ? locale : "en"); return t && c ? { t, c, d } : null; };
export async function generateMetadata({ params }: P) { const r = await load(params); if (!r) return {}; const { l } = await ctx(params); return meta(l, `/treatments/${r.t.slug}`, pick(r.t, "name", l), r.c.data.summary); }
export default async function Page({ params }: P) {
  const r = await load(params); if (!r) notFound();
  const { l, m } = await ctx(params), { t, c, d } = r, x = c.data, name = pick(t, "name", l), art = sceneFor(t.slug);
  const bookable = d.treatments.find((b) => b.slug === t.slug && b.bookable) ?? d.treatments.find((b) => b.slug === "consultation");
  return <><PageHead title={name} lead={x.summary}><Link href={`/${l}/book${bookable ? `?treatment=${bookable.slug}` : ""}`} className="btn btn-metal">{fill(m.treatments.book, { name })}</Link></PageHead>
    <div className="wrap py-16"><div className="grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div className="prose-w space-y-5 text-[1.2rem] leading-relaxed">{!c.translated && <Notice>{m.common.englishOnly}</Notice>}<div lang={c.translated ? undefined : "en"} className="space-y-5">{x.overview.map((p) => <p key={p}>{p}</p>)}</div></div>
      <figure className="self-start"><div className="marble relative aspect-square overflow-hidden rounded-3xl"><Image src={`/models/${art.scene}-${art.step}.webp`} alt={m.x.lab.scenes[art.scene].name} fill sizes="(min-width:1024px) 30rem, 100vw" className="object-contain p-4 drop-shadow-[0_18px_16px_rgba(61,43,23,.28)]" /></div><figcaption className="hint mt-3">{m.treatments.diagram}</figcaption></figure></div>
      {hasModel(t.slug) && <section className="stone mt-16 rounded-[2rem] px-5 py-10 md:px-12 md:py-14"><ToothLab m={m} scene={art.scene} /></section>}
      <section className="mt-20"><h2 className="text-4xl">{m.treatments.process}</h2><ol data-fx="list" className="mt-7 border-t border-rule">{x.steps.map((s, i) => <li key={s.t} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-rule py-5 md:grid-cols-[3.5rem_16rem_1fr] md:gap-x-6"><span aria-hidden className="font-display text-3xl leading-none text-bronze">{i + 1}</span><h3 className="text-2xl">{s.t}</h3><p className="text-ink-soft max-md:col-start-2 max-md:mt-1">{s.d}</p></li>)}</ol></section>
      <div className="mt-20 grid gap-12 md:grid-cols-2 md:gap-16"><section><h2 className="text-3xl">{m.treatments.expect}</h2><ul className="mt-5 space-y-3">{x.expect.map((e) => <li key={e} className="border-l-2 border-sage pl-5">{e}</li>)}</ul></section><section><h2 className="text-3xl">{m.treatments.risks}</h2><ul className="mt-5 space-y-3">{x.risks.map((e) => <li key={e} className="border-l-2 border-gold pl-5">{e}</li>)}</ul></section></div>
      <section className="mt-20 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-20"><div><h2 className="mb-6 text-3xl">{m.treatments.faqs}</h2><Faqs items={x.faqs} /></div>
        <aside className="self-start rounded-3xl bg-marble p-8"><h2 className="text-2xl">{m.treatments.fee}</h2>{t.price_published && t.price_from != null && <p className="mt-2 font-display text-3xl">{t.price_to && t.price_to !== t.price_from ? fill(m.charges.range, { a: inr(t.price_from), b: inr(t.price_to) }) : fill(m.charges.from, { a: inr(t.price_from) })}</p>}<p className="mt-3">{m.treatments.feeAsk}</p><p className="mt-3 text-ink-soft">{fill(m.treatments.duration, { n: t.duration_minutes })}</p><Link href={`/${l}/book${bookable ? `?treatment=${bookable.slug}` : ""}`} className="btn btn-metal mt-6">{m.nav.book}</Link></aside></section>
      <div className="mt-14"><Notice>{m.common.reviewPending}</Notice></div></div>
    <script type="application/ld+json" dangerouslySetInnerHTML={ld({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: l, mainEntity: x.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) })} /></>;
}
