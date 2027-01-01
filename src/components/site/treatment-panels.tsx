"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
export type Panel = { slug: string; name: string; summary: string; img: string };
/** Treatments side by side. The one you point at, or tab to, opens wider; on a phone they stack. */
export function TreatmentPanels({ items, base, more }: { items: Panel[]; base: string; more: string }) {
  const [on, set] = useState(0);
  return <ul className="flex flex-col gap-3 lg:h-[34rem] lg:flex-row">{items.map((t, i) => (
    <li key={t.slug} className={`panel min-w-0 lg:basis-0 ${i === on ? "lg:grow-[2.1]" : "lg:grow"}`} onPointerEnter={(e) => e.pointerType === "mouse" && set(i)} onFocus={() => set(i)}>
      <Link href={`${base}/${t.slug}`} className="group relative flex h-full overflow-hidden rounded-[1.75rem] bg-[#e9e6de] max-lg:min-h-44 max-lg:items-center lg:flex-col lg:justify-end">
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_30%,#fff,transparent)]" />
        <span className={`absolute max-lg:-right-4 max-lg:inset-y-0 max-lg:w-[46%] lg:inset-x-0 lg:top-4 lg:h-[62%] transition-transform duration-700 ease-[var(--ease-settle)] ${i === on ? "lg:scale-110" : "lg:scale-95"}`}><Image src={t.img} alt="" fill sizes="(min-width:1024px) 32rem, 46vw" className="object-contain drop-shadow-[0_18px_16px_rgba(61,43,23,.28)]" /></span>
        <span className="relative block p-6 max-lg:w-[64%] lg:min-h-[13.5rem] lg:p-7 lg:pt-10 lg:bg-gradient-to-t lg:from-[#e9e6de] lg:from-70% lg:to-transparent"><span className="block font-display text-[1.85rem] leading-tight">{t.name}</span>
          <span className={`mt-2 block text-ink-soft transition-opacity duration-500 max-lg:line-clamp-3 lg:line-clamp-3 ${i === on ? "" : "lg:opacity-0"}`}>{t.summary}</span><span className="link mt-3 inline-block">{more}</span></span>
      </Link></li>))}</ul>;
}
