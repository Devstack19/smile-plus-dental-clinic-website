import { Notice, PageHead } from "./blocks";
import { legalDoc, type LegalSlug } from "@/content/legal";
import { fill, type Locale, type Messages } from "@/i18n";
import { meta } from "@/lib/seo";
import { ctx, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const legalMeta = (slug: LegalSlug, path: string) => async ({ params }: PageProps) => { const { l } = await ctx(params); const d = legalDoc(slug, l); return meta(l, path, d.title, d.lead); };
export async function LegalPage({ slug, l, m }: { slug: LegalSlug; l: Locale; m: Messages }) {
  const d = legalDoc(slug, l), { booking } = await siteData();
  return <><PageHead title={d.title} lead={d.lead} /><div className="wrap py-10"><Notice>{m.legal.updated}. {l !== "en" && m.legal.translationNote}</Notice><div className="divide-y divide-rule">{d.sections.map((s) => <section key={s.t} className="grid gap-3 py-8 md:grid-cols-[1fr_1.9fr] md:gap-12"><h2 className="text-2xl">{s.t}</h2>{slug === "rights" ? <ul className="prose-w list-disc space-y-2 pl-5 marker:text-bronze">{s.p.map((p) => <li key={p}>{p}</li>)}</ul> : <div className="prose-w space-y-3">{s.p.map((p) => <p key={p}>{fill(p, { hours: booking.changeNoticeHours })}</p>)}</div>}</section>)}</div></div></>;
}
