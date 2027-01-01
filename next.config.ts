import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false, globalNotFound: true, serverActions: { bodySizeLimit: "5mb" } },
  outputFileTracingIncludes: { "/api/doc/**": ["./assets/**"] },
  serverExternalPackages: ["@react-pdf/renderer", "postgres"],
  images: { formats: ["image/avif", "image/webp"], localPatterns: [{ pathname: "/brand/**" }, { pathname: "/models/**" }, { pathname: "/api/public-image/**" }] },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      ],
    }, { source: "/models/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] }, { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] }];
  },
};
export default config;
