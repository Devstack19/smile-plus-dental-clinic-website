import Link from "next/link";
import { clinic } from "@/config/clinic";
import { Icon } from "@/components/ui/icons";
import { CopyAddress } from "./shell";
import { Words } from "./words";
import { fmtTime, istDate, weekdayName, weekdayOf } from "@/lib/time";
import type { Locale, Messages } from "@/i18n";

export const fullAddress = `${clinic.name}, ${clinic.address.line1}, beside Shabina Shopping Center, opposite Al Shafa Complex, ${clinic.address.line2}, ${clinic.address.city}, ${clinic.address.state} ${clinic.address.postalCode}`;

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="marble border-b border-rule">
      <div className="bg-gradient-to-r from-white-warm/95 via-white-warm/80 to-white-warm/10">
        <div className="wrap pb-12 pt-14 md:pb-16 md:pt-20">
          <h1 className="max-w-3xl text-[clamp(2.4rem,5vw,4.1rem)]"><Words className="words-now">{title}</Words></h1>
          {lead && <p className="prose-w mt-5 text-xl leading-relaxed text-ink-soft">{lead}</p>}
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </section>
  );
}
export function Hours({ hours, locale, m }: { hours: { weekday: number; opens: string; closes: string }[]; locale: Locale; m: Messages }) {
  const today = weekdayOf(istDate());
  return (
    <dl className="divide-y divide-current/15">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = hours.filter((x) => x.weekday === d);
        return <div key={d} className={`flex justify-between gap-6 py-2 ${d === today ? "font-semibold" : ""}`}><dt>{weekdayName(d, locale)}{d === today && ` (${m.common.today})`}</dt><dd className="text-right tabular-nums [&_span]:whitespace-nowrap">{h.length ? h.map((x) => <span key={x.opens} className="block">{fmtTime(x.opens.slice(0, 5), locale)} – {fmtTime(x.closes.slice(0, 5), locale)}</span>) : m.common.closed}</dd></div>;
      })}
    </dl>
  );
}
export function MapCard({ m, locale }: { m: Messages; locale: Locale }) {
  const key = process.env.GOOGLE_MAPS_EMBED_KEY;
  const src = key ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=place_id:${clinic.google.placeId}&language=${locale}` : `https://maps.google.com/maps?cid=${clinic.google.cid}&hl=${locale}&z=17&output=embed`;
  return <iframe title={m.contact.mapTitle} src={src} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="h-full min-h-96 w-full rounded-3xl border border-rule bg-marble" />;
}
export function LocationActions({ m, phone }: { m: Messages; phone: string }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <a className="btn btn-metal btn-sm" href={clinic.google.directionsUrl} target="_blank" rel="noopener"><Icon name="pin" size={19} />{m.common.directions}</a>
      <a className="btn btn-line btn-sm" href={clinic.google.mapsUrl} target="_blank" rel="noopener">{m.common.openMaps}</a>
      <CopyAddress text={fullAddress} label={m.common.copyAddress} done={m.common.copied} />
      <a className="btn btn-line btn-sm" href={`tel:${phone}`}><Icon name="phone" size={19} />{m.common.call}</a>
    </div>
  );
}
export function Faqs({ items }: { items: { q: string; a: string }[] }) {
  return <div className="border-t border-rule">{items.map((f) => (
    <details key={f.q} className="group border-b border-rule">
      <summary className="flex list-none items-start justify-between gap-6 py-5 font-display text-[1.35rem] leading-snug hover:text-bronze-ink [&::-webkit-details-marker]:hidden">{f.q}<Icon name="down" className="mt-1 shrink-0 text-bronze transition-transform duration-300 group-open:rotate-180" /></summary>
      <p className="prose-w pb-6 text-ink-soft">{f.a}</p>
    </details>))}</div>;
}
export function BookBand({ m, locale, phone }: { m: Messages; locale: Locale; phone: string }) {
  return (
    <section className="wrap py-16">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-marble p-7 md:p-10">
        <h2 className="max-w-xl text-3xl">{m.home.zones.unsure.text}</h2>
        <div className="flex flex-wrap gap-3"><Link href={`/${locale}/book`} className="btn btn-metal">{m.nav.book}</Link><a href={`tel:${phone}`} className="btn btn-line"><Icon name="phone" />{m.common.call}</a></div>
      </div>
    </section>
  );
}
export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="flex gap-3 rounded-2xl border border-gold/60 bg-[#f6efdf] px-5 py-3.5 text-[1rem] leading-relaxed"><Icon name="alert" className="mt-0.5 shrink-0 text-bronze-ink" /><span>{children}</span></p>;
}
