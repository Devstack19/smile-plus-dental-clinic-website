import { NextResponse, type NextRequest } from "next/server";
const LOCALES = ["en", "gu", "hi"];
const STAFF = /^\/(admin|demo)(\/|$)/;

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (!LOCALES.includes(first) && !STAFF.test(pathname)) {
    const saved = req.cookies.get("sp_locale")?.value ?? "";
    const preferred = (req.headers.get("accept-language") ?? "").split(",").map((s) => s.trim().slice(0, 2)).find((l) => LOCALES.includes(l));
    const url = req.nextUrl.clone();
    url.pathname = `/${LOCALES.includes(saved) ? saved : preferred ?? "en"}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com${dev ? " ws:" : ""}`,
    "frame-src https://www.google.com https://maps.google.com https://api.razorpay.com https://checkout.razorpay.com",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", csp);
  if (STAFF.test(pathname) || pathname.includes("/portal") || pathname.includes("/appointment-status")) {
    res.headers.set("cache-control", "private, no-store");
    res.headers.set("x-robots-tag", "noindex, nofollow");
  }
  return res;
}
export const config = { matcher: ["/((?!api|_next|brand|.*\\.[a-z0-9]+$).*)"] };
