import Link from "next/link";
import { BookBand, PageHead } from "@/components/site/blocks";
import { fill, pick } from "@/i18n";
import { inr } from "@/lib/money";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/charges", (m) => m.charges);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData();
  return <><PageHead title={m.charges.title} lead={m.charges.lead} />
    <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
      <table className="w-full self-start text-left text-lg"><thead><tr className="border-b-2 border-gold"><th scope="col" className="py-3 pr-4 font-semibold">{m.charges.treatment}</th><th scope="col" className="py-3 text-right font-semibold">{m.charges.charge}</th></tr></thead>
        <tbody>{d.treatments.map((t) => <tr key={t.id} className="border-b border-rule align-top"><th scope="row" className="py-4 pr-4 font-normal">{t.published ? <Link className="link" href={`/${l}/treatments/${t.slug}`}>{pick(t, "name", l)}</Link> : pick(t, "name", l)}{t.price_note && t.price_published && <span className="hint block">{t.price_note}</span>}</th>
          <td className="py-4 text-right tabular-nums">{t.price_published && t.price_from != null ? (t.price_to && t.price_to !== t.price_from ? fill(m.charges.range, { a: inr(t.price_from), b: inr(t.price_to) }) : fill(m.charges.from, { a: inr(t.price_from) })) : <span className="text-ink-soft">{m.charges.ask}</span>}</td></tr>)}</tbody></table>
      <ul className="space-y-5 self-start rounded-3xl bg-marble p-8 text-lg">{m.charges.points.map((p) => <li key={p}>{p}</li>)}</ul></div>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
