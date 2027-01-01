"use client";
import Link from "next/link";
import { useState } from "react";
import { ToothLab } from "./tooth-lab";
import { fill, type Locale, type Messages } from "@/i18n";

const ZONES = ["pulp", "gap", "surface", "unsure"] as const;
const SLUG = { pulp: "root-canal-treatment", gap: "dental-implants", surface: "cosmetic-dentistry", unsure: "" } as const;
const SCENE = { pulp: ["canal", 0], gap: ["implant", 0], surface: ["crown", 1], unsure: ["anatomy", 1] } as const;

export function Explorer({ m, locale, names }: { m: Messages; locale: Locale; names: Record<string, string> }) {
  const [z, set] = useState<(typeof ZONES)[number]>("unsure");
  const slug = SLUG[z], name = names[slug], [scene, first] = SCENE[z];
  return (
    <div>
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr]">
        <div><h2 data-fx="words" className="text-[clamp(2.1rem,4.2vw,3.4rem)]">{m.home.exploreTitle}</h2><p className="mt-4 max-w-md text-[#d3cec2]">{m.home.exploreLead}</p></div>
        <div>
          <div role="radiogroup" aria-label={m.home.exploreTitle} className="grid gap-2 sm:grid-cols-2">
            {ZONES.map((k) => (
              <label key={k} className="flex cursor-pointer items-center gap-3.5 rounded-2xl border border-white/20 px-5 py-3.5 text-lg transition-colors duration-300 hover:bg-white/8 has-checked:border-[#e3c999] has-checked:bg-[#e3c999]/12 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#e3c999]">
                <input type="radio" name="zone" value={k} checked={z === k} onChange={() => set(k)} className="size-5 accent-[#e3c999]" />{m.home.zones[k].label}
              </label>))}
          </div>
          <div aria-live="polite" className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 lg:min-h-24"><p className="max-w-md flex-1 basis-72 text-[#d3cec2]">{m.home.zones[z].text}</p>
            {name ? <Link href={`/${locale}/treatments/${slug}`} className="btn btn-line !text-white hover:!bg-white hover:!text-ink">{fill(m.home.readAbout, { name })}</Link> : <Link href={`/${locale}/book`} className="btn btn-metal">{m.home.bookConsult}</Link>}</div>
        </div>
      </div>
      <div className="mt-10"><ToothLab m={m} scene={scene} first={first} /></div>
      <p className="mt-8"><Link href={`/${locale}/tooth-in-3d`} className="font-semibold text-[#e3c999] underline underline-offset-4">{m.x.lab.open}</Link></p>
    </div>
  );
}
