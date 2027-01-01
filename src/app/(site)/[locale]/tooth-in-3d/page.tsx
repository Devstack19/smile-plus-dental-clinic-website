import { BookBand } from "@/components/site/blocks";
import { ToothLab } from "@/components/site/tooth-lab";
import { Words } from "@/components/site/words";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/tooth-in-3d", (m) => m.x.lab);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData();
  return <><section className="stone"><div className="wrap pb-16 pt-10 md:pb-24 md:pt-12"><h1 className="text-[clamp(2.4rem,5vw,4.2rem)]"><Words className="words-now">{m.x.lab.title}</Words></h1><p className="prose-w mb-5 mt-3 text-xl leading-relaxed text-[#d3cec2]">{m.x.lab.lead}</p><ToothLab m={m} scene="anatomy" tabs /></div></section>
    <BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
