import "../../globals.css";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Viewport } from "next";
import { body, display } from "@/app/fonts";
import { Header, MobileBar } from "@/components/site/shell";
import { Hours } from "@/components/site/blocks";
import { clinic } from "@/config/clinic";
import { isLocale, messages, pick } from "@/i18n";
import { MotionLayer } from "@/components/site/motion-layer";
import { sceneFor } from "@/lib/scene-for";
import { isDemo } from "@/lib/env";
import { clinicLd, ld } from "@/lib/seo";
import { siteData } from "@/lib/site-data";
import { showPhone } from "@/lib/phone";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#faf9f6" };

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = messages(locale), d = await siteData();
  const h = (p: string) => `/${locale}${p}`;
  const phone = d.profile.phone;
  return (
    <html lang={locale} className={`${body.variable} ${display.variable}`}>
      <body className="flex min-h-dvh flex-col pb-[4.5rem] md:pb-0">
        <a href="#main" className="skip">{m.nav.skip}</a>
        {isDemo() && <div className="bg-sage-ink px-4 py-1.5 text-center text-[.95rem] leading-snug text-white no-print">{m.demo.banner} <a href="/demo" className="font-semibold underline underline-offset-2">{m.demo.open}</a></div>}
        {d.profile.notice && <div className="bg-[#f6efdf] px-4 py-2 text-center">{d.profile.notice}</div>}
        <Header locale={locale} m={m} phone={phone} treatments={d.treatments.filter((t) => t.published).map((t) => { const s = sceneFor(t.slug); return { slug: t.slug, name: pick(t, "name", locale), img: `/models/${s.scene}-${s.step}.webp` }; })} />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <footer className="stone no-print">
          <div className="wrap grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_1.1fr]">
            <div>
              <Image src="/brand/tooth-sculpture.webp" alt="" width={1020} height={1263} sizes="72px" className="w-[4.2rem]" />
              <p className="mt-5 max-w-xs font-display text-2xl leading-tight">{clinic.name}</p>
              <address className="mt-4 not-italic leading-relaxed text-[#d8d3c7]">{clinic.address.line1}<br />{clinic.address.line2}<br />{clinic.address.city}, {clinic.address.state} {clinic.address.postalCode}</address>
              <p className="mt-4"><a href={`tel:${phone}`} className="font-semibold underline-offset-4 hover:underline">{showPhone(phone)}</a></p>
            </div>
            <nav aria-label={m.footer.explore}><h2 className="text-xl text-[#d9bd8d]">{m.footer.explore}</h2><ul className="mt-4 space-y-2">{([["/treatments", m.nav.treatments], ["/tooth-in-3d", m.x.lab.nav], ["/about", m.nav.about], ["/doctor", m.nav.doctor], ["/qualifications", m.nav.training], ["/patient-information", m.nav.patients], ["/gallery", m.nav.gallery], ["/articles", m.nav.articles], ["/faq", m.nav.faq], ["/appointment-status", m.nav.status], ["/portal", m.nav.portal]] as const).map(([p, t]) => <li key={p}><Link href={h(p)} className="underline-offset-4 hover:underline">{t}</Link></li>)}</ul></nav>
            <nav aria-label={m.footer.legal}><h2 className="text-xl text-[#d9bd8d]">{m.footer.legal}</h2><ul className="mt-4 space-y-2">{([["/privacy", m.footer.privacy], ["/terms", m.footer.terms], ["/patient-rights", m.footer.rights], ["/registrations", m.footer.registrations], ["/cancellation-policy", m.footer.cancellation], ["/feedback", m.nav.feedback]] as const).map(([p, t]) => <li key={p}><Link href={h(p)} className="underline-offset-4 hover:underline">{t}</Link></li>)}</ul></nav>
            <div><h2 className="text-xl text-[#d9bd8d]">{m.home.hours}</h2><div className="mt-3"><Hours hours={d.hours} locale={locale} m={m} /></div></div>
          </div>
          <div className="border-t border-white/15"><div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-6 text-[.95rem] text-[#cfcabd]"><p className="max-w-xl">{m.footer.disclaimer}</p><p><a href="/admin/login" className="mr-5 underline-offset-4 hover:underline">{m.footer.staff}</a>{m.footer.credit} <span className="font-semibold text-[#f2efe8]">Webnora</span></p></div></div>
        </footer>
        <MobileBar locale={locale} m={m} phone={phone} whatsapp={clinic.whatsapp} directions={clinic.google.directionsUrl} />
        <MotionLayer />
        <script type="application/ld+json" dangerouslySetInnerHTML={ld(clinicLd(d.hours, d.treatments.filter((t) => t.published && t.service_verified).map((t) => String(t.name_en))))} />
      </body>
    </html>
  );
}
