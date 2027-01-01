import "../globals.css";
import type { Metadata } from "next";
import { body, display } from "@/app/fonts";
import { ToastHost } from "@/components/admin/ui";
import { isDemo } from "@/lib/env";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Smile Plus dashboard", template: "%s, Smile Plus dashboard" }, robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${body.variable} ${display.variable}`}><body>{isDemo() && <p className="bg-sage-ink px-4 py-1 text-center text-white no-print">Presentation mode. All records are fictional and every message is simulated.</p>}<ToastHost>{children}</ToastHost></body></html>;
}
