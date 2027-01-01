import { PageHead } from "@/components/site/blocks";
import { Lightbox } from "@/components/site/lightbox";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { toShots } from "@/lib/shots";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/gallery", (m) => m.gallery);
/** A tour needs enough rooms to walk through; fewer pictures are shown in the ordinary gallery instead. */
const TOUR_MIN = 4;
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), { gallery } = await siteData(), rooms = gallery.filter((g) => g.kind === "tour"), touring = rooms.length >= TOUR_MIN;
  const note = (g: { kind?: string }) => (g.kind === "illustration" ? m.gallery.illustration : m.gallery.original);
  const rest = gallery.filter((g) => ["original", "illustration"].includes(g.kind) || (g.kind === "tour" && !touring));
  return <><PageHead title={m.gallery.title} lead={m.gallery.lead} />
    {touring && <section className="wrap pt-16"><h2 className="text-4xl">{m.x.view.tour}</h2><p className="mb-8 mt-3 text-lg text-ink-soft">{m.x.view.tourLead}</p><Lightbox m={m} shots={toShots(rooms, l, note)} render="tour" /></section>}
    <div className="wrap py-16">{rest.length ? <Lightbox m={m} shots={toShots(rest, l, note)} render="grid" /> : <p className="text-lg">{m.gallery.empty}</p>}</div></>;
}
