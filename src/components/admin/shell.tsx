"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { staffLogout } from "@/actions/auth";
import { Icon } from "@/components/ui/icons";
export type NavGroup = { title: string; items: { href: string; label: string; count?: number }[] };
export function AdminShell({ nav, user, demo, children }: { nav: NavGroup[]; user: { name: string; role: string }; demo: boolean; children: React.ReactNode }) {
  const p = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const all = nav.flatMap((g) => g.items.map((i) => i.href)), cur = all.filter((h) => p === h || (h !== "/admin" && p.startsWith(`${h}/`))).sort((a, b) => b.length - a.length)[0];
  return <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
    <a href="#main" className="skip">Skip to content</a>
    <div className="sticky top-0 z-40 flex items-center justify-between border-b border-rule bg-white-warm px-4 py-2.5 lg:hidden"><Link href="/admin"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus dashboard" width={960} height={324} sizes="120px" className="w-28" /></Link><button type="button" className="btn btn-quiet" aria-expanded={open} aria-controls="side" onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} />Menu</button></div>
    <aside id="side" className={`z-30 border-r border-rule bg-marble/60 lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto ${open ? "block" : "hidden"}`}>
      <Link href="/admin" className="block px-6 pb-3 pt-6 max-lg:hidden"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus dashboard" width={960} height={324} sizes="150px" className="w-36" priority /></Link>
      <nav aria-label="Dashboard" className="space-y-5 px-3 py-4">{nav.map((g) => <div key={g.title}><h2 className="px-3 pb-1 font-body text-[.95rem] text-ink-soft !font-normal">{g.title}</h2><ul>{g.items.map((i) => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} aria-current={cur === i.href ? "page" : undefined} className={`flex items-center justify-between rounded-lg px-3 py-1.5 ${cur === i.href ? "bg-white font-semibold shadow-[inset_3px_0_0_#8c7052]" : "hover:bg-white/70"}`}>{i.label}{!!i.count && <span className="rounded-full bg-bronze-ink px-2 text-[.9rem] font-semibold text-white">{i.count}</span>}</Link></li>)}</ul></div>)}</nav>
      <div className="border-t border-rule px-6 py-5"><p className="font-semibold leading-tight">{user.name}</p><p className="text-ink-soft">{{ admin: "Administrator", dentist: "Dentist", receptionist: "Reception" }[user.role]}</p><div className="mt-2 flex flex-wrap gap-x-5 gap-y-1"><Link href="/admin/account" className="link" onClick={() => setOpen(false)}>Account</Link>{demo && <a href="/demo" className="link">Presentation guide</a>}<form action={staffLogout}><button className="link">Sign out</button></form></div></div>
    </aside>
    <main id="main" tabIndex={-1} className="min-w-0 px-4 py-7 outline-none md:px-8 lg:py-9">{children}</main></div>;
}
