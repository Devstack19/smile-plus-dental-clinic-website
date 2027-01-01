import Image from "next/image";
import { PageHead } from "@/components/site/blocks";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/gallery", (m) => m.gallery);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), { gallery } = await siteData();
  return <><PageHead title={m.gallery.title} lead={m.gallery.lead} />
    <div className="wrap py-14">{gallery.length ? <ul className="columns-1 gap-8 sm:columns-2">{gallery.map((g) => <li key={g.id} className="mb-10 break-inside-avoid"><figure>
      {g.file_id ? <img src={`/api/public-image/${g.file_id}`} alt={g.alt_text} loading="lazy" className="unveil w-full rounded-2xl" />
        : <div className="marble unveil grid place-items-center rounded-2xl border border-rule p-[12%]"><Image src={g.asset_path!} alt={g.alt_text} width={960} height={g.asset_path!.includes("sculpture") ? 1189 : 324} sizes="(min-width:640px) 40vw, 80vw" className="h-auto w-full drop-shadow-[8px_14px_12px_rgba(61,43,23,.35)]" /></div>}
      <figcaption className="mt-3 flex flex-wrap justify-between gap-3"><span className="text-lg font-semibold">{pick(g, "caption", l)}</span><span className="text-ink-soft">{g.kind === "original" ? m.gallery.original : m.gallery.illustration}</span></figcaption></figure></li>)}</ul> : <p className="text-lg">{m.gallery.empty}</p>}</div></>;
}
