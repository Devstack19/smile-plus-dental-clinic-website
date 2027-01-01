import Image from "next/image";
import Link from "next/link";
import { Explorer } from "@/components/site/explorer";
import { HeroStage } from "@/components/site/hero-stage";
import { TreatmentPanels } from "@/components/site/treatment-panels";
import { Words } from "@/components/site/words";
import { treatmentContent } from "@/content/treatments";
import { sceneFor } from "@/lib/scene-for";
import { Faqs, Hours, LocationActions, MapCard } from "@/components/site/blocks";
import { Icon } from "@/components/ui/icons";
import { clinic } from "@/config/clinic";
import { fill, isLocale, messages, pick, type Locale } from "@/i18n";
import { openStatus } from "@/lib/open-status";
import { meta } from "@/lib/seo";
import { siteData } from "@/lib/site-data";
import { fmtTime, weekdayName } from "@/lib/time";

type P = { params: Promise<{ locale: string }> };
const loc = async (p: P["params"]): Promise<Locale> => { const { locale } = await p; return isLocale(locale) ? locale : "en"; };
export async function generateMetadata({ params }: P) { const l = await loc(params), m = messages(l); return meta(l, "", `${clinic.shortName}: ${m.x.hero.meta}`, m.x.hero.lead); }

export default async function Home({ params }: P) {
  const l = await loc(params), m = messages(l), d = await siteData();
  const s = openStatus(d.hours), names = Object.fromEntries(d.treatments.filter((t) => t.published).map((t) => [t.slug, pick(t, "name", l)]));
  const phone = d.profile.phone, portrait = d.gallery.find((g) => g.kind === "portrait" && g.file_id);
  return (
    <>
      <section className="hero marble relative overflow-hidden lg:min-h-[min(46rem,calc(100svh-7rem))]">
        <div className="hero-stage stone">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_55%_at_45%_38%,#8a684466,transparent_70%)]" />
          <div className="absolute inset-0 grid place-items-center lg:pl-[12%]"><div className="w-[9.6rem] max-lg:mb-6 md:w-[15rem] lg:w-[min(24vw,23rem)]"><HeroStage alt={m.home.sculptureAlt} /></div></div>
        </div>
        <svg aria-hidden className="hero-edge" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path className="max-lg:hidden" d="M16 0C2 20 21 38 11 58C3 74 0 86 12 100" /><path className="lg:hidden" d="M0 88C22 104 40 84 62 90C80 95 90 100 100 92" /></svg>
        <svg aria-hidden width="0" height="0" className="absolute"><clipPath id="edge-wide" clipPathUnits="objectBoundingBox"><path d="M.16 0C.02 .2 .21 .38 .11 .58C.03 .74 0 .86 .12 1L1 1L1 0Z" /></clipPath><clipPath id="edge-tall" clipPathUnits="objectBoundingBox"><path d="M0 0L0 .88C.22 1.04 .4 .84 .62 .9C.8 .95 .9 1 1 .92L1 0Z" /></clipPath></svg>
        <div className="wrap relative flex flex-col justify-center pb-12 pt-5 lg:min-h-[inherit] lg:py-14">
          <div className="lg:w-[53%]">
            <h1 className="text-[clamp(2.55rem,5.5vw,4.9rem)] !leading-[1.02] [:lang(gu)_&]:!leading-[1.24] [:lang(gu)_&]:text-[clamp(2.1rem,4.1vw,3.6rem)] [:lang(hi)_&]:!leading-[1.28] [:lang(hi)_&]:text-[clamp(2.1rem,4.1vw,3.6rem)]"><Words className="words-now">{m.x.hero.title}</Words></h1>
            <p className="hero-after mt-6 max-w-[34rem] text-[1.17rem] leading-relaxed">{m.x.hero.lead}</p>
            <div className="hero-after mt-8 flex flex-wrap gap-3">
              <Link href={`/${l}/book`} className="btn btn-metal !min-h-13 !px-7 text-lg">{m.nav.book}</Link>
              <a href={`tel:${phone}`} className="btn btn-line !min-h-13"><Icon name="phone" />{m.common.call}</a>
              <a href={`https://wa.me/${clinic.whatsapp}`} target="_blank" rel="noopener" className="btn btn-line !min-h-13"><Icon name="chat" />{m.common.whatsapp}</a>
            </div>
            {s && <p className="hero-after mt-7 flex items-center gap-2.5 font-semibold"><span aria-hidden className={`size-2.5 rounded-full ${s.open ? "bg-[#4f8a64]" : "bg-bronze"}`} />{s.open ? fill(m.home.openNow, { time: fmtTime(s.until.slice(0, 5), l) }) : fill(m.home.closedNow, { day: s.today ? m.common.today : weekdayName(s.weekday, l), time: fmtTime(s.at.slice(0, 5), l) })}</p>}
          </div>
        </div>
      </section>

      <section className="wrap py-20 md:py-28">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-4"><h2 data-fx="words" className="max-w-2xl text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.x.panels.title}</Words></h2><Link href={`/${l}/treatments`} className="link">{m.x.panels.all}</Link></div>
        <TreatmentPanels base={`/${l}/treatments`} more={m.common.readMore} items={d.treatments.filter((t) => t.published).slice(0, 4).map((t) => { const c = sceneFor(t.slug); return { slug: t.slug, name: names[t.slug], summary: treatmentContent(t.slug, l)?.data.summary ?? "", img: `/models/${c.scene}-${c.step}.webp` }; })} />
      </section>

      <section className="stone"><div className="wrap py-20 md:py-28"><Explorer m={m} locale={l} names={names} /></div></section>

      <section className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className={portrait ? "grid items-end gap-8 sm:grid-cols-[14rem_1fr]" : ""}>
          {portrait && <div data-fx="mask" className="overflow-hidden rounded-3xl"><img src={`/api/public-image/${portrait.file_id}`} alt={portrait.alt_text} loading="lazy" className="aspect-[4/5] w-full object-cover" /></div>}
          <div><h2 data-fx="words" className="text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.home.doctorTitle}</Words></h2>
          <p className="mt-5 max-w-lg text-lg text-ink-soft">{m.home.doctorText}</p>
          <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3"><Link href={`/${l}/doctor`} className="link">{m.home.doctorLink}</Link><Link href={`/${l}/qualifications`} className="link">{m.home.trainingLink}</Link></div></div>
        </div>
        <dl className="self-center">
          <div className="relative py-6"><span data-fx="line" aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gold" /><dt className="font-display text-[1.7rem] leading-tight">{m.training.degree}</dt><dd className="mt-1.5 text-ink-soft">{m.training.degreeText}</dd></div>
          {d.profile.showTraining && <div className="relative py-6"><span data-fx="line" aria-hidden className="absolute inset-x-0 top-0 h-px bg-[#c9c2b2]" /><dt className="font-display text-[1.7rem] leading-tight">{m.training.course}</dt><dd className="mt-1.5 text-ink-soft">{m.training.courseText}</dd></div>}
        </dl>
      </section>

      <section className="marble"><div className="wrap py-20 md:py-28">
        <h2 data-fx="words" className="text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.home.processTitle}</Words></h2>
        <div className="relative mt-12"><span aria-hidden data-fx="line" className="absolute left-0 right-0 top-[1.35rem] hidden h-px bg-gold md:block" />
        <ol data-fx="list" className="relative grid gap-9 md:grid-cols-4 md:gap-8">
          {m.home.process.map((p, i) => <li key={p.t} className="relative max-md:grid max-md:grid-cols-[2.75rem_1fr] max-md:gap-x-5"><span aria-hidden className="grid size-11 place-items-center rounded-full border border-gold bg-white-warm font-display text-xl text-bronze-ink">{i + 1}</span><div><h3 className="text-2xl md:mt-5">{p.t}</h3><p className="mt-2 text-ink-soft">{p.d}</p></div></li>)}
        </ol></div>
      </div></section>

      <section className="stone overflow-hidden">
        <div className="grid items-stretch lg:grid-cols-[1.15fr_1fr]">
          <div className="relative min-h-[22rem] overflow-hidden lg:min-h-[36rem]"><div data-fx="drift" className="absolute -inset-y-[8%] inset-x-0"><Image src="/brand/tooth-sculpture.webp" alt="" fill sizes="(min-width:1024px) 55vw, 100vw" className="scale-[1.25] object-cover object-[50%_36%]" /></div></div>
          <div className="flex flex-col justify-center px-[clamp(1.25rem,5vw,5rem)] py-16"><h2 data-fx="words" className="text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.home.spaceTitle}</Words></h2><p className="mt-5 max-w-md text-lg text-[#ddd8cc]">{m.home.spaceText}</p><p className="mt-7"><Link href={`/${l}/gallery`} className="font-semibold text-[#e3c999] underline underline-offset-4">{m.nav.gallery}</Link></p></div>
        </div>
      </section>

      <section className="wrap grid gap-14 py-20 md:py-28 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
        <div><h2 data-fx="words" className="mb-7 text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.home.faqTitle}</Words></h2><Faqs items={d.faqs.slice(0, 4).map((f) => ({ q: pick(f, "question", l), a: pick(f, "answer", l) }))} /><p className="mt-6"><Link href={`/${l}/faq`} className="link">{m.home.faqAll}</Link></p></div>
        <aside className="marble self-start rounded-3xl border border-rule p-8 lg:mt-20"><h2 className="text-[1.9rem]">{m.home.reviewsTitle}</h2><p className="mt-3">{m.home.reviewsText}</p><a href={clinic.google.reviewsUrl} target="_blank" rel="noopener" className="btn btn-line mt-6 bg-white-warm/70">{m.home.reviewsLink}</a></aside>
      </section>

      <section className="border-t border-rule bg-white">
        <div className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <div><h2 data-fx="words" className="text-[clamp(2.1rem,4.2vw,3.4rem)]"><Words>{m.home.visitTitle}</Words></h2><p className="mt-4 text-lg text-ink-soft">{m.home.landmarks}</p><h3 className="mb-2 mt-8 text-2xl">{m.home.hours}</h3><Hours hours={d.hours} locale={l} m={m} /><div className="mt-7"><LocationActions m={m} phone={phone} /></div></div>
          <MapCard m={m} locale={l} />
        </div>
      </section>
    </>
  );
}
