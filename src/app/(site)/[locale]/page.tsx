import Image from "next/image";
import Link from "next/link";
import { Explorer } from "@/components/site/explorer";
import { Sculpture } from "@/components/site/sculpture";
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
export async function generateMetadata({ params }: P) { const l = await loc(params), m = messages(l); return meta(l, "", `${clinic.shortName}: ${m.home.title}`, m.home.lead); }

export default async function Home({ params }: P) {
  const l = await loc(params), m = messages(l), d = await siteData();
  const s = openStatus(d.hours), names = Object.fromEntries(d.treatments.filter((t) => t.published).map((t) => [t.slug, pick(t, "name", l)]));
  const phone = d.profile.phone;
  return (
    <>
      <section className="marble relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-white-warm/90 via-white-warm/45 to-transparent max-lg:bg-gradient-to-t max-lg:from-white-warm max-lg:via-white-warm/50" />
        <div className="wrap relative grid items-center gap-8 pb-14 pt-10 lg:min-h-[43rem] lg:grid-cols-[1.12fr_.88fr] lg:gap-14 lg:py-14">
          <div className="max-lg:order-2">
            <h1 className="text-[clamp(2.7rem,6.2vw,5.15rem)] !leading-[1] [:lang(gu)_&]:!leading-[1.22] [:lang(gu)_&]:text-[clamp(2.3rem,5vw,4.2rem)] [:lang(hi)_&]:!leading-[1.25] [:lang(hi)_&]:text-[clamp(2.3rem,5vw,4.1rem)]">{m.home.title}</h1>
            <p className="mt-6 max-w-[35rem] text-[1.2rem] leading-relaxed">{m.home.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${l}/book`} className="btn btn-metal !min-h-13 !px-7 text-lg">{m.nav.book}</Link>
              <a href={`tel:${phone}`} className="btn btn-line !min-h-13"><Icon name="phone" />{m.common.call}</a>
              <a href={`https://wa.me/${clinic.whatsapp}`} target="_blank" rel="noopener" className="btn btn-line !min-h-13"><Icon name="chat" />{m.common.whatsapp}</a>
            </div>
            {s && <p className="mt-7 flex items-center gap-2.5 font-semibold"><span aria-hidden className={`size-2.5 rounded-full ${s.open ? "bg-[#4f8a64]" : "bg-bronze"}`} />{s.open ? fill(m.home.openNow, { time: fmtTime(s.until.slice(0, 5), l) }) : fill(m.home.closedNow, { day: s.today ? m.common.today : weekdayName(s.weekday, l), time: fmtTime(s.at.slice(0, 5), l) })}</p>}
          </div>
          <Sculpture alt={m.home.sculptureAlt} priority className="mx-auto w-[min(62vw,16rem)] lg:mr-4 lg:w-full lg:max-w-[28rem]" />
        </div>
      </section>

      <section className="wrap py-20 md:py-28"><Explorer m={m} locale={l} names={names} /></section>

      <section className="bg-marble/70">
        <div className="wrap grid gap-12 py-20 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <h2 className="text-[clamp(2rem,4vw,3.1rem)]">{m.home.doctorTitle}</h2>
            <p className="mt-5 max-w-lg text-lg text-ink-soft">{m.home.doctorText}</p>
            <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3"><Link href={`/${l}/doctor`} className="link">{m.home.doctorLink}</Link><Link href={`/${l}/qualifications`} className="link">{m.home.trainingLink}</Link></div>
          </div>
          <dl className="self-center">
            <div className="border-t-2 border-gold py-5"><dt className="font-display text-2xl">{m.training.degree}</dt><dd className="mt-1 text-ink-soft">{m.training.degreeText}</dd></div>
            {d.profile.showTraining && <div className="border-y border-[#cfc9bb] py-5"><dt className="font-display text-2xl">{m.training.course}</dt><dd className="mt-1 text-ink-soft">{m.training.courseText}</dd></div>}
          </dl>
        </div>
      </section>

      <section className="wrap py-20 md:py-28">
        <h2 className="text-[clamp(2rem,4vw,3.1rem)]">{m.home.processTitle}</h2>
        <ol className="relative mt-12 grid gap-9 md:grid-cols-4 md:gap-8">
          <span aria-hidden className="draw-line absolute left-0 right-0 top-[1.35rem] hidden h-px bg-gold md:block" />
          {m.home.process.map((p, i) => <li key={p.t} className="relative max-md:grid max-md:grid-cols-[2.75rem_1fr] max-md:gap-x-5"><span aria-hidden className="grid size-11 place-items-center rounded-full border border-gold bg-white-warm font-display text-xl text-bronze-ink">{i + 1}</span><div><h3 className="text-2xl md:mt-5">{p.t}</h3><p className="mt-2 text-ink-soft">{p.d}</p></div></li>)}
        </ol>
      </section>

      <section className="stone overflow-hidden">
        <div className="grid items-stretch lg:grid-cols-[1.15fr_1fr]">
          <div className="unveil relative min-h-[22rem] overflow-hidden lg:min-h-[36rem]"><Image src="/brand/tooth-sculpture.webp" alt="" fill sizes="(min-width:1024px) 55vw, 100vw" className="drift scale-[1.25] object-cover object-[50%_36%]" /></div>
          <div className="flex flex-col justify-center px-[clamp(1.25rem,5vw,5rem)] py-16"><h2 className="text-[clamp(2rem,4vw,3.1rem)]">{m.home.spaceTitle}</h2><p className="mt-5 max-w-md text-lg text-[#ddd8cc]">{m.home.spaceText}</p><p className="mt-7"><Link href={`/${l}/gallery`} className="font-semibold text-[#e3c999] underline underline-offset-4">{m.nav.gallery}</Link></p></div>
        </div>
      </section>

      <section className="wrap grid gap-14 py-20 md:py-28 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
        <div><h2 className="mb-7 text-[clamp(2rem,4vw,3.1rem)]">{m.home.faqTitle}</h2><Faqs items={d.faqs.slice(0, 4).map((f) => ({ q: pick(f, "question", l), a: pick(f, "answer", l) }))} /><p className="mt-6"><Link href={`/${l}/faq`} className="link">{m.home.faqAll}</Link></p></div>
        <aside className="marble self-start rounded-3xl border border-rule p-8 lg:mt-20"><h2 className="text-[1.9rem]">{m.home.reviewsTitle}</h2><p className="mt-3">{m.home.reviewsText}</p><a href={clinic.google.reviewsUrl} target="_blank" rel="noopener" className="btn btn-line mt-6 bg-white-warm/70">{m.home.reviewsLink}</a></aside>
      </section>

      <section className="border-t border-rule bg-white">
        <div className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <div><h2 className="text-[clamp(2rem,4vw,3.1rem)]">{m.home.visitTitle}</h2><p className="mt-4 text-lg text-ink-soft">{m.home.landmarks}</p><h3 className="mb-2 mt-8 text-2xl">{m.home.hours}</h3><Hours hours={d.hours} locale={l} m={m} /><div className="mt-7"><LocationActions m={m} phone={phone} /></div></div>
          <MapCard m={m} locale={l} />
        </div>
      </section>
    </>
  );
}
