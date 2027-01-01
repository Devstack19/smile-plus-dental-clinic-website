import type { MetadataRoute } from "next";
import { locales } from "@/i18n";
import { siteUrl } from "@/lib/env";
import { siteData } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const d = await siteData();
  const paths = ["", "/about", "/doctor", "/qualifications", "/tooth-in-3d", "/treatments", ...d.treatments.filter((t) => t.published).map((t) => `/treatments/${t.slug}`), "/patient-information", "/gallery", "/charges", "/faq", "/articles", ...d.articles.map((a) => `/articles/${a.slug}`), "/contact", "/feedback", "/book", "/registrations", "/privacy", "/terms", "/patient-rights", "/cancellation-policy"];
  return paths.flatMap((p) => locales.map((l) => ({ url: `${siteUrl()}/${l}${p}`, alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${siteUrl()}/${x}${p}`])) } })));
}
