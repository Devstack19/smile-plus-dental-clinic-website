import type { Metadata } from "next";
import { clinic } from "@/config/clinic";
import { isDemo, siteUrl } from "./env";
import type { Locale } from "@/i18n";

export function meta(l: Locale, path: string, title: string, description: string, opts: { index?: boolean } = {}): Metadata {
  const url = (x: string) => `${siteUrl()}/${x}${path}`;
  return {
    metadataBase: new URL(siteUrl()),
    title: path === "" ? { absolute: title } : `${title} | ${clinic.shortName}, Anand`, description,
    alternates: { canonical: url(l), languages: { en: url("en"), gu: url("gu"), hi: url("hi"), "x-default": url("en") } },
    openGraph: { title, description, url: url(l), siteName: clinic.name, locale: { en: "en_IN", gu: "gu_IN", hi: "hi_IN" }[l], type: "website", images: [{ url: `${siteUrl()}/brand/og.jpg`, width: 1200, height: 630, alt: clinic.name }] },
    twitter: { card: "summary_large_image" },
    // A presentation copy must never compete with, or be mistaken for, the clinic's real site in search results.
    robots: isDemo() || opts.index === false ? { index: false, follow: false } : undefined,
  };
}
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const clinicLd = (hours: { weekday: number; opens: string; closes: string }[], services: string[]) => ({
  "@context": "https://schema.org", "@type": ["Dentist", "LocalBusiness"], "@id": `${siteUrl()}/#clinic`, name: clinic.name, url: siteUrl(), telephone: clinic.phone,
  image: `${siteUrl()}/brand/og.jpg`, logo: `${siteUrl()}/brand/icon-512.png`, hasMap: clinic.google.mapsUrl,
  address: { "@type": "PostalAddress", streetAddress: `${clinic.address.line1}, ${clinic.address.line2}`, addressLocality: clinic.address.city, addressRegion: clinic.address.state, postalCode: clinic.address.postalCode, addressCountry: "IN" },
  geo: { "@type": "GeoCoordinates", latitude: clinic.geo.lat, longitude: clinic.geo.lng }, areaServed: "Anand, Gujarat",
  openingHoursSpecification: hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[h.weekday], opens: h.opens.slice(0, 5), closes: h.closes.slice(0, 5) })),
  availableLanguage: ["English", "Gujarati", "Hindi"], availableService: services.map((name) => ({ "@type": "MedicalProcedure", name })),
});
export const ld = (o: object) => ({ __html: JSON.stringify(o).replace(/</g, "\\u003c") });
