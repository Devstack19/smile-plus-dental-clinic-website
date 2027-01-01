import Image from "next/image";
import Link from "next/link";
import { BookBand } from "@/components/site/blocks";
import { Words } from "@/components/site/words";
import { pick } from "@/i18n";
import { sceneFor } from "@/lib/scene-for";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/doctor", (m) => m.doctor);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), doc = d.doctors[0];
  const portrait = d.gallery.find((g) => g.kind === "portrait" && g.file_id);
  return <><section className="stone overflow-hidden"><div className={`wrap grid items-center gap-10 py-14 md:py-20 lg:gap-16 ${portrait ? "lg:grid-cols-[24rem_1fr]" : "lg:grid-cols-[1fr_18rem]"}`}>
      {portrait && <img src={`/api/public-image/${portrait.file_id}`} alt={portrait.alt_text} className="aspect-[4/5] w-full max-w-sm rounded-[2rem] object-cover" />}
      <div><p className="text-lg text-[#e3c999]">{m.doctor.role}</p><h1 className="mt-2 text-[clamp(2.5rem,5.4vw,4.6rem)]"><Words className="words-now">{m.doctor.title}</Words></h1><p className="prose-w mt-5 text-xl leading-relaxed text-[#d3cec2]">{m.doctor.lead} {m.x.doc.languages}</p><div className="mt-8 flex flex-wrap gap-3"><Link href={`/${l}/book`} className="btn btn-metal">{m.nav.book}</Link><Link href={`/${l}/qualifications`} className="btn btn-line !text-white hover:!bg-white hover:!text-ink">{m.home.trainingLink}</Link></div></div>
      {!portrait && <Image src="/models/sculpture-0.webp" alt="" width={900} height={1060} sizes="18rem" className="mx-auto w-44 max-lg:hidden lg:w-full" />}</div></section>
    <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
      <section><h2 className="text-3xl">{m.doctor.focus}</h2><p className="prose-w mt-4 text-lg text-ink-soft">{m.doctor.focusText}</p>
        {doc?.bio && <p className="prose-w mt-4 whitespace-pre-line text-lg text-ink-soft">{doc.bio}</p>}
        <ul data-fx="list" className="mt-7 grid gap-3 sm:grid-cols-3">{d.treatments.filter((t) => t.published).map((t) => { const c = sceneFor(t.slug); return <li key={t.id}><Link className="group block h-full rounded-3xl bg-marble p-4 transition-colors hover:bg-[#dedad0]" href={`/${l}/treatments/${t.slug}`}><Image src={`/models/${c.scene}-${c.step}.webp`} alt="" width={260} height={260} className="w-full transition-transform duration-500 group-hover:scale-105" /><span className="mt-2 block font-display text-xl leading-tight">{pick(t, "name", l)}</span></Link></li>; })}</ul></section>
      <section className="self-start rounded-3xl bg-marble p-8"><h2 className="text-2xl">{m.doctor.reg}</h2>
        {doc?.registration_number ? <dl className="mt-3"><dt className="text-ink-soft">{m.registrations.number}</dt><dd className="text-xl font-semibold">{doc.registration_number}</dd><dt className="mt-3 text-ink-soft">{m.doctor.regCouncil}</dt><dd>{doc.registration_council}</dd></dl> : <p className="mt-3">{m.doctor.regPending}</p>}</section>
    </div><BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
