"use client";
import Link from "next/link";
import { useState } from "react";
import { ToothArt } from "./tooth-art";
import { fill, type Locale, type Messages } from "@/i18n";

const ZONES = ["pulp", "gap", "surface", "unsure"] as const;
const SLUG = { pulp: "root-canal-treatment", gap: "dental-implants", surface: "cosmetic-dentistry", unsure: "" } as const;

export function Explorer({ m, locale, names }: { m: Messages; locale: Locale; names: Record<string, string> }) {
  const [z, set] = useState<(typeof ZONES)[number]>("pulp");
  const slug = SLUG[z], name = names[slug];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr_1fr] lg:gap-14">
      <div>
        <h2 className="text-[clamp(2rem,4vw,3.1rem)]">{m.home.exploreTitle}</h2>
        <p className="mt-4 text-ink-soft">{m.home.exploreLead}</p>
        <div role="radiogroup" aria-label={m.home.exploreTitle} className="mt-7 grid gap-2">
          {ZONES.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-4 rounded-2xl border border-rule bg-white px-5 py-3.5 text-lg transition-colors hover:border-bronze has-checked:border-bronze-ink has-checked:bg-[#f6efdf] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sage-ink">
              <input type="radio" name="zone" value={k} checked={z === k} onChange={() => set(k)} className="size-5 accent-[#6b4d2b]" />{m.home.zones[k].label}
            </label>))}
        </div>
      </div>
      <ToothArt focus={z} className="w-full" />
      <div aria-live="polite" className="lg:min-h-64">
        <h3 className="text-[1.75rem]">{m.home.zones[z].label}</h3>
        <p className="mt-3 text-lg text-ink-soft">{m.home.zones[z].text}</p>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
          {name ? <Link href={`/${locale}/treatments/${slug}`} className="btn btn-line">{fill(m.home.readAbout, { name })}</Link> : <Link href={`/${locale}/book`} className="btn btn-metal">{m.home.bookConsult}</Link>}
        </div>
      </div>
    </div>
  );
}
