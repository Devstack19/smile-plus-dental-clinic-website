import { PageHead } from "@/components/site/blocks";
import { Lightbox } from "@/components/site/lightbox";
import { toShots } from "@/lib/shots";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/qualifications", (m) => m.training);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), { gallery } = d;
  const rows = [{ k: m.training.type.degree, t: m.training.degree, x: m.training.degreeText }, ...(d.profile.showTraining ? [{ k: m.training.type.course, t: m.training.course, x: m.training.courseText }] : [])];
  const shots = toShots(gallery.filter((g) => g.kind === "certificate"), l, m.x.view.certificate);
  return <><PageHead title={m.training.title} lead={m.training.lead} />
    <div className="wrap grid gap-8 py-14 md:grid-cols-2 md:py-20" data-fx="list">{rows.map((r) => <article key={r.t} className="certificate flex flex-col"><p className="text-bronze-ink">{r.k}</p><h2 className="mt-3 text-[clamp(1.8rem,3vw,2.5rem)]">{r.t}</h2><p className="mt-4 text-lg text-ink-soft">{r.x}</p><p className="mt-auto pt-8"><span className="inline-block rounded-full bg-[#f6efdf] px-4 py-1 text-[1rem]">{m.training.pending}</span></p></article>)}</div>
    <div className="wrap pb-20">{shots.length ? <Lightbox m={m} shots={shots} render="grid" /> : <p className="text-lg text-ink-soft">{m.x.view.noCertificate}</p>}</div></>;
}
