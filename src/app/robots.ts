import type { MetadataRoute } from "next";
import { isDemo, siteUrl } from "@/lib/env";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return isDemo() ? { rules: { userAgent: "*", disallow: "/" } } : { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/*/portal", "/*/appointment-status"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
