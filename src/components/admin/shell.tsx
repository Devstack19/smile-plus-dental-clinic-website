"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { staffLogout } from "@/actions/auth";
import { Icon, type IconName } from "@/components/ui/icons";
export type NavGroup = { title: string; items: { href: string; label: string; count?: number }[] };
const GROUP_ICON: Record<string, IconName> = { "Every day": "calendar", Money: "money", "Stock and equipment": "box", Clinic: "tooth", Website: "file", Compliance: "shield", Administration: "user" };
export function AdminShell({ nav, user, demo, children }: { nav: NavGroup[]; user: { name: string; role: string }; demo: boolean; children: React.ReactNode }) {
  const p = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const all = nav.flatMap((g) => g.items.map((i) => i.href)), cur = all.filter((h) => p === h || (h !== "/admin" && p.startsWith(`${h}/`))).sort((a, b) => b.length - a.length)[0];
  return <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
    <a href="#main" className="skip">Skip to content</a>
    <div className="sticky top-0 z-40 flex items-center justify-between border-b border-rule bg-white-warm px-4 py-2.5 lg:hidden"><Link href="/admin"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus dashboard" width={960} height={324} sizes="120px" className="w-28" /></Link><button type="button" className="btn btn-quiet" aria-expanded={open} aria-controls="side" onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} />Menu</button></div>
    <aside id="side" className={`stone z-30 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col ${open ? "block" : "hidden"}`}>
      <Link href="/admin" className="marble block px-6 pb-4 pt-5 max-lg:hidden"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus dashboard" width={960} height={324} sizes="150px" className="w-36" priority /></Link>
      <nav aria-label="Dashboard" className="px-3 py-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto [scrollbar-color:#8c7052_transparent] [scrollbar-width:thin]">{nav.map((g, n) => { const here = g.items.some((i) => i.href === cur), total = g.items.reduce((t, i) => t + (i.count ?? 0), 0);
        const links = <ul className="pb-3">{g.items.map((i) => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} aria-current={cur === i.href ? "page" : undefined} className={`flex items-center justify-between rounded-lg py-1.5 pl-11 pr-3 transition-colors ${cur === i.href ? "bg-[#e3c999] font-semibold text-ink" : "text-[#ddd8cc] hover:bg-white/10 hover:text-white"}`}>{i.label}{!!i.count && <span className={`rounded-full px-2 text-[.9rem] font-semibold ${cur === i.href ? "bg-ink text-white" : "bg-[#e3c999] text-ink"}`}>{i.count}</span>}</Link></li>)}</ul>;
        const name = <><Icon name={GROUP_ICON[g.title] ?? "file"} size={21} className="text-[#e3c999]" /><span className="flex-1">{g.title}</span></>;
        // The first group is always open. The others open on demand, and the one for this page opens by itself.
        return n === 0 ? <div key={g.title}><h2 className="flex items-center gap-3 px-3 py-2 font-body text-[1.05rem] !font-semibold">{name}</h2>{links}</div>
          : <details key={`${g.title}${here}`} open={here} className="group border-t border-white/12"><summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-3 py-2.5 font-semibold hover:bg-white/10 [&::-webkit-details-marker]:hidden">{name}{total > 0 && <span className="rounded-full bg-[#e3c999] px-2 text-[.9rem] text-ink group-open:hidden">{total}</span>}<Icon name="right" size={18} className="transition-transform duration-200 group-open:rotate-90" /></summary>{links}</details>; })}</nav>
      <div className="border-t border-white/15 px-6 py-4"><p className="font-semibold leading-tight">{user.name}</p><p className="text-[#d3cec2]">{{ admin: "Administrator", dentist: "Dentist", receptionist: "Reception" }[user.role]}</p><div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[#e3c999] [&_a]:underline [&_a]:underline-offset-4 [&_button]:underline [&_button]:underline-offset-4"><Link href="/admin/account" onClick={() => setOpen(false)}>Account</Link>{demo && <a href="/demo">Presentation guide</a>}<form action={staffLogout}><button>Sign out</button></form></div></div>
    </aside>
    <main id="main" tabIndex={-1} className="min-w-0 px-4 py-7 outline-none md:px-8 lg:py-9">{children}</main></div>;
}
