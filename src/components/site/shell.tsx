"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import type { Locale, Messages } from "@/i18n";

const LANGS: [Locale, string, string][] = [["gu", "ગુ", "ગુજરાતી"], ["hi", "हि", "हिन्दी"], ["en", "En", "English"]];
export function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  const path = usePathname(), router = useRouter();
  const go = (l: Locale) => {
    // eslint-disable-next-line react-hooks/immutability -- an event handler, not render
    document.cookie = `sp_locale=${l}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    router.push(path.replace(/^\/(en|gu|hi)/, `/${l}`) + location.search, { scroll: false });
  };
  return (
    <div role="group" aria-label={label} className="flex items-center rounded-full border border-rule bg-white/60 p-0.5">
      {LANGS.map(([l, short, full]) => (
        <button key={l} type="button" lang={l} title={full} aria-pressed={l === locale} onClick={() => l !== locale && go(l)}
          className={`grid h-9 min-w-10 place-items-center rounded-full px-2 text-[.95rem] leading-none transition-colors ${l === locale ? "bg-ink text-white-warm" : "hover:bg-marble"}`}><span aria-hidden="true">{short}</span><span className="sr-only">{full}</span></button>
      ))}
    </div>
  );
}

export function Header({ locale, m, phone }: { locale: Locale; m: Messages; phone: string }) {
  const path = usePathname();
  // The menu belongs to the page it was opened on, so moving to another page closes it.
  const [openOn, setOpenOn] = useState(""), open = openOn === path, setOpen = (v: boolean) => setOpenOn(v ? path : "");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const h = (p: string) => `/${locale}${p}`;
  const main: [string, string][] = [["/treatments", m.nav.treatments], ["/about", m.nav.about], ["/patient-information", m.nav.patients], ["/charges", m.nav.charges], ["/contact", m.nav.contact]];
  const more: [string, string][] = [["/doctor", m.nav.doctor], ["/qualifications", m.nav.training], ["/gallery", m.nav.gallery], ["/faq", m.nav.faq], ["/articles", m.nav.articles], ["/feedback", m.nav.feedback], ["/appointment-status", m.nav.status], ["/portal", m.nav.portal]];
  const active = (p: string) => (path.startsWith(h(p)) ? "page" : undefined);
  return (
    <header className="sticky top-0 z-40 border-b border-rule/70 bg-white-warm/85 backdrop-blur-md no-print">
      <div className="wrap flex h-[4.6rem] items-center gap-4">
        <Link href={h("")} aria-label={`Smile Plus Dental Clinic, ${m.nav.home}`} className="mr-auto shrink-0"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus Dental Clinic" width={960} height={324} sizes="170px" priority className="logo-in h-auto w-[8.6rem] sm:w-[9.6rem]" /></Link>
        <nav aria-label={m.nav.menu} className="hidden items-center gap-1 xl:flex">
          {main.map(([p, t]) => <Link key={p} href={h(p)} aria-current={active(p)} className="rounded-full px-3 py-2 text-[1.02rem] hover:bg-marble aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8">{t}</Link>)}
        </nav>
        <div className="hidden sm:block"><LanguageSwitch locale={locale} label={m.nav.language} /></div>
        <Link href={h("/book")} className="btn btn-metal btn-sm hidden md:inline-flex">{m.nav.book}</Link>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex h-11 items-center gap-2 rounded-full px-3 font-semibold hover:bg-marble"><Icon name="menu" />{m.nav.menu}</button>
      </div>
      <dialog ref={dialog} onClose={() => setOpen(false)} onClick={(e) => (e.target === dialog.current || (e.target as Element).closest("a")) && setOpen(false)} aria-label={m.nav.menu} className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-transparent backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]">
        <AnimatePresence>{open && (
          <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }} className="flex min-h-full flex-col bg-white-warm px-7 pb-8 pt-4 text-ink">
            <div className="flex items-center justify-between"><LanguageSwitch locale={locale} label={m.nav.language} /><button type="button" onClick={() => setOpen(false)} className="grid size-12 place-items-center rounded-full hover:bg-marble" aria-label={m.nav.close}><Icon name="close" /></button></div>
            <ul className="mt-5">{main.map(([p, t]) => <li key={p}><Link href={h(p)} aria-current={active(p)} className="block border-b border-rule py-2.5 font-display text-[1.75rem] leading-snug hover:text-bronze-ink">{t}</Link></li>)}</ul>
            <ul className="mt-5 grid grid-cols-2 gap-x-4">{more.map(([p, t]) => <li key={p}><Link href={h(p)} aria-current={active(p)} className="block py-2 hover:text-bronze-ink hover:underline">{t}</Link></li>)}</ul>
            <div className="mt-auto grid gap-3 pt-7"><Link href={h("/book")} className="btn btn-metal">{m.nav.book}</Link><a href={`tel:${phone}`} className="btn btn-line"><Icon name="phone" />{m.common.call}</a></div>
          </motion.div>)}</AnimatePresence>
      </dialog>
    </header>
  );
}

/** Phone-only bar. Hidden on the booking and portal screens, where it would cover controls. */
export function MobileBar({ locale, m, phone, whatsapp }: { locale: Locale; m: Messages; phone: string; whatsapp: string }) {
  const path = usePathname();
  if (/\/(book|portal|appointment-status)/.test(path)) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-rule bg-white-warm/95 p-2.5 pb-[max(.625rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden no-print">
      <a href={`tel:${phone}`} aria-label={m.common.call} className="btn btn-line !px-4"><Icon name="phone" /></a>
      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener" aria-label={m.common.whatsapp} className="btn btn-line !px-4"><Icon name="chat" /></a>
      <Link href={`/${locale}/book`} className="btn btn-metal flex-1">{m.nav.book}</Link>
    </div>
  );
}
export function CopyAddress({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, set] = useState(false);
  return <button type="button" className="btn btn-line btn-sm" onClick={async () => {
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    set(true); setTimeout(() => set(false), 2500);
  }}><Icon name={ok ? "check" : "copy"} size={19} /><span aria-live="polite">{ok ? done : label}</span></button>;
}
