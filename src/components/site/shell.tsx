"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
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

export type NavTreatment = { slug: string; name: string; img: string };
export function Header({ locale, m, phone, treatments }: { locale: Locale; m: Messages; phone: string; treatments: NavTreatment[] }) {
  const path = usePathname();
  // The menu belongs to the page it was opened on, so moving to another page closes it.
  const [openOn, setOpenOn] = useState(""), open = openOn === path, setOpen = (v: boolean) => setOpenOn(v ? path : "");
  const [over, setOver] = useState(""), [moved, setMoved] = useState(false), [shut, setShut] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  useEffect(() => { const f = () => setMoved(scrollY > 12); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const h = (p: string) => `/${locale}${p}`;
  const main: [string, string][] = [["/treatments", m.nav.treatments], ["/tooth-in-3d", m.x.lab.nav], ["/doctor", m.nav.doctor], ["/charges", m.nav.charges], ["/contact", m.nav.contact]];
  const more: [string, string][] = [["/about", m.nav.about], ["/qualifications", m.nav.training], ["/gallery", m.nav.gallery], ["/patient-information", m.nav.patients], ["/faq", m.nav.faq], ["/articles", m.nav.articles], ["/feedback", m.nav.feedback], ["/appointment-status", m.nav.status], ["/portal", m.nav.portal]];
  const active = (p: string) => (path.startsWith(h(p)) ? "page" : undefined), mark = over || main.find(([p]) => active(p))?.[0];
  return (
    <header className={`sticky top-0 z-40 border-b bg-white-warm/90 backdrop-blur-md transition-[border-color,box-shadow] duration-300 no-print ${moved ? "border-rule shadow-[0_10px_30px_-18px_#3d2b1755]" : "border-transparent"}`}>
      <div className="wrap flex h-[4.6rem] items-center gap-4">
        <Link href={h("")} aria-label={`Smile Plus Dental Clinic, ${m.nav.home}`} className="mr-auto shrink-0"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus Dental Clinic" width={960} height={324} sizes="170px" preload className="logo-in h-auto w-[8.6rem] sm:w-[9.6rem]" /></Link>
        <MotionConfig reducedMotion="user"><nav aria-label={m.nav.menu} className="hidden items-center xl:flex" onPointerLeave={() => setOver("")}>
          {main.map(([p, t]) => <div key={p} className="group/nav" onPointerEnter={() => { setOver(p); setShut(false); }} onKeyDown={(e) => e.key === "Escape" && setShut(true)} onFocus={() => setShut(false)}>
            <Link href={h(p)} aria-current={active(p)} onClick={() => setShut(true)} className="relative block px-3.5 py-3 text-[1.05rem]">{t}{mark === p && <motion.span layoutId="nav-mark" aria-hidden className="absolute inset-x-3.5 bottom-1.5 h-[2.5px] rounded-full bg-gold" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}</Link>
            {p === "/treatments" && !shut && <div className="pointer-events-none invisible absolute inset-x-0 top-full opacity-0 transition-[opacity,visibility] duration-200 group-focus-within/nav:pointer-events-auto group-focus-within/nav:visible group-focus-within/nav:opacity-100 group-hover/nav:pointer-events-auto group-hover/nav:visible group-hover/nav:opacity-100">
              <ul className="wrap grid grid-cols-4 gap-2 border-b border-rule bg-white-warm py-5 shadow-[0_26px_40px_-26px_#3d2b1766] [max-width:none] [padding-inline:max(3rem,calc((100vw-72rem)/2))]">{treatments.slice(0, 8).map((x) => <li key={x.slug}><Link href={h(`/treatments/${x.slug}`)} onClick={() => setShut(true)} className="flex items-center gap-4 rounded-2xl p-3 font-display text-xl leading-tight transition-colors hover:bg-marble/70"><Image src={x.img} alt="" width={76} height={76} className="size-[4.75rem] shrink-0" />{x.name}</Link></li>)}</ul></div>}
          </div>)}
        </nav></MotionConfig>
        <div className="hidden sm:block"><LanguageSwitch locale={locale} label={m.nav.language} /></div>
        <Link href={h("/book")} className="btn btn-metal btn-sm hidden md:inline-flex">{m.nav.book}</Link>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex h-11 items-center gap-2 rounded-full px-3 font-semibold transition-colors hover:bg-marble"><Icon name="menu" />{m.nav.menu}</button>
      </div>
      <dialog ref={dialog} onClose={() => setOpen(false)} onClick={(e) => (e.target === dialog.current || (e.target as Element).closest("a")) && setOpen(false)} aria-label={m.nav.menu} className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-transparent backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]">
        <MotionConfig reducedMotion="user"><AnimatePresence>{open && (
          <motion.div initial={{ x: 70, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.36, ease: [0.2, 0.7, 0.2, 1] }} className="stone flex min-h-full flex-col px-7 pb-8 pt-4">
            <div className="flex items-center justify-between text-ink"><LanguageSwitch locale={locale} label={m.nav.language} /><button type="button" onClick={() => setOpen(false)} className="grid size-12 place-items-center rounded-full text-white hover:bg-white/15" aria-label={m.nav.close}><Icon name="close" /></button></div>
            <ul className="mt-5">{main.map(([p, t], i) => <motion.li key={p} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.045, duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}><Link href={h(p)} aria-current={active(p)} className="block border-b border-white/15 py-2.5 font-display text-[1.8rem] leading-snug transition-colors hover:text-[#e3c999] aria-[current=page]:text-[#e3c999]">{t}</Link></motion.li>)}</ul>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 text-[#ddd8cc]">{more.map(([p, t]) => <li key={p}><Link href={h(p)} aria-current={active(p)} className="block py-2 underline-offset-4 hover:text-white hover:underline">{t}</Link></li>)}</ul>
            <div className="mt-auto grid gap-3 pt-7"><Link href={h("/book")} className="btn btn-metal">{m.nav.book}</Link><a href={`tel:${phone}`} className="btn btn-line !text-white hover:!bg-white hover:!text-ink"><Icon name="phone" />{m.common.call}</a></div>
          </motion.div>)}</AnimatePresence></MotionConfig>
      </dialog>
    </header>
  );
}

/** Phone-only bar. Hidden on the booking and portal screens, where it would cover controls. */
export function MobileBar({ locale, m, phone, whatsapp, directions }: { locale: Locale; m: Messages; phone: string; whatsapp: string; directions: string }) {
  const path = usePathname(), b = m.x.bar;
  if (/\/(book|portal|appointment-status)/.test(path)) return null;
  const item = "grid min-h-[3.4rem] place-items-center content-center gap-0.5 rounded-2xl text-[.95rem] font-semibold leading-tight transition-[background-color,scale] active:scale-95";
  return (
    <nav aria-label={m.common.call} className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-white-warm/95 px-2 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur md:hidden no-print">
      <ul className="grid grid-cols-[1.35fr_1fr_1fr_1fr] gap-1">
        <li><Link href={`/${locale}/book`} className={`${item} btn-metal`}><Icon name="calendar" size={21} />{b.book}</Link></li>
        <li><a href={`tel:${phone}`} className={item}><Icon name="phone" size={21} className="text-bronze-ink" />{b.call}</a></li>
        <li><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener" className={item}><Icon name="chat" size={21} className="text-bronze-ink" />{b.chat}</a></li>
        <li><a href={directions} target="_blank" rel="noopener" className={item}><Icon name="pin" size={21} className="text-bronze-ink" />{b.go}</a></li>
      </ul>
    </nav>
  );
}
export function CopyAddress({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, set] = useState(false);
  return <button type="button" className="btn btn-line btn-sm" onClick={async () => {
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    set(true); setTimeout(() => set(false), 2500);
  }}><Icon name={ok ? "check" : "copy"} size={19} /><span aria-live="polite">{ok ? done : label}</span></button>;
}
