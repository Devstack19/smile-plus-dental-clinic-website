export const isDemo = () => process.env.APP_MODE !== "production";
export const siteUrl = () =>
  (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
export const isHttps = () => siteUrl().startsWith("https://");

export function appSecret(): string {
  const s = process.env.APP_SECRET;
  if (!s || Buffer.from(s, "base64").length < 32) throw new Error("APP_SECRET must be at least 32 random bytes, base64-encoded");
  return s;
}
